const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { execFileSync } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { test } = require("node:test");
const { Pool } = require("pg");
const path = require("node:path");
const { withDisposablePostgres, provisionAuthority } = require("../organizer/disposable-postgres.cjs");
const root = path.resolve(__dirname, "../..");
const load = require("../../scripts/ff-payment-loader.cjs")(root);
const { PostgresTransactionRunner } = load("src/server/database/postgres.ts");
const { organizerSubject } = load("src/lib/organizer-identity.ts");
const { provisionPrivateCampaign } = load("src/server/organizer/provisioning.ts");
const { readPrivateConfiguration, saveConfiguration, setConfigurationVisibility } = load("src/server/organizer/campaign-configuration.ts");
const { saveCampaignCopyDraft } = load("src/server/organizer/campaign-copy-draft.ts");
const { saveCampaignBrandDraft } = load("src/server/organizer/campaign-brand-draft.ts");
const { databaseMediaStorage } = load("src/server/organizer/media-storage.ts");
const { mutatePrivateMedia, deliverPrivateMedia, cleanPrivateMedia, readPrivateMedia } = load("src/server/organizer/campaign-media-draft.ts");
const { resolveCampaignRecord } = load("src/server/campaigns/public-resolution.ts");

test("PostgreSQL dump and restore: synthetic two-tenant publication and restored access controls", { timeout: 180000 }, async () => {
  await withDisposablePostgres(async config => {
    const pools = [];
    function connect(role) {
      const pool = new Pool({ ...config, options: "-c search_path=ff_organizer_dispatch" + (role ? ` -c role=${role}` : "") });
      pools.push(pool);
      return pool;
    }
    const admin = connect();
    const previousBackend = process.env.FF_PRIVATE_MEDIA_BACKEND;
    process.env.FF_PRIVATE_MEDIA_BACKEND = "postgres";
    try {
      await provisionAuthority(admin);
      for (const filename of [
        "organizer-provisioning-c071.sql", "organizer-configuration-audit-c071.sql",
        "organizer-campaign-copy-draft-v1.sql", "organizer-campaign-copy-audit-v2.sql",
        "organizer-campaign-brand-v1.sql", "organizer-campaign-media-v1.sql", "organizer-campaign-publication-v1.sql",
        "organizer-journal-local-v1.sql", "organizer-campaign-media-objects-v1.sql",
      ]) await admin.query(readFileSync(path.join(root, "db/migrations", filename), "utf8"));

      const provisioner = new PostgresTransactionRunner(connect("ff_campaign_provisioner"));
      const runtime = new PostgresTransactionRunner(connect("ff_org_dispatch_runtime"));
      const reader = new PostgresTransactionRunner(connect("ff_campaign_public_reader"));
      const operator = organizerSubject("approved-operator@fixture.invalid");
      const owner = { subject: organizerSubject("one@fixture.invalid") };
      const outsider = { subject: organizerSubject("two@fixture.invalid") };
      await admin.query(`INSERT INTO ff_organizer_auth."user" VALUES
        ('one@fixture.invalid',true,'private'),('two@fixture.invalid',true,'private')`);
      const details = { campaignName: "Neighborhood fund", headline: "A neighborhood fund", summary: "Help the neighborhood thrive.", goalCents: 500000 };
      const one = { ...details, organizationSlug: "neighborhood-one", organizationName: "Neighborhood One", campaignSlug: "neighborhood-one" };
      const two = { ...details, organizationSlug: "neighborhood-two", organizationName: "Neighborhood Two", campaignSlug: "neighborhood-two" };
      await Promise.all([
        provisionPrivateCampaign(provisioner, one, "one@fixture.invalid", operator),
        provisionPrivateCampaign(provisioner, two, "two@fixture.invalid", operator),
      ]);
      await assert.rejects(provisionPrivateCampaign(provisioner, { ...two, campaignSlug: one.campaignSlug }, "two@fixture.invalid", operator), { code: "conflict" });
      const slug = one.campaignSlug;
      const publicRead = () => resolveCampaignRecord(reader.executor, slug);
      assert.equal((await publicRead()).state, "private");
      assert.equal((await readPrivateConfiguration(runtime, slug, owner)).revision, 1);
      assert.equal(await readPrivateConfiguration(runtime, slug, outsider), null);
      await assert.rejects(saveConfiguration(runtime, slug, outsider, 1, details), { code: "forbidden" });
      await assert.rejects(runtime.executor.query("UPDATE ff_organizations SET display_name = $1 WHERE id = $2", ["Denied", slug]), { code: "42501" });
      await assert.rejects(reader.executor.query("SELECT * FROM ff_campaign_copy_drafts"), { code: "42501" });
      await assert.rejects(provisioner.executor.query('SELECT private_field FROM ff_organizer_auth."user"'), { code: "42501" });

      const copy = { headline: "A reviewed headline", subhead: "A reviewed message", storySummary: "A reviewed story", revision: 0 };
      await saveCampaignCopyDraft(runtime, slug, owner, { ...copy, saveId: randomUUID() });
      await saveCampaignBrandDraft(runtime, slug, owner, { primary: "#222222", accent: "#eecc99", mark: "none", revision: 0, saveId: randomUUID() });
      const storage = databaseMediaStorage();
      const scope = { db: runtime, slug, actor: owner, slot: "hero" };
      // Synthetic 1x1 WebP; actual upload normalization is covered by retained media tests.
      const bytes = Buffer.from("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/vuUAAA=", "base64");
      const mutation = { expected: 0, saveId: randomUUID(), action: "replace", description: { alt: "Fixture hero", focalX: 50, focalY: 50 }, image: { bytes, width: 1, height: 1 } };
      await assert.rejects(mutatePrivateMedia({ ...scope, actor: outsider }, storage, mutation), { code: "forbidden" });
      assert.equal(await mutatePrivateMedia(scope, storage, mutation), 1);
      const draftMedia = await readPrivateMedia(scope);
      const assetId = draftMedia.hero.asset.id;
      assert.deepEqual(await deliverPrivateMedia(scope, storage, assetId), bytes);
      assert.equal(await deliverPrivateMedia({ ...scope, slug: two.campaignSlug, actor: outsider }, storage, assetId), null);
      await assert.rejects(reader.executor.query("SELECT bytes FROM ff_campaign_media_objects"), { code: "42501" });
      await assert.rejects(provisioner.executor.query("SELECT bytes FROM ff_organizer_dispatch.ff_campaign_media_objects"), { code: "42501" });
      await assert.rejects(storage.read(assetId), /transaction/);
      await assert.rejects(setConfigurationVisibility(runtime, slug, owner, 1, "published", { copy: 0, brand: 1 }), { code: "conflict" });
      assert.equal((await publicRead()).state, "private");
      await setConfigurationVisibility(runtime, slug, owner, 1, "published", { copy: 1, brand: 1, media: { logo: 0, hero: 1 } });
      const approved = (await publicRead()).campaign;
      assert.equal(approved.organization, one.organizationName);
      assert.equal(approved.headline, copy.headline);
      assert.equal(approved.story.summary, copy.storySummary);
      assert.equal(approved.branding.actionColor, "#222222");
      assert.equal(approved.raised, 0);
      assert.deepEqual(approved.sponsorship.tiers, []);
      const dump = path.join(config.host, "synthetic-campaign.dump");
      const pgBin = process.env.FF_TEST_PG_BIN;
      const pg = (name, args) => execFileSync(pgBin ? path.join(pgBin, name) : name, args, {
        timeout: 60000, stdio: "pipe", env: { PATH: process.env.PATH, LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH ?? "" },
      });
      const connection = ["-h", config.host, "-p", String(config.port), "-U", config.user];
      pg("pg_dump", [...connection, "-Fc", "-f", dump, config.database]);
      await admin.query("CREATE DATABASE ff_restore_fixture TEMPLATE template0");
      pg("pg_restore", [...connection, "--exit-on-error", "--single-transaction", "-d", "ff_restore_fixture", dump]);
      const restored = role => {
        const pool = new Pool({ ...config, database: "ff_restore_fixture", options: "-c search_path=ff_organizer_dispatch" + (role ? ` -c role=${role}` : "") });
        pools.push(pool);
        return new PostgresTransactionRunner(pool);
      };
      const restoredReader = restored("ff_campaign_public_reader");
      const restoredRuntime = restored("ff_org_dispatch_runtime");
      assert.deepEqual(await resolveCampaignRecord(restoredReader.executor,slug), await publicRead());
      assert.equal((await resolveCampaignRecord(restoredReader.executor,two.campaignSlug)).state,"private");
      const restoredScope = { ...scope, db: restoredRuntime };
      assert.deepEqual(await deliverPrivateMedia(restoredScope, databaseMediaStorage(), assetId), bytes);
      const approvedBytes = (await restoredReader.executor.query("SELECT approved_hero FROM ff_organizer_dispatch.ff_public_campaign_media WHERE campaign_slug=$1", [slug])).rows[0].approved_hero;
      assert.deepEqual(approvedBytes, bytes);
      await mutatePrivateMedia(restoredScope, databaseMediaStorage(), { expected: 1, saveId: randomUUID(), action: "remove" });
      assert.equal(await cleanPrivateMedia(restoredScope, databaseMediaStorage(), "hero"), 0);
      assert.equal(await deliverPrivateMedia(restoredScope, databaseMediaStorage(), assetId), null);
      assert.deepEqual((await restoredReader.executor.query("SELECT approved_hero FROM ff_organizer_dispatch.ff_public_campaign_media WHERE campaign_slug=$1", [slug])).rows[0].approved_hero, bytes);
      assert.deepEqual(await deliverPrivateMedia(scope, storage, assetId), bytes);

      assert.equal(await readPrivateConfiguration(restoredRuntime,slug,outsider),null);
      await assert.rejects(restoredReader.executor.query("SELECT * FROM ff_campaign_copy_drafts"),{code:"42501"});
      await assert.rejects(setConfigurationVisibility(restoredRuntime,slug,outsider,2,"private"),{code:"forbidden"});
      await setConfigurationVisibility(restoredRuntime,slug,owner,2,"private");
      assert.equal((await resolveCampaignRecord(restoredReader.executor,slug)).state,"private");
      assert.equal((await publicRead()).state,"published");
      console.log("Restored publication, draft isolation, role grants and withdrawal verified; source fixture unchanged.");
    } finally {
      if (previousBackend === undefined) delete process.env.FF_PRIVATE_MEDIA_BACKEND; else process.env.FF_PRIVATE_MEDIA_BACKEND = previousBackend;
      await Promise.all(pools.map(pool => pool.end()));
    }
  });
});

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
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
const { OrganizerDispatchStore, readPublishedDispatch } = load("src/server/organizer/dispatch-store.ts");
const { resolveCampaignRecord } = load("src/server/campaigns/public-resolution.ts");

test("PostgreSQL: two tenants, restricted roles, reviewed story and brand, withdrawal and suspension", async () => {
  await withDisposablePostgres(async config => {
    const pools = [];
    function connect(role) {
      const pool = new Pool({ ...config, options: "-c search_path=ff_organizer_dispatch" + (role ? ` -c role=${role}` : "") });
      pools.push(pool);
      return pool;
    }
    const admin = connect();
    try {
      await provisionAuthority(admin);
      for (const filename of [
        "organizer-provisioning-c071.sql", "organizer-configuration-audit-c071.sql",
        "organizer-campaign-copy-draft-v1.sql", "organizer-campaign-copy-audit-v2.sql",
        "organizer-campaign-brand-v1.sql", "organizer-campaign-media-v1.sql", "organizer-campaign-publication-v1.sql",
        "organizer-journal-local-v1.sql",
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
      await assert.rejects(setConfigurationVisibility(runtime, slug, owner, 1, "published", { copy: 0, brand: 1 }), { code: "conflict" });
      assert.equal((await publicRead()).state, "private");
      await setConfigurationVisibility(runtime, slug, owner, 1, "published", { copy: 1, brand: 1 });
      const approved = (await publicRead()).campaign;
      assert.equal(approved.organization, one.organizationName);
      assert.equal(approved.headline, copy.headline);
      assert.equal(approved.story.summary, copy.storySummary);
      assert.equal(approved.branding.actionColor, "#222222");
      assert.equal(approved.raised, 0);
      assert.deepEqual(approved.sponsorship.tiers, []);
      const publicationEnv = {
        NODE_ENV: "development", FF_V743_LOCAL_STUDIO: "1", FF_DEVELOPMENT_STUDIO: "1",
        FF_PERSISTENT_CAMPAIGN_LOCAL_PREVIEW: "1", BETTER_AUTH_URL: "http://127.0.0.1:3386",
        FF_LIVE_CHECKOUT_ENABLED: "0", FF_TEST_CHECKOUT_ENABLED: "0",
      };
      const previousEnv = Object.fromEntries(Object.keys(publicationEnv).map(key => [key, process.env[key]]));
      Object.assign(process.env, publicationEnv);
      try {
        const updates = new OrganizerDispatchStore(runtime);
        const synthetic = await updates.createDraft(slug, owner, {
          title: "FF V832 Synthetic Journal A", summary: "Fixture for the journal boundary.", category: "community",
        });
        await assert.rejects(updates.setLocalPublication(slug, synthetic, owner, 1, true), { code: "conflict" });
        const approvedId = await updates.createDraft(slug, owner, {
          title: "Activity update", summary: "The community program is in progress.", category: "community",
        });
        await updates.setLocalPublication(slug, approvedId, owner, 1, true);
        assert.deepEqual((await readPublishedDispatch(runtime.executor, slug, new Date(), true)).map(update => update.id), [approvedId]);
      } finally {
        for (const [key, value] of Object.entries(previousEnv)) {
          if (value === undefined) delete process.env[key];
          else process.env[key] = value;
        }
      }

      await saveCampaignCopyDraft(runtime, slug, owner, { ...copy, headline: "Unapproved edit", revision: 1, saveId: randomUUID() });
      assert.equal((await publicRead()).campaign.headline, copy.headline);
      await assert.rejects(setConfigurationVisibility(runtime, slug, outsider, 2, "private"), { code: "forbidden" });
      await setConfigurationVisibility(runtime, slug, owner, 2, "private");
      assert.equal((await publicRead()).state, "private");
      await setConfigurationVisibility(runtime, slug, owner, 3, "published", { copy: 2, brand: 1 });

      await admin.query("UPDATE ff_organizations SET status='suspended' WHERE id=$1", [slug]);
      assert.equal((await publicRead()).state, "private");
      assert.equal(await readPrivateConfiguration(runtime, slug, owner), null);
      await admin.query("UPDATE ff_organizations SET status='active' WHERE id=$1", [slug]);
      await admin.query("UPDATE ff_organization_campaigns SET status='suspended' WHERE campaign_slug=$1", [slug]);
      assert.equal((await publicRead()).state, "private");
      await admin.query("UPDATE ff_organization_campaigns SET status='active' WHERE campaign_slug=$1", [slug]);
      await new PostgresTransactionRunner(admin).transaction(async tx => {
        await tx.query("SELECT lock_campaign_authority_for_operation($1)", [slug]);
        await tx.query("DELETE FROM ff_campaign_organizer_members WHERE campaign_slug=$1 AND actor_subject=$2", [slug, owner.subject]);
      });
      await assert.rejects(setConfigurationVisibility(runtime, slug, owner, 4, "private"), { code: "forbidden" });
      assert.deepEqual((await admin.query("SELECT action, actor_subject FROM ff_campaign_configuration_audit WHERE campaign_slug=$1 ORDER BY revision", [slug])).rows,
        ["create", "publish", "withdraw", "publish"].map(action => ({ action, actor_subject: action === "create" ? operator : owner.subject })));
    } finally {
      await Promise.all(pools.map(pool => pool.end()));
    }
  });
});

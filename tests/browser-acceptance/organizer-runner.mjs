import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";
import { chromium } from "playwright";
import disposable from "../organizer/disposable-postgres.cjs";
import installSourceLoader from "../../scripts/ff-payment-loader.cjs";
import { runBrowserChecks } from "./organizer-workflows.mjs";
import { runStudioChecks } from "./studio-v72-workflow.mjs";

const { withDisposablePostgres, provisionAuthority } = disposable;
const root = fileURLToPath(new URL("../..", import.meta.url));
const next = path.join(root, "node_modules/next/dist/bin/next");
const load = installSourceLoader(root);
const { organizerSubject } = load("src/lib/organizer-identity.ts");
const { openInvitationToken } = load("src/server/organizer/invitation-seal.ts");
const legacyUi = process.argv.includes("--baseline-ui");
const port = legacyUi ? 43612 : 3372;
const origin = `http://127.0.0.1:${port}`;
const publicOrigin = "http://127.0.0.1:43613";
const slug = "connect-atx-elite";
const other = "other-tenant";
const roles = ["owner", "publisher", "editor"];
const email = role => `${role}@browser.fixture.invalid`;

function socketUrl(config, role) {
  assert.match(config.host, /^\/tmp\/ff-authority-[A-Za-z0-9]+$/);
  assert.ok(fs.statSync(path.join(config.host, `.s.PGSQL.${config.port}`)).isSocket());
  const url = new URL(`postgresql://${role}@localhost/postgres`);
  url.searchParams.set("host", config.host);
  url.searchParams.set("port", String(config.port));
  return url.href;
}

function copyApplication(directory) {
  for (const name of ["src", "public", "package.json", "tsconfig.json", "next-env.d.ts", "next.config.ts"]) {
    if (name === "next-env.d.ts" && !fs.existsSync(path.join(root, name))) continue;
    fs.cpSync(path.join(root, name), path.join(directory, name), {
      recursive: true,
      filter: source => !path.basename(source).startsWith(".env"),
    });
  }
  fs.symlinkSync(path.join(root, "node_modules"), path.join(directory, "node_modules"));
}

function applyFixtureAdapter(directory, socketUrls, inbox) {
  function edit(name, change) {
    const file = path.join(directory, "src", name);
    const source = fs.readFileSync(file, "utf8");
    const changed = change(source);
    assert.notEqual(changed, source, `Expected source contract changed: ${name}`);
    fs.writeFileSync(file, changed);
  }
  edit("server/database/development.ts", () => `
    import "server-only";
    export function developmentConnection(name: "FF_M3_AUTH_DATABASE_URL" | "FF_M3_DISPATCH_DATABASE_URL"): string {
      const urls = ${JSON.stringify(socketUrls)};
      if (!Object.hasOwn(urls, name)) throw new Error("Unknown fixture database role.");
      return urls[name];
    }
  `);
  edit("lib/organizer-auth.ts", source => {
    const start = source.indexOf("  if (process.env.NODE_ENV");
    const end = source.indexOf("\n}", start);
    const sendStart = source.indexOf("        const resend =");
    const sendEnd = source.indexOf("\n      },", sendStart);
    assert.ok(start >= 0 && end > start && sendStart > end && sendEnd > sendStart);
    return (source.slice(0, start) + '  return process.env.FF_BROWSER_FIXTURE === "1";' +
      source.slice(end, sendStart) + `
        if (!email.endsWith("@browser.fixture.invalid") || new URL(url).origin !== ${JSON.stringify(origin)}) {
          throw new Error("Fixture mail rejected.");
        }
        appendFileSync(${JSON.stringify(inbox)}, JSON.stringify({ email, url }) + "\\n", { mode: 0o600 });` +
      source.slice(sendEnd))
      .replace('import { Resend } from "resend";', 'import { appendFileSync } from "node:fs";')
      .replaceAll("http://127.0.0.1:3355", origin);
  });
  for (const name of [
    "app/api/organizer/[slug]/invitations/route.ts",
    "app/api/organizer/[slug]/invitations/[id]/revoke/route.ts",
    "app/api/organizer/[slug]/members/manage/route.ts",
    "app/api/organizer/invitations/accept/route.ts",
    "app/organizer/invitations/accept/page.tsx",
    "server/campaigns/local-journal.ts",
  ]) {
    edit(name, source => source
      .replaceAll('process.env.NODE_ENV !== "development"', 'process.env.FF_BROWSER_FIXTURE !== "1"')
      .replaceAll('process.env.NODE_ENV === "development"', 'process.env.FF_BROWSER_FIXTURE === "1"')
      .replaceAll('env.NODE_ENV === "development"', 'env.FF_BROWSER_FIXTURE === "1"')
      .replaceAll("127.0.0.1:3355", `127.0.0.1:${port}`));
  }
}

async function start(directory, targetPort, env) {
  const child = spawn(process.execPath, [next, "start", "--hostname", "127.0.0.1", "--port", String(targetPort)], {
    cwd: directory, env, stdio: ["ignore", "pipe", "pipe"],
  });
  child.stderr.on("data", data => process.stderr.write(data));
  try {
    await Promise.race([
      (async () => {
        for await (const data of child.stdout.iterator({ destroyOnReturn: false })) {
          const message = data.toString();
          if (/Ready in/.test(message)) {
            child.stdout.resume();
            return;
          }
        }
        throw new Error(`Next exited before ready, port ${targetPort}`);
      })(),
      once(child, "error").then(([error]) => { throw error; }),
      delay(15000, undefined, { ref: false }).then(() => { throw new Error("Next startup timed out"); }),
    ]);
    return child;
  } catch (error) { child.kill(); throw error; }
}

async function seed(admin, authUrl, secret) {
  await provisionAuthority(admin);
  await admin.query(fs.readFileSync(path.join(root, "db/migrations/organizer-campaign-copy-draft-v1.sql"), "utf8"));
  await admin.query('DROP TABLE ff_organizer_auth."user"; ALTER ROLE ff_org_auth_runtime LOGIN');
  const authPool = new Pool({ connectionString: authUrl, options: "-c search_path=ff_organizer_auth" });
  try {
    const { betterAuth } = await import("better-auth");
    const { magicLink } = await import("better-auth/plugins");
    const auth = betterAuth({ secret, baseURL: origin, database: authPool, plugins: [magicLink({ sendMagicLink: async () => { throw new Error("Migration only"); } })] });
    await (await auth.$context).runMigrations();
  } finally { await authPool.end(); }
  await admin.query(fs.readFileSync(path.join(root, "db/migrations/organizer-authority-privileges-v1.sql"), "utf8"));
  await admin.query(`
    INSERT INTO ff_organizations (id, slug, display_name)
      VALUES ('browser-org','browser-org','Browser Fixture'), ('other-org','other-org','Other Fixture');
    INSERT INTO ff_organization_campaigns (campaign_slug, organization_id)
      VALUES ('connect-atx-elite','browser-org'), ('other-tenant','other-org');
    SELECT lock_campaign_authority_for_operation('connect-atx-elite');
    SELECT lock_campaign_authority_for_operation('other-tenant');
    INSERT INTO ff_campaign_dispatch_updates
      (campaign_slug,id,title,summary,category,status,published_at,created_by,updated_by)
      VALUES ('connect-atx-elite','fixture-journal','Private synthetic journal','Private browser fixture','practice','published',now()-interval '1 minute','fixture','fixture'),
        ('other-tenant','other-draft','Other tenant private record','Cross-tenant fixture','practice','draft',NULL,'fixture','fixture');
  `);
  await admin.query(`INSERT INTO ff_organizer_dispatch.ff_campaign_copy_drafts
    (campaign_slug, headline, subhead, story_summary, revision)
    VALUES ('other-tenant', 'Baseline draft', 'Baseline message', 'Baseline story', 4)`);
  const migration = fs.readFileSync(path.join(root, "db/migrations/organizer-campaign-copy-audit-v2.sql"), "utf8");
  await admin.query(migration);
  const upgraded = await admin.query("SELECT headline, subhead, story_summary, revision FROM ff_organizer_dispatch.ff_campaign_copy_drafts WHERE campaign_slug = 'other-tenant'");
  assert.deepEqual(upgraded.rows, [{ headline: "Baseline draft", subhead: "Baseline message", story_summary: "Baseline story", revision: 4 }]);
  await admin.query(`INSERT INTO ff_organizer_dispatch.ff_campaign_copy_audit
    (campaign_slug, revision, actor_subject, save_id, fingerprint)
    VALUES ('other-tenant', 4, 'fixture', 'ed2694f2-56e7-4793-b17d-707296745bdb', repeat('a', 64))`);
  await admin.query(fs.readFileSync(path.join(root, "db/migrations/organizer-campaign-brand-v1.sql"), "utf8"));
  assert.equal((await admin.query("SELECT count(*)::int AS total FROM ff_organizer_dispatch.ff_campaign_brand_drafts")).rows[0].total, 0);
  assert.deepEqual((await admin.query("SELECT headline, subhead, story_summary, revision FROM ff_organizer_dispatch.ff_campaign_copy_drafts WHERE campaign_slug = 'other-tenant'")).rows, upgraded.rows);
  assert.equal((await admin.query("SELECT count(*)::int AS total FROM ff_organizer_dispatch.ff_campaign_copy_audit WHERE campaign_slug = 'other-tenant' AND revision = 4 AND actor_subject = 'fixture'")).rows[0].total, 1);
  await admin.query(`INSERT INTO ff_organizer_dispatch.ff_campaign_brand_drafts
    (campaign_slug, primary_color, accent_color, mark, revision)
    VALUES ('other-tenant', '#222222', '#eecc99', 'none', 2)`);
  await admin.query(`INSERT INTO ff_organizer_dispatch.ff_campaign_brand_audit
    (campaign_slug, revision, actor_subject, save_id, fingerprint)
    VALUES ('other-tenant', 2, 'fixture', '9fa11a54-ba41-4731-a1d3-34e8d0fb9539', repeat('b', 64))`);
  const baseline = async () => (await admin.query(`SELECT
    (SELECT jsonb_agg(to_jsonb(d) ORDER BY campaign_slug) FROM ff_organizer_dispatch.ff_campaign_copy_drafts d) AS copy,
    (SELECT jsonb_agg(to_jsonb(a) ORDER BY campaign_slug, revision) FROM ff_organizer_dispatch.ff_campaign_copy_audit a) AS copy_audit,
    (SELECT jsonb_agg(to_jsonb(d) ORDER BY campaign_slug) FROM ff_organizer_dispatch.ff_campaign_brand_drafts d) AS brand,
    (SELECT jsonb_agg(to_jsonb(a) ORDER BY campaign_slug, revision) FROM ff_organizer_dispatch.ff_campaign_brand_audit a) AS brand_audit`)).rows;
  const beforeMediaMigration = await baseline();
  await admin.query(fs.readFileSync(path.join(root, "db/migrations/organizer-campaign-media-v1.sql"), "utf8"));
  assert.deepEqual(await baseline(), beforeMediaMigration);
  const connection = await admin.connect();
  try {
    await connection.query("BEGIN");
    for (const campaign of [slug, other]) await connection.query("SELECT lock_campaign_authority_for_operation($1)", [campaign]);
    for (const role of roles) {
      const subject = organizerSubject(email(role));
      await connection.query(`INSERT INTO ff_campaign_organizer_members
        (campaign_slug,actor_subject,role,granted_by) VALUES ($1,$2,$3,$2)`, [slug, subject, role]);
    }
    await connection.query(`INSERT INTO ff_campaign_organizer_members
      (campaign_slug,actor_subject,role,granted_by) VALUES ($1,$2,'editor',$2)`, [other, organizerSubject(email("owner"))]);
    await connection.query("COMMIT");
  } catch (error) {
    await connection.query("ROLLBACK");
    throw error;
  } finally { connection.release(); }
}

async function main() {
  const launchOptions = { headless: true, executablePath: process.env.FF_BROWSER_CHROMIUM };
  const browser = await chromium.launch(launchOptions);
  await browser.close();
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "ff612-app-"));
  const clean = path.join(scratch, "clean");
  const fixture = path.join(scratch, "fixture");
  const inbox = path.join(scratch, "inbox.jsonl");
  const mediaDir = path.join(scratch, "private-media");
  const env = {
    PATH: process.env.PATH,
    NEXT_TELEMETRY_DISABLED: "1",
    NODE_ENV: "production",
    ...(process.env.NEXT_FONT_GOOGLE_MOCKED_RESPONSES && {
      NEXT_FONT_GOOGLE_MOCKED_RESPONSES: process.env.NEXT_FONT_GOOGLE_MOCKED_RESPONSES,
    }),
  };
  const secret = randomBytes(48).toString("hex");
  const sealKey = randomBytes(32).toString("hex");
  const servers = [];
  try {
    for (const target of [clean, fixture]) {
      fs.mkdirSync(target);
      copyApplication(target);
    }
    fs.mkdirSync(mediaDir, { mode: 0o700 });
    await withDisposablePostgres(async config => {
      const admin = new Pool({ ...config, options: "-c search_path=ff_organizer_dispatch" });
      try {
        const authUrl = socketUrl(config, "fixture_admin");
        await seed(admin, authUrl, secret);
        applyFixtureAdapter(fixture, {
          FF_M3_AUTH_DATABASE_URL: socketUrl(config, "ff_org_auth_runtime"),
          FF_M3_DISPATCH_DATABASE_URL: socketUrl(config, "ff_org_dispatch_runtime"),
        }, inbox);
        const fixtureEnv = { ...env, FF_PRIVATE_MEDIA_FIXTURE_DIR: mediaDir, FF_BROWSER_FIXTURE: "1", FF_DEVELOPMENT_STUDIO: "1", FF_DEV_JOURNAL_PREVIEW: "1",
          FF_DEV_INVITATION_ISSUANCE: "1", FF_DEV_INVITED_SIGNIN: "1", FF_TEST_ORGANIZER_EMAIL: email("owner"),
          FF_DEV_INVITATION_SEAL_KEY_HEX: sealKey, BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: secret };
        for (const [directory, buildEnv] of [[clean, env], [fixture, fixtureEnv]]) {
          execFileSync(process.execPath, [next, "build", "--webpack"], { cwd: directory, env: buildEnv, stdio: "inherit" });
        }
        servers.push(await start(clean, 43613, env));
        servers.push(await start(fixture, port, fixtureEnv));
        const runChecks = legacyUi ? runBrowserChecks : runStudioChecks;
        await runChecks({ origin, publicOrigin, admin, slug, other, roles, email, inbox,
          openInvitationToken, sealKey, mediaDir, launchOptions });
      } finally {
        await Promise.all(servers.map(async child => {
          if (child.exitCode !== null || child.signalCode !== null) return;
          const exited = once(child, "exit");
          child.kill();
          await exited;
        }));
        await admin.end();
      }
    });
  } finally { fs.rmSync(scratch, { recursive: true, force: true }); }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

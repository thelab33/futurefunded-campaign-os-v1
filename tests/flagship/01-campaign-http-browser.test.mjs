import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, expect } from "@playwright/test";
import { Pool } from "pg";
import sharp from "sharp";
import { test } from "node:test";
import { betterAuth } from "better-auth";
import { PostgresDialect } from "kysely";
import { magicLink } from "better-auth/plugins";
import disposable from "../organizer/disposable-postgres.cjs";
import { applyFixtureAdapter, copyApplication, socketUrl } from "../browser-acceptance/organizer-runner.mjs";
import installSourceLoader from "../../scripts/ff-payment-loader.cjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const load = installSourceLoader(root);
const { organizerSubject } = load("src/lib/organizer-identity.ts");
const { withDisposablePostgres, provisionAuthority } = disposable;

async function loopbackPort() {
  const listener = createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const port = listener.address().port;
  await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
  return port;
}

function deadline(work, milliseconds, label) {
  const signal = AbortSignal.timeout(milliseconds);
  return Promise.race([work, once(signal, "abort").then(() => { throw new Error(`${label} timed out`); })]);
}

test("HTTP and browser: independent campaign via real organizer sessions and PostgreSQL", { timeout: 240000 }, async t => {
  await withDisposablePostgres(async config => {
    await mkdir(path.join(root, ".next"), { recursive: true });
    const temporary = await mkdtemp(path.join(root, ".next/ff-01-campaign-"));
    const admin = new Pool({ ...config, options: "-c search_path=ff_organizer_dispatch" });
    const authPool = new Pool({ ...config, options: "-c search_path=ff_organizer_auth" });
    const operatorPool = new Pool({ ...config, options: "-c role=fixture_platform_operator" });
    let next;
    let browser;
    let log = "";
    try {
      const port = await loopbackPort();
      const origin = `http://127.0.0.1:${port}`;
      const inbox = path.join(temporary, "inbox.jsonl");
      const mediaDirectory = path.join(temporary, "media");
      await mkdir(mediaDirectory, { mode: 0o700 });
      const secret = randomBytes(32).toString("hex");
      const operatorSecret = randomBytes(32).toString("hex");
      const operatorEmail = "operator@browser.fixture.invalid";
      await provisionAuthority(admin);
      await admin.query('DROP TABLE ff_organizer_auth."user"; ALTER ROLE ff_org_auth_runtime LOGIN');
      const auth = betterAuth({ secret, baseURL: origin, database: authPool,
        plugins: [magicLink({ sendMagicLink: async () => { throw new Error("Schema fixture only"); } })] });
      await (await auth.$context).runMigrations();
      for (const filename of [
        "organizer-authority-privileges-v1.sql", "organizer-provisioning-c071.sql", "organizer-configuration-audit-c071.sql",
        "organizer-campaign-copy-draft-v1.sql", "organizer-campaign-copy-audit-v2.sql",
        "organizer-campaign-brand-v1.sql", "organizer-campaign-media-v1.sql", "organizer-campaign-publication-v1.sql", "organizer-journal-local-v1.sql",
        "organizer-campaign-trust-local-v1.sql", "organizer-partnership-local-v1.sql",
        "organizer-sponsor-recognition-local-v1.sql", "organizer-sponsor-logo-local-v1.sql",
      ]) await admin.query(await readFile(path.join(root, "db/migrations", filename), "utf8"));
      await admin.query(`
        ALTER ROLE ff_campaign_public_reader LOGIN;
        ALTER ROLE ff_campaign_provisioner LOGIN;
        CREATE ROLE fixture_platform_operator LOGIN;
        GRANT CREATE ON DATABASE postgres TO fixture_platform_operator;
        CREATE SCHEMA ff_platform_auth AUTHORIZATION fixture_platform_operator;
        CREATE SCHEMA ff_platform AUTHORIZATION fixture_platform_operator;
        SET ROLE fixture_platform_operator;
        CREATE TABLE ff_platform.operator_login_limits (key text PRIMARY KEY, starts_at timestamptz NOT NULL, hits integer NOT NULL);
        RESET ROLE;
      `);
      const platformAuth = betterAuth({
        secret: operatorSecret, baseURL: origin, basePath: "/api/platform/auth",
        database: { dialect: new PostgresDialect({ pool: operatorPool }), type: "postgres", schemaName: "ff_platform_auth", transaction: true },
        rateLimit: { enabled: true, storage: "database" },
        plugins: [magicLink({ sendMagicLink: async () => { throw new Error("Schema fixture only"); } })],
      });
      await (await platformAuth.$context).runMigrations();
      await admin.query("REVOKE CREATE ON DATABASE postgres FROM fixture_platform_operator");
      const authSchemas = [
        ["ff_organizer_auth", "ff_org_auth_runtime", ["user", "session", "account", "verification"]],
        ["ff_platform_auth", "fixture_platform_operator", ["user", "session", "account", "verification", "rateLimit"]],
      ];
      for (const [schema, role, tables] of authSchemas) {
        const { rows } = await admin.query(`SELECT name, has_table_privilege($1, format('%I.%I', $2::text, name), 'SELECT,INSERT,UPDATE,DELETE') AS allowed
          FROM unnest($3::text[]) AS entries(name)`, [role, schema, tables]);
        assert.deepEqual(rows, tables.map(name => ({ name, allowed: true })));
      }
      t.diagnostic("Fresh fixture auth schemas migrated and runtime grants verified");
      const owners = ["one@browser.fixture.invalid", "two@browser.fixture.invalid"];
      for (const email of owners) {
        await admin.query('INSERT INTO ff_organizer_auth."user" (id,name,email,"emailVerified","createdAt","updatedAt") VALUES ($1,$2,$2,true,now(),now())',
          [organizerSubject(email), email]);
      }
      const slugs = ["community-one", "community-two"];

      copyApplication(temporary);
      applyFixtureAdapter(temporary, {
        FF_M3_AUTH_DATABASE_URL: socketUrl(config, "ff_org_auth_runtime"),
        FF_M3_DISPATCH_DATABASE_URL: socketUrl(config, "ff_org_dispatch_runtime"),
      }, inbox, origin);
      const layoutFilename = path.join(temporary, "src/app/layout.tsx");
      const layoutSource = await readFile(layoutFilename, "utf8");
      await writeFile(layoutFilename, layoutSource
        .replace('import { Geist, Geist_Mono } from "next/font/google";', 'import localFont from "next/font/local";')
        .replace(/Geist(?:_Mono)?\(\{/g, "localFont({")
        .replaceAll('subsets: ["latin"],', 'src: "../components/home/fonts/dm-sans.woff2",'));
      const nextConfig = path.join(temporary, "next.config.ts");
      const sourceConfig = await readFile(nextConfig, "utf8");
      const modules = await realpath(path.join(root, "node_modules"));
      let bundlerRoot = temporary;
      while (!modules.startsWith(bundlerRoot + path.sep)) bundlerRoot = path.dirname(bundlerRoot);
      await writeFile(nextConfig, sourceConfig.replace("devIndicators: false,", `devIndicators: false, turbopack: { root: ${JSON.stringify(bundlerRoot)} },`));
      const operatorConfigFilename = path.join(temporary, "src/server/platform/operator-config.ts");
      const configSource = await readFile(operatorConfigFilename, "utf8");
      const configStart = configSource.indexOf("export function operatorSettings()");
      const configEnd = configSource.indexOf("export function notificationSettings");
      await writeFile(operatorConfigFilename, (
        configSource.slice(0, configStart) + `export function operatorSettings() {
          return { databaseUrl: ${JSON.stringify(socketUrl(config, "fixture_platform_operator"))},
            origin: operatorOrigin, secret: process.env.FF_FIXTURE_PLATFORM_SECRET!,
            apiKey: "", from: "local@browser.fixture.invalid", emails: [${JSON.stringify(operatorEmail)}] };
        }\n` + configSource.slice(configEnd)
      ).replace("https://getfuturefunded.com", origin));
      const operatorAuthFilename = path.join(temporary, "src/server/platform/operator-auth.ts");
      const operatorAuthSource = await readFile(operatorAuthFilename, "utf8");
      const deliveryStart = operatorAuthSource.indexOf("        const result = await new Resend");
      const deliveryEnd = operatorAuthSource.indexOf("\n      }", deliveryStart);
      assert.ok(deliveryStart > 0 && deliveryEnd > deliveryStart);
      await writeFile(operatorAuthFilename, (operatorAuthSource.slice(0, deliveryStart) + `
        if (email !== ${JSON.stringify(operatorEmail)} || new URL(url).origin !== ${JSON.stringify(origin)}) throw new Error("Invalid fixture mail");
        appendFileSync(${JSON.stringify(inbox)}, JSON.stringify({ email, url }) + "\n", { mode: 0o600 });
      `.replace(' + "\n"', ' + "\\n"') + operatorAuthSource.slice(deliveryEnd))
        .replace('import { Resend } from "resend";', 'import { appendFileSync } from "node:fs";'));
      const provisionFilename = path.join(temporary, "src/server/organizer/provisioning-database.ts");
      const provisionSource = await readFile(provisionFilename, "utf8");
      const sslCheck = 'url.searchParams.get("sslmode") !== "verify-full" || url.searchParams.has("options")';
      assert.ok(provisionSource.includes(sslCheck));
      await writeFile(provisionFilename, provisionSource.replace(sslCheck, `url.href !== ${JSON.stringify(socketUrl(config, "ff_campaign_provisioner"))}`));
      for (const filename of ["campaign-trust.ts", "publication-policy.ts"]) {
        const file = path.join(temporary, "src/server/organizer", filename);
        await writeFile(file, (await readFile(file, "utf8")).replaceAll("127.0.0.1:3386", new URL(origin).host));
      }
      next = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "dev", "--turbopack", "--hostname", "127.0.0.1", "--port", String(port)], {
        cwd: temporary, env: {
          PATH: process.env.PATH, HOME: temporary, NEXT_TELEMETRY_DISABLED: "1", RAYON_NUM_THREADS: "2",
          NODE_ENV: "development", FF_BROWSER_FIXTURE: "1", FF_DEVELOPMENT_STUDIO: "1", FF_DEV_INVITED_SIGNIN: "1",
          FF_V743_LOCAL_STUDIO: "1", FF_PERSISTENT_CAMPAIGN_LOCAL_PREVIEW: "1", FF_PRIVATE_MEDIA_FIXTURE_DIR: mediaDirectory,
          BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: secret, FF_TEST_ORGANIZER_EMAIL: owners[0],
          FF_FIXTURE_PLATFORM_SECRET: operatorSecret, FF_CAMPAIGN_PROVISIONING_DATABASE_URL: socketUrl(config, "ff_campaign_provisioner"),
          FF_CAMPAIGN_PUBLIC_DATABASE_URL: socketUrl(config, "ff_campaign_public_reader"),
          FF_LIVE_CHECKOUT_ENABLED: "0", FF_TEST_CHECKOUT_ENABLED: "0",
        }, stdio: ["ignore", "pipe", "pipe"],
      });
      for (const stream of [next.stdout, next.stderr]) stream.on("data", chunk => { log = (log + chunk).slice(-10000); });
      for (let attempt = 0; !log.includes("Ready in") && attempt < 150; attempt++) {
        assert.equal(next.exitCode, null);
        assert.equal(next.signalCode, null);
        await delay(100);
      }
      assert.match(log, /Ready in/);
      browser = await chromium.launch({ executablePath: process.env.FF_TEST_CHROMIUM, timeout: 15000, args: ["--no-sandbox"] });
      const contexts = await Promise.all(owners.map(() => browser.newContext({ reducedMotion: "reduce", serviceWorkers: "block" })));
      for (const context of contexts) {
        await context.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      }
      const [slug] = slugs;
      const workspace = `/organizer/${slug}`;
      const configuration = `/api/organizer/${slug}/configuration`;
      const publicPage = `/c/${slug}`;
      const publishedStory = "Fresh story for the neighborhood";
      const request = (context, url, method = "GET", data, source = origin) => context.request.fetch(origin + url, {
        method, data, timeout: 60000, headers: { Origin: source },
      });
      const visitor = await browser.newContext();
      visitor.setDefaultTimeout(15000);
      visitor.setDefaultNavigationTimeout(20000);
      assert.equal((await request(visitor, configuration)).status(), 403);
      assert.equal((await request(visitor, publicPage)).status(), 404);
      const operator = await browser.newContext();
      const operatorLogin = await request(operator, "/api/platform/auth/sign-in/magic-link", "POST", { email: operatorEmail, callbackURL: "/organizer" });
      assert.equal(operatorLogin.status(), 200, await operatorLogin.text());
      const operatorLink = JSON.parse((await readFile(inbox, "utf8")).trim()).url;
      assert.equal(new URL(operatorLink).origin, origin);
      const loginPage = await operator.newPage();
      loginPage.setDefaultNavigationTimeout(20000);
      await loginPage.goto(operatorLink);
      for (const [index, candidate] of slugs.entries()) {
        const payload = {
          ownerEmail: owners[index], organizationSlug: candidate, organizationName: `Community ${index + 1}`,
          campaignSlug: candidate, campaignName: `Community Fund ${index + 1}`, headline: "A new neighborhood fund",
          summary: "Help the neighborhood thrive.", goalCents: 400000,
        };
        const provision = await loginPage.evaluate(async body => {
          const response = await fetch("/api/platform/campaigns", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
          });
          return { status: response.status, body: await response.json() };
        }, payload);
        assert.equal(provision.status, 201, JSON.stringify(provision.body));
        assert.equal(provision.body.visibility, "private");
      }
      await operator.close();
      assert.equal((await request(visitor, publicPage)).status(), 404);
      for (const [index, context] of contexts.entries()) {
        const login = await request(context, "/api/auth/sign-in/magic-link", "POST", { email: owners[index], callbackURL: "/organizer" });
        assert.equal(login.status(), 200, await login.text());
        const messages = (await readFile(inbox, "utf8")).trim().split("\n").map(line => JSON.parse(line));
        const link = messages.findLast(message => message.email === owners[index]).url;
        assert.equal(new URL(link).origin, origin);
        assert.equal((await context.request.get(link)).status(), 200);
      }
      const [owner, outsider] = contexts;
      const studio = await owner.newPage();
      studio.setDefaultTimeout(15000);
      studio.setDefaultNavigationTimeout(20000);
      await studio.goto(origin + workspace);
      await expect(studio.getByRole("heading", { name: "Community 1", exact: true })).toBeVisible();
      assert.equal((await request(outsider, configuration)).status(), 403);
      const organizerOnly = await studio.evaluate(async () => {
        const response = await fetch("/api/platform/campaigns", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
        });
        return response.status;
      });
      assert.equal(organizerOnly, 403);
      assert.equal((await request(owner, configuration, "PATCH", { action: "withdraw", revision: 1 }, "https://other.invalid")).status(), 400);

      const copy = { revision: 0, saveId: crypto.randomUUID(), headline: publishedStory, subhead: "Help neighbors gather.", storySummary: "A community place to learn and grow." };
      const brand = { revision: 0, saveId: crypto.randomUUID(), primary: "#222222", accent: "#eecc99", mark: "none" };
      assert.equal((await request(owner, `/api${workspace}/identity`, "PATCH", copy)).status(), 200);
      assert.equal((await request(owner, `/api${workspace}/brand`, "PATCH", brand)).status(), 200);
      const image = await sharp({ create: { width: 100, height: 80, channels: 3, background: "#5a7f90" } }).png().toBuffer();
      const assetPath = `/api${workspace}/media/hero`;
      const upload = await owner.request.put(origin + assetPath, { data: image, headers: {
        Origin: origin, "Content-Type": "image/png", "x-media-revision": "0", "x-media-save-id": crypto.randomUUID(),
        "x-media-alt": "Synthetic%20campaign%20photo",
      } });
      assert.equal(upload.status(), 200, await upload.text());
      const publicAsset = publicPage + "/media/hero?revision=2";
      assert.equal((await request(visitor, publicAsset)).status(), 404);
      assert.equal((await request(outsider, assetPath)).status(), 403);
      await studio.getByRole("link", { name: "Brand & Media", exact: true }).click();
      await studio.getByRole("link", { name: "Review saved campaign" }).click();
      await expect(studio.getByRole("heading", { name: publishedStory, exact: true })).toBeVisible();
      await expect(studio.getByRole("img", { name: "Synthetic campaign photo" })).toBeVisible();
      await studio.getByRole("checkbox", { name: /Publish the reviewed images/ }).check();
      await studio.getByRole("button", { name: "Publish campaign", exact: true }).click();
      await expect(studio.getByRole("status")).toContainText("Campaign published.");
      const publicResponse = await request(visitor, publicPage);
      assert.equal(publicResponse.status(), 200);
      const publicHtml = await publicResponse.text();
      assert.match(publicHtml, /Fresh story for the neighborhood/);
      assert.match(publicHtml, /<meta property="og:title" content="[^"]*Community 1/);
      assert.doesNotMatch(publicHtml, /Connect ATX Elite/);
      assert.equal((await request(visitor, `/c/${slugs[1]}`)).status(), 404);
      assert.equal((await request(visitor, publicPage + "/social-image")).status(), 200);
      const imageResponse = await request(visitor, publicAsset);
      assert.equal(imageResponse.status(), 200);
      assert.equal(imageResponse.headers()["cache-control"], "no-store");
      assert.equal((await sharp(await imageResponse.body()).metadata()).format, "webp");
      assert.equal((await request(visitor, publicPage + "/gift")).status(), 404);
      assert.equal((await request(outsider, configuration, "PATCH", { action: "withdraw", revision: 2 })).status(), 403);
      assert.equal((await request(owner, `/api${workspace}/identity`, "PATCH", { ...copy, saveId: crypto.randomUUID() })).status(), 409);
      assert.equal((await request(owner, `/api${workspace}/identity`, "PATCH", { ...copy, revision: 1, headline: "Unpublished edit", saveId: crypto.randomUUID() })).status(), 200);
      assert.doesNotMatch(await (await request(visitor, publicPage)).text(), /Unpublished edit/);
      const inquiry = { business: "Fixture sponsor", email: "sponsor@fixture.invalid", tier: "custom", note: "A local fixture inquiry", consent: true };
      const inquiryUrl = `/api/campaigns/${slug}/partnership-inquiry`;
      assert.equal((await request(visitor, inquiryUrl, "POST", inquiry, "https://unrelated.invalid")).status(), 403);
      assert.equal((await request(visitor, inquiryUrl, "POST", inquiry)).status(), 200);
      assert.equal((await request(visitor, inquiryUrl, "POST", inquiry)).status(), 200);
      const partnershipWorkspace = await request(owner, `/api${workspace}/partnerships`);
      assert.equal(partnershipWorkspace.status(), 200);
      assert.equal((await partnershipWorkspace.json()).entries.length, 1);
      assert.equal((await request(outsider, `/api${workspace}/partnerships`)).status(), 403);
      assert.doesNotMatch(await (await request(visitor, publicPage)).text(), /sponsor@fixture.invalid/);
      t.diagnostic("HTTP lifecycle passed through draft isolation and tenant-scoped sponsorship intake");

      await t.test("campaign.browser: sponsorship dialog and dock at four widths", { timeout: 70000 }, async browserTest => {
        const supporter = await visitor.newPage();
        for (const width of [320, 390, 768, 1440]) {
          await supporter.setViewportSize({ width, height: 900 });
          await supporter.goto(origin + publicPage);
          await expect(supporter.getByRole("heading", { name: publishedStory, exact: true })).toBeVisible();
          assert.equal(await supporter.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `overflow at ${width}`);
          const share = supporter.getByRole("button", { name: "Inquire about a partnership" });
          await expect(share).toBeEnabled();
          const box = await share.boundingBox();
          assert.ok(box && box.height >= 44 && box.width >= 44, `inquiry control target at ${width}`);
          await share.click();
          await expect(supporter.getByRole("dialog")).toBeVisible();
          await supporter.keyboard.press("Escape");
          await expect(share).toBeFocused();
          for (const section of ["#partnerships", "footer"]) {
            await supporter.locator(section).first().scrollIntoViewIfNeeded();
            await expect(supporter.locator("[data-mobile-giving-visible]")).toHaveAttribute("data-mobile-giving-visible", "false");
          }
        }
      });
      await studio.getByRole("button", { name: "Withdraw campaign" }).click();
      await expect(studio.getByRole("status")).toContainText("Campaign withdrawn.");
      assert.equal((await request(visitor, publicPage)).status(), 404);
      assert.equal((await request(visitor, publicPage + "/social-image")).status(), 404);
      assert.equal((await request(visitor, publicAsset)).status(), 404);
      assert.equal((await request(visitor, inquiryUrl, "POST", inquiry)).status(), 403);
      t.diagnostic("HTTP withdrawal and social image revocation passed");
    } catch (error) {
      t.diagnostic(log.replaceAll(temporary, "[fixture]").replace(/token=[^&\s]+/g, "token=[redacted]"));
      if (/token=|cookie:/i.test(String(error))) throw new Error(String(error).replace(/token=[^&\s]+|cookie:[^\n]+/gi, "[redacted]"));
      throw error;
    } finally {
      if (browser) await deadline(browser.close(), 8000, "Chromium shutdown").catch(error => t.diagnostic(error.message));
      if (next && next.exitCode === null && next.signalCode === null) {
        const exited = once(next, "exit");
        next.kill();
        try { await deadline(exited, 8000, "Next shutdown"); }
        catch {
          next.kill("SIGKILL");
          await deadline(exited, 4000, "Next forced shutdown");
        }
      }
      await Promise.all([admin.end(), authPool.end(), operatorPool.end()]);
      await rm(temporary, { force: true, recursive: true });
    }
  });
});

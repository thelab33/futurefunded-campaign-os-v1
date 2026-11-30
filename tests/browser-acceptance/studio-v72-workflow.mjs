import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { expect } from "@playwright/test";
import { runMediaChecks } from "./campaign-media-workflow.mjs";

const savedDraft = "Saturday practice is confirmed";
const widths = [1440, 768, 390, 320];

export async function runStudioChecks({ origin, publicOrigin, admin, slug, other, email, inbox, mediaDir, launchOptions }) {
  const browser = await chromium.launch(launchOptions);
  const studio = `/organizer/${slug}`;
  const api = `/api/organizer/${slug}`;
  const dispatch = `${api}/dispatch`;
  const screenshots = process.env.FF_V72_SCREENSHOTS;
  if (screenshots) fs.mkdirSync(screenshots, { recursive: true });
  let nextClient = 1;

  async function context() {
    const client = await browser.newContext({
      viewport: { width: 1440, height: 960 },
      reducedMotion: "reduce",
      serviceWorkers: "block",
      extraHTTPHeaders: { "X-Forwarded-For": `192.0.2.${nextClient++}` },
    });
    client.setDefaultTimeout(10000);
    await client.route("**/*", route => {
      const url = new URL(route.request().url());
      if (![origin, publicOrigin].includes(url.origin) || /\/(?:donations|stripe)(?:\/|$)/.test(url.pathname)) {
        return route.abort("blockedbyclient");
      }
      return route.continue();
    });
    return client;
  }

  function request(client, method, route, data, source = origin) {
    return client.request.fetch(origin + route, { method, headers: { Origin: source }, ...(data && { data }) });
  }

  async function login(role) {
    const client = await context();
    const recipient = email(role);
    const response = await request(client, "POST", "/api/auth/sign-in/magic-link", { email: recipient, callbackURL: studio });
    assert.equal(response.status(), 200);
    let link;
    for (let attempt = 0; attempt < 100 && !link; attempt++) {
      if (fs.existsSync(inbox)) {
        link = fs.readFileSync(inbox, "utf8").trim().split("\n").filter(Boolean)
          .map(line => JSON.parse(line)).findLast(message => message.email === recipient)?.url;
      }
      if (!link) await delay(40);
    }
    assert.ok(link, "Expected a magic link in the local fixture inbox");
    assert.equal(new URL(link).origin, origin);
    const page = await client.newPage();
    await page.goto(link);
    await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
    const entries = await request(client, "GET", dispatch);
    assert.equal(entries.status(), 200);
    assert.match(entries.headers()["cache-control"], /private, no-store/);
    assert.equal((await entries.json()).role, role);
    return { page, client };
  }

  const button = (page, name) => page.getByRole("button", { name, exact: true });
  const heading = (page, name) => page.getByRole("heading", { name, exact: true });
  const headline = page => page.getByLabel(/^Headline/);
  const update = page => page.getByLabel(/^The update/);
  const search = page => page.getByRole("searchbox", { name: "Find an update" });
  const row = (page, title) => page.getByRole("article").filter({ has: heading(page, title) });
  const edit = (page, title) => row(page, title).getByRole("button", { name: /Review \/ edit/ });
  const capture = async (page, name) => {
    if (!screenshots) return;
    await page.evaluate(async () => { await document.fonts.ready; window.scrollTo(0, 0); });
    await page.screenshot({ path: path.join(screenshots, `${name}.png`), animations: "disabled" });
  };
  async function fits(page, width) {
    const size = await page.evaluate(() => ({ width: innerWidth, document: document.documentElement.scrollWidth }));
    assert.equal(size.width, width);
    assert.ok(size.document <= width, `Horizontal overflow at ${width}px (document ${size.document}px)`);
  }

  try {
    const anonymous = await context();
    const publicPage = await anonymous.newPage();
    assert.equal((await request(anonymous, "GET", dispatch)).status(), 403);
    const { page: owner, client: ownerClient } = await login("owner");
    const { page: publisher, client: publisherClient } = await login("publisher");
    const { page: editor, client: editorClient } = await login("editor");
    await button(editor, "Drafts & updates").click();
    await expect(button(editor, "Return to draft Private synthetic journal")).toHaveCount(0);
    assert.equal((await request(editorClient, "GET", `/api/organizer/${other}/dispatch`)).status(), 403);
    assert.equal((await request(editorClient, "GET", `${api}/members`)).status(), 403);
    assert.equal((await request(ownerClient, "POST", dispatch, {}, "https://outside.invalid")).status(), 400);
    console.log("PASS anonymous denial, real magic-link sessions, role and tenant boundaries");

    const copyApi = `${api}/identity`;
    const copyPath = `${studio}/identity`;
    const copy = {
      headline: "Fixture identity headline",
      subhead: "Fixture supporting message",
      storySummary: "Fixture story summary",
      revision: 0,
      saveId: randomUUID(),
    };
    const publicCopyPage = await anonymous.newPage();
    const readMetadata = () => publicCopyPage.locator('title, meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]').evaluateAll(nodes =>
      nodes.map(node => [node.tagName, node.getAttribute("name"), node.getAttribute("property"), node.getAttribute("content"), node.textContent]));
    await publicCopyPage.goto(origin + `/c/${slug}`);
    const acceptedMetadata = await readMetadata();
    assert.ok(acceptedMetadata.some(entry => entry[2] === "og:title"));
    const identity = await ownerClient.newPage();
    await identity.goto(origin + studio);
    await identity.getByRole("link", { name: "Campaign Identity & Story" }).click();
    await expect(identity.getByRole("heading", { name: "Campaign Identity & Story" })).toBeVisible();
    await expect(identity.getByRole("textbox", { name: "Our story" })).toBeVisible();
    const invalidHeadline = identity.getByRole("textbox", { name: "Campaign headline" });
    await invalidHeadline.fill("<invalid>");
    await button(identity, "Save private draft").click();
    await expect(identity.locator("#campaign-copy-error")).toContainText("must be plain text");
    await expect(invalidHeadline).toBeFocused();
    await expect(invalidHeadline).toHaveAttribute("aria-invalid", "true");
    for (const key of ["headline", "subhead", "storySummary"]) await identity.locator(`#${key}`).fill(copy[key]);
    await button(identity, "Save private draft").click();
    await expect(identity.getByRole("status")).toHaveText("Private draft saved · Revision 1");
    await identity.reload();
    for (const key of ["headline", "subhead", "storySummary"]) await expect(identity.locator(`#${key}`)).toHaveValue(copy[key]);
    await identity.getByRole("link", { name: "Preview saved draft" }).click();
    await expect(identity.getByText("Private preview · Not published · Saved revision 1")).toBeVisible();
    for (const key of ["headline", "subhead", "storySummary"]) await expect(identity.getByText(copy[key], { exact: true })).toBeVisible();
    await expect(identity.getByRole("link", { name: /ways to give/i })).toHaveCount(0);
    await identity.getByRole("link", { name: "View public campaign" }).click();
    await expect(identity).toHaveURL(origin + `/c/${slug}#program-story`);
    await expect(identity.getByText(copy.storySummary, { exact: true })).toHaveCount(0);
    await identity.goBack();
    await expect(identity.getByText(copy.storySummary, { exact: true })).toBeVisible();
    const previewResponse = await request(ownerClient, "GET", copyPath + "?view=preview");
    assert.match(previewResponse.headers()["cache-control"], /private.*no-store/);
    const accepted = await request(anonymous, "GET", `/c/${slug}`);
    const acceptedHtml = await accepted.text();
    assert.ok(acceptedHtml.includes("Fuel the season. Back every athlete."));
    for (const key of ["headline", "subhead", "storySummary"]) assert.ok(!acceptedHtml.includes(copy[key]));
    assert.equal((await request(anonymous, "GET", copyPath + "?view=preview")).status(), 404);
    assert.equal((await request(editorClient, "PATCH", `/api/organizer/${other}/identity`, copy)).status(), 403);
    assert.equal((await request(ownerClient, "PATCH", copyApi, { ...copy, headline: "<invalid>", revision: 1 })).status(), 422);
    assert.equal((await request(ownerClient, "PATCH", copyApi, copy)).status(), 409);
    assert.equal((await request(publisherClient, "PATCH", copyApi, { ...copy, revision: 1 })).status(), 200);
    assert.equal((await request(ownerClient, "PATCH", copyApi, { ...copy, revision: 1 })).status(), 409);
    await publicCopyPage.reload();
    assert.deepEqual(await readMetadata(), acceptedMetadata);
    await publicCopyPage.close();
    assert.equal((await request(anonymous, "GET", copyApi)).status(), 403);
    assert.equal((await request(editorClient, "GET", `/api/organizer/${other}/identity`)).status(), 403);
    assert.equal((await request(ownerClient, "PATCH", copyApi, { ...copy, revision: 2, actor: "fake" })).status(), 422);
    assert.equal((await request(ownerClient, "PATCH", copyApi, { ...copy, revision: 2 }, "https://outside.invalid")).status(), 400);
    for (const width of widths) {
      await identity.setViewportSize({ width, height: 960 });
      await identity.goto(origin + copyPath);
      await expect(identity.locator("#headline")).toHaveValue(copy.headline);
      await fits(identity, width);
      await identity.locator("#headline").press("Tab");
      await expect(identity.locator("#subhead")).toBeFocused();
      await identity.getByRole("link", { name: "Preview saved draft" }).click();
      await expect(identity.getByText(copy.storySummary, { exact: true })).toBeVisible();
      await fits(identity, width);
      await identity.getByRole("link", { name: "Back to Campaign Identity & Story" }).click();
    }
    await identity.goto(origin + copyPath);
    await identity.locator("#headline").fill("Owner pending headline");
    const newer = { ...copy, subhead: "Publisher supporting message", revision: 2, saveId: randomUUID() };
    assert.equal((await request(publisherClient, "PATCH", copyApi, newer)).status(), 200);
    await button(identity, "Save private draft").click();
    const comparison = identity.getByRole("region", { name: "Saved copy comparison" });
    await expect(comparison.getByText(newer.subhead)).toBeVisible();
    await expect(identity.locator("#headline")).toHaveValue("Owner pending headline");
    await expect(button(identity, "Save private draft")).toBeDisabled();

    const newTab = ownerClient.waitForEvent("page");
    await identity.getByRole("link", { name: "Preview saved copy in a new tab" }).click();
    const savedPreview = await newTab;
    await expect(savedPreview.getByText(newer.subhead, { exact: true })).toBeVisible();
    await savedPreview.close();
    await expect(identity.locator("#headline")).toHaveValue("Owner pending headline");
    await button(identity, "Reapply my edits").click();
    await expect(identity.locator("#subhead")).toHaveValue(newer.subhead);

    await identity.route("**" + copyApi, route => route.abort("failed"), { times: 1 });
    await button(identity, "Save private draft").click();
    await expect(identity.getByRole("alert").and(identity.locator("#campaign-copy-error"))).toContainText("The save could not be confirmed");
    await button(identity, "Retry same save").click();
    await expect(identity.getByRole("status")).toHaveText("Save confirmed · Revision 4");

    const operation = { ...newer, headline: "Concurrent retry headline", revision: 4, saveId: randomUUID() };
    const replies = await Promise.all([
      request(ownerClient, "PATCH", copyApi, operation),
      request(ownerClient, "PATCH", copyApi, operation),
    ]);
    for (const reply of replies) {
      assert.equal(reply.status(), 200);
      assert.equal((await reply.json()).revision, 5);
    }
    assert.equal((await request(ownerClient, "PATCH", copyApi, { ...operation, headline: "Different payload" })).status(), 409);

    await identity.locator("#headline").fill("Owner recovery headline");
    await button(identity, "Save private draft").click();
    await expect(comparison.getByRole("heading", { name: "Saved revision 5" })).toBeVisible();
    await button(identity, "Reapply my edits").click();
    await identity.route("**" + copyApi, async route => {
      const committed = await route.fetch();
      assert.equal(committed.status(), 200);
      await route.abort("failed");
    }, { times: 1 });
    await button(identity, "Save private draft").click();
    await expect(identity.getByRole("alert").and(identity.locator("#campaign-copy-error"))).toContainText("The save could not be confirmed");
    await button(identity, "Retry same save").click();
    await expect(identity.getByRole("status")).toHaveText("Save confirmed · Revision 6");
    const checked = await request(ownerClient, "GET", copyApi);
    assert.match(checked.headers()["cache-control"], /private.*no-store/);
    assert.deepEqual(await checked.json(), { headline: "Owner recovery headline", subhead: newer.subhead, storySummary: copy.storySummary, revision: 6 });
    await identity.locator("#headline").fill("<invalid>");
    await button(identity, "Save private draft").click();
    await expect(identity.locator("#headline")).toHaveAttribute("aria-invalid", "true");
    await expect(identity.getByRole("alert").and(identity.locator("#campaign-copy-error"))).toContainText("Campaign headline");
    identity.once("dialog", dialog => dialog.dismiss());
    await identity.getByRole("link", { name: "Back to Studio" }).click();
    await expect(identity.locator("#headline")).toHaveValue("<invalid>");
    await identity.close();
    console.log("PASS campaign copy edit, reload, private preview, public isolation, validation and revision conflicts");

    const brandPath = `${studio}/brand`;
    const brandApi = `${api}/brand`;
    const brandPage = await ownerClient.newPage();
    const readPublicBrand = async () => {
      const response = await request(anonymous, "GET", `/c/${slug}`);
      assert.equal(response.status(), 200);
      const html = await response.text();
      return { hasDraftColor: html.includes("#693414") || html.includes("#f9c583"),
        openGraph: html.match(/<meta property="og:[^>]+>/g) };
    };
    const publicBrandBefore = await readPublicBrand();
    assert.equal(publicBrandBefore.hasDraftColor, false);
    assert.ok(publicBrandBefore.openGraph?.length);
    await brandPage.goto(origin + studio);
    await brandPage.getByRole("link", { name: "Brand & Media", exact: true }).click();
    await expect(heading(brandPage, "Brand & Media")).toBeVisible();
    await expect(brandPage.locator("#primary")).toHaveValue("#b5411b");
    await expect(brandPage.locator("#accent")).toHaveValue("#f0c75e");
    await expect(brandPage.locator("#mark")).toHaveValue("campaign");
    await brandPage.locator("#primary").fill("#ffffff");
    await button(brandPage, "Save private draft").click();
    await expect(brandPage.locator("#primary")).toHaveAttribute("aria-invalid", "true");
    await brandPage.locator("#primary").fill("#693414");
    await brandPage.locator("#accent").fill("#f9c583");
    await button(brandPage, "Save private draft").click();
    await expect(brandPage.locator("form").first().getByRole("status")).toHaveText("Private draft saved · Revision 1");
    const savedBrand = { primary: "#693414", accent: "#f9c583", mark: "campaign", revision: 1 };
    const branded = await request(ownerClient, "GET", brandApi);
    assert.match(branded.headers()["cache-control"], /private.*no-store/);
    assert.deepEqual(await branded.json(), savedBrand);
    for (const width of widths) {
      await brandPage.setViewportSize({ width, height: 960 });
      await brandPage.goto(origin + brandPath);
      await expect(brandPage.locator("#primary")).toHaveValue(savedBrand.primary);
      await fits(brandPage, width);
      await brandPage.locator("#primary").press("Tab");
      await expect(brandPage.locator("#accent")).toBeFocused();
      await brandPage.getByRole("link", { name: "Preview saved draft" }).click();
      await expect(brandPage.getByText(copy.storySummary, { exact: true })).toBeVisible();
      await expect(brandPage.getByRole("img", { name: "Connect ATX Elite program logo" })).toBeVisible();
      const preview = brandPage.locator("[data-brand-preview]");
      await expect(preview).toHaveCSS("--page-action", savedBrand.primary);
      await expect(preview).toHaveCSS("--flagship-brand", savedBrand.accent);
      await expect(brandPage.getByText("Our story", { exact: true })).toHaveCSS("color", "rgb(105, 52, 20)");
      await expect(brandPage.getByRole("link", { name: /ways to give/i })).toHaveCount(0);
      await fits(brandPage, width);
      await brandPage.getByRole("link", { name: "Back to Brand & Media" }).click();
    }
    const invalidMark = { ...savedBrand, mark: "https://invalid.example/logo.svg", saveId: randomUUID() };
    assert.equal((await request(ownerClient, "PATCH", brandApi, invalidMark)).status(), 422);
    assert.equal((await request(anonymous, "GET", brandApi)).status(), 403);
    assert.equal((await request(anonymous, "GET", brandPath + "?view=preview")).status(), 404);
    assert.equal((await request(editorClient, "GET", `/api/organizer/${other}/brand`)).status(), 403);
    const updatedBrand = { ...savedBrand, mark: "none", saveId: randomUUID() };
    assert.equal((await request(editorClient, "PATCH", brandApi, updatedBrand, "https://outside.invalid")).status(), 400);
    await brandPage.locator("#accent").fill("#ffd197");
    assert.equal((await request(editorClient, "PATCH", brandApi, updatedBrand)).status(), 200);
    await button(brandPage, "Save private draft").click();
    await expect(heading(brandPage, "Saved revision 2")).toBeVisible();
    await button(brandPage, "Reapply my edits").click();
    await expect(brandPage.locator("#mark")).toHaveValue("none");
    await brandPage.route("**" + brandApi, async route => {
      assert.equal((await route.fetch()).status(), 200);
      await route.abort("failed");
    }, { times: 1 });
    await button(brandPage, "Save private draft").click();
    await expect(brandPage.locator("#campaign-copy-error")).toContainText("The save could not be confirmed");
    await button(brandPage, "Retry same save").click();
    await expect(brandPage.locator("form").first().getByRole("status")).toHaveText("Save confirmed · Revision 3");
    const receipts = await admin.query("SELECT revision FROM ff_organizer_dispatch.ff_campaign_brand_audit WHERE campaign_slug = $1 ORDER BY revision", [slug]);
    assert.deepEqual(receipts.rows.map(row => row.revision), [1, 2, 3]);
    const savedBrandPreview = await request(ownerClient, "GET", brandPath + "?view=preview");
    assert.match(savedBrandPreview.headers()["cache-control"], /private.*no-store/);
    await brandPage.getByRole("link", { name: "Preview saved draft" }).click();
    await expect(brandPage.getByRole("img", { name: "Connect ATX Elite program logo" })).toHaveCount(0);
    assert.deepEqual(await readPublicBrand(), publicBrandBefore);
    await brandPage.close();
    console.log("PASS brand defaults, contrast, persistence, combined preview, four widths, authorization, conflict, retry and audit");

    const media = await runMediaChecks({
      origin, slug, other, admin, mediaDir, ownerClient, publisherClient, editorClient, anonymous,
      widths, fits, capture, story: copy.storySummary,
    });
    await button(owner, "New update").click();
    await expect(headline(owner)).toBeFocused();
    await headline(owner).fill(savedDraft);
    await update(owner).fill("Families have a confirmed gym slot for Saturday. Coaches will share arrival details with each squad.");
    await button(owner, "Save draft").click();
    await expect(owner.getByText("Saved · v1", { exact: true })).toBeVisible();
    await button(owner, "← Back to updates").click();
    await expect(heading(owner, "Your updates")).toBeFocused();
    await expect(row(owner, savedDraft)).toBeVisible();
    await button(owner, "Overview").click();
    await expect(heading(owner, "Overview")).toBeFocused();
    await button(owner, "Open saved draft").click();
    await expect(headline(owner)).toHaveValue(savedDraft);
    await button(owner, "← Back to updates").click();

    const stored = (await (await request(ownerClient, "GET", dispatch)).json()).entries.find(entry => entry.title === savedDraft);
    assert.equal(stored.status, "draft");
    assert.equal((await request(ownerClient, "POST", `${dispatch}/${stored.id}`, { action: "publish", version: stored.version })).status(), 403);
    const publicRoute = `/c/${slug}`;
    for (const target of [publicOrigin + publicRoute, origin + publicRoute, origin + publicRoute + "?studio=journal"]) {
      const response = await publicPage.goto(target);
      assert.equal(response.status(), 200);
      assert.ok(!(await response.text()).includes(savedDraft), "Public response exposed a private draft");
      await expect(publicPage.getByText(savedDraft, { exact: true })).toHaveCount(0);
    }
    const privateJournal = await ownerClient.newPage();
    await privateJournal.goto(origin + publicRoute + "?studio=journal");
    const journal = privateJournal.locator('#season-journal, [data-season-journal="published"]');
    await expect(journal.getByRole("heading", { name: "Private synthetic journal", exact: true, includeHidden: true })).toHaveCount(1);
    await expect(privateJournal.getByText(savedDraft, { exact: true })).toHaveCount(0);
    await privateJournal.close();
    console.log("PASS private drafts are absent from public responses and the authenticated journal");

    for (const width of widths) {
      await owner.setViewportSize({ width, height: 960 });
      await owner.reload();
      await expect(heading(owner, "Overview")).toBeVisible();
      await fits(owner, width);
      await button(owner, "Browse updates").click();
      await expect(row(owner, savedDraft)).toBeVisible();
      await owner.locator("#dispatch-filter").selectOption("draft");
      await search(owner).fill("Saturday practice");
      await fits(owner, width);
      await edit(owner, savedDraft).press("Enter");
      await expect(headline(owner)).toBeFocused();
      const summary = `Families have a confirmed Saturday gym slot. Review checkpoint at ${width}px.`;
      await update(owner).fill(summary);
      await expect(owner.getByText("Unsaved changes", { exact: true })).toBeVisible();
      owner.once("dialog", dialog => dialog.dismiss());
      await button(owner, "← Back to updates").click();
      await expect(update(owner)).toHaveValue(summary);
      await fits(owner, width);
      await button(owner, "Preview draft").click();
      await expect(heading(owner, "Private draft preview")).toBeFocused();
      await expect(owner.getByText("Unsaved preview", { exact: true })).toBeVisible();
      await expect(owner.getByText(summary, { exact: true })).toBeVisible();
      await fits(owner, width);
      await button(owner, "← Back to editor").click();
      await expect(update(owner)).toHaveValue(summary);
      if (width === 390) await update(owner).press("Control+Enter");
      else await button(owner, "Save draft").click();
      await expect(owner.getByText(/^Saved · v/)).toBeVisible();
      await button(owner, "Preview draft").click();
      await expect(owner.getByText(/^Saved draft · v/)).toBeVisible();
      await button(owner, "← Back to editor").click();
      await button(owner, "← Back to updates").click();
      await expect(search(owner)).toHaveValue("Saturday practice");
      await expect(owner.locator("#dispatch-filter")).toHaveValue("draft");
      await owner.reload();
      await button(owner, "Browse updates").click();
      await expect(row(owner, savedDraft).getByText(summary)).toBeVisible();
      console.log(`PASS find, edit, unsaved guard, save, private preview, return, reload, and reflow at ${width}px`);
    }

    await edit(owner, savedDraft).click();
    await update(owner).fill("Owner's unsaved revision.");
    const before = (await (await request(publisherClient, "GET", dispatch)).json()).entries.find(entry => entry.id === stored.id);
    const competing = await request(publisherClient, "PATCH", `${dispatch}/${stored.id}`, {
      title: "Saturday practice confirmed for all squads", summary: before.summary, category: before.category, version: before.version,
    });
    assert.equal(competing.status(), 200);
    await button(owner, "Save draft").click();
    await expect(owner.getByRole("alert").filter({ hasText: "The saved update changed" })).toBeVisible();
    await expect(update(owner)).toHaveValue("Owner's unsaved revision.");
    await expect(button(owner, "Save draft")).toBeDisabled();
    await button(owner, "Refresh updates").click();
    await button(owner, "Use latest version").click();
    await expect(headline(owner)).toHaveValue("Saturday practice confirmed for all squads");
    await expect(update(owner)).toHaveValue("Owner's unsaved revision.");
    await button(owner, "Save draft").click();
    await expect(owner.getByText(/^Saved · v/)).toBeVisible();
    await button(owner, "← Back to updates").click();
    console.log("PASS stale-version recovery keeps local edits and takes unchanged fields from the latest save");

    await owner.route(`**${dispatch}`, route => route.abort("failed"), { times: 1 });
    await button(owner, "Refresh").click();
    const loadError = owner.getByRole("alert").filter({ hasText: "Previously loaded updates remain below." });
    await expect(loadError).toBeFocused();
    await button(owner, "Retry loading updates").click();
    await expect(heading(owner, "Your updates")).toBeFocused();
    await button(owner, "New update").click();
    await headline(owner).fill("Save received before network loss");
    await update(owner).fill("A fixture note used to prove the recovery path avoids a second create.");
    await owner.route(`**${dispatch}`, async route => {
      assert.equal(route.request().method(), "POST");
      assert.equal((await route.fetch({ maxRetries: 0 })).status(), 201);
      await route.abort("failed");
    }, { times: 1 });
    await button(owner, "Save draft").click();
    await expect(owner.getByRole("alert").filter({ hasText: "The result could not be confirmed" })).toBeVisible();
    await expect(button(owner, "Save draft")).toBeDisabled();
    await button(owner, "Refresh updates").click();
    await owner.getByRole("button", { name: /Open saved match/ }).click();
    await expect(owner.getByText("Saved · v1", { exact: true })).toBeVisible();
    await button(owner, "← Back to updates").click();
    await expect(heading(owner, "Save received before network loss")).toHaveCount(1);
    console.log("PASS load retry and committed save with a lost response reconcile without a duplicate");

    await owner.setViewportSize({ width: 1440, height: 960 });
    await button(owner, "Campaign operations").click();
    const remove = button(owner, `Remove access for ${email("publisher")}`);
    await expect(remove).toBeVisible();
    await remove.press("Enter");
    const dialog = owner.getByRole("dialog", { name: "Remove organizer access?" });
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await owner.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("button", { name: "Remove access" })).toBeFocused();
    await owner.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await owner.keyboard.press("Escape");
    await expect(remove).toBeFocused();

    const revokedCopy = await publisherClient.newPage();
    await revokedCopy.goto(origin + copyPath);
    await revokedCopy.locator("#headline").fill("Unsaved publisher campaign copy");
    await publisher.reload();
    await button(publisher, "Browse updates").click();
    await edit(publisher, "Saturday practice confirmed for all squads").click();
    await update(publisher).fill("Unsaved publisher text prior to revocation.");
    await remove.click();
    await dialog.getByRole("button", { name: "Remove access" }).click();
    await expect.poll(async () => (await request(publisherClient, "GET", dispatch)).status()).toBe(403);
    assert.equal((await publisherClient.request.get(origin + media)).status(), 403);
    assert.equal((await publisherClient.request.delete(origin + media.split("?")[0], {
      headers: { Origin: origin, "x-media-revision": "1", "x-media-save-id": randomUUID() },
    })).status(), 403);
    assert.equal((await request(publisherClient, "GET", brandApi)).status(), 403);
    assert.equal((await request(publisherClient, "PATCH", brandApi, { ...savedBrand, saveId: randomUUID() })).status(), 403);
    assert.equal((await request(publisherClient, "GET", copyPath + "?view=preview")).status(), 404);
    assert.equal((await request(publisherClient, "PATCH", copyApi, { ...copy, revision: 2 })).status(), 403);
    assert.equal((await request(publisherClient, "GET", copyApi)).status(), 403);
    await button(revokedCopy, "Save private draft").click();
    await expect(revokedCopy.getByRole("alert").and(revokedCopy.locator("#campaign-copy-error"))).toHaveText("Campaign access is no longer available.");
    await expect(revokedCopy.locator("#headline")).toBeDisabled();
    await expect(revokedCopy.getByRole("link", { name: /preview saved/i })).toHaveCount(0);
    await revokedCopy.close();
    await button(publisher, "Preview draft").click();
    await expect(heading(publisher, "Organizer access unavailable")).toBeFocused();
    await expect(publisher.getByText("Unsaved publisher text prior to revocation.")).toHaveCount(0);
    await expect(headline(publisher)).toHaveCount(0);
    await expect(publisher.getByRole("region", { name: "Private draft preview" })).toHaveCount(0);
    console.log("PASS people dialog focus and revoked access during an in-progress edit");

    await button(owner, "Drafts & updates").click();
    await button(owner, "Return to draft Private synthetic journal").click();
    const confirmation = owner.getByRole("group", { name: "Confirm return to draft" });
    await expect(confirmation.getByRole("button", { name: "Cancel" })).toBeFocused();
    await confirmation.getByRole("button", { name: "Confirm return to draft" }).click();
    await expect(edit(owner, "Private synthetic journal")).toBeVisible();
    console.log("PASS owner can still return a journal entry to drafts");
  } finally {
    await browser.close();
  }
}

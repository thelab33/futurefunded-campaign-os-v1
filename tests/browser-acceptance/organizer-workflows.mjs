import assert from "node:assert/strict";
import fs from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { expect } from "@playwright/test";

export async function runBrowserChecks({ origin, publicOrigin, admin, slug, other, roles, email, inbox,
  openInvitationToken, sealKey, launchOptions }) {
  const browser = await chromium.launch(launchOptions);
  const sessions = {};
  const results = [];
  const observations = [];
  const studio = `/organizer/${slug}`;
  const api = `/api/organizer/${slug}`;
  const draft = { title: "Browser draft acceptance", summary: "A synthetic practice note.", category: "practice" };
  let currentDraft;
  let nextClient = 1;

  async function context() {
    // Model distinct clients behind a trusted fixture proxy without changing Better Auth rate limits.
    const isolated = await browser.newContext({
      reducedMotion: "reduce", serviceWorkers: "block",
      extraHTTPHeaders: { "X-Forwarded-For": `192.0.2.${nextClient++}` },
    });
    isolated.setDefaultTimeout(8000);
    await isolated.route("**/*", route => {
      const url = new URL(route.request().url());
      if (![origin, publicOrigin].includes(url.origin) ||
          /\/(?:stripe|donations)(?:\/|$)/.test(url.pathname)) return route.abort("blockedbyclient");
      return route.continue();
    });
    return isolated;
  }

  const statuses = async (response, expected) => {
    if (!response) throw new Error("Expected a browser response");
    assert.equal(response.status(), expected, new URL(response.url()).pathname);
    return response;
  };

  function request(session, method, route, data, base = origin) {
    assert.ok(!/\/(?:stripe|donations)(?:\/|$)/.test(route));
    return session.request.fetch(base + route, { method, maxRedirects: 0, headers: { Origin: base }, ...(data ? { data } : {}) });
  }

  async function findLink(recipient) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const contents = fs.existsSync(inbox) ? fs.readFileSync(inbox, "utf8") : "";
      const matches = contents.trim().split("\n").filter(Boolean).map(line => JSON.parse(line)).filter(message => message.email === recipient);
      if (matches.length) {
        assert.equal(new URL(matches.at(-1).url).origin, origin);
        return matches.at(-1).url;
      }
      await delay(50);
    }
    throw new Error("Synthetic magic link was not delivered");
  }

  async function login(session, recipient, callbackURL = studio, useForm = false) {
    const page = await session.newPage();
    if (useForm) {
      await statuses(await page.goto(origin + studio), 200);
      const input = page.getByRole("textbox", { name: "Organizer email address" });
      await input.fill(recipient);
      await input.press("Tab");
      const button = page.getByRole("button", { name: /Email me a secure/ });
      await expect(button).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("status")).toContainText("Check your inbox");
    } else {
      await statuses(await request(session, "POST", "/api/auth/sign-in/magic-link", { email: recipient, callbackURL }), 200);
    }
    const link = await findLink(recipient);
    await statuses(await page.goto(link), 200);
    const response = await request(session, "GET", "/api/auth/get-session");
    const body = await response.json();
    assert.equal(body.user.email, recipient);
    assert.equal(body.user.emailVerified, true);
    return page;
  }

  const button = (page, name) => page.getByRole("button", { name, exact: true });
  async function navigateStudio(page, name) {
    const destination = button(page, name);
    await destination.waitFor();
    await expect(page.locator('[aria-labelledby="studio-overview"][aria-busy="true"]')).toHaveCount(0);
    await destination.click();
  }
  const drafts = page => navigateStudio(page, "Drafts & updates");
  const operations = page => navigateStudio(page, "Campaign operations");
  const back = page => button(page, "← Back to updates").click();

  async function section(name, work) {
    try { await work(); results.push({ name, passed: true }); console.log("PASS", name); }
    catch (error) {
      results.push({ name, passed: false });
      // Do not emit cookies, URLs containing tokens, or browser storage.
      const message = String(error.message).replace(/(?:token=|#token=)[^\s&"'<>]+/g, "token=[redacted]");
      console.error("FAIL", name, message);
    }
  }

  async function issue(recipient, role = "editor") {
    const response = await statuses(await request(sessions.owner, "POST", `${api}/invitations`, { email: recipient, role }), 202);
    const data = await response.json();
    assert.equal(Object.hasOwn(data, "token"), false);
    const { rows } = await admin.query(`SELECT token_ciphertext, token_nonce, token_tag FROM ff_invitation_delivery_outbox
      WHERE invitation_id=$1`, [data.invitationId]);
    const row = rows[0];
    return { id: data.invitationId, token: openInvitationToken({
      ciphertext: row.token_ciphertext, nonce: row.token_nonce, tag: row.token_tag,
    }, data.invitationId, Buffer.from(sealKey, "hex")) };
  }

  try {
    const anonymous = await context();
    await section("clean production denies organizer authentication; public pages match fixture build", async () => {
      await statuses(await request(anonymous, "GET", "/api/auth/ok", undefined, publicOrigin), 503);
      await statuses(await request(anonymous, "GET", `${api}/dispatch`, undefined, publicOrigin), 503);
      const page = await anonymous.newPage();
      for (const route of ["/", `/c/${slug}`]) {
        const views = [];
        for (const base of [publicOrigin, origin]) {
          await statuses(await page.goto(base + route), 200);
          await page.locator("main").first().waitFor();
          if (route === `/c/${slug}`) {
            await expect(page.getByRole("img", { name: /^QR code for / })).toBeVisible();
          }
          await page.evaluate(() => document.fonts.ready);
          views.push(await page.locator("body").innerText());
          assert.ok(!views.at(-1).includes("Private synthetic journal"));
        }
        assert.equal(views[0], views[1], route);
      }
      await page.close();
    });

    await section("anonymous denial and real Better Auth magic-link sessions for all roles", async () => {
      await statuses(await request(anonymous, "GET", `${api}/dispatch`), 403);
      await statuses(await request(anonymous, "GET", `${api}/members`), 403);
      for (const role of roles) {
        sessions[role] = await context();
        sessions[role].page = await login(sessions[role], email(role), studio, role === "owner");
        const dispatch = await statuses(await request(sessions[role], "GET", `${api}/dispatch`), 200);
        assert.equal((await dispatch.json()).role, role);
        await statuses(await request(sessions[role], "GET", `${api}/members`), role === "owner" ? 200 : 403);
        await statuses(await request(sessions[role], "GET", `${api}/invitations`), role === "owner" ? 200 : 403);
      }
    });

    await section("draft UI, optimistic concurrency, public denial and authenticated private journal", async () => {
      const page = sessions.editor.page;
      await drafts(page);
      await button(page, "New update").click();
      await page.getByLabel(/^Headline/).fill(draft.title);
      await page.getByLabel(/^The update/).fill(draft.summary);
      await page.getByRole("button", { name: "Save draft" }).click();
      await expect(page.getByText("Saved · v1", { exact: true })).toBeVisible();
      await back(page);
      await expect(page.getByRole("heading", { name: draft.title })).toBeVisible();
      const entry = page.locator("article").filter({ has: page.getByRole("heading", { name: draft.title }) });
      await entry.getByRole("button", { name: /Review \/ edit/ }).click();
      await expect(page.getByLabel(/^Headline/)).toBeFocused();
      await page.getByLabel(/^The update/).fill("Edited synthetic practice note.");
      await page.getByRole("button", { name: "Save draft" }).click();
      await expect(page.getByText("Saved · v2", { exact: true })).toBeVisible();
      await back(page);
      await expect(entry.getByText("Edited synthetic practice note.")).toBeVisible();
      const dispatch = await request(sessions.editor, "GET", `${api}/dispatch`);
      currentDraft = (await dispatch.json()).entries.find(item => item.title === draft.title);
      assert.equal(currentDraft.version, 2);
      await statuses(await request(sessions.editor, "PATCH", `${api}/dispatch/${currentDraft.id}`, { ...draft, version: 1 }), 409);
      for (const role of roles) {
        await statuses(await request(sessions[role], "POST", `${api}/dispatch/${currentDraft.id}`, { action: "publish", version: 2 }), 403);
      }
      const ownerPage = sessions.owner.page;
      await ownerPage.reload();
      await expect(ownerPage.getByText("Public publishing is disabled.", { exact: false }).first()).toBeVisible();
      await expect(ownerPage.getByRole("button", { name: /publish|staging/i })).toHaveCount(0);
      await drafts(ownerPage);
      const ownerDraft = ownerPage.getByRole("article").filter({ has: ownerPage.getByRole("heading", { name: draft.title }) });
      await ownerDraft.getByRole("button", { name: /Review \/ edit/ }).click();
      const draftPreview = ownerPage.getByRole("button", { name: "Preview draft" });
      await draftPreview.focus();
      await ownerPage.keyboard.press("Enter");
      await expect(ownerPage.getByRole("region", { name: "Private draft preview" })).toBeVisible();
      await expect(ownerPage.getByRole("heading", { name: "Private draft preview" })).toBeFocused();
      await expect(ownerPage.getByRole("region", { name: "Private draft preview" })).toContainText(draft.title);
      await button(ownerPage, "← Back to editor").click();
      await expect(ownerPage.getByLabel(/^Headline/)).toHaveValue(draft.title);
      await back(ownerPage);
      const returnControl = ownerPage.getByRole("button", { name: "Return to draft Private synthetic journal" });
      await returnControl.click();
      const confirmation = ownerPage.getByRole("group", { name: "Confirm return to draft" });
      await expect(confirmation.getByRole("button", { name: "Cancel" })).toBeFocused();
      await ownerPage.keyboard.press("Escape");
      await expect(confirmation).toHaveCount(0);
      await expect(ownerPage.getByRole("heading", { name: "Your updates" })).toBeFocused();
      for (const session of [sessions.editor, anonymous]) {
        const journal = await session.newPage();
        await statuses(await journal.goto(`${origin}/c/${slug}?studio=journal`), 200);
        const widget = journal.locator("#season-journal");
        const privateEntry = widget.getByRole("heading", { name: "Private synthetic journal", includeHidden: true });
        if (session === anonymous) await expect(privateEntry).toHaveCount(0);
        else {
          await widget.locator(":scope > summary").click();
          await expect(widget.getByRole("heading", { name: "Private synthetic journal" })).toBeVisible();
        }
        await expect(journal.getByText(draft.title, { exact: true })).toHaveCount(0);
        await journal.close();
      }
    });

    await section("owner permission UI, keyboard focus, last owner and active-session demotion/removal", async () => {
      const page = sessions.owner.page;
      await page.reload();
      await operations(page);
      const publisherPage = sessions.publisher.page;
      await publisherPage.reload();
      await drafts(publisherPage);
      await expect(publisherPage.getByRole("heading", { name: draft.title })).toBeVisible();
      const address = email("publisher");
      const remove = page.getByRole("button", { name: `Remove access for ${address}` });
      await remove.focus();
      await page.keyboard.press("Enter");
      const group = page.getByRole("dialog", { name: /organizer (access|role)/ });
      await expect(group).toBeVisible();
      await expect(group.getByRole("button", { name: "Cancel" })).toBeFocused();
      await expect(group.getByText(address, { exact: true })).toBeVisible();
      await page.keyboard.press("Shift+Tab");
      await expect(group.getByRole("button", { name: "Remove access", exact: true })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(group.getByRole("button", { name: "Cancel" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(group).toHaveCount(0);
      await expect(remove).toBeFocused();
      await statuses(await request(sessions.owner, "POST", `${api}/members/manage`, { action: "remove", email: email("owner") }), 409);
      await page.getByRole("combobox", { name: `Role for ${address}`, exact: true }).selectOption("editor");
      await page.getByRole("button", { name: `Change role for ${address}` }).click();
      await group.getByRole("button", { name: "Change role", exact: true }).click();
      await expect(group).toHaveCount(0);
      await expect.poll(async () => (await (await request(sessions.publisher, "GET", `${api}/dispatch`)).json()).role).toBe("editor");
      await publisherPage.getByRole("button", { name: "Refresh", exact: true }).click();
      const roleNotice = publisherPage.getByRole("heading", { name: "Organizer permissions changed" });
      await expect(roleNotice).toBeFocused();
      await expect(publisherPage.getByText(draft.title, { exact: true })).toHaveCount(0);
      await publisherPage.getByRole("link", { name: "Reload Organizer Studio" }).click();
      await drafts(publisherPage);
      await expect(publisherPage.getByRole("heading", { name: draft.title })).toBeVisible();
      await publisherPage.getByRole("article").filter({ has: publisherPage.getByRole("heading", { name: draft.title }) })
        .getByRole("button", { name: /Review \/ edit/ }).click();
      await publisherPage.getByLabel(/^Headline/).fill("Unsaved private browser text");
      await remove.click();
      await group.getByRole("button", { name: "Remove access", exact: true }).click();
      await expect.poll(async () => (await request(sessions.publisher, "GET", `${api}/dispatch`)).status()).toBe(403);
      assert.equal((await (await request(sessions.publisher, "GET", "/api/auth/get-session")).json()).user.email, address);
      await button(publisherPage, "Preview draft").click();
      const accessNotice = publisherPage.getByRole("alert").filter({ hasText: "Organizer access unavailable" });
      await expect(accessNotice).toBeVisible();
      await expect(accessNotice.getByRole("heading")).toBeFocused();
      await expect(publisherPage.getByText(draft.title, { exact: true })).toHaveCount(0);
      await expect(publisherPage.getByLabel(/^Headline/)).toHaveCount(0);
      await expect(publisherPage.getByRole("button", { name: "Save draft" })).toHaveCount(0);
      const privateStored = await publisherPage.evaluate(() => [localStorage, sessionStorage]
        .map(store => JSON.stringify({ ...store })).join("\n"));
      assert.doesNotMatch(privateStored, /Browser draft acceptance|Unsaved private browser text/);
      await publisherPage.reload();
      await expect(publisherPage.getByRole("textbox", { name: "Organizer email address" })).toBeVisible();
      await page.getByLabel("Existing verified account email").fill(address);
      await page.getByRole("button", { name: "Add verified organizer" }).click();
      await expect.poll(async () => (await request(sessions.publisher, "GET", `${api}/dispatch`)).status()).toBe(200);
    });

    await section("invitation issuance, verified recipient acceptance, repeated redemption, revocation and expiry", async () => {
      const recipient = email("invited");
      const invited = await context();
      const invitePage = await invited.newPage();
      const issued = await issue(recipient);
      const accept = "/organizer/invitations/accept";
      const acceptApi = "/api/organizer/invitations/accept";
      const fragment = invite => `#token=${invite.token}`;
      await statuses(await invitePage.goto(origin + accept + fragment(issued)), 200);
      await invitePage.getByRole("button", { name: "Verify and accept invitation" }).click();
      await expect(invitePage.getByRole("heading", { name: "Verify your email" })).toBeVisible();
      await invitePage.getByLabel("Invited email address").fill(recipient);
      await invitePage.getByRole("button", { name: "Send secure sign-in link" }).click();
      const link = await findLink(recipient);
      await statuses(await invitePage.goto(link), 200);
      const acceptButton = invitePage.getByRole("button", { name: /Verify and accept|signed in.*accept invitation/i });
      await acceptButton.click();
      await expect(invitePage.getByRole("heading", { name: "Organizer access confirmed" })).toBeVisible();
      await statuses(await request(invited, "POST", acceptApi, { token: issued.token }), 400);
      await statuses(await request(invited, "GET", `${api}/dispatch`), 200);
      for (const scenario of ["revoked", "expired"]) {
        const target = email(scenario);
        const testSession = await context();
        const invite = await issue(target);
        await login(testSession, target);
        if (scenario === "revoked") {
          await statuses(await request(sessions.owner, "POST", `${api}/invitations/${invite.id}/revoke`, {}), 200);
        } else {
          await admin.query(`UPDATE ff_organizer_invitations
            SET created_at=now()-interval '2 days', expires_at=now()-interval '1 day' WHERE id=$1`, [invite.id]);
        }
        await statuses(await request(testSession, "POST", acceptApi, { token: invite.token }), 400);
        await statuses(await request(testSession, "GET", `${api}/dispatch`), 403);
        await testSession.close();
      }
      await invited.close();
    });

    await section("suspension clears open owner data and reactivation requires a fresh invitation", async () => {
      for (const [table, column, value] of [
        ["ff_organizations", "id", "browser-org"],
        ["ff_organization_campaigns", "campaign_slug", slug],
      ]) {
        const recipient = email(table);
        const waiting = await context();
        const pending = await issue(recipient);
        await login(waiting, recipient);
        const redeem = invitation => request(waiting, "POST", "/api/organizer/invitations/accept", { token: invitation.token });
        const ownerPage = await sessions.owner.newPage();
        await ownerPage.goto(origin + studio);
        await drafts(ownerPage);
        await expect(ownerPage.getByRole("heading", { name: draft.title })).toBeVisible();
        await operations(ownerPage);
        const member = ownerPage.getByRole("button", { name: `Remove access for ${email("editor")}` });
        await expect(member).toBeVisible();
        await admin.query(`UPDATE ${table} SET status='suspended' WHERE ${column}=$1`, [value]);
        try {
          for (const route of [`${api}/dispatch`, `${api}/members`, `${api}/invitations`]) {
            const response = await statuses(await request(sessions.owner, "GET", route), 403);
            assert.match(response.headers()["cache-control"], /no-store/);
          }
          await drafts(ownerPage);
          await button(ownerPage, "Refresh").click();
          await expect(ownerPage.getByRole("heading", { name: "Organizer access unavailable" })).toBeFocused();
          await expect(ownerPage.getByText(draft.title, { exact: true })).toHaveCount(0);
          await expect(member).toHaveCount(0);
          await statuses(await request(sessions.owner, "POST", `${api}/invitations`, { email: email("blocked"), role: "owner" }), 403);
          await statuses(await request(sessions.owner, "POST", `${api}/invitations/${pending.id}/revoke`, {}), 403);
          await statuses(await redeem(pending), 400);
          const page = await sessions.owner.newPage();
          await page.goto(`${origin}/c/${slug}?studio=journal`);
          await expect(page.getByText("Private synthetic journal", { exact: true })).toHaveCount(0);
          await page.close();
        } finally { await admin.query(`UPDATE ${table} SET status='active' WHERE ${column}=$1`, [value]); }
        await ownerPage.close();
        await statuses(await request(sessions.owner, "GET", `${api}/dispatch`), 200);
        await statuses(await redeem(pending), 400);
        const replacement = await issue(recipient);
        await statuses(await redeem(replacement), 200);
        await waiting.close();
      }
    });

    await section("cross-tenant route and resource IDs are denied", async () => {
      const otherApi = `/api/organizer/${other}`;
      await statuses(await request(sessions.editor, "GET", `${otherApi}/dispatch`), 403);
      await statuses(await request(sessions.editor, "GET", `${otherApi}/members`), 403);
      await statuses(await request(sessions.owner, "GET", `${otherApi}/dispatch`), 200);
      await statuses(await request(sessions.owner, "PATCH", `${api}/dispatch/other-draft`, { ...draft, version: 1 }), 409);
      await statuses(await request(sessions.owner, "PATCH", `${otherApi}/dispatch/${currentDraft.id}`, { ...draft, version: 2 }), 409);
    });

    await section("interrupted dispatch request, refresh, expired database session and stale tab", async () => {
      const page = sessions.editor.page;
      await page.route(`**${api}/dispatch`, route => route.abort("failed"), { times: 1 });
      await page.getByRole("button", { name: "Refresh", exact: true }).click();
      await expect(page.getByRole("alert").filter({ hasText: "Previously loaded updates remain below." })).toBeVisible();
      await page.getByRole("button", { name: "Retry loading updates" }).click();
      await expect(page.getByRole("heading", { name: draft.title })).toBeVisible();
      const lostTitle = "Draft saved before response loss";
      await button(page, "New update").click();
      await page.getByLabel(/^Headline/).fill(lostTitle);
      await page.getByLabel(/^The update/).fill(draft.summary);
      await page.route(`**${api}/dispatch`, async route => {
        const response = await route.fetch({ maxRedirects: 0 });
        assert.equal(response.status(), 201);
        await route.abort("failed");
      }, { times: 1 });
      await page.getByRole("button", { name: "Save draft" }).click();
      await expect(page.getByRole("alert").filter({ hasText: "The result could not be confirmed" })).toBeVisible();
      await expect(page.getByLabel(/^Headline/)).toHaveValue(lostTitle);
      await expect(page.getByRole("button", { name: "Save draft" })).toBeDisabled();
      await page.getByRole("button", { name: "Refresh updates", exact: true }).click();
      await page.getByRole("button", { name: /Open saved match/ }).click();
      await expect(page.getByText("Saved · v1", { exact: true })).toBeVisible();
      await back(page);
      await expect(page.getByRole("heading", { name: lostTitle })).toHaveCount(1);
      await admin.query(`UPDATE ff_organizer_auth.session SET "expiresAt"=now()-interval '1 minute'
        WHERE "userId"=(SELECT id FROM ff_organizer_auth."user" WHERE email=$1)`, [email("editor")]);
      await statuses(await request(sessions.editor, "POST", `${api}/dispatch`, draft), 403);
      assert.equal(await (await request(sessions.editor, "GET", "/api/auth/get-session")).json(), null);
      await page.reload();
      await expect(page.getByRole("textbox", { name: "Organizer email address" })).toBeVisible();
    });

    await section("real Better Auth rate limit applies within one synthetic client", async () => {
      const limited = await context();
      try {
        for (let attempt = 1; attempt <= 6; attempt++) {
          await statuses(await request(limited, "POST", "/api/auth/sign-in/magic-link", {
            email: email("owner"), callbackURL: studio,
          }), attempt === 6 ? 429 : 200);
        }
      } finally { await limited.close(); }
    });

    for (const width of [320, 390, 768, 1440]) {
      await section(`trust interactions at ${width}px`, async () => {
        const owner = await sessions.owner.newPage();
        const publicPage = await anonymous.newPage();
        const attempts = [];
        publicPage.on("request", req => {
          const url = new URL(req.url());
          if (url.pathname.startsWith("/api/donations") || url.pathname === "/api/platform/inquiries" ||
            url.hostname.endsWith(".stripe.com")) attempts.push(url.pathname);
        });
        async function capture(page, name) {
          const fitting = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
          assert.equal(fitting, true, `${name} overflows at ${width}px`);
          if (process.env.FF_BROWSER_SCREENSHOTS) {
            await page.evaluate(() => document.fonts.ready);
            await page.screenshot({ path: `${process.env.FF_BROWSER_SCREENSHOTS}/${name}-${width}.png`, animations: "disabled" });
          }
        }
        try {
          for (const page of [owner, publicPage]) await page.setViewportSize({ width, height: 900 });
          await publicPage.goto(origin);
          const inquiry = publicPage.getByRole("button", { name: /Talk to us about your campaign/ });
          await inquiry.press("Enter");
          const walkthrough = publicPage.getByRole("dialog");
          await expect(walkthrough.getByText(/Online inquiries are temporarily unavailable/)).toBeVisible();
          await expect(walkthrough.locator("form,input,textarea,select")).toHaveCount(0);
          await capture(publicPage, "walkthrough");
          await expect(walkthrough.getByRole("link", { name: "View contact information" })).toHaveAttribute("href", "/contact");
          await publicPage.keyboard.press("Escape");
          await expect(walkthrough).toHaveCount(0);
          await expect(inquiry).toBeFocused();

          await publicPage.goto(`${origin}/c/${slug}`);
          const rail = publicPage.locator("#giving");
          const status = rail.getByText("Preview only — no payment will be taken.", { exact: true });
          await expect(status).toBeVisible();
          const amount = rail.getByRole("group", { name: "Choose an amount" });
          await expect(amount).toHaveAttribute("aria-describedby", /\bcheckout-availability\b/);
          assert.ok((await status.boundingBox()).y < (await amount.boundingBox()).y);
          await status.scrollIntoViewIfNeeded();
          await capture(publicPage, "giving-rail");
          const header = publicPage.locator("header").getByRole("button", { name: "Review $150 gift", exact: true }).filter({ visible: true }).first();
          await header.click();
          const review = publicPage.getByRole("dialog", { name: /Review \$[\d,]+ gift/ });
          await expect(review.getByText("Preview only — no payment will be taken.", { exact: true })).toBeVisible();
          await expect(review.locator('input[name^="donor"],button[type="submit"]')).toHaveCount(0);
          await capture(publicPage, "gift-review");
          await publicPage.keyboard.press("Escape");
          await expect(header).toBeFocused();
          await rail.locator("#campaign-custom-amount").fill("155");
          const railPreview = rail.getByRole("button", { name: "Review $155 gift", exact: true });
          await railPreview.click();
          await expect(review.getByRole("heading", { name: "Review $155 gift" })).toBeVisible();
          await publicPage.keyboard.press("Escape");
          await expect(railPreview).toBeFocused();

          await publicPage.reload();
          await expect(header).toBeEnabled();
          await publicPage.locator("#partnerships").evaluate(element => {
            element.scrollIntoView({ block: "start", behavior: "instant" });
          });
          const dock = publicPage.getByRole("complementary", { name: "Your season gift" });
          if (width < 980) {
            await expect(dock.getByText("Preview · No payment", { exact: true })).toBeVisible()
              .catch(async error => {
                console.error("Giving dock layout", await publicPage.evaluate(() => {
                  const root = document.querySelector("[data-mobile-giving-visible]");
                  const dock = document.querySelector('[aria-label="Your season gift"]');
                  const giving = document.querySelector("#giving")?.getBoundingClientRect();
                  return {
                    scrollY, innerHeight, giving: giving?.toJSON(),
                    state: root?.getAttribute("data-mobile-giving-visible"),
                    dock: dock && { display: getComputedStyle(dock).display, visibility: getComputedStyle(dock).visibility },
                    focus: document.activeElement?.tagName,
                  };
                }));
                throw error;
              });
            await capture(publicPage, "mobile-dock");
            await dock.getByRole("button", { name: "Review $150 gift", exact: true }).click();
            await expect(review).toBeVisible();
            await publicPage.keyboard.press("Escape");
          } else await expect(dock).not.toBeVisible();
          assert.deepEqual(attempts, []);

          await owner.goto(origin + "/organizer");
          await expect(owner.getByRole("link", { name: "Open workspace" })).toHaveCount(1);
          const unprovisioned = owner.getByRole("listitem").filter({ hasText: "other-tenant" });
          await expect(unprovisioned).toContainText("Workspace not set up");
          await expect(unprovisioned.getByRole("link")).toHaveCount(0);
          await capture(owner, "gateway");
          await owner.getByRole("link", { name: "Open workspace" }).click();
          await operations(owner);
          const remove = owner.getByRole("button", { name: `Remove access for ${email("owner")}` });
          await remove.press("Enter");
          const confirmation = owner.getByRole("dialog", { name: "Remove organizer access?" });
          await expect(confirmation.getByRole("button", { name: "Cancel" })).toBeFocused();
          await expect(confirmation.getByText(email("owner"), { exact: true })).toBeVisible();
          await capture(owner, "remove-confirmation");
          await owner.keyboard.press("Escape");
          await expect(remove).toBeFocused();

          await drafts(owner);
          await owner.route(`**${api}/dispatch`, route => route.abort("failed"), { times: 1 });
          const collection = owner.getByRole("region", { name: "Your updates" });
          await collection.getByRole("button", { name: "Refresh", exact: true }).click();
          const error = collection.getByRole("alert");
          await expect(error).toContainText("Previously loaded updates remain below.");
          await expect(collection.getByRole("heading", { name: draft.title })).toBeVisible();
          await expect(error).toBeFocused();
          await expect(error).toBeInViewport();
          await capture(owner, "updates-retry");
          await collection.getByRole("button", { name: "Retry loading updates" }).click();
          await expect(error).toHaveCount(0);
          for (const route of [`${api}/dispatch`, `${api}/members`, `${api}/invitations`]) {
            const response = await statuses(await request(sessions.owner, "GET", route), 200);
            assert.match(response.headers()["cache-control"], /no-store/);
          }
        } finally {
          await owner.close();
          await publicPage.close();
        }
      });
    }

    observations.push("Payment and external browser requests were intercepted before network dispatch.");

    for (const observation of observations) console.log("OBSERVATION", observation);
    const passed = results.filter(result => result.passed).length;
    console.log(`BROWSER RESULT ${passed}/${results.length}`);
    assert.equal(passed, results.length, "One or more browser acceptance sections failed");
  } finally { await browser.close(); }
}

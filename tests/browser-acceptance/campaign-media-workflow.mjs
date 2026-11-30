import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { expect } from "@playwright/test";

const assetTable = "ff_organizer_dispatch.ff_campaign_media_assets";
const auditTable = "ff_organizer_dispatch.ff_campaign_media_audit";

export async function runMediaChecks({
  origin, slug, other, admin, mediaDir, ownerClient, publisherClient, editorClient, anonymous,
  widths, fits, capture, story,
}) {
  const media = `/api/organizer/${slug}/media`;
  const brand = `/organizer/${slug}/brand`;
  const request = (client, route, options) => client.request.fetch(origin + route, options);
  const publicPath = `/c/${slug}`;
  const headers = (revision, alt = "Private fixture image") => ({
    Origin: origin, "x-media-revision": String(revision), "x-media-save-id": randomUUID(),
    "x-media-alt": encodeURIComponent(alt), "x-media-focal-x": "25", "x-media-focal-y": "65",
  });
  const read = async slot => {
    const response = await request(ownerClient, `${media}/${slot}`);
    assert.equal(response.status(), 200);
    assert.match(response.headers()["cache-control"], /private.*no-store/);
    return (await response.json())[slot];
  };
  const picture = await sharp({ create: { width: 96, height: 64, channels: 3, background: "#a24325" } })
    .withMetadata({ orientation: 1 }).jpeg().toBuffer();
  const replacement = await sharp({ create: { width: 80, height: 70, channels: 3, background: "#364235" } }).png().toBuffer();
  const snapshot = async () => {
    const publicPage = await request(anonymous, publicPath);
    assert.equal(publicPage.status(), 200);
    const html = await publicPage.text();
    assert.ok(html.includes("Fuel the season. Back every athlete."));
    assert.ok(html.includes("/media/connect-atx-elite/7th-black.webp"));
    assert.ok(!html.includes("Private fixture image") && !html.includes(media));
    const social = await request(anonymous, publicPath + "/social-image");
    assert.equal(social.status(), 200);
    assert.match(social.headers()["content-type"], /^image\/png/);
    return {
      metadata: html.match(/<title>[^<]+<\/title>|<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g),
      social: createHash("sha256").update(await social.body()).digest("hex"),
    };
  };
  const publicBefore = await snapshot();
  assert.ok(publicBefore.metadata?.some(tag => tag.includes("og:title")));
  const put = (data, revision = 0) => request(ownerClient, media + "/hero", { method: "PUT", data, headers: headers(revision) });

  assert.equal((await put(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"))).status(), 415);
  assert.equal((await put(picture.subarray(0, 12))).status(), 422);
  assert.equal((await put(Buffer.alloc(5 * 1024 * 1024 + 1))).status(), 413);
  const oversizedPixels = await sharp({ create: { width: 4100, height: 4000, channels: 3, background: "#ffffff" } }).png().toBuffer();
  assert.equal((await put(oversizedPixels)).status(), 422);
  assert.equal((await request(ownerClient, media + "/gallery", { method: "PUT", data: picture, headers: headers(0) })).status(), 404);
  assert.equal((await request(ownerClient, media + "/hero", { method: "PUT", data: picture,
    headers: { ...headers(0), Origin: "https://outside.invalid" } })).status(), 400);
  assert.equal((await request(editorClient, `/api/organizer/${other}/media/hero`, {
    method: "PUT", data: picture, headers: headers(0),
  })).status(), 403);

  const page = await ownerClient.newPage();
  await page.goto(origin + brand);
  const hero = page.getByRole("form", { name: "Campaign hero photograph" });
  await hero.getByLabel("Choose image").setInputFiles({ name: "hero.jpg", mimeType: "image/jpeg", buffer: picture });
  await hero.getByLabel("Image description").fill("Private fixture image of the team");
  await hero.getByLabel("Horizontal focus (%)").fill("25");
  await hero.getByLabel("Vertical focus (%)").fill("65");
  await page.route("**" + media + "/hero", async route => {
    assert.equal((await route.fetch()).status(), 200);
    await route.abort("failed");
  }, { times: 1 });
  await hero.getByRole("button", { name: "Upload private image" }).click();
  await expect(hero.getByRole("alert")).toContainText("Retry the same request");
  await hero.getByRole("button", { name: "Retry same image request" }).click();
  await expect(hero.getByRole("status").and(hero.getByText("Saved revision 1.", { exact: true }))).toHaveText("Saved revision 1.");

  const heroAsset = (await read("hero")).asset;
  const imageUrl = `${media}/hero?asset=${heroAsset.id}`;
  const authorizedImage = await request(publisherClient, imageUrl);
  assert.equal(authorizedImage.status(), 200);
  assert.equal(authorizedImage.headers()["content-type"], "image/webp");
  assert.match(authorizedImage.headers()["cache-control"], /private.*no-store/);
  const bytes = await authorizedImage.body();
  const actual = await sharp(bytes).metadata();
  assert.equal(actual.format, "webp");
  assert.equal(actual.exif, undefined);
  assert.equal(actual.width, 96);
  assert.equal((await request(anonymous, imageUrl)).status(), 403);
  assert.equal((await request(ownerClient, imageUrl.replace(slug, other))).status(), 404);
  assert.equal((await request(ownerClient, imageUrl.replace("/hero?", "/logo?"))).status(), 404);
  assert.equal((await request(ownerClient, media + "/hero?asset=..%2Fprivate")).status(), 404);

  assert.equal((await request(ownerClient, media + "/logo", {
    method: "PUT", data: replacement, headers: headers(0, "Private fixture image of the logo"),
  })).status(), 200);
  const logoAsset = (await read("logo")).asset;
  const logoUrl = `${media}/logo?asset=${logoAsset.id}`;
  await page.goto(origin + brand + "?view=preview");
  await expect(page.getByRole("img", { name: "Private fixture image of the logo" })).toHaveCount(0);
  assert.equal((await request(ownerClient, `/api/organizer/${slug}/brand`, {
    method: "PATCH",
    headers: { Origin: origin },
    data: { primary: "#693414", accent: "#ffd197", mark: "campaign", revision: 3, saveId: randomUUID() },
  })).status(), 200);
  for (const width of widths) {
    await page.setViewportSize({ width, height: 960 });
    await page.goto(origin + brand);
    await expect(hero.getByRole("img", { name: heroAsset.alt })).toBeVisible();
    await hero.getByLabel("Replacement image").focus();
    await page.keyboard.press("Tab");
    await expect(hero.getByLabel("Image description")).toBeFocused();
    await fits(page, width);
    if (width === 1440 || width === 390) await capture(page, `media-editor-${width}`);
    const preview = await page.goto(origin + brand + "?view=preview");
    assert.match(preview.headers()["cache-control"], /private.*no-store/);
    await expect(page.getByText(story, { exact: true })).toBeVisible();
    await expect(page.getByRole("img", { name: "Private fixture image of the logo" })).toHaveJSProperty("naturalWidth", 80);
    const photo = page.getByRole("img", { name: heroAsset.alt, exact: true });
    const source = new URL(await photo.getAttribute("src"), origin);
    assert.equal(source.pathname, media + "/hero");
    assert.equal(source.searchParams.get("asset"), heroAsset.id);
    await expect(photo).toHaveJSProperty("naturalWidth", 96);
    await expect(photo).toHaveCSS("--hero-position", "25% 65%");
    await expect(page.locator("[data-brand-preview]")).toHaveCSS("--page-action", "#693414");
    await expect(page.getByRole("link", { name: /ways to give/i })).toHaveCount(0);
    await fits(page, width);
    if (width === 1440 || width === 390) await capture(page, `media-preview-${width}`);
  }
  assert.deepEqual(await snapshot(), publicBefore);

  const descend = id => path.join(mediaDir, id + ".webp");
  // A failed replacement keeps the previous live pointer. A pending upload is
  // never eligible for delivery, even if the object was written before a crash.
  assert.equal((await put(replacement, 0)).status(), 409);
  assert.equal((await read("hero")).asset.id, heroAsset.id);
  fs.chmodSync(mediaDir, 0o500);
  try {
    assert.equal((await put(replacement, 1)).status(), 503);
    assert.equal((await read("hero")).asset.id, heroAsset.id);
    assert.equal((await request(ownerClient, imageUrl)).status(), 200);
  } finally { fs.chmodSync(mediaDir, 0o700); }
  const reserve = await admin.query(`UPDATE ${assetTable} SET created_at = now() - interval '2 hours'
    WHERE campaign_slug = $1 AND slot = 'hero' AND state = 'pending' RETURNING id`, [slug]);
  assert.equal(reserve.rows.length, 1);
  const interrupted = randomUUID();
  const foreign = randomUUID();
  for (const [id, tenant] of [[interrupted, slug], [foreign, other]]) {
    await admin.query(`INSERT INTO ${assetTable}
      (id, campaign_slug, slot, alt, focal_x, focal_y, width, height, byte_size, created_at)
      VALUES ($1, $2, 'hero', 'Fixture pending image', 50, 50, 96, 64, $3, now() - interval '2 hours')`,
    [id, tenant, bytes.length]);
    fs.writeFileSync(descend(id), bytes, { mode: 0o600 });
  }
  assert.equal((await request(ownerClient, media + "/hero?asset=" + interrupted)).status(), 404);
  // Force a storage unlink failure after the replacement commits.
  fs.unlinkSync(descend(heroAsset.id));
  fs.mkdirSync(descend(heroAsset.id), { mode: 0o700 });
  const replaced = await put(replacement, 1);
  assert.equal(replaced.status(), 200);
  assert.deepEqual(await replaced.json(), { revision: 2, cleanupPending: true });
  assert.equal((await request(ownerClient, imageUrl)).status(), 404);
  const fresh = (await read("hero")).asset;
  assert.notEqual(fresh.id, heroAsset.id);
  assert.ok(fs.existsSync(descend(fresh.id)));
  assert.ok(!fs.existsSync(descend(interrupted)));
  assert.ok(fs.existsSync(descend(foreign)));
  fs.rmdirSync(descend(heroAsset.id));
  fs.writeFileSync(descend(heroAsset.id), bytes, { mode: 0o600 });
  const cleanup = await request(ownerClient, media + "/hero", { method: "POST", headers: { Origin: origin } });
  assert.equal(cleanup.status(), 200);
  assert.deepEqual(await cleanup.json(), { cleanupPending: false });
  assert.ok(!fs.existsSync(descend(heroAsset.id)));
  assert.ok(fs.existsSync(descend(foreign)));
  const state = await admin.query(`SELECT state FROM ${assetTable} WHERE id = $1`, [interrupted]);
  assert.equal(state.rows[0].state, "cleaned");

  await page.goto(origin + brand);
  await hero.getByLabel("Image description").fill("Private fixture image with a revised description");
  await hero.getByRole("button", { name: "Save image description" }).click();
  await expect(hero.getByRole("status").and(hero.getByText("Saved revision 3.", { exact: true }))).toHaveText("Saved revision 3.");
  assert.equal((await read("hero")).asset.id, fresh.id);
  page.once("dialog", dialog => dialog.accept());
  await hero.getByRole("button", { name: "Remove private image" }).click();
  await expect(hero.getByRole("status").and(hero.getByText("Saved revision 4.", { exact: true }))).toHaveText("Saved revision 4.");
  assert.deepEqual(await read("hero"), { revision: 4, asset: null });
  assert.ok(!fs.existsSync(descend(fresh.id)));
  await page.goto(origin + brand + "?view=preview");
  const canonicalHero = page.getByRole("img", { name: "Connect ATX Elite youth basketball players gathered in a courtside huddle" });
  await expect(canonicalHero).toBeVisible();
  function resolveCanonicalMediaSource(raw, origin) {
  assert.ok(raw, "Image source must exist");

  const base = new URL(origin);
  const delivered = new URL(raw, base);

  assert.equal(
    delivered.origin,
    base.origin,
    "Image delivery must remain same-origin"
  );

  let source = delivered;

  if (delivered.pathname === "/_next/image") {
    const values =
      delivered.searchParams.getAll("url");

    assert.equal(
      values.length,
      1,
      "Optimizer must identify one source image"
    );

    assert.ok(
      values[0].startsWith("/") &&
      !values[0].startsWith("//"),
      "Optimizer source must be a local path"
    );

    source = new URL(values[0], base);
  }

  assert.equal(source.origin, base.origin);

  assert.equal(
    source.search,
    "",
    "Canonical asset must not contain private parameters"
  );

  assert.equal(source.hash, "");

  assert.equal(
    source.pathname,
    "/media/connect-atx-elite/7th-black.webp",
    "Exact canonical hero must be restored"
  );

  return source.pathname;
}
  resolveCanonicalMediaSource(await canonicalHero.getAttribute("src"), origin);
  await expect.poll(() => canonicalHero.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  const receipts = await admin.query(`SELECT revision FROM ${auditTable} WHERE campaign_slug = $1 AND slot = 'hero' ORDER BY revision`, [slug]);
  assert.deepEqual(receipts.rows.map(row => row.revision), [1, 2, 3, 4]);
  assert.deepEqual(await snapshot(), publicBefore);
  await page.close();
  console.log("PASS private logo and hero media, safe decode, revision and receipt recovery, cleanup, preview and public isolation at four widths");
  return logoUrl;
}

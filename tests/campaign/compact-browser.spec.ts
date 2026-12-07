import { test, expect } from "@playwright/test";

// Run against the existing local application only. No payment or inquiry is submitted.
const configured = process.env.FF_TEST_BASE_URL || "http://127.0.0.1:3400";
const origin = new URL(configured);
if (origin.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)) {
  throw new Error("Compact campaign browser qualification requires a loopback HTTP runtime.");
}
for (const width of [320, 390, 768, 1024, 1440]) {
  test(`courtside campaign donor and navigation journey at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => {
      const request = route.request();
      return new URL(request.url()).origin !== origin.origin || !["GET", "HEAD"].includes(request.method())
        ? route.abort() : route.continue();
    });
    await page.goto(new URL("/c/connect-atx-elite", origin).href);
    const shell = page.locator("#campaign-app");
    await expect(shell).toHaveAttribute("data-campaign-ready", "true");
    await expect(shell).toHaveAttribute("data-signature-launch", "v2");
    async function navigate(label: string) {
      const navigation = width >= 1150
        ? page.getByRole("navigation", { name: "Campaign navigation", exact: true })
        : page.getByRole("navigation", { name: "Mobile campaign navigation", exact: true });
      if (width < 1150) await page.locator("#campaign-app > header summary").click();
      await navigation.getByRole("link", { name: label, exact: true }).click();
    }
    await expect(page.locator("[data-contribution-ribbon]")).toHaveCount(1);
    await expect(page.locator("[data-campaign-product]").getByText("Campaign goal", {exact: true})).toHaveCount(0);
    await expect(page.locator('[data-campaign-information]')).toHaveCount(0);
    await expect(page.getByRole('button', {name:'Refresh campaign',exact:true})).toHaveCount(0);
    const missionHeading = page.locator('[data-courtside-mission-heading] h2');
    const missionBox = await missionHeading.boundingBox();
    const missionSection = await page.locator('[data-signature-impact]').boundingBox();
    expect(missionBox && missionSection && Math.abs((missionBox.x + missionBox.width / 2) - (missionSection.x + missionSection.width / 2)) < 2).toBeTruthy();
    for (const selector of ['#signature-archive-title','#campaign-share-title','#support-title']) {
      const heading = await page.locator(selector).boundingBox();
      const bounds = await page.locator(selector === '#signature-archive-title' ? '[data-signature-archive]' : selector === '#campaign-share-title' ? '[data-premium-relay]' : '#supporter-desk').boundingBox();
      expect(heading && bounds && Math.abs(heading.x + heading.width / 2 - bounds.x - bounds.width / 2) < 2).toBeTruthy();
    }
    await expect(page.locator('[data-relay-qr] svg image')).toHaveAttribute('href',/logo|identity|team/);
    for (const tier of await page.locator('[data-v2-tiers] button').all()) {
      expect(await tier.evaluate(e => getComputedStyle(e).borderTopStyle)).toBe('solid');
      await tier.click();
      await expect(page.locator('#campaign-detail-dialog')).toHaveAttribute('data-chapter','partners');
      await page.keyboard.press('Escape');
      await expect(page.locator('#campaign-detail-dialog')).not.toBeVisible();
    }
    const footer = page.locator('[data-courtside-footer]');
    await expect(footer).toHaveCount(1);
    await expect(footer.getByRole('link',{name:'Connect ATX Elite',exact:true})).toHaveAttribute('href','/c/connect-atx-elite');
    for (const label of ['Funding plan','Campaign information']) {
      await footer.getByRole('button',{name:label,exact:true}).click();
      await expect(page.locator('#campaign-detail-dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('#campaign-detail-dialog')).not.toBeVisible();
    }
    await footer.getByRole('link',{name:'Questions & contact',exact:true}).click();
    const topic = page.locator('#support-topic-funding');
    await topic.click();
    await expect(page.locator('#support-panel-funding')).toBeVisible();
    await topic.click();
    await expect(page.locator('#support-panel-funding')).not.toBeVisible();
    if (width >= 1100) {
      expect(await footer.evaluate(e=>e.getBoundingClientRect().height)).toBeLessThan(100);
      expect(await page.locator('[data-premium-relay]').evaluate(e=>e.getBoundingClientRect().height)).toBeLessThan(300);
      expect(await page.locator('#supporter-desk').evaluate(e=>e.getBoundingClientRect().height)).toBeLessThan(190);
    }
    const givingAction = page.locator('[data-summary-give]');
    await expect(givingAction).toHaveText(/Review .* gift/);
    await expect(page.locator('#hero-giving-availability')).toHaveCount(1);
    await expect(page.locator('#hero-giving-availability')).toContainText('no payment will be taken');
    for (const control of await page.locator('[aria-describedby="hero-giving-availability"]').all()) {
      await expect(control).toHaveAttribute('aria-describedby','hero-giving-availability');
    }
    await expect(page.locator('[data-photo-caption]')).toHaveText(['Medals & trophy','Tournament team','Courtside huddle','Players & coaches']);
    const description = page.locator('#courtside-shared-fund');
    await expect(description).toHaveCount(1);
    const detail = page.locator("[data-courtside-need-detail]");
    await expect(detail).toHaveCount(1);
    await expect(detail.getByRole("button", {name:"View funding plan", exact:true})).toBeVisible();
    if (width >= 1100) {
      const height = await page.locator('[data-signature="partners"]').evaluate(e => e.getBoundingClientRect().height);
      expect(height).toBeLessThan(200);
      const controlY = await page.locator("[data-v2-media-controls]").evaluate(e=>e.getBoundingClientRect().top);
      const allPhotosY = await page.getByRole("button",{name:"All photos",exact:true}).evaluate(e=>e.getBoundingClientRect().top);
      expect(Math.abs(controlY - allPhotosY)).toBeLessThan(16);
    }
    const story = page.locator('[data-courtside-story]');
    await expect(story.locator('h2 br')).toHaveCount(1);
    await expect(story.locator('[data-courtside-watch]')).toBeVisible();
    if (width >= 1100) {
      expect(await page.locator('[data-signature="partners"]').evaluate(e=>e.getBoundingClientRect().height)).toBeLessThan(200);
      expect(await page.locator('[data-courtside-story-copy]').evaluate(e=>getComputedStyle(e).borderInlineStartWidth)).toBe('1px');
    }
    const nameplate = page.locator("[data-approved-introduction] > div").first();
    await expect(nameplate).toContainText("Connect ATX Elite");
    await expect(nameplate).toContainText("Austin, TX");
    // Opening geometry is qualified separately; do not freeze decorative padding.
    await expect(nameplate).toBeVisible();
    await expect(page.locator('#season-needs [role="tab"]')).toHaveCount(6);
    await expect(page.locator('[data-story-poster]')).toBeVisible();
    await expect(page.getByRole('link', { name: /Read the KVUE story/ })).toBeVisible();
    await expect(page.locator('[aria-label="Sponsorship levels"] button')).toHaveCount(3);
    await expect(page.locator('[data-signature-archive] button').first()).toBeVisible();
    await expect(page.locator('[data-signature-distribution] svg').first()).toBeVisible();
    await page.screenshot({path: test.info().outputPath(`overview-${width}.png`), fullPage: true, animations: "disabled"});
    await page.locator('[data-courtside-story]').screenshot({path:test.info().outputPath(`story-${width}.png`)});
    await page.locator('[data-relay-qr] svg').screenshot({path:test.info().outputPath(`qr-${width}.png`)});
    const entry = page.locator("[data-summary-give]");
    const summary = page.locator("[data-campaign-summary]");
    const hero = page.locator("[data-hero-panorama]");
    await expect(entry).toBeEnabled();
    await expect(summary.locator("input")).toHaveCount(0);
    await expect(summary.locator("[data-quick-gift]")).toHaveCount(3);
    await summary.locator('[data-quick-gift="75"]').click();
    await expect(summary.locator('[data-quick-gift="75"]')).toHaveAttribute("aria-pressed", "true");
    const summaryBox = await summary.boundingBox();
    const heroBox = await hero.boundingBox();
    expect(summaryBox && heroBox && summaryBox.y + summaryBox.height <= heroBox.y + 1).toBeTruthy();
    if (width >= 1100) {
      const boxes = await summary.locator("[data-quick-gift]").evaluateAll(elements => elements.map(e => e.getBoundingClientRect().top));
      expect(Math.max(...boxes) - Math.min(...boxes)).toBeLessThan(1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    const image = page.locator('#flagship-hero-media img[aria-hidden="false"]');
    await expect.poll(() => image.evaluate(element => (element as HTMLImageElement).complete && (element as HTMLImageElement).naturalWidth > 0)).toBe(true);
    await navigate("Impact");
    await expect(shell).toHaveAttribute("data-public-view", "impact");
    await expect(summary.locator('[data-quick-gift="75"]')).toHaveAttribute("aria-pressed", "true");
    const tabs = page.locator('#season-needs [role="tab"]');
    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await entry.click();
    const dialog = page.locator("#campaign-detail-dialog");
    await expect(dialog).toHaveAttribute("data-giving-stage", "review");
    await expect(dialog.locator("#chapter-title")).toContainText("$75");
    await page.keyboard.press("Escape");
    await expect(entry).toBeFocused();
    await page.locator("[data-more-gifts]").click();
    await expect(dialog).toHaveAttribute("data-giving-stage", "choose");
    await expect(dialog.locator('[data-contribution-preset="75"]')).toHaveAttribute("aria-pressed", "true");
    const descriptions = dialog.locator('[data-contribution-preset] > span');
    await expect(descriptions).toHaveCount(6);
    for (const description of await descriptions.all()) {
      await expect(description).toBeVisible();
      expect(await description.evaluate(e=>e.getBoundingClientRect().height)).toBeGreaterThan(15);
    }
    await expect(dialog.locator('[data-contribution-preset="150"] > span')).toHaveText('Court rentals for team practices.');
    await expect(dialog).toHaveAttribute('data-premium-giving','v1');
    await dialog.screenshot({path:test.info().outputPath(`giving-choose-${width}.png`)});
    await dialog.locator('[data-contribution-preset="500"]').click();
    await expect(dialog.locator('[data-contribution-preset="500"]')).toHaveAttribute('aria-pressed','true');
    await dialog.locator('[data-contribution-preset="75"]').click();
    expect(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);

    await dialog.locator('[data-contribution-preset="75"]').click();
    await expect(dialog.locator('[data-contribution-preset="75"]')).toHaveAttribute("aria-pressed", "true");
    const custom = dialog.locator("#campaign-custom-amount");
    await custom.fill("0");
    await dialog.locator("[data-inline-gift-review]").click();
    await expect(custom).toHaveAttribute("aria-invalid", "true");
    await expect(custom).toBeFocused();
    await custom.fill("125.50");
    await dialog.locator("[data-inline-gift-review]").click();
    await expect(dialog).toHaveAttribute("data-giving-stage", "review");
    await expect(dialog.locator("#chapter-title")).toContainText("$125.50");
    await dialog.screenshot({path:test.info().outputPath(`giving-review-${width}.png`)});
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(page.locator("[data-more-gifts]")).toBeFocused();
    await navigate("Program");
    await expect(shell).toHaveAttribute("data-public-view", "program");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The program behind the season.");
    await expect(page.locator("[data-hero-panorama]")).toHaveCount(0);
    await page.locator("[data-more-gifts]").click();
    await expect(dialog.locator("#campaign-custom-amount")).toHaveValue("125.50");
    for (let index = 0; index < 12; index++) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await navigate("Partners");
    await expect(shell).toHaveAttribute("data-public-view", "partners");
    await page.locator('[aria-label="Sponsorship levels"] button').first().click();
    await expect(dialog).toHaveAttribute("data-chapter", "partners");
    await page.keyboard.press("Escape");
    await navigate("Updates");
    await expect(shell).toHaveAttribute("data-public-view", "updates");
    expect(await page.locator('[data-season-journal="published"],[data-updates-empty]').count()).toBe(1);
    await page.goBack();
    await expect(shell).toHaveAttribute("data-public-view", "partners");
    await navigate("Overview");
    const galleryEntry = page.getByRole("button", { name: "All photos", exact: true });
    await galleryEntry.click();
    const gallery = page.locator("#flagship-gallery-dialog");
    await expect(gallery).toBeVisible();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await expect(gallery).not.toBeVisible();
    await expect(galleryEntry).toBeFocused();
    await page.locator("[data-more-gifts]").click();
    await expect(dialog.locator("#campaign-custom-amount")).toHaveValue("125.50");
    await page.keyboard.press("Escape");
    await page.locator("[data-more-gifts]").click();
    await expect(dialog.locator("#campaign-custom-amount")).toHaveValue("125.50");
    await page.keyboard.press("Escape");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("story action requests the existing publisher video", async ({ page }) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  await page.goto(new URL("/c/connect-atx-elite", origin).href);
  await page.locator('[data-courtside-watch]').click();
  await expect(page.locator('#courtside-kvue-feature iframe')).toHaveCount(1);
});

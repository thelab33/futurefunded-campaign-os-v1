import { test, expect } from "@playwright/test";

for (const width of [1440, 1280, 768, 390, 320]) {
  test(`story and sponsorship retain structure and actions at ${width}px`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.stack || error.message));
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/c/connect-atx-elite");
    await expect(page.locator("[data-donate-entry]")).toBeEnabled();
    const row = page.locator("[data-story-sponsors-row]");
    const story = row.locator('[data-signature="story"]');
    const sponsors = row.locator("#partnerships");
    const gallery = page.locator("section[aria-labelledby='program-title']");
    const funding = page.getByRole("button", { name: /^(View funding plan|Explore the funding plan|Funding plan)$/, includeHidden: true });
    await expect(row).toHaveCount(1);
    await expect(story).toHaveCount(1);
    await expect(sponsors).toHaveCount(1);
    await expect(funding).toHaveCount(3);
    await expect(page.locator("[data-public-funding-plan]")).toHaveCount(1);
    const planEntry = page.locator("[data-public-funding-plan]").getByRole("button", {name:"View funding plan",exact:true});
    await expect(planEntry).toBeEnabled();
    await expect(page.locator("#season-needs").getByRole("tab")).toHaveCount(6);
    await expect(page.locator("[data-season-funding]")).toHaveCount(0);
    await expect(page.locator("#partnerships")).toHaveCount(1);
    const order = await page.evaluate(() => {
      const story = document.querySelector('[data-signature="story"]')!;
      const sponsors = document.querySelector("#partnerships")!;
      const gallery = document.querySelector("section[aria-labelledby='program-title']")!;
      const funding = document.querySelector("#community-relay")!;
      return [!!(story.compareDocumentPosition(sponsors) & Node.DOCUMENT_POSITION_FOLLOWING),
        !!(sponsors.compareDocumentPosition(gallery) & Node.DOCUMENT_POSITION_FOLLOWING),
        !!(gallery.compareDocumentPosition(funding) & Node.DOCUMENT_POSITION_FOLLOWING)];
    });
    expect(order).toEqual([true, true, true]);
    const sb = await story.boundingBox();
    const pb = await sponsors.boundingBox();
    const gb = await gallery.boundingBox();
    const rb = await row.boundingBox();
    if (width >= 1100) {
      expect(Math.abs(sb!.y - pb!.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(sb!.height - pb!.height)).toBeLessThanOrEqual(1);
      expect(pb!.x).toBeGreaterThan(sb!.x + sb!.width);
    } else {
      expect(pb!.y).toBeGreaterThanOrEqual(sb!.y + sb!.height);
    }
    expect(gb!.width).toBeGreaterThanOrEqual(rb!.width - 2);
    await expect(sponsors.getByRole("list", { name: "Sponsorship levels" }).getByRole("listitem")).toHaveCount(3);
    await expect(sponsors.locator("[aria-pressed]")).toHaveCount(0);
    for (const amount of ["$300", "$750", "$1,500"]) await expect(sponsors.getByText(amount, { exact: true })).toBeVisible();
    const native = sponsors.getByRole("button", { name: "Inquire about a partnership", exact: true });
    if (await native.count()) {
      await native.click();
      await expect(page.getByRole("region", { name: "Private partnership inquiry" })).toBeVisible();
      await expect(page.locator("#campaign-detail-dialog")).toHaveAttribute("data-chapter", "partners");
      await page.keyboard.press("Escape");
      await expect(native).toBeFocused();
    }
    const info = sponsors.getByRole("button", { name: "View sponsorship levels", exact: true });
    if (await info.count()) {
      if (await sponsors.getByRole("link", { name: "Email campaign support" }).count()) {
        await expect(sponsors.getByText("Contact campaign support by email to discuss availability.")).toBeVisible();
      } else {
        await expect(sponsors.getByText("Inquiries are currently unavailable. Partnership levels are for information only.")).toBeVisible();
      }
      await info.click();
      await expect(page.locator("#campaign-detail-dialog")).toBeVisible();
      await expect(page.locator("#campaign-detail-dialog")).toHaveAttribute("data-chapter", "partners");
      await page.keyboard.press("Escape");
      await expect(info).toBeFocused();
    }
    await page.getByRole("button", { name: "Funding & oversight" }).click();
    await expect(page.locator("#support-panel-funding")).toBeVisible();
    await expect(page.locator("#support-panel-funding")).toContainText("shared support");
    await expect(funding).toHaveCount(3);
    const supportPlan = page.locator("#support-panel-funding").getByRole("button", {name:"Explore the funding plan",exact:true});
    await supportPlan.click();
    await expect(page.locator("#campaign-detail-dialog")).toHaveAttribute("data-chapter", "plan");
    await page.keyboard.press("Escape");
    await expect(supportPlan).toBeFocused();
    await story.getByRole("button", { name: "About the program" }).click();
    await expect(page.locator("#campaign-detail-dialog")).toHaveAttribute("data-chapter", "story");
    await page.keyboard.press("Escape");
    await expect(story.locator("iframe")).toHaveCount(0);
    await expect(story.getByRole("button", { name: "Watch KVUE video feature" })).toBeVisible();
    await expect(page.locator("[data-season-funding]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`story-sponsors-${width}.png`), fullPage: true });
    expect(errors).toEqual([]);
  });
}

test("KVUE loads only after activation and receives keyboard focus", async ({ page }) => {
  await page.route("https://www.kvue.com/embeds/video/responsive/**", route => route.fulfill({
    status: 200, contentType: "text/html", body: "<!doctype html><title>Video provider test response</title><p>Player boundary test</p>",
  }));
  await page.goto("/c/connect-atx-elite");
  const story = page.locator('[data-signature="story"]');
  await expect(story.locator("iframe")).toHaveCount(0);
  await story.getByRole("button", { name: "Watch KVUE video feature" }).click();
  const player = story.locator("iframe");
  await expect(player).toBeVisible();
  await expect(player).toHaveAttribute("src", "https://www.kvue.com/embeds/video/responsive/269-beeecfc1-eb68-4cca-8ec5-417b66d8cbfa/iframe");
  await expect(player).toBeFocused();
});

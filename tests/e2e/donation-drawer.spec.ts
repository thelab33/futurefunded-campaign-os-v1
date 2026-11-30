import { test, expect } from "@playwright/test";

for (const width of [1440, 1280, 768, 390, 320]) {
  test(`donation drawer preserves the gift journey at ${width}px`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    // FF error-origin diagnostics: retain every error.
    page.on("pageerror", e => errors.push(e.stack || e.message));
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/c/connect-atx-elite");
    const entry = page.locator("[data-donate-entry]");
    await expect(entry).toBeEnabled();
    await expect(page.locator("#campaign-detail-dialog")).not.toBeVisible();
    const entryBox = await entry.boundingBox();
    const heroBox = await page.locator('[data-panoramic-hero]').boundingBox();
    expect(entryBox).not.toBeNull();
    expect(heroBox).not.toBeNull();
    expect(entryBox!.y).toBeGreaterThanOrEqual(heroBox!.y + heroBox!.height - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`campaign-${width}.png`), fullPage: true });
    await entry.scrollIntoViewIfNeeded();
    const previousScroll = await page.evaluate(() => window.scrollY);
    await entry.click();
    const dialog = page.locator("#campaign-detail-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("data-giving-stage", "choose");
    const box = await dialog.boundingBox();
    expect(box!.x + box!.width).toBeCloseTo(width, 0);
    if (width <= 640) expect(box!.width).toBeCloseTo(width, 0);
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe("hidden");
    const choices = dialog.locator("fieldset button");
    await expect(choices).toHaveCount(6);
    for (const choice of await choices.all()) {
      const description = choice.locator('[id^="flagship-impact-"]');
      await expect(description).toBeVisible();
      expect(await description.evaluate(e => e.getBoundingClientRect().height)).toBeGreaterThan(15);
    }
    await expect(dialog.getByText(/Preview only|Test mode|Secure Stripe checkout/).first()).toBeVisible();
    await dialog.getByRole("button", { name: "$75 Game-day meals", exact: true }).click();
    await expect(dialog.getByRole("button", { name: "$75 Game-day meals", exact: true })).toHaveAttribute("aria-pressed", "true");
    await dialog.getByRole("button", { name: /^Review \$75 (test )?gift/ }).click();
    await expect(dialog).toHaveAttribute("data-giving-stage", "review");
    await expect(dialog.locator("[data-dialog-title]")).toContainText("$75");
    const change = dialog.getByRole("button", { name: /Change.*amount/i });
    await change.click();
    await expect(dialog).toHaveAttribute("data-giving-stage", "choose");
    const input = dialog.getByRole("textbox", { name: "Custom gift amount in dollars" });
    await expect(input).toBeFocused();
    await input.fill("0");
    await dialog.locator("[data-inline-gift-review]").click();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toBeFocused();
    await expect(dialog).toHaveAttribute("data-giving-stage", "choose");
    await input.fill("125.50");
    await dialog.locator("[data-inline-gift-review]").click();
    await expect(dialog.locator("[data-dialog-title]")).toContainText("$125.50");
    await dialog.getByRole("button", { name: /Change.*amount/i }).click();
    await expect(input).toHaveValue("125.50");
    await dialog.getByRole("heading", { name: "Make your impact." }).focus();
    await page.keyboard.press("Shift+Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("dialog[open]"))).toBe(true);
    for (let i = 0; i < 18; i++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!document.activeElement?.closest("dialog[open]"))).toBe(true);
    }
    await expect.poll(() => dialog.evaluate(e => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    await dialog.locator("[data-dialog-title]").focus();
    await page.screenshot({ path: testInfo.outputPath(`drawer-${width}.png`) });
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(entry).toBeFocused();
    expect(Math.abs(await page.evaluate(() => window.scrollY) - previousScroll)).toBeLessThanOrEqual(1);
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
    await entry.click();
    await expect(input).toHaveValue("125.50");
    await dialog.getByRole("button", { name: "Close campaign detail" }).click();
    await expect(entry).toBeFocused();
    expect(errors).toEqual([]);
  });
}

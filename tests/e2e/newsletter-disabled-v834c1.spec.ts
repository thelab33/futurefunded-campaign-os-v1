import { test, expect } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`disabled newsletter stays out of the public campaign at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const requests: string[] = [];
    page.on("request", request => {
      if (new URL(request.url()).pathname.startsWith("/api/newsletter")) requests.push(request.method());
    });
    const response = await page.goto("/c/connect-atx-elite");
    expect(response?.status()).toBe(200);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("[data-campaign-follow]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Follow updates", exact: true })).toHaveCount(0);
    await expect(page.locator("#newsletter-updates-dialog[open]")).toHaveCount(0);
    await expect(page.locator("#newsletter-updates-dialog input[name=email]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(requests).toEqual([]);
  });
}

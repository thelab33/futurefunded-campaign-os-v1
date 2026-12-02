import { test, expect } from "@playwright/test";

const routes = [
  { name: "Homepage", path: "/" },
  { name: "Flagship", path: "/c/connect-atx-elite" },
];

for (const route of routes) {
  test(`${route.name} loads without horizontal overflow`, async ({ page }) => {
    const response = await page.goto(route.path, {
      waitUntil: "domcontentloaded",
    });

    expect(response?.status()).toBe(200);

    await expect(page.locator("body")).toBeVisible();
    await expect(page.locator("h1").first()).toBeVisible();

    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    await expect.poll(async () => {
      return page.evaluate(() => {
        const root = document.documentElement;
        return root.scrollWidth <= root.clientWidth + 2;
      });
    }).toBe(true);
  });
}

import { test, expect } from "@playwright/test";
const origin = new URL(process.env.FF_TEST_BASE_URL || "http://127.0.0.1:3400");
if (origin.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(origin.hostname)) throw new Error("Use the local campaign runtime.");
for (const width of [320, 768, 1440]) {
  test(`campaign finish: keyboard, reduced motion and image delivery at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:1000});
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.route("**/*", route => new URL(route.request().url()).origin !== origin.origin || !["GET","HEAD"].includes(route.request().method()) ? route.abort() : route.continue());
    await page.goto(new URL("/c/connect-atx-elite",origin).href);
    await expect(page.locator("#campaign-app")).toHaveAttribute("data-campaign-ready","true");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    const images=page.locator("#flagship-hero-media img");
    await expect(images.first()).toHaveAttribute("loading","eager");
    await expect(images.first()).toHaveAttribute("sizes",/94vw, 1200px/);
    for(let i=1;i<await images.count();i++) await expect(images.nth(i)).toHaveAttribute("loading","lazy");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link",{name:/Skip to/})).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#campaign-main")).toBeFocused();
    const gift=page.locator("[data-quick-gift]").first();
    await gift.focus();
    expect(await gift.evaluate(el=>getComputedStyle(el).outlineStyle)).toBe("solid");
    expect(await gift.evaluate(el=>getComputedStyle(el).transitionDuration)).toBe("0s");
    await page.screenshot({path:test.info().outputPath(`campaign-finish-${width}.png`),fullPage:true});
  });
}

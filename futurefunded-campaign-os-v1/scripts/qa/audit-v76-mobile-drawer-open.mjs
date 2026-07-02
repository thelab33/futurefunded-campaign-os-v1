import { chromium } from "@playwright/test";

const url = process.env.FF_BASE_URL ?? "http://localhost:3000/c/connect-atx-elite";

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 390, height: 1200 },
  deviceScaleFactor: 1
});

await page.goto(url, { waitUntil: "networkidle" });

const trigger = page.locator("[data-ff-open-checkout]").first();
await trigger.click({ timeout: 5000 });
await page.waitForTimeout(600);

const result = await page.evaluate(() => {
  const drawer = document.querySelector(".ffDrawer");
  const panel = document.querySelector(".ffDrawer__panel");

  const drawerStyle = drawer ? getComputedStyle(drawer) : null;
  const panelStyle = panel ? getComputedStyle(panel) : null;
  const panelRect = panel ? panel.getBoundingClientRect() : null;

  return {
    drawerState: drawer?.getAttribute("data-state"),
    drawerDisplay: drawerStyle?.display,
    drawerOpacity: drawerStyle?.opacity,
    drawerVisibility: drawerStyle?.visibility,
    panelRect: panelRect
      ? {
          x: Math.round(panelRect.x),
          y: Math.round(panelRect.y),
          width: Math.round(panelRect.width),
          height: Math.round(panelRect.height)
        }
      : null,
    panelTransform: panelStyle?.transform,
    panelPosition: panelStyle?.position,
    panelBorderRadius: panelStyle?.borderRadius
  };
});

console.log(JSON.stringify(result, null, 2));

await page.screenshot({
  path: "docs/qa/v7-5-mobile-dom-audit/390-mobile-drawer-open-audit.png",
  fullPage: true
});

await browser.close();

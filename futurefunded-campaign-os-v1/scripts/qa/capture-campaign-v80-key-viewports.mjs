import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.FF_BASE_URL ?? "http://localhost:3000";
const route = "/c/connect-atx-elite";
const outputDir = "docs/qa/v8-0-flagship-finish/key-screenshots";

const captures = [
  { name: "390-mobile-01-full-page", width: 390, height: 1200, drawer: false },
  { name: "390-mobile-05-drawer-open", width: 390, height: 1200, drawer: true },
  { name: "768-tablet-01-full-page", width: 768, height: 1400, drawer: false },
  { name: "1024-edge-01-full-page", width: 1024, height: 1400, drawer: false },
  { name: "1280-desktop-01-full-page", width: 1280, height: 1800, drawer: false }
];

await fs.mkdir(outputDir, { recursive: true });

const browser = await chromium.launch();

for (const capture of captures) {
  const page = await browser.newPage({
    viewport: { width: capture.width, height: capture.height },
    deviceScaleFactor: 1
  });

  await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });

  if (capture.drawer) {
    await page.locator("[data-ff-open-checkout]").first().click({ timeout: 5000 });
    await page.waitForTimeout(600);
  }

  const filePath = path.join(outputDir, `${capture.name}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  console.log(`captured ${filePath}`);

  await page.close();
}

await browser.close();

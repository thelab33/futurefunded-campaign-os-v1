import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.FF_BASE_URL ?? "http://localhost:3000";
const route = "/c/connect-atx-elite";
const outputDir = "docs/qa/v7-1-viewport-edit-board/screenshots";

const viewports = [
  { name: "390-mobile", width: 390, height: 1200 },
  { name: "768-tablet", width: 768, height: 1400 },
  { name: "1024-edge", width: 1024, height: 1400 },
  { name: "1280-desktop", width: 1280, height: 1800 },
  { name: "1440-wide", width: 1440, height: 2000 }
];

async function safeClick(page, selector) {
  const target = page.locator(selector).first();

  if ((await target.count()) > 0) {
    await target.click({ timeout: 5000 });
    await page.waitForTimeout(500);
    return true;
  }

  return false;
}

async function capturePage(page, viewportName, stateName) {
  const filePath = path.join(outputDir, `${viewportName}-${stateName}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  console.log(`captured ${filePath}`);
}

await fs.mkdir(outputDir, { recursive: true });

const browser = await chromium.launch();

for (const viewport of viewports) {
  const page = await browser.newPage({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1
  });

  const url = `${baseUrl}${route}`;

  await page.goto(url, { waitUntil: "networkidle" });
  await capturePage(page, viewport.name, "01-full-page");

  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator("#give").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await capturePage(page, viewport.name, "02-giving-proof");

  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator("#story").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await capturePage(page, viewport.name, "03-ledger-story");

  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator("#sponsors").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await capturePage(page, viewport.name, "04-sponsors-share-faq-footer");

  await page.goto(url, { waitUntil: "networkidle" });
  await safeClick(page, "[data-ff-open-checkout]");
  await capturePage(page, viewport.name, "05-drawer-open");

  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator("#sponsors").scrollIntoViewIfNeeded();
  await safeClick(page, "[data-ff-open-sponsor]");
  await capturePage(page, viewport.name, "06-sponsor-modal-open");

  await page.close();
}

await browser.close();

import { chromium } from "@playwright/test";
import fs from "node:fs/promises";

const url = process.env.FF_BASE_URL ?? "http://localhost:3000/c/connect-atx-elite";
const messages = [];

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1280, height: 1400 },
  deviceScaleFactor: 1
});

page.on("console", (message) => {
  const text = message.text();
  if (
    text.includes("hydrated") ||
    text.includes("hydration") ||
    text.includes("caret-color") ||
    text.includes("caretColor")
  ) {
    messages.push({
      type: message.type(),
      text
    });
  }
});

await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1000);

const sourceHits = await page.evaluate(() => {
  return [...document.querySelectorAll("input, textarea")]
    .map((el) => ({
      tag: el.tagName.toLowerCase(),
      placeholder: el.getAttribute("placeholder"),
      inlineStyle: el.getAttribute("style"),
      computedCaretColor: getComputedStyle(el).caretColor
    }))
    .filter((item) => item.inlineStyle || item.computedCaretColor === "rgba(0, 0, 0, 0)");
});

const report = {
  url,
  hydrationMessages: messages,
  sourceHits
};

await fs.writeFile(
  "docs/qa/v7-7-hydration-audit/hydration-clean-browser.json",
  JSON.stringify(report, null, 2)
);

console.log(JSON.stringify(report, null, 2));

await browser.close();

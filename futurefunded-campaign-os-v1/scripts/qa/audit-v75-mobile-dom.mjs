import { chromium } from "@playwright/test";
import fs from "node:fs/promises";

const url = process.env.FF_BASE_URL ?? "http://localhost:3000/c/connect-atx-elite";
const out = "docs/qa/v7-5-mobile-dom-audit/mobile-dom-computed.json";

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 390, height: 1200 },
  deviceScaleFactor: 1
});

await page.goto(url, { waitUntil: "networkidle" });

const report = await page.evaluate(() => {
  function read(selector) {
    const el = document.querySelector(selector);

    if (!el) {
      return {
        selector,
        found: false
      };
    }

    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();

    return {
      selector,
      found: true,
      tag: el.tagName.toLowerCase(),
      id: el.id || null,
      className: String(el.className || ""),
      childCount: el.children.length,
      text: (el.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 180),
      rect: {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      },
      computed: {
        display: cs.display,
        gridTemplateColumns: cs.gridTemplateColumns,
        gridTemplateRows: cs.gridTemplateRows,
        flexDirection: cs.flexDirection,
        gap: cs.gap,
        width: cs.width,
        maxWidth: cs.maxWidth,
        minWidth: cs.minWidth,
        padding: cs.padding,
        margin: cs.margin,
        overflowX: cs.overflowX,
        position: cs.position,
        transform: cs.transform
      },
      children: [...el.children].slice(0, 8).map((child) => {
        const childStyle = getComputedStyle(child);
        const childRect = child.getBoundingClientRect();

        return {
          tag: child.tagName.toLowerCase(),
          className: String(child.className || ""),
          text: (child.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 100),
          rect: {
            x: Math.round(childRect.x),
            y: Math.round(childRect.y),
            width: Math.round(childRect.width),
            height: Math.round(childRect.height)
          },
          computed: {
            display: childStyle.display,
            gridColumn: childStyle.gridColumn,
            width: childStyle.width,
            minWidth: childStyle.minWidth,
            maxWidth: childStyle.maxWidth
          }
        };
      })
    };
  }

  return {
    url: location.href,
    viewport: {
      innerWidth,
      innerHeight,
      devicePixelRatio
    },
    elements: [
      read(".ffMetricsRail"),
      read(".ffMetricsRail .ffMetrics"),
      read(".ffMetricsRail .ffMetrics--hero"),
      read(".ffMetrics--hero"),
      read(".ffHeroProgress"),
      read(".ffCampaignHub"),
      read(".ffCampaignHub article"),
      read(".ffDrawer"),
      read(".ffDrawer__panel"),
      read(".ffShare"),
      read(".ffMobileDock")
    ],
    matchingMetricCandidates: [...document.querySelectorAll('[class*="Metric"], [class*="metric"], .ffMetricsRail article, .ffMetrics--hero article')]
      .slice(0, 30)
      .map((el) => {
        const cs = getComputedStyle(el);
        const rect = el.getBoundingClientRect();

        return {
          tag: el.tagName.toLowerCase(),
          className: String(el.className || ""),
          text: (el.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 100),
          rect: {
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            width: Math.round(rect.width),
            height: Math.round(rect.height)
          },
          computed: {
            display: cs.display,
            gridColumn: cs.gridColumn,
            width: cs.width,
            maxWidth: cs.maxWidth
          }
        };
      }),
    styleSheets: [...document.styleSheets].map((sheet) => {
      try {
        return sheet.href || "inline";
      } catch {
        return "unreadable";
      }
    })
  };
});

await fs.mkdir("docs/qa/v7-5-mobile-dom-audit", { recursive: true });
await fs.writeFile(out, JSON.stringify(report, null, 2));

await page.screenshot({
  path: "docs/qa/v7-5-mobile-dom-audit/390-mobile-audit.png",
  fullPage: true
});

await browser.close();

console.log(`Wrote ${out}`);
console.log("Wrote docs/qa/v7-5-mobile-dom-audit/390-mobile-audit.png");

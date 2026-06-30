import fs from "node:fs";
import path from "node:path";

let chromium;
try {
  ({ chromium } = await import("@playwright/test"));
} catch {
  ({ chromium } = await import("playwright"));
}

const baseUrl = process.env.FF_BASE_URL || "http://127.0.0.1:3000";
const outDir = path.resolve("docs/qa/v1.7j-homepage-premium-tightening/screenshots");

const viewports = [
  ["mobile-390", 390, 1800],
  ["mobile-430", 430, 1800],
  ["tablet-768", 768, 1600],
  ["desktop-1440", 1440, 1400],
];

fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const manifest = { qa: "v1.7j-homepage-premium-tightening", screenshots: [] };

for (const [name, width, height] of viewports) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const response = await page.goto(baseUrl, { waitUntil: "networkidle", timeout: 45000 });

  const metrics = await page.evaluate(() => {
    const root = document.querySelector('[data-ff-homepage-source-v17h="true"]');

    const read = (selector) => {
      const el = root?.querySelector(selector);
      if (!el) return null;
      const cs = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return {
        text: el.textContent.replace(/\s+/g, " ").trim().slice(0, 96),
        fontSize: cs.fontSize,
        lineHeight: cs.lineHeight,
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        top: Math.round(rect.top),
      };
    };

    const sponsorButtons = [...document.querySelectorAll('[class*="tierCard"] a')]
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          text: el.textContent.replace(/\s+/g, " ").trim(),
          width: Math.round(r.width),
          height: Math.round(r.height),
          whiteSpace: getComputedStyle(el).whiteSpace,
        };
      });

    const offenders = [...document.querySelectorAll("a,button,input,select,textarea,summary")]
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          tag: el.tagName.toLowerCase(),
          text: el.textContent.replace(/\s+/g, " ").trim().slice(0, 60),
          className: String(el.className || "").slice(0, 90),
          width: Math.round(r.width),
          height: Math.round(r.height),
        };
      })
      .filter((x) => x.width > 0 && x.height > 0 && x.height < 44);

    return {
      rootFound: Boolean(root),
      sponsors: read('[class*="sponsorIntro"] h2'),
      proofBand: read('[class*="proofBand"]'),
      intake: read('[class*="intakeCard"] h2'),
      faq: read('[class*="faq"] h2'),
      sponsorButtons,
      overflowX: Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) - window.innerWidth,
      tapTargetsUnder44: offenders.length,
      offenders,
    };
  });

  const file = path.join(outDir, `${name}-homepage.png`);
  await page.screenshot({ path: file, fullPage: true });

  const sponsorButtonsOk = metrics.sponsorButtons.every((button) => {
    return button.height >= 44 && button.whiteSpace === "nowrap";
  });

  const ok =
    (response?.status() || 500) < 400 &&
    metrics.rootFound &&
    metrics.overflowX <= 2 &&
    metrics.tapTargetsUnder44 === 0 &&
    sponsorButtonsOk;

  manifest.screenshots.push({ name, file, ok, metrics, sponsorButtonsOk });

  console.log(`${ok ? "PASS" : "CHECK"} ${name}`);
  console.log(JSON.stringify({ ...metrics, sponsorButtonsOk }, null, 2));

  await page.close();
}

await browser.close();

fs.writeFileSync(
  path.join(outDir, "screenshot-manifest.json"),
  JSON.stringify(manifest, null, 2)
);

if (manifest.screenshots.some((item) => !item.ok)) process.exit(1);

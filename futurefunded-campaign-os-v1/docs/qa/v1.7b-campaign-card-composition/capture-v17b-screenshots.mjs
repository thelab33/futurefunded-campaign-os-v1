import fs from "node:fs";
import path from "node:path";

const BASE_URL = process.env.FF_BASE_URL || "http://127.0.0.1:3000";
const HOME_PATH = process.env.FF_HOME_PATH || "/";
const CAMPAIGN_PATH = process.env.FF_CAMPAIGN_PATH || "/c/connect-atx-elite";
const OUT_DIR = path.resolve("futurefunded-campaign-os-v1/docs/qa/v1.7b-campaign-card-composition/screenshots");

const viewports = [
  { name: "mobile-390", width: 390, height: 1400 },
  { name: "mobile-430", width: 430, height: 1500 },
  { name: "tablet-768", width: 768, height: 1300 },
  { name: "desktop-1440", width: 1440, height: 1200 },
];

function joinUrl(base, route) {
  return new URL(route, base).toString();
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.error("Playwright is not installed. Run: npm install -D playwright && npx playwright install chromium");
    process.exit(1);
  }

  const browser = await chromium.launch();
  const manifest = {
    baseUrl: BASE_URL,
    homePath: HOME_PATH,
    campaignPath: CAMPAIGN_PATH,
    screenshots: [],
    checks: [],
  };

  for (const viewport of viewports) {
    const page = await browser.newPage({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
    });

    for (const target of [
      { name: "homepage", path: HOME_PATH },
      { name: "campaign", path: CAMPAIGN_PATH },
    ]) {
      const url = joinUrl(BASE_URL, target.path);
      const result = {
        viewport: viewport.name,
        target: target.name,
        url,
        ok: false,
        status: null,
        overflowX: null,
        minTapTargetOk: null,
        path: null,
      };

      try {
        const response = await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
        result.status = response?.status() ?? null;

        const metrics = await page.evaluate(() => {
          const doc = document.documentElement;
          const body = document.body;
          const overflowX = Math.max(body.scrollWidth, doc.scrollWidth) - window.innerWidth;

          const interactive = [
            ...document.querySelectorAll('button, a, input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])'),
          ].filter((el) => {
            const rect = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
          });

          const badTargets = interactive
            .map((el) => {
              const rect = el.getBoundingClientRect();
              return {
                tag: el.tagName,
                className: String(el.className || ""),
                id: el.id || "",
                width: Math.round(rect.width),
                height: Math.round(rect.height),
                text: String(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 80),
              };
            })
            .filter((item) => item.width < 44 || item.height < 44)
            .slice(0, 20);

          return {
            overflowX,
            badTargets,
          };
        });

        result.overflowX = metrics.overflowX;
        result.minTapTargetOk = metrics.badTargets.length === 0;
        result.badTargets = metrics.badTargets;

        const fileName = `${viewport.name}-${target.name}.png`;
        const shotPath = path.join(OUT_DIR, fileName);
        await page.screenshot({ path: shotPath, fullPage: true });
        result.path = shotPath;
        result.ok = (result.status ?? 500) < 400 && metrics.overflowX <= 2;
      } catch (error) {
        result.error = error instanceof Error ? error.message : String(error);
      }

      manifest.screenshots.push(result);
      console.log(`${result.ok ? "PASS" : "CHECK"} ${viewport.name} ${target.name} ${result.path || ""}`);
    }

    await page.close();
  }

  await browser.close();

  fs.writeFileSync(
    path.join(OUT_DIR, "screenshot-manifest.json"),
    JSON.stringify(manifest, null, 2)
  );

  const hardFailures = manifest.screenshots.filter((item) => !item.ok);
  if (hardFailures.length) {
    console.error(JSON.stringify(hardFailures, null, 2));
    process.exit(1);
  }
}

main();


const fs = require("fs");
const path = require("path");

let pw;
try {
  pw = require("playwright");
} catch {
  console.error("QA BLOCKED: Playwright not installed.");
  process.exit(2);
}

const base = "http://127.0.0.1:35146";
const output = "evidence-r1148-b2r1";

fs.mkdirSync(output, { recursive: true });

const widths = [
  320, 375, 390, 430, 768,
  834, 1024, 1280, 1440, 1920, 2560
];

const routes = [
  "/",
  "/editions/community/10",
  "/editions/community/11"
];

(async () => {
  const browser = await pw.chromium.launch({
    headless: true
  });

  const results = [];

  try {
    for (const route of routes) {
      for (const width of widths) {
        const context = await browser.newContext({
          viewport: {
            width,
            height: width < 768 ? 844 : 1000
          },
          reducedMotion: "reduce",
          deviceScaleFactor: 1
        });

        const page = await context.newPage();
        const errors = [];

        page.on("pageerror", e => {
          errors.push(e.message);
        });

        for (const scene of ["story", "studio"]) {
          errors.length = 0;

          const response = await page.goto(
            `${base}${route}?review=1&scene=${scene}`,
            { waitUntil: "domcontentloaded" }
          );

          await page.evaluate(async () => {
            await document.fonts.ready;
          });

          await page.waitForTimeout(500);

          const metrics = await page.evaluate(() => {
            const gallery = document.querySelector(
              "#community-experience"
            );

            const center = gallery?.querySelector(
              '.site[data-center="true"]'
            );

            const story = center?.querySelector(".story");
            const image = center?.querySelector(".picture img");

            return {
              viewport: innerWidth,
              documentWidth:
                document.documentElement.scrollWidth,
              overflow:
                document.documentElement.scrollWidth >
                innerWidth + 2,
              galleryFound: Boolean(gallery),
              b2Active: gallery?.hasAttribute("data-b2") || false,
              centerFound: Boolean(center),
              storyOverflow: story
                ? story.scrollHeight > story.clientHeight + 3
                : null,
              centerImageLoaded: image
                ? image.complete && image.naturalWidth > 0
                : null,
              brokenImages: [...document.images]
                .filter(i => i.complete && !i.naturalWidth)
                .map(i => i.getAttribute("src"))
            };
          });

          const label =
            route.replaceAll("/", "_") +
            `-${width}-${scene}`;

          const pass =
            response?.ok() &&
            !metrics.overflow &&
            metrics.galleryFound &&
            metrics.b2Active &&
            metrics.centerFound &&
            metrics.storyOverflow === false &&
            metrics.centerImageLoaded === true &&
            metrics.brokenImages.length === 0 &&
            errors.length === 0;

          results.push({
            route, width, scene, pass,
            ...metrics,
            errors: [...errors]
          });

          if ([390, 768, 1440, 1920].includes(width)
              || !pass) {
            await page.screenshot({
              path: path.join(output, label + ".png"),
              fullPage: true,
              animations: "disabled"
            });
          }

          console.log(
            pass ? "PASS" : "REVIEW",
            route, width, scene,
            JSON.stringify(metrics)
          );
        }

        await context.close();
      }
    }
  } finally {
    await browser.close();
    fs.writeFileSync(
      path.join(output, "responsive-report.json"),
      JSON.stringify(results, null, 2)
    );
  }

  const failures = results.filter(r => !r.pass);

  console.log("\nTotal checks:", results.length);
  console.log("Passed:", results.length - failures.length);
  console.log("Review required:", failures.length);

  process.exitCode = failures.length ? 1 : 0;
})().catch(error => {
  console.error(error);
  process.exitCode = 2;
});

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

function hasAppFiles(dir) {
  return (
    fs.existsSync(path.join(dir, "package.json")) &&
    fs.existsSync(path.join(dir, "src/app/page.tsx")) &&
    fs.existsSync(path.join(dir, "src/app/page.module.css")) &&
    fs.existsSync(path.join(dir, "src/app/globals.css"))
  );
}

function findAppDir(start) {
  let current = path.resolve(start);

  for (let i = 0; i < 8; i += 1) {
    if (hasAppFiles(current)) return current;

    const nested = path.join(current, "futurefunded-campaign-os-v1");
    if (hasAppFiles(nested)) return nested;

    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }

  return null;
}

const app = findAppDir(process.cwd()) || findAppDir(here);

if (!app) {
  throw new Error("Could not resolve FutureFunded Next app root.");
}

const pagePath = path.join(app, "src/app/page.tsx");
const cssPath = path.join(app, "src/app/page.module.css");

const page = fs.readFileSync(pagePath, "utf8");
const css = fs.readFileSync(cssPath, "utf8");

const checks = [];
let ok = true;

function check(name, pass, details = "") {
  checks.push({ name, pass, ...(details ? { details } : {}) });
  if (!pass) ok = false;
}

const groupedHeadingBlock =
  css.match(/\.hero h1,[\s\S]*?\.finalCta h2 \{([\s\S]*?)\}/)?.[1] || "";

const darkHeadingSelectors = [
  ".commandCenter h2",
  ".architectureLead h2",
  ".walkthrough h2",
  ".finalCta h2",
];

for (const selector of darkHeadingSelectors) {
  const escaped = selector.replace(".", "\\.");
  check(
    `${selector} owns dark contrast at source`,
    new RegExp(`${escaped}\\s*\\{[\\s\\S]*?color:\\s*#fff7ed;`).test(css),
  );

  check(
    `${selector} owns text shadow at source`,
    new RegExp(`${escaped}\\s*\\{[\\s\\S]*?text-shadow:`).test(css),
  );
}

check("old V1.7C EOF patch removed", !css.includes("V1.7C-HOME — dark container heading contrast only"));
check("grouped heading block stays neutral", !groupedHeadingBlock.includes("#fff7ed") && !groupedHeadingBlock.includes("text-shadow"));
check("homepage source marker exists", page.includes('data-ff-homepage-source-v17d="true"'));
check("does not create broad .page heading selector", !/\.page\s+:where\(h1,\s*h2/.test(css));
check("does not include campaign selector", !css.includes("data-ff-campaign-page"));
check("does not include payment terms", !/stripe\.confirmPayment|redirectToCheckout|initEmbeddedCheckout|clientSecret|payment_intent/.test(css));

const report = {
  ok,
  app,
  scope:
    "Modernized V1.7C dark-container audit. Dark heading contrast is now source-owned in page.module.css, not appended as an EOF patch.",
  checks,
};

const out = path.join(app, "docs/qa/v1.7c-homepage-dark-container-only/audit-report.json");
fs.writeFileSync(out, JSON.stringify(report, null, 2));

console.log(JSON.stringify(report, null, 2));
if (!ok) process.exit(1);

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
const globalsPath = path.join(app, "src/app/globals.css");

const page = fs.readFileSync(pagePath, "utf8");
const css = fs.readFileSync(cssPath, "utf8");
const globals = fs.readFileSync(globalsPath, "utf8");

const styles = [...new Set([...page.matchAll(/styles\.([A-Za-z0-9_]+)/g)].map((m) => m[1]))].sort();
const checks = [];
let ok = true;

function check(name, pass, details = "") {
  checks.push({ name, pass, ...(details ? { details } : {}) });
  if (!pass) ok = false;
}

for (const cls of styles) {
  check(`css defines ${cls}`, new RegExp(`\\.${cls}(?=[\\s.{:#>\\[,])`).test(css));
}

const grouped = css.match(/\.hero h1,[\s\S]*?\.finalCta h2 \{([\s\S]*?)\}/)?.[1] || "";

check("source marker exists", page.includes('data-ff-homepage-source-v17d="true"'));
check("heroCopy source class exists", css.includes(".heroCopy {"));
check("old EOF patch removed", !css.includes("V1.7C-HOME — dark container heading contrast only"));
check("grouped heading has no dark color", !grouped.includes("#fff7ed"));
check("grouped heading has no text shadow", !grouped.includes("text-shadow"));
check("dark command heading has source contrast", /\.commandCenter h2 \{[\s\S]*?color: #fff7ed;/.test(css));
check("dark architecture heading has source contrast", /\.architectureLead h2 \{[\s\S]*?color: #fff7ed;/.test(css));
check("dark walkthrough heading has source contrast", /\.walkthrough h2 \{[\s\S]*?color: #fff7ed;/.test(css));
check("dark final CTA heading has source contrast", /\.finalCta h2 \{[\s\S]*?color: #fff7ed;/.test(css));
check("globals unchanged", globals.includes('@import "./ff-series-c-skin.css";') && !globals.includes("v1.7d"));
check("no campaign hook", !page.includes("data-ff-campaign-page"));
check("no stripe client calls", !page.includes("stripe.confirmPayment") && !page.includes("redirectToCheckout") && !page.includes("initEmbeddedCheckout"));

const report = {
  ok,
  app,
  scope: "V1.7D homepage source contract. No campaign, checkout, payment, or Stripe edits.",
  checks,
};

const reportPath = path.join(app, "docs/qa/v1.7d-homepage-source-contract/audit-report.json");
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

console.log(JSON.stringify(report, null, 2));
if (!ok) process.exit(1);

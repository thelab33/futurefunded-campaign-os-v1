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
  throw new Error("Could not resolve FutureFunded app root.");
}

const cssFiles = [
  "src/app/page.module.css",
  "src/app/globals.css",
  "src/app/ff-series-c-skin.css",
  "src/app/ff-component-authority.css",
  "src/app/ff-hero-composition.css",
].filter((file) => fs.existsSync(path.join(app, file)));

const cssBundle = cssFiles.map((file) => fs.readFileSync(path.join(app, file), "utf8")).join("\n");
const page = fs.readFileSync(path.join(app, "src/app/page.tsx"), "utf8");

const checks = [];
let ok = true;

function check(name, pass, details = "") {
  checks.push({ name, pass, ...(details ? { details } : {}) });
  if (!pass) ok = false;
}

const clampFontSizes = [...cssBundle.matchAll(/font-size:\s*clamp\(([^;]+)\);/g)].map((match) => match[1]);
const extremeClampRules = clampFontSizes.filter((value) => {
  const rems = [...value.matchAll(/([0-9]+(?:\.[0-9]+)?)rem/g)].map((m) => Number(m[1]));
  return rems.some((rem) => rem > 5.25);
});

const importantCount = [...cssBundle.matchAll(/!important/g)].length;
const paymentTerms = /stripe\.confirmPayment|redirectToCheckout|initEmbeddedCheckout|createPaymentMethod|clientSecret|payment_intent/;

check("V1.7E marker exists", cssBundle.includes("FutureFunded V1.7E — Series C Flagship Skin Visual Authority"));
check("no font clamp max above 5.25rem", extremeClampRules.length === 0, extremeClampRules.join(" | "));
check("important usage reduced to 8 or fewer", importantCount <= 8, `${importantCount} !important usages`);
check("homepage source marker preserved", page.includes('data-ff-homepage-source-v17d="true"'));
check("no campaign page hook introduced", !page.includes("data-ff-campaign-page"));
check("no payment terms in visual CSS", !paymentTerms.test(cssBundle));
check("44px touch targets preserved", /min-height:\s*(?:44|4[5-9]|[5-9]\d)px/.test(cssBundle));
check("focus-visible preserved", /:focus-visible/.test(cssBundle));
check("reduced motion preserved", /prefers-reduced-motion/.test(cssBundle));
check("overflow guard preserved", /overflow-x:\s*(?:clip|hidden)/.test(cssBundle));

const report = {
  ok,
  app,
  scope:
    "V1.7E visual authority audit. Verifies typography reduction, important cleanup, and protected payment/campaign boundaries.",
  cssFiles,
  checks,
};

const out = path.join(app, "docs/qa/v1.7e-series-c-flagship-skin/audit-report.json");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(report, null, 2));

console.log(JSON.stringify(report, null, 2));
if (!ok) process.exit(1);

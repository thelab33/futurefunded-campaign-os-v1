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

const read = (relativePath) => fs.readFileSync(path.join(app, relativePath), "utf8");

const page = read("src/app/page.tsx");
const moduleCss = read("src/app/page.module.css");
const globals = read("src/app/globals.css");

const cssFiles = [
  "src/app/page.module.css",
  "src/app/globals.css",
  "src/app/ff-series-c-skin.css",
  "src/app/ff-component-authority.css",
  "src/app/ff-hero-composition.css",
].filter((file) => fs.existsSync(path.join(app, file)));

const cssBundle = cssFiles.map((file) => `\n/* ${file} */\n${read(file)}`).join("\n");

const checks = [];
const advisories = [];
let ok = true;

function check(name, pass, details = "") {
  checks.push({ name, pass, ...(details ? { details } : {}) });
  if (!pass) ok = false;
}

function advisory(name, pass, details = "") {
  advisories.push({ name, pass, ...(details ? { details } : {}) });
}

function countMatches(text, re) {
  return [...text.matchAll(re)].length;
}

function parseClampMaxRem(value) {
  const remValues = [...value.matchAll(/([0-9]+(?:\.[0-9]+)?)rem/g)].map((match) => Number(match[1]));
  return remValues.length ? Math.max(...remValues) : 0;
}

const importLines = [...globals.matchAll(/@import\s+["']([^"']+)["'];/g)].map((match) => match[1]);
const visualSkinImports = importLines.filter((item) => /ff-series-.*skin\.css$/.test(item));

const moduleClasses = [...new Set([...page.matchAll(/styles\.([A-Za-z0-9_]+)/g)].map((m) => m[1]))].sort();
const missingModuleClasses = moduleClasses.filter((cls) => !new RegExp(`\\.${cls}(?=[\\s.{:#>\\[,])`).test(moduleCss));

const clampRules = [...cssBundle.matchAll(/([^{}]+)\{[^{}]*font-size:\s*clamp\(([^;]+)\);[^{}]*\}/g)].map((match) => ({
  selector: match[1].trim().replace(/\s+/g, " "),
  value: match[2].trim(),
  maxRem: parseClampMaxRem(match[2]),
}));

const posterScaleRules = clampRules.filter((rule) => rule.maxRem > 5.25);
const veryLargeRules = clampRules.filter((rule) => rule.maxRem > 4.75);
const importantRules = [...cssBundle.matchAll(/([^{}\n]+)\{[^{}]*!important[^{}]*\}/g)].map((match) =>
  match[0].slice(0, 220).replace(/\s+/g, " ").trim()
);
const importantCount = countMatches(cssBundle, /!important/g);
const randomGlowCount = countMatches(cssBundle, /box-shadow:[^;]*(?:255,\s*107,\s*33|orange|rgba\(255|0\s+0\s+\d+px)/gi);
const dataHooks = [...page.matchAll(/\s(data-ff-[a-z0-9-]+)=/g)].map((match) => match[1]);
const duplicateHooks = [...new Set(dataHooks.filter((item, index) => dataHooks.indexOf(item) !== index))];

check("one Series visual authority import", visualSkinImports.length === 1 && visualSkinImports[0] === "./ff-series-c-skin.css", JSON.stringify(visualSkinImports));
check("component authority import exists", importLines.includes("./ff-component-authority.css"), JSON.stringify(importLines));
check("hero composition import exists", importLines.includes("./ff-hero-composition.css"), JSON.stringify(importLines));
check("CSS module classes close the loop", missingModuleClasses.length === 0, missingModuleClasses.join(", "));
check("homepage source marker exists", page.includes('data-ff-homepage-source-v17d="true"'));
check("no Stripe client calls in homepage", !/stripe\.confirmPayment|redirectToCheckout|initEmbeddedCheckout/.test(page));
check("no campaign page hook in homepage", !page.includes("data-ff-campaign-page"));
check("44px touch target standard exists", /min-height:\s*(?:44|4[5-9]|[5-9]\d)px/.test(cssBundle));
check("focus-visible states exist", /:focus-visible/.test(cssBundle));
check("reduced motion support exists", /prefers-reduced-motion/.test(cssBundle));
check("dark-ready tokens/selectors exist", /prefers-color-scheme|data-theme|color-scheme|--(?:bg|surface|text|muted|border)/.test(cssBundle));
check("overflow guard exists", /overflow-x:\s*(?:clip|hidden)/.test(cssBundle));
advisory("extreme poster typography to remove in Series C wave", posterScaleRules.length === 0, posterScaleRules.map((rule) => `${rule.selector} => ${rule.value}`).join(" | "));
check("glow clutter controlled", randomGlowCount <= 18, `${randomGlowCount} glow-like shadows`);
check("no duplicate page data hooks", duplicateHooks.length === 0, duplicateHooks.join(", "));

advisory("large typography to tighten in Series C wave", veryLargeRules.length <= 10, veryLargeRules.map((rule) => `${rule.selector} => ${rule.value}`).join(" | "));
advisory("important usage to reduce in Series C wave", importantCount <= 4, `${importantCount} !important usages`);
advisory("important rule samples", importantRules.length === 0, importantRules.slice(0, 12).join(" | "));

const report = {
  ok,
  app,
  scope: "Flagship static code-system and pixel-structure audit. Hard failures block safety; advisories guide the Series C visual skin wave.",
  cssFiles,
  checks,
  advisories,
};

const out = path.join(app, "docs/qa/v1.7d-homepage-source-contract/flagship-system-audit-report.json");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(report, null, 2));

console.log(JSON.stringify(report, null, 2));
if (!ok) process.exit(1);

import fs from "node:fs";
import path from "node:path";

const app = path.resolve("futurefunded-campaign-os-v1");
const pagePath = path.join(app, "src/app/page.tsx");
const cssPath = path.join(app, "src/app/page.module.css");
const globalsPath = path.join(app, "src/app/globals.css");

const page = fs.readFileSync(pagePath, "utf8");
const css = fs.readFileSync(cssPath, "utf8");
const globals = fs.readFileSync(globalsPath, "utf8");

const used = [...new Set([...page.matchAll(/styles\.([A-Za-z0-9_]+)/g)].map((m) => m[1]))].sort();
const defined = [...new Set([...css.matchAll(/\.([A-Za-z][A-Za-z0-9_]*)\b/g)].map((m) => m[1]))].sort();

const missing = used.filter((cls) => !defined.includes(cls));
const orphan = defined.filter((cls) => !used.includes(cls));

const forbiddenPage = [
  "data-ff-homepage-source-v17g",
  "data-ff-campaign-page",
  "stripe.confirmPayment",
  "redirectToCheckout",
  "initEmbeddedCheckout",
];

const forbiddenCss = [
  "V1.7G.",
  "data-ff-campaign-page",
  "stripe.confirmPayment",
  "redirectToCheckout",
  "initEmbeddedCheckout",
];

const checks = {
  sourceMarker: page.includes('data-ff-homepage-source-v17h="true"'),
  legacyHomepageMarkerPreserved: page.includes('data-ff-homepage-v16i="true"'),
  moduleImportOnly: page.includes('import styles from "./page.module.css";'),
  noMissingStyles: missing.length === 0,
  noOrphanStyles: orphan.length === 0,
  focusVisible: css.includes(":focus-visible"),
  reducedMotion: css.includes("prefers-reduced-motion"),
  touchTargets: css.includes("min-height: 44px"),
  globalsStillOwnImports:
    globals.includes('@import "./ff-series-c-skin.css";') &&
    globals.includes('@import "./ff-component-authority.css";') &&
    globals.includes('@import "./ff-hero-composition.css";'),
  noHomepageGlobalImport: !globals.includes("page.module.css") && !globals.includes("v1.7h"),
  noForbiddenPageTerms: forbiddenPage.every((term) => !page.includes(term)),
  noForbiddenCssTerms: forbiddenCss.every((term) => !css.includes(term)),
};

const report = {
  ok: Object.values(checks).every(Boolean),
  usedCount: used.length,
  definedCount: defined.length,
  missing,
  orphan,
  checks,
};

fs.writeFileSync(path.join(app, "docs/qa/v1.7h-homepage-single-authority/audit-report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

if (!report.ok) process.exit(1);

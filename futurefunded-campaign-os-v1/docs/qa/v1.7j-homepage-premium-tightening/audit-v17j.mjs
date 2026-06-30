import fs from "node:fs";
import path from "node:path";

const app = path.resolve("futurefunded-campaign-os-v1");
const page = fs.readFileSync(path.join(app, "src/app/page.tsx"), "utf8");
const css = fs.readFileSync(path.join(app, "src/app/page.module.css"), "utf8");
const globals = fs.readFileSync(path.join(app, "src/app/globals.css"), "utf8");

const used = [...new Set([...page.matchAll(/styles\.([A-Za-z0-9_]+)/g)].map((m) => m[1]))].sort();
const defined = [...new Set([...css.matchAll(/\.([A-Za-z][A-Za-z0-9_]*)\b/g)].map((m) => m[1]))].sort();

const missing = used.filter((cls) => !defined.includes(cls));
const orphan = defined.filter((cls) => !used.includes(cls));

const checks = {
  sourceMarker: page.includes('data-ff-homepage-source-v17h="true"'),
  singleAuthorityClassMatch: missing.length === 0 && orphan.length === 0,
  visualTrace: css.includes("V1.7J.1 premium tightening"),
  sponsorButtonsNoWrap: css.includes("white-space: nowrap") && css.includes("min-width: 132px"),
  tierCardsFlex: css.includes("flex-direction: column"),
  proofBandProtected: css.includes(".proofBand article") && css.includes("overflow: hidden"),
  intakeContrast: css.includes(".intakeCard h2") && css.includes("color: var(--ink-strong)"),
  globalsUnchanged:
    globals.includes('@import "./ff-series-c-skin.css";') &&
    globals.includes('@import "./ff-component-authority.css";') &&
    globals.includes('@import "./ff-hero-composition.css";') &&
    !globals.includes("v1.7j") &&
    !globals.includes("page.module.css"),
  noForbidden:
    !page.includes("data-ff-campaign-page") &&
    !page.includes("stripe.confirmPayment") &&
    !page.includes("redirectToCheckout") &&
    !page.includes("initEmbeddedCheckout") &&
    !css.includes("data-ff-campaign-page") &&
    !css.includes("stripe.confirmPayment") &&
    !css.includes("redirectToCheckout") &&
    !css.includes("initEmbeddedCheckout"),
};

const report = {
  ok: Object.values(checks).every(Boolean),
  usedCount: used.length,
  definedCount: defined.length,
  missing,
  orphan,
  checks,
};

fs.writeFileSync(path.join(app, "docs/qa/v1.7j-homepage-premium-tightening/audit-report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

if (!report.ok) process.exit(1);

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const appDir = path.join(root, "futurefunded-campaign-os-v1");

const files = {
  globals: path.join(appDir, "src/app/globals.css"),
  seriesC: path.join(appDir, "src/app/ff-series-c-skin.css"),
  componentAuthority: path.join(appDir, "src/app/ff-component-authority.css"),
  heroComposition: path.join(appDir, "src/app/ff-hero-composition.css"),
};

const report = {
  ok: true,
  checks: [],
  git: {},
};

function check(name, pass, details = "") {
  report.checks.push({ name, pass, details });
  if (!pass) report.ok = false;
}

function read(file) {
  return fs.readFileSync(file, "utf8");
}

for (const [name, file] of Object.entries(files)) {
  check(`${name} exists`, fs.existsSync(file), file);
}

const globals = read(files.globals);
const seriesC = read(files.seriesC);

const imports = [...globals.matchAll(/@import\s+["']([^"']+)["'];/g)].map((m) => m[1]);

check("globals imports Series C skin", imports.includes("./ff-series-c-skin.css"));
check("globals imports component authority", imports.includes("./ff-component-authority.css"));
check("globals imports hero composition", imports.includes("./ff-hero-composition.css"));
check("globals does not import Series B skin", !globals.includes("ff-series-b-skin.css"));
check("globals does not import old Series C flagship skin alias", !globals.includes("ff-series-c-flagship-skin.css"));

const visualSkinImports = imports.filter((item) => /ff-series-.*skin\.css$/.test(item));
check(
  "only one visual skin import is active",
  visualSkinImports.length === 1 && visualSkinImports[0] === "./ff-series-c-skin.css",
  JSON.stringify(visualSkinImports)
);

const duplicateImports = imports.filter((item, index) => imports.indexOf(item) !== index);
check("no duplicate imports", duplicateImports.length === 0, duplicateImports.join(", "));

const seriesCIndex = imports.indexOf("./ff-series-c-skin.css");
const componentIndex = imports.indexOf("./ff-component-authority.css");
const heroIndex = imports.indexOf("./ff-hero-composition.css");

check(
  "Series C import order is before component authority and hero composition",
  seriesCIndex !== -1 &&
    componentIndex !== -1 &&
    heroIndex !== -1 &&
    seriesCIndex < componentIndex &&
    componentIndex < heroIndex,
  JSON.stringify(imports)
);

check("Series C has token layer", seriesC.includes("@layer ff-series-c-tokens"));
check("Series C has component layer", seriesC.includes("@layer ff-series-c-components"));
check("Series C has hardening layer", seriesC.includes("V1.7A.1 Series C Hardening"));
check("Series C has focus-visible support", seriesC.includes("focus-visible"));
check("Series C has reduced motion support", seriesC.includes("prefers-reduced-motion"));
check("Series C has 44px touch targets", seriesC.includes("44px"));
check("Series C has tabular stat numbers", seriesC.includes("tabular-nums"));
check("Series C has white-label brand tokens", seriesC.includes("--ff-brand") && seriesC.includes("--ff-radius") && seriesC.includes("--ff-shadow"));

const forbiddenPaymentTerms = [
  "stripe.confirmPayment",
  "redirectToCheckout",
  "initEmbeddedCheckout",
  "createPaymentMethod",
  "clientSecret",
  "payment_intent",
];

for (const term of forbiddenPaymentTerms) {
  check(`Series C does not contain payment JS term: ${term}`, !seriesC.includes(term));
}

const status = execSync("git status --porcelain=v1 --untracked-files=all", {
  cwd: root,
  encoding: "utf8",
});

report.git.status_porcelain = status.trim().split("\n").filter(Boolean);

check(
  "Series C CSS is tracked or visible as untracked",
  status.includes("src/app/ff-series-c-skin.css") || execSync("git ls-files futurefunded-campaign-os-v1/src/app/ff-series-c-skin.css", {
    cwd: root,
    encoding: "utf8",
  }).trim().length > 0,
  status
);

const reportPath = path.join(appDir, "docs/qa/v1.7a-series-c-flagship-skin/audit-report.json");
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

console.log(JSON.stringify(report, null, 2));

if (!report.ok) process.exit(1);

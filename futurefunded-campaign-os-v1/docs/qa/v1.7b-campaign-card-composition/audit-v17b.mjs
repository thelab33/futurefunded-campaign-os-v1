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

const visualSkinImports = imports.filter((item) => /ff-series-.*skin\.css$/.test(item));

check("one visual skin import", visualSkinImports.length === 1, JSON.stringify(visualSkinImports));
check("active skin is ff-series-c-skin.css", visualSkinImports[0] === "./ff-series-c-skin.css", JSON.stringify(visualSkinImports));
check("component authority import present", imports.includes("./ff-component-authority.css"));
check("hero composition import present", imports.includes("./ff-hero-composition.css"));
check("Series B skin is not imported", !globals.includes("ff-series-b-skin.css"));
check("old Series C alias is not imported", !globals.includes("ff-series-c-flagship-skin.css"));

const order = [
  imports.indexOf("./ff-series-c-skin.css"),
  imports.indexOf("./ff-component-authority.css"),
  imports.indexOf("./ff-hero-composition.css"),
];

check(
  "import order is Series C -> component authority -> hero composition",
  order.every((n) => n >= 0) && order[0] < order[1] && order[1] < order[2],
  JSON.stringify(imports)
);

check("V1.7B block exists", seriesC.includes("V1.7B Campaign/Card Composition Polish"));
check("V1.7B has campaign drawer selectors", /ffDonation|ffCheckout|data-ff-donation|data-ff-checkout/.test(seriesC));
check("V1.7B has proof/card rhythm selectors", /ffProof|ffTrust|data-ff-proof|data-ff-trust/.test(seriesC));
check("V1.7B has sponsor tier selectors", /ffSponsorTier|data-ff-sponsor-tier/.test(seriesC));
check("V1.7B has homepage mobile width correction", seriesC.includes("[data-ff-page-root]:not([data-ff-campaign-page])"));
check("V1.7B keeps 44px+ targets", /min-height:\s*4[48]px/.test(seriesC));
check("V1.7B keeps reduced motion support", seriesC.includes("prefers-reduced-motion"));

const forbiddenPaymentTerms = [
  "stripe.confirmPayment",
  "redirectToCheckout",
  "initEmbeddedCheckout",
  "createPaymentMethod",
  "clientSecret",
  "payment_intent",
];

for (const term of forbiddenPaymentTerms) {
  check(`CSS does not contain payment JS term: ${term}`, !seriesC.includes(term));
}

const status = execSync("git status --porcelain=v1 --untracked-files=all", {
  cwd: root,
  encoding: "utf8",
}).trim();

report.git = {
  status_porcelain: status ? status.split("\n") : [],
};

const reportPath = path.join(appDir, "docs/qa/v1.7b-campaign-card-composition/audit-report.json");
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exit(1);

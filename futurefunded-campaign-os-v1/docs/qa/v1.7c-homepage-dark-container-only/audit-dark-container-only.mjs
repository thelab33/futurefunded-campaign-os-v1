import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const cssPath = path.join(root, "futurefunded-campaign-os-v1/src/app/page.module.css");
const css = fs.readFileSync(cssPath, "utf8");

const report = { ok: true, checks: [] };

function check(name, pass, details = "") {
  report.checks.push({ name, pass, details });
  if (!pass) report.ok = false;
}

check("dark container patch exists", css.includes("V1.7C-HOME — dark container heading contrast only"));
check("uses commandCenter container selector", css.includes(".commandCenter :where(h2)"));
check("uses architectureLead container selector", css.includes(".architectureLead :where(h2)"));
check("uses walkthrough container selector", css.includes(".walkthrough :where(h2)"));
check("uses finalCta container selector", css.includes(".finalCta :where(h2)"));
check("does not create broad .page heading selector", !css.includes(".page .commandCenter h2"));
check("does not include campaign selector", !css.includes("data-ff-campaign-page"));
check("does not include payment terms", !css.includes("stripe.confirmPayment") && !css.includes("payment_intent"));

const out = path.join(root, "futurefunded-campaign-os-v1/docs/qa/v1.7c-homepage-dark-container-only/audit-report.json");
fs.writeFileSync(out, JSON.stringify(report, null, 2));

console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exit(1);

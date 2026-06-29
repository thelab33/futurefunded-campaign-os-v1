import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

function hasAppFiles(dir) {
  return (
    fs.existsSync(path.join(dir, "package.json")) &&
    fs.existsSync(path.join(dir, "src/app/page.tsx"))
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

const outer = path.dirname(app);
const appName = path.basename(app);

const steps = [
  {
    cmd: "node",
    args: [`${appName}/docs/qa/v1.7d-homepage-source-contract/audit-source-contract.mjs`],
    label: "V1.7D source contract",
    cwd: outer,
  },
  {
    cmd: "node",
    args: [`${appName}/scripts/qa/flagship-system-audit.mjs`],
    label: "flagship static system audit",
    cwd: outer,
  },
  {
    cmd: "node",
    args: [`${appName}/docs/qa/v1.7a-series-c-flagship-skin/audit-series-c.mjs`],
    label: "Series C skin audit",
    cwd: outer,
  },
  {
    cmd: "node",
    args: [`${appName}/docs/qa/v1.7b-campaign-card-composition/audit-v17b.mjs`],
    label: "campaign composition audit",
    cwd: outer,
  },
  {
    cmd: "node",
    args: [`${appName}/docs/qa/v1.7c-homepage-dark-container-only/audit-dark-container-only.mjs`],
    label: "dark container audit",
    cwd: outer,
  },
  {
    cmd: "pnpm",
    args: ["typecheck"],
    label: "typecheck",
    cwd: app,
  },
  {
    cmd: "pnpm",
    args: ["build"],
    label: "production build",
    cwd: app,
  },
];

const results = [];

for (const step of steps) {
  console.log(`\n== ${step.label} ==`);

  const result = spawnSync(step.cmd, step.args, {
    cwd: step.cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  const pass = result.status === 0;
  results.push({ label: step.label, pass, status: result.status });

  if (!pass) {
    console.error(`\nFAILED: ${step.label}`);
    process.exit(result.status || 1);
  }
}

const report = {
  ok: results.every((item) => item.pass),
  app,
  outer,
  results,
};

const out = path.join(app, "docs/qa/v1.7d-homepage-source-contract/flagship-check-report.json");
fs.writeFileSync(out, JSON.stringify(report, null, 2));

console.log("\n== Flagship checks passed ==");
console.log(JSON.stringify(report, null, 2));

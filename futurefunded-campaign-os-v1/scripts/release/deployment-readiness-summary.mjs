#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

const requiredFiles = [
  "package.json",
  "pnpm-lock.yaml",
  "src/app/c/[slug]/page.tsx",
  "src/app/api/checkout/health/route.ts",
  "src/app/api/stripe/webhook/health/route.ts",
  "scripts/release/production-launch-gate.mjs",
  "scripts/smoke/internal-admin-smoke.mjs",
  "docs/deployment-provider-readiness.md",
  "docs/production-env-checklist.md",
  "docs/github-deployment-handoff.md",
  "docs/internal-admin-access.md",
];

const requiredPackageScripts = {
  "launch:gate": "node scripts/release/production-launch-gate.mjs",
  "smoke:internal-admin": "node scripts/smoke/internal-admin-smoke.mjs",
};

function exists(relativePath) {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function pass(label, detail = "") {
  console.log(`✅ ${label}${detail ? ` — ${detail}` : ""}`);
}

function fail(label, detail = "") {
  console.error(`❌ ${label}${detail ? ` — ${detail}` : ""}`);
}

console.log("== FutureFunded Campaign OS Deployment Readiness Summary ==");
console.log(`Working directory: ${ROOT}`);

let failed = 0;

for (const file of requiredFiles) {
  if (exists(file)) {
    pass("required file", file);
  } else {
    failed += 1;
    fail("missing required file", file);
  }
}

const packagePath = path.join(ROOT, "package.json");

if (fs.existsSync(packagePath)) {
  const packageJson = JSON.parse(fs.readFileSync(packagePath, "utf-8"));
  const scripts = packageJson.scripts || {};

  for (const [name, expected] of Object.entries(requiredPackageScripts)) {
    if (scripts[name] === expected) {
      pass("required package script", `${name} -> ${expected}`);
    } else {
      failed += 1;
      fail("missing package script", `${name} should be ${expected}`);
    }
  }
} else {
  failed += 1;
  fail("missing package.json");
}

console.log("");
console.log("Deployment provider app/root directory must be:");
console.log("futurefunded-campaign-os-v1");
console.log("");
console.log("Required predeploy command:");
console.log("pnpm launch:gate");

if (failed > 0) {
  console.log("");
  fail("deployment readiness summary failed", `${failed} issue(s)`);
  process.exit(1);
}

console.log("");
pass("deployment readiness summary passed");

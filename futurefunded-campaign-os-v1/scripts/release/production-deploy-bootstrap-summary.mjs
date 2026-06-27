#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

const requiredFiles = [
  "package.json",
  "pnpm-lock.yaml",
  "vercel.json",
  "docs/deployment-provider-readiness.md",
  "docs/production-env-checklist.md",
  "docs/github-deployment-handoff.md",
  "docs/production-deploy-bootstrap.md",
  "docs/vercel-production-bootstrap.md",
  "docs/production-promotion-checklist.md",
  "scripts/release/production-launch-gate.mjs",
  "scripts/release/deployment-readiness-summary.mjs",
  "scripts/smoke/internal-admin-smoke.mjs",
];

const requiredPackageScripts = {
  "deploy:readiness": "node scripts/release/deployment-readiness-summary.mjs",
  "deploy:bootstrap": "node scripts/release/production-deploy-bootstrap-summary.mjs",
  "launch:gate": "node scripts/release/production-launch-gate.mjs",
};

const expectedVercelConfig = {
  framework: "nextjs",
  installCommand: "pnpm install",
  buildCommand: "pnpm build",
};

function exists(relativePath) {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relativePath), "utf-8"));
}

function pass(label, detail = "") {
  console.log(`✅ ${label}${detail ? ` — ${detail}` : ""}`);
}

function fail(label, detail = "") {
  console.error(`❌ ${label}${detail ? ` — ${detail}` : ""}`);
}

console.log("== FutureFunded Campaign OS Production Deploy Bootstrap Summary ==");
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

if (exists("package.json")) {
  const packageJson = readJson("package.json");
  const scripts = packageJson.scripts || {};

  for (const [name, expected] of Object.entries(requiredPackageScripts)) {
    if (scripts[name] === expected) {
      pass("required package script", `${name} -> ${expected}`);
    } else {
      failed += 1;
      fail("missing package script", `${name} should be ${expected}`);
    }
  }
}

if (exists("vercel.json")) {
  const vercelJson = readJson("vercel.json");

  for (const [key, expected] of Object.entries(expectedVercelConfig)) {
    if (vercelJson[key] === expected) {
      pass("vercel config", `${key} = ${expected}`);
    } else {
      failed += 1;
      fail("vercel config mismatch", `${key} should be ${expected}`);
    }
  }
}

console.log("");
console.log("Chosen provider:");
console.log("Vercel");
console.log("");
console.log("GitHub repository:");
console.log("thelab33/futurefunded-campaign-os-v1");
console.log("");
console.log("Production branch:");
console.log("master");
console.log("");
console.log("Provider root directory:");
console.log("futurefunded-campaign-os-v1");
console.log("");
console.log("Provider build command:");
console.log("pnpm build");
console.log("");
console.log("Required local pre-promotion command:");
console.log("pnpm launch:gate");

if (failed > 0) {
  console.log("");
  fail("production deploy bootstrap summary failed", `${failed} issue(s)`);
  process.exit(1);
}

console.log("");
pass("production deploy bootstrap summary passed");

#!/usr/bin/env node

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PORT = process.env.LAUNCH_GATE_PORT || process.env.PORT || "3000";
const BASE_URL = (
  process.env.LAUNCH_GATE_BASE_URL ||
  process.env.INTERNAL_ADMIN_BASE_URL ||
  `http://localhost:${PORT}`
).replace(/\/+$/, "");
const CAMPAIGN_SLUG = process.env.LAUNCH_GATE_CAMPAIGN_SLUG || "connect-atx-elite";
const START_LOG = process.env.LAUNCH_GATE_START_LOG || "/tmp/futurefunded-launch-gate-next-start.log";

const results = [];
let serverProcess;

function logStep(title) {
  console.log(`\n== ${title} ==`);
}

function pass(label, detail = "") {
  results.push({ label, status: "PASS", detail });
  console.log(`✅ ${label}${detail ? ` — ${detail}` : ""}`);
}

function warn(label, detail = "") {
  results.push({ label, status: "WARN", detail });
  console.log(`⚠️ ${label}${detail ? ` — ${detail}` : ""}`);
}

function fail(label, detail = "") {
  results.push({ label, status: "FAIL", detail });
  console.error(`❌ ${label}${detail ? ` — ${detail}` : ""}`);
}

function run(command, args, label, options = {}) {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    stdio: "inherit",
    shell: false,
    env: {
      ...process.env,
      ...options.env,
    },
  });

  if (result.status !== 0) {
    fail(label, `${command} ${args.join(" ")} exited ${result.status}`);
    process.exit(result.status || 1);
  }

  pass(label);
}

function readEnvFile(filename) {
  const fullPath = path.join(ROOT, filename);
  if (!fs.existsSync(fullPath)) return {};

  const values = {};

  for (const rawLine of fs.readFileSync(fullPath, "utf-8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;

    const [key, ...rest] = line.split("=");
    values[key.trim()] = rest.join("=").trim().replace(/^['"]|['"]$/g, "");
  }

  return values;
}

const fileEnv = {
  ...readEnvFile(".env"),
  ...readEnvFile(".env.local"),
};

function envValue(key) {
  return process.env[key] || fileEnv[key] || "";
}

function redactSecrets(value) {
  return String(value)
    .replace(/([?&]token=)[^&\s]+/gi, "$1<redacted>")
    .replace(/(FUTUREFUNDED_INTERNAL_LEDGER_TOKEN=)[^\s]+/gi, "$1<redacted>");
}


const internalToken =
  envValue("FUTUREFUNDED_INTERNAL_LEDGER_TOKEN") ||
  envValue("INTERNAL_ADMIN_TOKEN") ||
  envValue("FUTUREFUNDED_INTERNAL_ADMIN_TOKEN");

function urlFor(route, params = {}) {
  const url = new URL(route, BASE_URL);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && `${value}`.length) {
      url.searchParams.set(key, `${value}`);
    }
  }

  return url;
}

async function request(url, method = "HEAD") {
  let response = await fetch(url, {
    method,
    redirect: "manual",
  });

  if (response.status === 405 && method === "HEAD") {
    response = await fetch(url, {
      method: "GET",
      redirect: "manual",
    });
  }

  return response;
}

async function expectStatus(route, allowedStatuses, label, params = {}) {
  const url = urlFor(route, params);
  const response = await request(url);

  if (!allowedStatuses.includes(response.status)) {
    fail(label, `${redactSecrets(`${url.pathname}${url.search}`)} returned ${response.status}; expected ${allowedStatuses.join(" or ")}`);
    process.exit(1);
  }

  pass(label, `${response.status} ${redactSecrets(`${url.pathname}${url.search}`)}`);
  return response;
}

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await request(urlFor("/"), "GET");
      if (response.status >= 200 && response.status < 500) {
        pass("production server ready", BASE_URL);
        return;
      }
    } catch {
      // keep waiting
    }

    if (serverProcess && serverProcess.exitCode !== null) {
      fail("next start exited early", `see ${START_LOG}`);
      if (fs.existsSync(START_LOG)) {
        console.error(fs.readFileSync(START_LOG, "utf-8"));
      }
      process.exit(1);
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  fail("production server readiness timeout", BASE_URL);
  if (fs.existsSync(START_LOG)) {
    console.error(fs.readFileSync(START_LOG, "utf-8"));
  }
  process.exit(1);
}

function startServer() {
  fs.writeFileSync(START_LOG, "", "utf-8");

  const out = fs.openSync(START_LOG, "a");
  serverProcess = spawn("pnpm", ["exec", "next", "start", "-p", PORT], {
    cwd: ROOT,
    stdio: ["ignore", out, out],
    detached: false,
    env: process.env,
  });

  pass("next start launched", `pid ${serverProcess.pid}`);
}

function stopServer() {
  if (serverProcess && serverProcess.exitCode === null) {
    serverProcess.kill("SIGTERM");
  }
}

process.on("exit", stopServer);
process.on("SIGINT", () => {
  stopServer();
  process.exit(130);
});
process.on("SIGTERM", () => {
  stopServer();
  process.exit(143);
});

function printSummary() {
  const failed = results.filter((item) => item.status === "FAIL").length;
  const warned = results.filter((item) => item.status === "WARN").length;
  const passed = results.filter((item) => item.status === "PASS").length;

  console.log("\n== Launch gate summary ==");
  console.log(`Passed: ${passed}`);
  console.log(`Warnings: ${warned}`);
  console.log(`Failed: ${failed}`);

  if (failed > 0) {
    console.log("\n❌ Launch gate failed.");
    process.exit(1);
  }

  if (warned > 0) {
    console.log("\n⚠️ Launch gate passed with warnings.");
  } else {
    console.log("\n✅ Launch gate passed. Campaign OS is safe to deploy from this gate.");
  }
}

async function main() {
  console.log("== FutureFunded Campaign OS Production Launch Gate ==");
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Campaign slug: ${CAMPAIGN_SLUG}`);
  console.log(internalToken ? "Internal token detected. Token value will not be printed." : "No internal token detected.");

  logStep("Static checks");
  run("pnpm", ["typecheck"], "typecheck passed");
  run("pnpm", ["build"], "production build passed");

  logStep("Production server");
  startServer();
  await waitForServer();

  logStep("Internal admin smoke");
  run(
    "node",
    ["scripts/smoke/internal-admin-smoke.mjs"],
    "internal admin smoke passed",
    {
      env: {
        INTERNAL_ADMIN_BASE_URL: BASE_URL,
        INTERNAL_ADMIN_CAMPAIGN_SLUG: CAMPAIGN_SLUG,
      },
    },
  );

  logStep("Public and platform route checks");
  await expectStatus(`/c/${encodeURIComponent(CAMPAIGN_SLUG)}`, [200], "public campaign route responds");
  await expectStatus("/api/checkout/health", [200], "checkout health route responds");
  await expectStatus("/api/stripe/webhook/health", [200], "webhook health route responds");
  await expectStatus(`/api/campaign/${encodeURIComponent(CAMPAIGN_SLUG)}/ledger`, [200, 403, 404], "campaign ledger diagnostic route responds");

  logStep("Protection checks");
  const exportResponse = await expectStatus(
    "/internal/ledger/export",
    [403],
    "protected CSV export remains 403 without token",
    {
      slug: CAMPAIGN_SLUG,
      limit: "10",
    },
  );

  const exportContentType = exportResponse.headers.get("content-type") || "";
  if (!exportContentType.toLowerCase().includes("text/plain")) {
    warn("protected export content-type", exportContentType || "missing content-type");
  } else {
    pass("protected export content-type", exportContentType);
  }

  if (internalToken) {
    const tokenizedExport = await expectStatus(
      "/internal/ledger/export",
      [200],
      "authenticated CSV export responds",
      {
        slug: CAMPAIGN_SLUG,
        limit: "10",
        token: internalToken,
      },
    );

    const csvType = tokenizedExport.headers.get("content-type") || "";
    if (!csvType.toLowerCase().includes("text/csv")) {
      fail("authenticated CSV export content-type", csvType || "missing content-type");
      process.exit(1);
    }

    pass("authenticated CSV export content-type", csvType);
  } else {
    warn("authenticated CSV export skipped", "no internal token configured");
  }

  stopServer();

  printSummary();
}

main().catch((error) => {
  fail("launch gate crashed", error instanceof Error ? error.message : String(error));
  stopServer();
  printSummary();
});

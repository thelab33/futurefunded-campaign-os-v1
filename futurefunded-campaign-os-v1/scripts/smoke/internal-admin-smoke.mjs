#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DEFAULT_SLUG = process.env.INTERNAL_ADMIN_CAMPAIGN_SLUG || "connect-atx-elite";
const BASE_URL = (
  process.env.INTERNAL_ADMIN_BASE_URL ||
  process.env.FF_BASE_URL ||
  `http://localhost:${process.env.PORT || "3000"}`
).replace(/\/+$/, "");

function readEnvFile(filename) {
  const fullPath = path.join(ROOT, filename);
  if (!fs.existsSync(fullPath)) return {};

  const values = {};

  for (const rawLine of fs.readFileSync(fullPath, "utf-8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;

    const [key, ...rest] = line.split("=");
    const value = rest.join("=").trim().replace(/^['"]|['"]$/g, "");
    values[key.trim()] = value;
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

const token =
  envValue("FUTUREFUNDED_INTERNAL_LEDGER_TOKEN") ||
  envValue("INTERNAL_ADMIN_TOKEN") ||
  envValue("FUTUREFUNDED_INTERNAL_ADMIN_TOKEN");

function withQuery(route, params = {}) {
  const url = new URL(route, BASE_URL);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && `${value}`.length) {
      url.searchParams.set(key, value);
    }
  }

  return `${url.pathname}${url.search}`;
}

async function request(route) {
  const url = `${BASE_URL}${route}`;
  let response = await fetch(url, {
    method: "HEAD",
    redirect: "manual",
  });

  if (response.status === 405) {
    response = await fetch(url, {
      method: "GET",
      redirect: "manual",
    });
  }

  return {
    route,
    status: response.status,
    contentType: response.headers.get("content-type") || "",
  };
}

function expectStatus(result, allowedStatuses, label) {
  if (!allowedStatuses.includes(result.status)) {
    throw new Error(
      `${label} failed: ${redactSecrets(result.route)} returned ${result.status}; expected ${allowedStatuses.join(" or ")}`,
    );
  }

  console.log(`✅ ${label}: ${result.status} ${redactSecrets(result.route)}`);
}

async function main() {
  console.log("== FutureFunded internal admin smoke ==");
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Campaign slug: ${DEFAULT_SLUG}`);
  console.log(token ? "Internal token detected. Token value will not be printed." : "No internal token detected.");

  const internalRoutesWithoutToken = [
    "/internal",
    withQuery("/internal/campaign", { slug: DEFAULT_SLUG }),
    withQuery("/internal/activity", { slug: DEFAULT_SLUG, limit: "10" }),
    withQuery("/internal/insights", { slug: DEFAULT_SLUG, limit: "10" }),
    "/internal/readiness",
    "/internal/health",
    withQuery("/internal/ledger", { slug: DEFAULT_SLUG, limit: "10" }),
  ];

  const internalRoutesWithToken = token
    ? [
        withQuery("/internal", { token }),
        withQuery("/internal/campaign", { slug: DEFAULT_SLUG, token }),
        withQuery("/internal/activity", { slug: DEFAULT_SLUG, limit: "10", token }),
        withQuery("/internal/insights", { slug: DEFAULT_SLUG, limit: "10", token }),
        withQuery("/internal/readiness", { token }),
        withQuery("/internal/health", { token }),
        withQuery("/internal/ledger", { slug: DEFAULT_SLUG, limit: "10", token }),
      ]
    : [];

  if (internalRoutesWithToken.length) {
    for (const route of internalRoutesWithToken) {
      const result = await request(route);
      expectStatus(result, [200], "authenticated internal route");
    }
  } else {
    for (const route of internalRoutesWithoutToken) {
      const result = await request(route);
      expectStatus(result, [200, 403], "local/protected internal route");
    }
  }

  for (const route of [
    "/api/stripe/webhook/health",
    `/api/campaign/${encodeURIComponent(DEFAULT_SLUG)}/ledger`,
  ]) {
    const result = await request(route);
    expectStatus(result, [200, 403, 404], "supporting diagnostic route");
  }

  const exportWithoutToken = withQuery("/internal/ledger/export", {
    slug: DEFAULT_SLUG,
    limit: "10",
  });
  const exportWithoutTokenResult = await request(exportWithoutToken);
  expectStatus(exportWithoutTokenResult, [403], "protected CSV export without token");

  if (token) {
    const exportWithToken = withQuery("/internal/ledger/export", {
      slug: DEFAULT_SLUG,
      limit: "10",
      token,
    });
    const exportWithTokenResult = await request(exportWithToken);
    expectStatus(exportWithTokenResult, [200], "authenticated CSV export");

    if (!exportWithTokenResult.contentType.toLowerCase().includes("text/csv")) {
      throw new Error(
        `authenticated CSV export returned ${exportWithTokenResult.contentType || "no content-type"} instead of text/csv`,
      );
    }

    console.log("✅ authenticated CSV export content-type is text/csv");
  }

  console.log("✅ Internal admin smoke passed.");
}

main().catch((error) => {
  console.error("❌ Internal admin smoke failed.");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

import fs from "node:fs";
import net from "node:net";
import readline from "node:readline";
import { spawn } from "node:child_process";
import { homedir } from "node:os";
import path from "node:path";

const ORIGIN = "http://127.0.0.1:3400";
const SLUG = "connect-atx-elite";

const CONFIG_PATH = path.join(
  homedir(),
  ".futurefunded-canonical-test.json"
);

let listener;
let app;
let timer;
let stopping = false;
let started = false;

function redact(value) {
  return String(value)
    .replace(
      /(?:sk|rk|pk)_(?:test|live)_[A-Za-z0-9]+/g,
      "[REDACTED]"
    )
    .replace(
      /whsec_[A-Za-z0-9]+/g,
      "[REDACTED]"
    )
    .replace(
      /postgres(?:ql)?:\/\/\S+/gi,
      "[REDACTED]"
    );
}

function shutdown(code = 0) {
  if (stopping) return;

  stopping = true;

  clearTimeout(timer);

  listener?.kill("SIGTERM");

  if (app?.pid) {
    try {
      process.kill(-app.pid, "SIGTERM");
    } catch {}
  }

  process.exitCode = code;
}

function fail(message) {
  console.error("BLOCKED:", redact(message));
  shutdown(1);
}

function need(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function verifyPort() {
  await new Promise((resolve, reject) => {
    const server = net.createServer();

    server.once("error", () => {
      reject(new Error(
        "Port 3400 is occupied. " +
        "Stop the existing application first."
      ));
    });

    server.listen(3400, "127.0.0.1", () => {
      server.close(resolve);
    });
  });
}

function supportedEvents() {
  const source = fs.readFileSync(
    "src/server/donations/live/store.ts",
    "utf8"
  );

  const match = source.match(
    /export const supportedEvents\s*=\s*new Set\(\[([\s\S]*?)\]\)/
  );

  need(
    match,
    "Canonical supported event contract missing."
  );

  const events = [
    ...match[1].matchAll(
      /"([a-z_]+\.[a-z_.]+)"/g
    )
  ].map(match => match[1]);

  need(
    events.includes("payment_intent.succeeded") &&
    events.includes("checkout.session.completed") &&
    events.includes("charge.refunded"),
    "Required payment events missing."
  );

  return [...new Set(events)];
}

function attachOutput(stream, callback) {
  readline.createInterface({
    input: stream
  }).on("line", callback);
}

async function main() {
  console.log("========================================");
  console.log("FUTUREFUNDED — CANONICAL DEVELOPMENT");
  console.log("========================================");

  need(
    fs.existsSync(CONFIG_PATH),
    "Private canonical runtime configuration missing."
  );

  const config = JSON.parse(
    fs.readFileSync(CONFIG_PATH, "utf8")
  );

  const key =
    config.FF_PRODUCTION_TEST_STRIPE_KEY;

  const account =
    config.FF_PRODUCTION_TEST_STRIPE_ACCOUNT;

  need(
    /^sk_test_[A-Za-z0-9]+$/.test(key || ""),
    "Stripe test key required."
  );

  need(
    /^acct_[A-Za-z0-9]+$/.test(account || ""),
    "Stripe account required."
  );

  need(
    config.FF_PAYMENT_MODE === "test" &&
    config.FF_LIVE_CHECKOUT_ENABLED === "0",
    "Unsafe payment configuration."
  );

  const db = new URL(
    config.FF_LOCAL_TEST_DATABASE_URL
  );

  need(
    db.pathname === "/futurefunded_primary_test",
    "Unexpected test database."
  );

  const tenants = JSON.parse(
    config.FF_PRODUCTION_TEST_TENANTS
  );

  need(
    typeof tenants[SLUG] === "string",
    "Campaign tenant registration missing."
  );

  await verifyPort();

  console.log("Port 3400: AVAILABLE");
  console.log("Private configuration: PASS");
  console.log("Isolated test ledger: PASS");

  const response = await fetch(
    "https://api.stripe.com/v1/account",
    {
      headers: {
        Authorization: `Bearer ${key}`
      },
      signal: AbortSignal.timeout(15000)
    }
  );

  need(response.ok, "Stripe authentication failed.");

  const provider = await response.json();

  need(
    provider.id === account,
    "Stripe account identity mismatch."
  );

  need(
    provider.charges_enabled === true ||
    (
      provider.id === "acct_1UbbQyPxk6E3yEuI" &&
      config.FF_PAYMENT_MODE === "test" &&
      config.FF_LIVE_CHECKOUT_ENABLED === "0"
    ),
    "Stripe charges are disabled."
  );

  console.log("Stripe account identity: MATCH");

  const events = supportedEvents();

  console.log(
    "Canonical financial events:",
    events.length
  );

  const env = {
    ...process.env,
    ...config,

    NODE_ENV: "development",

    FF_PAYMENT_MODE: "test",
    FF_LIVE_CHECKOUT_ENABLED: "0",
    FF_PRODUCTION_TEST_CHECKOUT_ENABLED: "1",

    FF_LOCAL_TEST_ORIGIN: ORIGIN,
    FF_PAYMENT_DIAGNOSTICS: "1"
  };

  // Local confirmation links must return to this running campaign.
  env.FF_NEWSLETTER_ORIGIN = ORIGIN;
  if (!env.RESEND_API_KEY && env.FF_PLATFORM_MAIL_KEY) {
    env.RESEND_API_KEY = env.FF_PLATFORM_MAIL_KEY;
  }
  if (!env.FF_NEWSLETTER_FROM_EMAIL && !env.FF_M3_FROM_EMAIL && env.FF_PLATFORM_MAIL_FROM) {
    env.FF_NEWSLETTER_FROM_EMAIL = env.FF_PLATFORM_MAIL_FROM;
  }

  delete env.VERCEL;
  delete env.VERCEL_ENV;

  listener = spawn("stripe", [
    "listen",
    "--events", events.join(","),
    "--events-from", "@self",
    "--forward-to",
    `${ORIGIN}/api/donations/webhook`
  ], {
    env: {
      ...process.env,
      STRIPE_API_KEY: key
    },
    stdio: ["ignore", "pipe", "pipe"]
  });

  timer = setTimeout(() => {
    fail("Stripe listener startup timed out.");
  }, 60000);

  let signingSecret = "";
  let listenerReady = false;

  function receive(line) {
    console.log(redact(line));

    if (started || stopping) return;

    const secret = line.match(
      /whsec_[A-Za-z0-9]+/
    );

    if (secret) {
      signingSecret = secret[0];
    }

    if (/Ready!/i.test(line)) {
      listenerReady = true;
    }

    if (!listenerReady || !signingSecret) {
      return;
    }

    started = true;

    clearTimeout(timer);

    env.FF_LOCAL_TEST_WEBHOOK_SECRET =
      signingSecret;

    env.FF_LOCAL_TEST_WEBHOOK_FORWARDING =
      "1";

    console.log("Stripe webhook listener: READY");
    console.log("Webhook signing secret: LOADED");
    console.log("Payment mode: TEST");
    console.log("Live payments: DISABLED");

    app = spawn("npm", [
      "run", "dev", "--",
      "--hostname", "127.0.0.1",
      "--port", "3400"
    ], {
      env,
      detached: true,
      stdio: ["ignore", "pipe", "pipe"]
    });

    for (const stream of [
      app.stdout,
      app.stderr
    ]) {
      attachOutput(stream, line => {
        console.log(redact(line));
      });
    }

    app.on("error", error => {
      fail(error.message);
    });

    app.on("exit", code => {
      shutdown(code ?? 1);
    });

    console.log("");
    console.log("Campaign:");
    console.log(`${ORIGIN}/c/${SLUG}`);
    console.log("");
  }

  for (const stream of [
    listener.stdout,
    listener.stderr
  ]) {
    attachOutput(stream, receive);
  }

  listener.on("error", error => {
    fail(error.message);
  });

  listener.on("exit", code => {
    if (!stopping) {
      fail(`Stripe listener exited: ${code}`);
    }
  });
}

process.on("SIGINT", () => shutdown());
process.on("SIGTERM", () => shutdown());

main().catch(error => {
  fail(error.message);
});

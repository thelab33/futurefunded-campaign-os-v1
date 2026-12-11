import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSource } from "../cli/campaign-loader.mjs";

const config = loadSource(
  "src/server/donations/live/config.ts",
  {
    "@/server/donations/live/public": {
      publicGivingDetails: () => ({
        recipient: "Synthetic fixture"
      })
    }
  }
);

const fixture = {
  NODE_ENV: "production",
  FF_PAYMENT_MODE: "test",
  FF_LIVE_CHECKOUT_ENABLED: "0",
  FF_PRODUCTION_TEST_CHECKOUT_ENABLED: "1",
  FF_LOCAL_TEST_WEBHOOK_FORWARDING: "1",
  FF_LOCAL_TEST_ORIGIN: "http://127.0.0.1:3400",
  FF_LOCAL_TEST_WEBHOOK_SECRET: "whsec_Fixture",
  FF_LOCAL_TEST_DATABASE_URL:
    "postgresql://fixture:fixture@local-fixture.invalid/test?sslmode=verify-full",
  FF_TEST_STRIPE_KEY: "sk_test_Fixture",
  FF_TEST_STRIPE_ACCOUNT: "acct_Fixture",
  FF_TEST_CHECKOUT_SECRET: "a".repeat(64),
  FF_TEST_CHECKOUT_TENANTS: JSON.stringify({
    "connect-atx-elite": "fixture-tenant"
  })
};

function settings(overrides = {}, enabled = true) {
  const original = process.env;

  try {
    process.env = {
      ...fixture,
      ...overrides
    };

    return config.liveCheckoutSettings(enabled);
  } finally {
    process.env = original;
  }
}

test("local production build supports canonical test checkout", () => {
  const result = settings();
  assert.ok(result);
  assert.equal(result.account, "acct_Fixture");
  assert.equal(result.origin, "http://127.0.0.1:3400");
});

test("local development supports the same payment configuration", () => {
  assert.ok(settings({ NODE_ENV: "development" }));
});

test("local live-money execution is denied", () => {
  assert.equal(settings({
    FF_PAYMENT_MODE: "live",
    FF_LIVE_CHECKOUT_ENABLED: "1"
  }), null);
});

test("missing explicit payment mode is denied", () => {
  assert.equal(settings({
    FF_PAYMENT_MODE: ""
  }), null);
});

test("conflicting live switch is denied", () => {
  assert.equal(settings({
    FF_LIVE_CHECKOUT_ENABLED: "1"
  }), null);
});

test("preview hosting cannot activate local checkout", () => {
  assert.equal(settings({
    VERCEL: "1",
    VERCEL_ENV: "preview"
  }), null);
});

test("live Stripe key cannot be used in test mode", () => {
  assert.equal(settings({
    FF_TEST_STRIPE_KEY: "sk_live_Fixture"
  }), null);
});

test("local webhook forwarding is required", () => {
  assert.equal(settings({
    FF_LOCAL_TEST_WEBHOOK_FORWARDING: "0"
  }), null);
});

test("foreign return origin is denied", () => {
  assert.equal(settings({
    FF_LOCAL_TEST_ORIGIN: "https://foreign.invalid"
  }), null);
});

test("missing tenant mapping is denied", () => {
  assert.equal(settings({
    FF_TEST_CHECKOUT_TENANTS: "{}"
  }), null);
});

test("database without verified TLS is denied", () => {
  assert.equal(settings({
    FF_LOCAL_TEST_DATABASE_URL:
      "postgresql://fixture:fixture@local-fixture.invalid/test"
  }), null);
});

test("partial canonical credentials cannot mix with legacy profile", () => {
  assert.equal(settings({
    FF_PRODUCTION_TEST_STRIPE_KEY: "sk_test_Other"
  }), null);
});

test("disabled checkout preserves configured financial read runtime", () => {
  const overrides = {
    FF_PRODUCTION_TEST_CHECKOUT_ENABLED: "0"
  };

  assert.equal(settings(overrides, true), null);
  assert.ok(settings(overrides, false));
});

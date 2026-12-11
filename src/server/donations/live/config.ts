import "server-only";
import { publicGivingDetails } from "./public";

export type LiveCheckoutSettings = {
  key: string;
  webhookSecret: string;
  account: string;
  origin: string;
  databaseUrl: string;
  secret: string;
  tenants: Record<string, string>;
  webhookId: string;
  connectedPlatform?: string;
  connectedRecipient?: string;
};

export const stripeVersion = "2025-09-30.clover";
export const liveOrigin = "https://getfuturefunded.com";

/** Never interpret an absent or unknown payment mode as live. */
export function productionPaymentMode(): "test" | "live" {
  const mode = process.env.FF_PAYMENT_MODE;
  if (mode !== "test" && mode !== "live") {
    throw new Error("Explicit FF_PAYMENT_MODE is required");
  }
  return mode;
}

const slugPattern = /^[a-z0-9][a-z0-9-]{1,79}$/;
const accountPattern = /^acct_[A-Za-z0-9]+$/;
const webhookPattern = /^whsec_[A-Za-z0-9]+$/;
const endpointPattern = /^we_[A-Za-z0-9]+$/;
const secretPattern = /^[a-f0-9]{64}$/;

function value(name: string): string {
  return process.env[name]?.trim() ?? "";
}

// Only fixed reason codes and variable names are logged, never values.
function reject(reason: string): null {
  if (process.env.NODE_ENV === "development") {
    console.warn("[FF_PAYMENT_CONFIG]", reason);
  }
  return null;
}

function parseTenants(raw: string): Record<string, string> | null {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const entries = Object.entries(parsed);
  if (entries.length === 0 || entries.length > 100) return null;
  const tenants: Record<string, string> = Object.create(null);
  for (const [slug, tenant] of entries) {
    if (!slugPattern.test(slug) || typeof tenant !== "string" || !slugPattern.test(tenant)) return null;
    tenants[slug] = tenant;
  }
  return tenants;
}

function localOrigin(raw: string): string | null {
  const url = new URL(raw);
  // The current canonical Stripe transport recognizes this exact loopback form.
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
  return url.origin;
}

function database(raw: string): URL | null {
  const db = new URL(raw);
  if (!["postgres:", "postgresql:"].includes(db.protocol) || !db.hostname ||
      !db.username || !db.password || !db.pathname.slice(1) || db.hash ||
      db.searchParams.getAll("sslmode").length !== 1 ||
      db.searchParams.get("sslmode") !== "verify-full" ||
      db.searchParams.has("ssl") || db.searchParams.has("uselibpqcompat") ||
      ["localhost", "127.0.0.1", "[::1]"].includes(db.hostname)) return null;
  return db;
}

function databaseIdentity(db: URL): string {
  // Pooler and direct Neon endpoints can refer to the same database.
  return `${db.hostname.toLowerCase().replace("-pooler.", ".")}:${db.port || "5432"}/${decodeURIComponent(db.pathname.slice(1))}`;
}

function overlapsDatabase(db: URL, names: string[]): boolean {
  return names.some(name => {
    const raw = value(name);
    return raw !== "" && databaseIdentity(new URL(raw)) === databaseIdentity(db);
  });
}

/**
 * Canonical direct-account settings. Account ownership, ledger registration,
 * recipient approval and provider readiness are checked by downstream services.
 * The legacy local profile is a configuration compatibility path, not a second
 * engine or a migration of legacy financial records.
 */
export function liveCheckoutSettings(requireEnabled = false): LiveCheckoutSettings | null {
  try {
    const mode = value("FF_PAYMENT_MODE");
    if (mode !== "test" && mode !== "live") return reject("explicit_payment_mode_required");
    const test = productionPaymentMode() === "test";
    const hosted = process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production";
    const local = test && !process.env.VERCEL && !process.env.VERCEL_ENV &&
      ["development", "test", "production"].includes(process.env.NODE_ENV ?? "");
    if (!hosted && !local) return reject("unsupported_runtime");
    if (test && value("FF_LIVE_CHECKOUT_ENABLED") !== "0") return reject("live_switch_must_be_disabled");

    let key: string, account: string, secret: string, webhookSecret: string;
    let webhookId: string, databaseUrl: string, rawTenants: string, origin: string;

    if (local) {
      // Select a complete credential/mapping profile; never combine keys and
      // account IDs from two profiles. Partial canonical profiles fail closed.
      const canonicalNames = ["FF_PRODUCTION_TEST_STRIPE_KEY", "FF_PRODUCTION_TEST_STRIPE_ACCOUNT",
        "FF_PRODUCTION_TEST_CHECKOUT_SECRET", "FF_PRODUCTION_TEST_TENANTS"];
      const canonical = canonicalNames.some(name => value(name) !== "");
      const names = canonical ? canonicalNames : ["FF_TEST_STRIPE_KEY", "FF_TEST_STRIPE_ACCOUNT",
        "FF_TEST_CHECKOUT_SECRET", "FF_TEST_CHECKOUT_TENANTS"];
      if (names.some(name => !value(name))) return reject("incomplete_local_payment_profile");
      [key, account, secret, rawTenants] = names.map(value);
      const parsedOrigin = localOrigin(value("FF_LOCAL_TEST_ORIGIN") || value("FF_TEST_CHECKOUT_ORIGIN"));
      if (!parsedOrigin) return reject("invalid_local_origin");
      origin = parsedOrigin;
      // CLI forwarding uses a local secret, not a hosted endpoint secret.
      webhookSecret = value("FF_LOCAL_TEST_WEBHOOK_SECRET");
      webhookId = ""; // Not a Stripe resource; unused by the local CLI transport.
      if (!webhookSecret || webhookSecret === value("FF_PRODUCTION_TEST_WEBHOOK_SECRET") ||
          webhookSecret === value("FF_LIVE_STRIPE_WEBHOOK_SECRET")) return reject("local_webhook_secret_required");
      // Explicitly select the isolated DB for the canonical ledger. Do not silently
      // adopt a legacy DB just because it accepts a connection.
      databaseUrl = value("FF_LOCAL_TEST_DATABASE_URL");
      if (!databaseUrl) return reject("FF_LOCAL_TEST_DATABASE_URL_required");
      if (requireEnabled && value("FF_LOCAL_TEST_WEBHOOK_FORWARDING") !== "1") return reject("local_webhook_forwarding_required");
      if (requireEnabled && (value("FF_PRODUCTION_TEST_CHECKOUT_ENABLED") !== "1" || !publicGivingDetails()))
        return reject("test_checkout_switch_or_recipient_details");
    } else {
      origin = liveOrigin;
      if (value("FF_LIVE_CHECKOUT_ORIGIN") !== origin) return reject("invalid_hosted_origin");
      if (test) {
        key = value("FF_PRODUCTION_TEST_STRIPE_KEY");
        account = value("FF_PRODUCTION_TEST_STRIPE_ACCOUNT");
        secret = value("FF_PRODUCTION_TEST_CHECKOUT_SECRET");
        webhookSecret = value("FF_PRODUCTION_TEST_WEBHOOK_SECRET");
        webhookId = value("FF_PRODUCTION_TEST_WEBHOOK_ID");
        databaseUrl = value("FF_PRODUCTION_TEST_DATABASE_URL");
        rawTenants = value("FF_PRODUCTION_TEST_TENANTS");
        if (requireEnabled && (value("FF_PRODUCTION_TEST_CHECKOUT_ENABLED") !== "1" || !publicGivingDetails()))
          return reject("test_checkout_switch_or_recipient_details");
      } else {
        key = value("FF_LIVE_STRIPE_KEY");
        account = value("FF_LIVE_STRIPE_ACCOUNT");
        secret = value("FF_LIVE_CHECKOUT_SECRET");
        webhookSecret = value("FF_LIVE_STRIPE_WEBHOOK_SECRET");
        webhookId = value("FF_LIVE_STRIPE_WEBHOOK_ID");
        databaseUrl = value("FF_LIVE_CHECKOUT_DATABASE_URL");
        rawTenants = value("FF_LIVE_CHECKOUT_TENANTS");
        // Preserve the existing live activation authorization contract.
        if (requireEnabled && (value("FF_LIVE_CHECKOUT_ENABLED") !== "1" ||
            value("FF_LIVE_CHECKOUT_RELEASE") !== "connect-atx-elite-v1" || !publicGivingDetails()))
          return reject("live_activation_not_authorized");
      }
    }

    if (!(test ? /^sk_test_[A-Za-z0-9]+$/ : /^sk_live_[A-Za-z0-9]+$/).test(key)) return reject("invalid_stripe_key_mode");
    if (!accountPattern.test(account)) return reject("invalid_stripe_account");
    if (!webhookPattern.test(webhookSecret)) return reject("invalid_webhook_secret");
    if (!local && !endpointPattern.test(webhookId)) return reject("invalid_hosted_webhook_id");
    if (!secretPattern.test(secret)) return reject("invalid_checkout_secret");
    const db = database(databaseUrl);
    if (!db) return reject("invalid_database_tls_configuration");
    if (local && overlapsDatabase(db, ["FF_PRODUCTION_TEST_DATABASE_URL", "FF_LIVE_CHECKOUT_DATABASE_URL"]))
      return reject("local_database_overlaps_hosted_ledger");
    if (hosted && test && overlapsDatabase(db, ["FF_LIVE_CHECKOUT_DATABASE_URL", "FF_LOCAL_TEST_DATABASE_URL"]))
      return reject("hosted_test_database_overlaps_other_ledger");
    if (hosted && !test && overlapsDatabase(db, ["FF_PRODUCTION_TEST_DATABASE_URL", "FF_LOCAL_TEST_DATABASE_URL"]))
      return reject("live_database_overlaps_test_ledger");
    const tenants = parseTenants(rawTenants);
    if (!tenants) return reject("invalid_tenant_mapping");
    return { key, webhookSecret, account, origin, databaseUrl, secret, tenants, webhookId };
  } catch {
    return reject("invalid_configuration_format");
  }
}

/** Direct test authorization is independent of live launch approval. */
export function directTestAuthorized(s: LiveCheckoutSettings): boolean {
  return !s.connectedPlatform && /^sk_test_[A-Za-z0-9]+$/.test(s.key) &&
    process.env.FF_PAYMENT_MODE === "test" &&
    process.env.FF_LIVE_CHECKOUT_ENABLED === "0" &&
    process.env.FF_PRODUCTION_TEST_CHECKOUT_ENABLED === "1";
}

import { productionOrganizerMail } from "./production-mail-config";
import "server-only";

/**
 * FutureFunded Organizer Authority V1.
 *
 * Production configuration boundary.
 *
 * This module does not enable organizer authentication,
 * create accounts, connect to PostgreSQL, or modify
 * the existing development Studio.
 */

export type ProductionOrganizerConfig = Readonly<{
  origin: string;
  databaseUrl: string;
  authSecret: string;
  emailApiKey: string;
  fromEmail: string;
}>;

const ORIGIN = "https://getfuturefunded.com";
const RELEASE = "organizer-authority-v1";

function validDatabaseUrl(raw: string): boolean {
  try {
    const url = new URL(raw);

    if (
      !["postgres:", "postgresql:"].includes(url.protocol) ||
      !url.hostname ||
      !url.username ||
      !url.password ||
      !url.pathname.slice(1) ||
      url.hash ||
      url.searchParams.get("sslmode") !== "verify-full"
    ) {
      return false;
    }

    if (
      ["localhost", "127.0.0.1", "[::1]"].includes(
        url.hostname.toLowerCase()
      )
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

function sameDatabase(a: string, b: string): boolean {
  try {
    const first = new URL(a);
    const second = new URL(b);

    return (
      first.hostname.toLowerCase() ===
        second.hostname.toLowerCase() &&
      first.port === second.port &&
      first.pathname === second.pathname
    );
  } catch {
    return false;
  }
}

/**
 * Fail closed unless every production requirement is met.
 *
 * Enabling this policy alone cannot activate login:
 * route integration and invitation checks are separate.
 */
export function productionOrganizerConfig():
  ProductionOrganizerConfig | null {

  const env = process.env;

  if (
    env.NODE_ENV !== "production" ||
    env.VERCEL_ENV !== "production" ||
    env.FF_ORGANIZER_ENABLED !== "1" ||
    env.FF_ORGANIZER_RELEASE !== RELEASE ||
    env.FF_DEVELOPMENT_STUDIO === "1"
  ) {
    return null;
  }

  const origin = env.FF_ORGANIZER_ORIGIN ?? "";
  const databaseUrl = env.FF_ORGANIZER_DATABASE_URL ?? "";
  const authSecret = env.FF_ORGANIZER_AUTH_SECRET ?? "";
  const emailApiKey = env.FF_ORGANIZER_EMAIL_API_KEY ?? "";
  const fromEmail = env.FF_ORGANIZER_FROM_EMAIL ?? "";

  if (
    origin !== ORIGIN ||
    !validDatabaseUrl(databaseUrl) ||
    authSecret.length < 32 ||
    !emailApiKey.trim() ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)
  ) {
    return null;
  }

  // Never reuse development or payment database connections.
  const forbidden = [
    env.FF_M3_AUTH_DATABASE_URL,
    env.FF_M3_DISPATCH_DATABASE_URL,
    env.FF_LIVE_CHECKOUT_DATABASE_URL,
    env.FF_TEST_CHECKOUT_DATABASE_URL,
    env.DATABASE_URL,
  ].filter((value): value is string => Boolean(value));

  if (
    forbidden.some(value => sameDatabase(databaseUrl, value))
  ) {
    return null;
  }

  return {
    origin,
    databaseUrl,
    authSecret,
    emailApiKey,
    fromEmail,
  };
}

/** Separate production runtime contract. Does not grant tenant or payment authority. */
export function productionOrganizerRuntimeConfig(env: NodeJS.ProcessEnv = process.env) {
  if (env.NODE_ENV !== "production" || env.VERCEL !== "1" || env.VERCEL_ENV !== "production" ||
      env.FF_ORGANIZER_ENABLED !== "1" || env.FF_ORGANIZER_RELEASE !== RELEASE ||
      env.FF_PRODUCTION_ORGANIZER_DB_VERIFIED !== "1" ||
      !env.FF_PRODUCTION_ORGANIZER_PROJECT_ID || env.VERCEL_PROJECT_ID !== env.FF_PRODUCTION_ORGANIZER_PROJECT_ID ||
      env.VERCEL_PROJECT_ID === "prj_VaCcpRhkoyjlCEd6J3iSShK2kou7" ||
      env.FF_ORGANIZER_ORIGIN !== ORIGIN || env.BETTER_AUTH_URL !== ORIGIN) return null;
  const forbidden = ["FF_HOSTED_ORGANIZER_PREVIEW", "FF_HOSTED_COMMERCIAL_PREVIEW", "FF_HOSTED_PUBLIC_OPERATIONS",
    "FF_HOSTED_COMBINED_TEST", "FF_HOSTED_TENANT_ACTIVATION", "FF_HOSTED_CONNECT_ENABLED", "FF_TEST_CHECKOUT_ENABLED",
    "FF_CONNECT_PAYMENTS_SANDBOX_ENABLED", "FF_CONNECT_SANDBOX_ENABLED", "FF_DEVELOPMENT_STUDIO", "FF_V743_LOCAL_STUDIO",
    "FF_BROWSER_FIXTURE", "FF_CONNECT_PAYMENTS_TEST_FIXTURE", "FF_DEV_INVITED_SIGNIN", "FF_DEV_INVITATION_ISSUANCE",
    "FF_DEV_INVITATION_DELIVERY", "FF_DEV_JOURNAL_PREVIEW", "FF_PERSISTENT_CAMPAIGN_LOCAL_PREVIEW"];
  if (forbidden.some(key => env[key] !== undefined && env[key] !== "0") ||
      env.FF_PRIVATE_MEDIA_FIXTURE_DIR || env.FF_CONNECT_PAYMENTS_LOCAL_RUNTIME || env.FF_CONNECT_ONBOARDING_LOCAL_RUNTIME ||
      env.FF_PAYMENT_RUNTIME === "hosted-connect") return null;
  const host = env.FF_PRODUCTION_ORGANIZER_DB_HOST ?? "";
  const database = env.FF_PRODUCTION_ORGANIZER_DB_NAME ?? "";
  const secret = env.BETTER_AUTH_SECRET ?? "";
  if (!/^ep-[a-z0-9-]+(?:\.[a-z0-9-]+)+\.neon\.tech$/.test(host) || host.includes("-pooler.") ||
      host === env.FF_HOSTED_ORGANIZER_DB_HOST || !/^[a-zA-Z0-9_]{1,63}$/.test(database) ||
      /staging|sandbox|test|preview|dev/i.test(database) || !/^[a-f0-9]{64}$/.test(secret)) return null;
  try {
    const read = (raw: string | undefined, role: string) => {
      const url = new URL(raw ?? "");
      if (url.protocol !== "postgresql:" || url.hostname !== host || (url.port && url.port !== "5432") ||
          url.pathname !== `/${database}` || url.username !== role || !url.password || url.hash ||
          url.search !== "?sslmode=verify-full") throw new Error("Invalid production connection");
      return { raw: raw!, password: decodeURIComponent(url.password) };
    };
    const auth = read(env.FF_M3_AUTH_DATABASE_URL, "ff_org_auth_runtime");
    const dispatch = read(env.FF_M3_DISPATCH_DATABASE_URL, "ff_org_dispatch_runtime");
    const publicReader = read(env.FF_CAMPAIGN_PUBLIC_DATABASE_URL, "ff_campaign_public_reader");
    if (new Set([auth.password, dispatch.password, publicReader.password]).size !== 3) return null;
    // Legacy platform DATABASE_URL is not an organizer runtime credential.
    // Only the three explicitly validated dedicated role URLs above are returned.
    if (env.FF_TEST_CHECKOUT_DATABASE_URL || env.FF_HOSTED_CONNECT_DATABASE_URL || env.FF_ORGANIZER_DATABASE_URL) return null;
    if (env.FF_LIVE_CHECKOUT_DATABASE_URL) {
      const payment = new URL(env.FF_LIVE_CHECKOUT_DATABASE_URL);
      if ([auth.password, dispatch.password, publicReader.password].includes(decodeURIComponent(payment.password)) ||
          ["ff_org_auth_runtime", "ff_org_dispatch_runtime", "ff_campaign_public_reader"].includes(payment.username)) return null;
    }
    const deliveryReady = productionOrganizerMail(env) !== null;
    return { origin: ORIGIN, authUrl: auth.raw, dispatchUrl: dispatch.raw, publicUrl: publicReader.raw, deliveryReady };
  } catch { return null; }
}

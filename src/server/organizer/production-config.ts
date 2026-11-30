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

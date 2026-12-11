
import "server-only";

/**
 * FUTUREFUNDED
 * Canonical Payment Runtime Policy
 *
 * Production application mode is independent of Stripe payment mode.
 *
 * All normal customer payments use the canonical payment engine.
 * Legacy runtime identifiers remain temporarily for compatibility
 * with existing API routes and financial services.
 *
 * Engine selection is NOT payment authorization.
 * Stripe account ownership, tenant mapping, webhook verification,
 * recipient approval and database isolation remain mandatory.
 */

export type DonationRuntime =
  | "preview"
  | "local-connect"
  | "local-legacy-test"
  | "hosted-connect"
  | "live";

export type PaymentMode = "test" | "live";

export type HostedConnectSettings = {
  key: string;
  platform: string;
  secret: string;
  webhookSecret: string;
  databaseUrl: string;
  origin: string;
};

const productionOrigin = "https://getfuturefunded.com";

const slugPattern = /^[a-z0-9][a-z0-9-]{1,79}$/;

/**
 * Resolve the explicitly configured Stripe payment mode.
 *
 * Never assume live mode when configuration is missing.
 */
export function configuredPaymentMode(
  env: NodeJS.ProcessEnv = process.env
): PaymentMode | null {
  const mode = env.FF_PAYMENT_MODE?.trim();

  if (mode === "test" || mode === "live") {
    return mode;
  }

  return null;
}

/**
 * Identify the canonical hosted application.
 */
export function isHostedProduction(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return (
    env.NODE_ENV === "production" &&
    env.VERCEL_ENV === "production"
  );
}

/**
 * Identify the local canonical application.
 *
 * Supports both next dev and locally built production applications.
 */
export function isLocalApplication(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return (
    !env.VERCEL &&
    !env.VERCEL_ENV &&
    (
      env.NODE_ENV === "development" ||
      env.NODE_ENV === "production" ||
      env.NODE_ENV === "test"
    )
  );
}

/**
 * Resolve the canonical application origin.
 *
 * Never derive the payment return destination from an
 * untrusted incoming Host header.
 */
export function canonicalApplicationOrigin(
  env: NodeJS.ProcessEnv = process.env
): string | null {
  try {
    if (isHostedProduction(env)) {
      const configured =
        env.FF_LIVE_CHECKOUT_ORIGIN?.trim();

      return configured === productionOrigin
        ? productionOrigin
        : null;
    }

    if (isLocalApplication(env)) {
      const configured =
        env.FF_LOCAL_TEST_ORIGIN?.trim() ||
        env.FF_TEST_CHECKOUT_ORIGIN?.trim() ||
        "";

      if (!configured) {
        return null;
      }

      const origin = new URL(configured);

      if (
        origin.protocol !== "http:" ||
        origin.hostname !== "127.0.0.1" ||
        !origin.port ||
        origin.username ||
        origin.password ||
        origin.pathname !== "/" ||
        origin.search ||
        origin.hash
      ) {
        return null;
      }

      return origin.origin;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Check whether test checkout has been explicitly enabled.
 *
 * This is a policy check, not provider readiness.
 */
export function testPaymentsEnabled(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  if (configuredPaymentMode(env) !== "test") {
    return false;
  }

  if (env.FF_LIVE_CHECKOUT_ENABLED !== "0") {
    return false;
  }

  if (isHostedProduction(env)) {
    return (
      env.FF_PRODUCTION_TEST_CHECKOUT_ENABLED === "1"
    );
  }

  if (isLocalApplication(env)) {
    return (
      env.FF_PRODUCTION_TEST_CHECKOUT_ENABLED === "1" ||
      env.FF_TEST_CHECKOUT_ENABLED === "1"
    );
  }

  return false;
}

/**
 * Live payments require explicit authorization.
 *
 * Downstream recipient approval and activation checks
 * remain responsible for final checkout authorization.
 */
export function livePaymentsEnabled(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return (
    isHostedProduction(env) &&
    configuredPaymentMode(env) === "live" &&
    env.FF_LIVE_CHECKOUT_ENABLED === "1" &&
    env.FF_PRODUCTION_TEST_CHECKOUT_ENABLED === "0"
  );
}

/**
 * Resolve the selected payment engine.
 *
 * "live" is the historical identifier for the canonical
 * transaction engine. It does not indicate Stripe livemode.
 *
 * Both Stripe test and Stripe live transactions use that engine.
 *
 * Never automatically fall back to an alternative payment engine.
 */
export function donationRuntime(
  env: NodeJS.ProcessEnv = process.env
): DonationRuntime {
  const mode = configuredPaymentMode(env);

  if (mode === null) {
    return "preview";
  }

  if (isHostedProduction(env)) {
    // Preserve financial read and webhook continuity even when
    // creation of new checkout sessions has been suspended.
    // Actual authorization belongs to the canonical engine.
    return "live";
  }

  if (
    isLocalApplication(env) &&
    mode === "test" &&
    env.FF_LIVE_CHECKOUT_ENABLED === "0"
  ) {
    return "live";
  }

  // Unsupported environments and local live-money execution
  // remain closed.
  return "preview";
}

/**
 * Return a validated, explicitly configured legacy campaign scope.
 *
 * Historical ledger isolation is preserved while older
 * reporting services are migrated to the canonical engine.
 */
function legacyCampaignScope(
  env: NodeJS.ProcessEnv
): string[] | null {
  const raw =
    env.FF_HOSTED_COMBINED_TEST_CAMPAIGNS?.trim();

  if (!raw) {
    return null;
  }

  const slugs = raw
    .split(",")
    .map((slug) => slug.trim());

  if (
    slugs.length === 0 ||
    slugs.length > 100 ||
    new Set(slugs).size !== slugs.length ||
    !slugs.every((slug) => slugPattern.test(slug))
  ) {
    return null;
  }

  return slugs;
}

/**
 * Deprecated qualification checkout capability.
 *
 * Normal customer checkout must use the canonical engine.
 * Retained so existing imports continue to compile.
 */
export function combinedTestCampaignAllowed(
  _slug: string,
  _env: NodeJS.ProcessEnv = process.env
): boolean {
  return false;
}

/**
 * Deprecated combined-preview tenant activation.
 *
 * Production organization activation belongs to the
 * authoritative tenant and organizer services.
 */
export function combinedTenantActivationAllowed(
  _slug: string,
  _env: NodeJS.ProcessEnv = process.env
): boolean {
  return false;
}

/**
 * Preserve legacy financial row isolation.
 *
 * Qualification records require separate reconciliation.
 * They must not become visible as unrestricted campaign funds.
 */
export function combinedLedgerSlugs(
  env: NodeJS.ProcessEnv = process.env
): string[] | null {
  if (env.FF_QUALIFICATION_ENABLED === "1") {
    return [];
  }

  if (env.FF_HOSTED_COMBINED_TEST === "1") {
    return legacyCampaignScope(env) ?? [];
  }

  return null;
}

/**
 * Validate the origin and permitted campaign scope
 * of a historical financial record.
 */
export function combinedLedgerRowAllowed(
  origin: string,
  slug: string,
  rowOrigin: string,
  env: NodeJS.ProcessEnv = process.env
): boolean {
  if (origin !== rowOrigin) {
    return false;
  }

  if (!slugPattern.test(slug)) {
    return false;
  }

  const slugs = combinedLedgerSlugs(env);

  return slugs === null || slugs.includes(slug);
}

/**
 * Retired hosted-preview payment configuration.
 *
 * Do not initialize an independent Stripe transport
 * from historical staging configuration.
 *
 * The return type is retained for existing consumers.
 */
export function hostedConnectSettings(
  _env: NodeJS.ProcessEnv = process.env
): HostedConnectSettings | null {
  return null;
}

/**
 * Historical sandbox checkout is no longer a normal
 * customer payment entry point.
 */
export function hostedSandboxCheckoutAllowed(
  _slug: string,
  _env: NodeJS.ProcessEnv = process.env
): boolean {
  return false;
}

/**
 * Never redirect a real campaign into a synthetic
 * qualification fixture.
 */
export function publicTestFixture(
  _slug: string
): string | null {
  return null;
}

/**
 * Preserve the original campaign identity.
 *
 * Financial tenant mapping remains the responsibility
 * of the canonical transaction engine.
 */
export function publicTestLedgerSlug(
  slug: string
): string {
  return slug;
}

/**
 * Return donors to their original campaign.
 */
export function publicTestReturnSlug(
  slug: string
): string {
  return slug;
}

/**
 * Explicit failure response for unsupported payment execution.
 *
 * Do not expose credentials, internal configuration,
 * database details or provider errors to donors.
 */
export function previewDonationDenied(): Response {
  return Response.json(
    {
      ok: false,
      error: {
        code: "checkout_unavailable",
        message:
          "Secure checkout is temporarily unavailable. No payment has been taken.",
      },
    },
    {
      status: 503,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}

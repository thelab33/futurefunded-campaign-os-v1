
import "server-only";

import { cookies } from "next/headers";

import {
  resolvePublicCampaign,
} from "@/server/campaigns/public-resolution";

import {
  configuredPaymentMode,
  donationRuntime,
  testPaymentsEnabled,
  livePaymentsEnabled,
} from "@/server/donations/runtime-policy";

import {
  liveCheckoutSettings,
  type LiveCheckoutSettings,
} from "@/server/donations/live/config";

import {
  boundedBody,
  errorResponse,
  GiftError,
  json,
  proof,
  sameOrigin,
  validateGift,
} from "@/server/donations/live/protocol";

import {
  bindSession,
  reserveGift,
  liveCheckoutContext,
  type GiftRow,
} from "@/server/donations/live/store";

import {
  checkoutURL,
  stripeRequest,
  stripePaymentMode,
  verifyLiveReadiness,
  type StripeSession,
} from "@/server/donations/live/stripe";

/**
 * FUTUREFUNDED
 * Canonical Checkout Execution Handler
 *
 * One authoritative checkout path for:
 *
 * - Local Stripe test payments
 * - Production-hosted Stripe test payments
 * - Authorized live Stripe payments
 * - Registered direct-account campaigns
 * - Authorized connected-account campaigns
 *
 * Application hosting mode is independent of
 * Stripe payment mode.
 *
 * Financial security, tenant isolation, recipient
 * authorization and transaction idempotency
 * remain mandatory.
 */

const CAMPAIGN_SLUG_PATTERN =
  /^[a-z0-9][a-z0-9-]{1,79}$/;

const MAX_REQUEST_BYTES = 4096;

const OWNER_COOKIE_MAX_AGE = 86400;

const SESSION_RETRY_WINDOW_MS =
  15 * 60 * 1000;

/* ========================================================
   SAFE CHECKOUT ERRORS
   ======================================================== */

function checkoutUnavailable(
  message =
    "Secure checkout is temporarily unavailable. No new checkout was created."
): GiftError {
  return new GiftError(
    503,
    "checkout_not_configured",
    message
  );
}

function campaignUnavailable(): GiftError {
  return new GiftError(
    404,
    "campaign_not_found",
    "This campaign is unavailable."
  );
}

/* ========================================================
   SANITIZED SERVER DIAGNOSTICS
   ======================================================== */

function reportCheckoutFailure(
  slug: string,
  reason: string
): void {
  if (
    process.env.NODE_ENV === "development" ||
    process.env.FF_PAYMENT_DIAGNOSTICS === "1"
  ) {
    console.warn(
      "[FutureFunded checkout execution]",
      {
        campaign: slug,
        reason,
      }
    );
  }
}

/* ========================================================
   PAYMENT AUTHORIZATION
   ======================================================== */

function assertPaymentAuthorization(
  mode: "test" | "live"
): void {
  if (donationRuntime() !== "live") {
    throw checkoutUnavailable();
  }

  if (
    mode === "test" &&
    !testPaymentsEnabled()
  ) {
    throw checkoutUnavailable(
      "Test checkout has not been enabled."
    );
  }

  if (
    mode === "live" &&
    !livePaymentsEnabled()
  ) {
    throw checkoutUnavailable(
      "Live fundraising has not been authorized."
    );
  }
}

/* ========================================================
   REGISTERED TENANT MAPPING
   ======================================================== */

function hasCampaignMapping(
  settings: LiveCheckoutSettings,
  slug: string
): boolean {
  return (
    Object.hasOwn(
      settings.tenants,
      slug
    ) &&
    typeof settings.tenants[slug] ===
      "string" &&
    Boolean(settings.tenants[slug])
  );
}

/**
 * Ensure the enabled direct-account configuration
 * still represents the same financial destination
 * as the initial read-only configuration.
 *
 * Never switch account or ledger silently.
 */
function sameDirectConfiguration(
  base: LiveCheckoutSettings,
  enabled: LiveCheckoutSettings,
  slug: string
): boolean {
  return (
    !base.connectedPlatform &&
    !enabled.connectedPlatform &&

    base.account === enabled.account &&
    base.key === enabled.key &&

    base.origin === enabled.origin &&

    base.databaseUrl ===
      enabled.databaseUrl &&

    base.secret === enabled.secret &&

    base.webhookSecret ===
      enabled.webhookSecret &&

    base.webhookId ===
      enabled.webhookId &&

    hasCampaignMapping(base, slug) &&

    hasCampaignMapping(enabled, slug) &&

    base.tenants[slug] ===
      enabled.tenants[slug]
  );
}

/* ========================================================
   AUTHORITATIVE PAYMENT DESTINATION
   ======================================================== */

async function resolveCheckoutSettings(
  base: LiveCheckoutSettings,

  slug: string,

  persisted: boolean,

  mode: "test" | "live"
): Promise<LiveCheckoutSettings> {
  /**
   * Registered direct-account campaigns.
   *
   * No hardcoded organization or campaign slug.
   *
   * A registered direct account never falls back
   * to another financial recipient when it fails.
   */
  if (hasCampaignMapping(base, slug)) {
    if (
      mode === "live" &&
      !persisted
    ) {
      throw campaignUnavailable();
    }

    const enabled =
      liveCheckoutSettings(true);

    if (
      !enabled ||
      !sameDirectConfiguration(
        base,
        enabled,
        slug
      )
    ) {
      reportCheckoutFailure(
        slug,
        "direct_configuration_invalid"
      );

      throw checkoutUnavailable();
    }

    const context =
      await liveCheckoutContext(slug);

    if (!context.ready) {
      reportCheckoutFailure(
        slug,
        context.blocker ??
          "direct_checkout_not_ready"
      );

      throw checkoutUnavailable();
    }

    return enabled;
  }

  /**
   * Independent connected-account campaigns.
   *
   * A persisted organization and verified
   * connected financial registration are mandatory.
   */
  if (!persisted) {
    throw campaignUnavailable();
  }

  /**
   * The current connected-account ownership
   * views and webhook lifecycle remain live-only.
   *
   * Never send test transactions into the
   * existing live connected financial ledger.
   */
  // Connected test checkout remains gated by connectedCheckoutSettings.

  const {
    connectedCheckoutSettings,
  } = await import("./connected-runtime");

  const connected =
    await connectedCheckoutSettings(slug);

  if (
    !connected ||
    !connected.settings.connectedPlatform ||
    !hasCampaignMapping(
      connected.settings,
      slug
    )
  ) {
    reportCheckoutFailure(
      slug,
      "connected_account_not_ready"
    );

    throw checkoutUnavailable();
  }

  const context =
    await liveCheckoutContext(slug);

  if (!context.ready) {
    reportCheckoutFailure(
      slug,
      context.blocker ??
        "connected_checkout_not_ready"
    );

    throw checkoutUnavailable();
  }

  return connected.settings;
}

/* ========================================================
   REQUEST CONTENT VALIDATION
   ======================================================== */

async function parseCheckoutRequest(
  request: Request
): Promise<Record<string, unknown>> {
  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    throw new GiftError(
      415,
      "invalid_json",
      "Use the campaign checkout form."
    );
  }

  try {
    const body = await boundedBody(
      request,
      MAX_REQUEST_BYTES
    );

    const parsed: unknown = JSON.parse(
      body.toString("utf8")
    );

    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      throw new GiftError(
        400,
        "invalid_json",
        "Invalid checkout request."
      );
    }

    return parsed as Record<
      string,
      unknown
    >;

  } catch (error) {
    if (error instanceof GiftError) {
      throw error;
    }

    throw new GiftError(
      400,
      "invalid_json",
      "Invalid checkout request."
    );
  }
}

/* ========================================================
   DONOR OWNERSHIP COOKIE
   ======================================================== */

async function setGiftOwnerCookie(
  settings: LiveCheckoutSettings,
  row: GiftRow
): Promise<void> {
  const secure =
    settings.origin.startsWith("https://");

  const name = secure
    ? "__Host-ff_live_gift"
    : "ff_local_canonical_test_gift";

  const value =
    row.id +
    "." +
    proof(settings, row.id);

  const cookieStore = await cookies();

  cookieStore.set(
    name,
    value,

    {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: OWNER_COOKIE_MAX_AGE,
    }
  );
}

/* ========================================================
   EXISTING ATTEMPT RECOVERY
   ======================================================== */

/**
 * A completed, expired or ambiguous old attempt
 * must not be recreated as another payment.
 */
function shouldReturnExistingAttempt(
  row: GiftRow
): boolean {
  const now = Date.now();

  return (
    row.state !== "pending" ||

    row.expires_at.getTime() <= now ||

    (
      !row.stripe_session_id &&

      now - row.created_at.getTime() >
        SESSION_RETRY_WINDOW_MS
    )
  );
}

function giftReturnURL(
  slug: string,
  attemptId: string
): string {
  const query = new URLSearchParams({
    attempt: attemptId,
    state: "returned",
  });

  return (
    `/c/${slug}/gift?` +
    query.toString()
  );
}

/* ========================================================
   CANONICAL CHECKOUT EXECUTION
   ======================================================== */

export async function POST(
  request: Request
): Promise<Response> {
  try {
    /* ----------------------------------------------------
       1. Explicit payment mode
       ---------------------------------------------------- */

    const mode = configuredPaymentMode();

    if (mode === null) {
      throw checkoutUnavailable(
        "Payment mode is not configured."
      );
    }

    assertPaymentAuthorization(mode);

    /* ----------------------------------------------------
       2. Resolve initial trusted configuration
       ---------------------------------------------------- */

    const base =
      liveCheckoutSettings(false);

    if (!base) {
      reportCheckoutFailure(
        "unresolved",
        "canonical_configuration_invalid"
      );

      throw checkoutUnavailable();
    }

    if (
      stripePaymentMode(base) !== mode
    ) {
      throw checkoutUnavailable(
        "Payment configuration could not be verified."
      );
    }

    /* ----------------------------------------------------
       3. Verify trusted request origin
       ---------------------------------------------------- */

    sameOrigin(
      request,
      base.origin
    );

    /* ----------------------------------------------------
       4. Parse and validate contribution request
       ---------------------------------------------------- */

    const raw =
      await parseCheckoutRequest(
        request
      );

    const slug =
      typeof raw.campaignSlug ===
        "string"
        ? raw.campaignSlug
        : "";

    if (
      !CAMPAIGN_SLUG_PATTERN.test(slug)
    ) {
      throw campaignUnavailable();
    }

    /* ----------------------------------------------------
       5. Resolve authoritative campaign publication
       ---------------------------------------------------- */

    const resolved =
      await resolvePublicCampaign(slug);

    if (
      resolved.state !== "published" ||

      resolved.campaign.slug !== slug ||

      resolved.campaign.capabilities
        .donations !== true
    ) {
      throw campaignUnavailable();
    }

    const campaign = resolved.campaign;

    /* ----------------------------------------------------
       6. Validate donor contribution
       ---------------------------------------------------- */

    const gift = validateGift(
      raw,
      campaign
    );

    // Test identities are private and limited to explicitly authorized recipients.
    if (mode === "test") {
      const allowed = new Set(
        (process.env.FF_TEST_RECEIPT_RECIPIENTS ?? "")
          .split(",").map(value => value.trim().toLowerCase()).filter(Boolean)
      );
      if (!gift.anonymous ||
          ((gift.donorName || gift.donorEmail) &&
           (!gift.donorEmail || !allowed.has(gift.donorEmail)))) {
        throw new GiftError(400, "invalid_request",
          "Use an authorized test email for private donor details, or leave both fields blank.");
      }
    }

    /* ----------------------------------------------------
       7. Resolve registered payment destination
       ---------------------------------------------------- */

    const settings =
      await resolveCheckoutSettings(
        base,
        slug,
        resolved.persisted,
        mode
      );

    if (
      stripePaymentMode(settings) !==
        mode ||

      settings.origin !== base.origin ||

      settings.databaseUrl !==
        base.databaseUrl ||

      !hasCampaignMapping(
        settings,
        slug
      )
    ) {
      reportCheckoutFailure(
        slug,
        "payment_destination_mismatch"
      );

      throw checkoutUnavailable();
    }

    sameOrigin(
      request,
      settings.origin
    );

    /* ----------------------------------------------------
       8. Recheck authorization before reservation
       ---------------------------------------------------- */

    assertPaymentAuthorization(mode);

    /* ----------------------------------------------------
       9. Reserve idempotent financial attempt
       ---------------------------------------------------- */

    const row = await reserveGift(
      settings,
      campaign,
      gift
    );

    if (
      row.campaign_slug !== slug ||

      row.tenant_id !==
        settings.tenants[slug] ||

      row.stripe_account !==
        settings.account ||

      row.origin !== settings.origin
    ) {
      throw new Error(
        "Checkout reservation scope mismatch"
      );
    }

    /* ----------------------------------------------------
       10. Establish private donor ownership
       ---------------------------------------------------- */

    await setGiftOwnerCookie(
      settings,
      row
    );

    /* ----------------------------------------------------
       11. Recover completed or expired attempts
       ---------------------------------------------------- */

    if (
      shouldReturnExistingAttempt(row)
    ) {
      return json({
        ok: true,
        mode,

        checkout: {
          attemptId: row.id,

          returnUrl: giftReturnURL(
            slug,
            row.id
          ),
        },
      });
    }

    /* ----------------------------------------------------
       12. Reuse or create Stripe Checkout Session
       ---------------------------------------------------- */

    let url = row.checkout_url;

    if (!row.stripe_session_id) {
      /**
       * Recheck the payment activation policy before
       * opening a new provider transaction.
       */
      assertPaymentAuthorization(mode);

      if (!settings.connectedPlatform) {
        const current =
          liveCheckoutSettings(true);

        if (
          !current ||
          !sameDirectConfiguration(
            settings,
            current,
            slug
          )
        ) {
          throw checkoutUnavailable();
        }

        await verifyLiveReadiness(
          current
        );

      } else {
        const {
          connectedCheckoutSettings,
        } = await import(
          "./connected-runtime"
        );

        const current =
          await connectedCheckoutSettings(
            slug
          );

        if (
          !current ||

          current.settings.account !==
            settings.account ||

          current.settings
            .connectedPlatform !==
              settings.connectedPlatform ||

          current.settings.key !==
            settings.key ||

          current.settings.origin !==
            settings.origin ||

          current.settings.databaseUrl !==
            settings.databaseUrl ||

          current.settings.secret !==
            settings.secret ||

          current.settings.webhookSecret !==
            settings.webhookSecret ||

          current.settings.webhookId !==
            settings.webhookId ||

          current.settings
            .connectedRecipient !==
              settings.connectedRecipient ||

          current.settings.tenants[slug] !==
            settings.tenants[slug]
        ) {
          throw checkoutUnavailable();
        }
      }

      assertPaymentAuthorization(mode);

      /**
       * Preserve the historical idempotency key.
       *
       * Changing this key format during a migration
       * could create duplicate provider sessions for
       * existing reserved attempts.
       */
      const idempotencyKey =
        "ff-live:" +
        settings.account +
        ":" +
        row.id;

      const session =
        await stripeRequest<StripeSession>(
          settings,

          "/v1/checkout/sessions",

          row.stripe_form,

          idempotencyKey
        );

      await bindSession(
        settings,
        row,
        session
      );

      url = session.url;
    }

    /* ----------------------------------------------------
       13. Validate trusted Stripe redirect destination
       ---------------------------------------------------- */

    if (!checkoutURL(url)) {
      throw new Error(
        "Invalid Stripe checkout destination"
      );
    }

    /* ----------------------------------------------------
       14. Return the existing client response contract
       ---------------------------------------------------- */

    return json({
      ok: true,

      mode,

      checkout: {
        url,
        attemptId: row.id,
      },
    });

  } catch (error) {
    return errorResponse(error);
  }
}

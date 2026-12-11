
import {
  connectedLiveBase,
  connectedEventSettings,
} from "@/server/donations/live/connected-runtime";

import {
  boundedBody,
  errorResponse,
  GiftError,
  json,
  signedConnectedEvent,
} from "@/server/donations/live/protocol";

import {
  processGiftEvent,
  supportedEvents,
} from "@/server/donations/live/store";

import {
  verifyAccount,
  stripePaymentMode,
} from "@/server/donations/live/stripe";

import {
  configuredPaymentMode,
} from "@/server/donations/runtime-policy";

/**
 * FUTUREFUNDED
 * Canonical Stripe Connect Webhook API
 *
 * Authoritative connected-account payment
 * lifecycle reconciliation.
 *
 * Responsibilities:
 *
 * - Verify Stripe webhook signatures
 * - Verify configured payment mode
 * - Verify platform account ownership
 * - Resolve persisted connected account mappings
 * - Verify connected recipient identity
 * - Reconcile financial transactions
 * - Protect tenant isolation
 * - Prevent duplicate event processing
 *
 * Webhook reconciliation remains independent
 * of authorization to create new checkout sessions.
 *
 * Never route connected-account payments through
 * an unverified financial destination.
 */

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const revalidate = 0;

export const maxDuration = 60;

const MAX_WEBHOOK_BYTES = 262144;

const ACCOUNT_PATTERN =
  /^acct_[A-Za-z0-9]+$/;

/* ========================================================
   SANITIZED OPERATIONAL DIAGNOSTICS
   ======================================================== */

function reportWebhookFailure(
  reason: string
): void {
  console.error(
    "[FutureFunded Connect webhook]",
    {
      reason,
    }
  );
}

function webhookUnavailable(): GiftError {
  return new GiftError(
    503,

    "webhook_not_configured",

    "Connected payment event processing is unavailable."
  );
}

/* ========================================================
   CONNECTED WEBHOOK EXECUTION
   ======================================================== */

export async function POST(
  request: Request
): Promise<Response> {
  try {
    /* ----------------------------------------------------
       1. Require explicit payment mode
       ---------------------------------------------------- */

    const configuredMode =
      configuredPaymentMode();

    if (configuredMode === null) {
      reportWebhookFailure(
        "payment_mode_invalid"
      );

      throw webhookUnavailable();
    }

    /* ----------------------------------------------------
       2. Resolve connected platform configuration
       ---------------------------------------------------- */

    /**
     * This configuration is independent of the
     * new-checkout activation switch.
     *
     * Historical connected payments must remain
     * reconcilable when new checkout is suspended.
     */

    const base = connectedLiveBase();

    if (!base) {
      reportWebhookFailure(
        "connected_configuration_unavailable"
      );

      throw webhookUnavailable();
    }

    const mode =
      stripePaymentMode(
        base.settings
      );

    if (mode !== configuredMode) {
      reportWebhookFailure(
        "connected_payment_mode_mismatch"
      );

      throw webhookUnavailable();
    }

    /**
     * Base configuration represents the platform.
     *
     * Platform operations must not inherit
     * a connected Stripe-Account header.
     */

    if (
      base.settings.connectedPlatform ||

      !ACCOUNT_PATTERN.test(
        base.settings.account
      )
    ) {
      reportWebhookFailure(
        "connected_platform_scope_invalid"
      );

      throw webhookUnavailable();
    }

    /* ----------------------------------------------------
       3. Require Stripe signature
       ---------------------------------------------------- */

    const signature =
      request.headers.get(
        "stripe-signature"
      );

    if (!signature) {
      throw new GiftError(
        400,

        "invalid_signature",

        "Invalid signature."
      );
    }

    /* ----------------------------------------------------
       4. Read original signed payload
       ---------------------------------------------------- */

    const raw = await boundedBody(
      request,

      MAX_WEBHOOK_BYTES
    );

    /* ----------------------------------------------------
       5. Authenticate connected event
       ---------------------------------------------------- */

    /**
     * Verify the exact original payload bytes.
     *
     * Payment mode is explicitly derived from
     * the trusted Stripe credentials.
     *
     * Test credentials require livemode=false.
     * Live credentials require livemode=true.
     */

    const event = signedConnectedEvent(
      raw,

      signature,

      base.settings.webhookSecret,

      undefined,

      mode === "live"
    );

    /* ----------------------------------------------------
       6. Ignore authenticated unsupported events
       ---------------------------------------------------- */

    if (!supportedEvents.has(event.type)) {
      return json({
        received: true,

        outcome: "ignored",
      });
    }

    /* ----------------------------------------------------
       7. Verify platform account identity
       ---------------------------------------------------- */

    try {
      await verifyAccount(
        base.settings
      );

    } catch (error) {
      reportWebhookFailure(
        "stripe_platform_verification_failed"
      );

      throw error;
    }

    /* ----------------------------------------------------
       8. Validate connected event account
       ---------------------------------------------------- */

    if (
      !ACCOUNT_PATTERN.test(
        event.account
      ) ||

      event.account ===
        base.settings.account ||

      event.account ===
        base.flagship
    ) {
      throw new GiftError(
        400,

        "account_mismatch",

        "Connected payment event account mismatch."
      );
    }

    /* ----------------------------------------------------
       9. Resolve persisted financial ownership
       ---------------------------------------------------- */

    /**
     * Ownership comes exclusively from the
     * authoritative connected financial ledger.
     *
     * Never derive recipient ownership from
     * arbitrary Stripe event metadata.
     */

    const settings =
      await connectedEventSettings(
        base,

        event.account
      );

    if (!settings) {
      /**
       * Authenticated event for an account without
       * a registered FutureFunded transaction scope.
       *
       * The connected runtime must throw instead
       * when an existing attempt has lost its mapping.
       */

      return json({
        received: true,

        outcome: "ignored",
      });
    }

    /* ----------------------------------------------------
       10. Verify financial destination consistency
       ---------------------------------------------------- */

    if (
      settings.account !==
        event.account ||

      settings.connectedPlatform !==
        base.settings.account ||

      settings.key !==
        base.settings.key ||

      settings.origin !==
        base.settings.origin ||

      settings.databaseUrl !==
        base.settings.databaseUrl ||

      settings.secret !==
        base.settings.secret ||

      settings.webhookSecret !==
        base.settings.webhookSecret ||

      settings.webhookId !==
        base.settings.webhookId ||

      stripePaymentMode(settings) !==
        mode ||

      Object.keys(settings.tenants).length === 0
    ) {
      reportWebhookFailure(
        "connected_financial_scope_mismatch"
      );

      throw webhookUnavailable();
    }

    /* ----------------------------------------------------
       11. Verify connected account with Stripe
       ---------------------------------------------------- */

    try {
      await verifyAccount(
        settings
      );

    } catch (error) {
      reportWebhookFailure(
        "connected_account_verification_failed"
      );

      throw error;
    }

    /* ----------------------------------------------------
       12. Reconcile verified financial event
       ---------------------------------------------------- */

    /**
     * The canonical financial store is responsible for:
     *
     * - Existing transaction identity
     * - Campaign and tenant ownership
     * - Connected account scope
     * - Checkout Session integrity
     * - Payment Intent integrity
     * - Charge integrity
     * - Refund reconciliation
     * - Dispute reconciliation
     * - Duplicate event protection
     *
     * Do not acknowledge successful processing
     * before reconciliation completes.
     */

    const outcome =
      await processGiftEvent(
        settings,

        event
      );

    /* ----------------------------------------------------
       13. Sanitized operational logging
       ---------------------------------------------------- */

    if (
      process.env.NODE_ENV === "development" ||

      process.env.FF_PAYMENT_DIAGNOSTICS === "1"
    ) {
      console.info(
        "[FutureFunded Connect webhook]",

        {
          mode,

          eventType: event.type,

          outcome,
        }
      );
    }

    /* ----------------------------------------------------
       14. Acknowledge completed processing
       ---------------------------------------------------- */

    return json({
      received: true,

      outcome,
    });

  } catch (error) {
    return errorResponse(error);
  }
}

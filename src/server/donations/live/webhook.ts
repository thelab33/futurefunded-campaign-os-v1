
import "server-only";

import {
  liveCheckoutSettings,
} from "@/server/donations/live/config";

import {
  boundedBody,
  errorResponse,
  GiftError,
  json,
  signedEvent,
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
 * Canonical Stripe Webhook Execution
 *
 * Authoritative direct-account payment event handler.
 *
 * Supports:
 *
 * - Local Stripe test events
 * - Production-hosted Stripe test events
 * - Authorized live payment events
 * - Checkout confirmation
 * - Payment intent reconciliation
 * - Refund reconciliation
 * - Dispute reconciliation
 * - Duplicate event protection
 *
 * Application hosting mode is independent of
 * Stripe payment mode.
 *
 * Existing financial reconciliation must remain
 * independent of new-checkout activation.
 *
 * Never process an event before cryptographic
 * signature, account and mode verification.
 */

const MAX_WEBHOOK_BYTES = 262144;

/* ========================================================
   SANITIZED OPERATIONAL DIAGNOSTICS
   ======================================================== */

function reportWebhookFailure(
  reason: string
): void {
  console.error(
    "[FutureFunded Stripe webhook]",
    {
      reason,
    }
  );
}

/* ========================================================
   CANONICAL WEBHOOK EXECUTION
   ======================================================== */

export async function POST(
  request: Request
): Promise<Response> {
  try {
    /* ----------------------------------------------------
       1. Require explicit payment configuration
       ---------------------------------------------------- */

    const configuredMode =
      configuredPaymentMode();

    if (configuredMode === null) {
      reportWebhookFailure(
        "payment_mode_invalid"
      );

      throw new GiftError(
        503,
        "webhook_not_configured",
        "Payment event processing is unavailable."
      );
    }

    /* ----------------------------------------------------
       2. Resolve financial processing configuration
       ---------------------------------------------------- */

    /**
     * Explicitly request configuration without
     * requiring the new-checkout activation switch.
     *
     * Existing payments must remain reconcilable
     * when creation of new sessions is suspended.
     */

    const settings =
      liveCheckoutSettings(false);

    if (!settings) {
      reportWebhookFailure(
        "canonical_configuration_unavailable"
      );

      throw new GiftError(
        503,
        "webhook_not_configured",
        "Payment event processing is unavailable."
      );
    }

    /* ----------------------------------------------------
       3. Verify credential mode
       ---------------------------------------------------- */

    const mode =
      stripePaymentMode(settings);

    if (mode !== configuredMode) {
      reportWebhookFailure(
        "payment_mode_mismatch"
      );

      throw new GiftError(
        503,
        "webhook_configuration_mismatch",
        "Payment event processing is unavailable."
      );
    }

    /**
     * This endpoint processes direct-account events.
     *
     * Connected-account events use the separately
     * authenticated connected webhook endpoint.
     */

    if (settings.connectedPlatform) {
      reportWebhookFailure(
        "direct_webhook_scope_invalid"
      );

      throw new GiftError(
        503,
        "webhook_configuration_mismatch",
        "Payment event processing is unavailable."
      );
    }

    /* ----------------------------------------------------
       4. Require a Stripe signature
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
       5. Read original signed request bytes
       ---------------------------------------------------- */

    const raw = await boundedBody(
      request,
      MAX_WEBHOOK_BYTES
    );

    /* ----------------------------------------------------
       6. Authenticate the Stripe event
       ---------------------------------------------------- */

    /**
     * Verify the signature against the exact raw
     * request body before JSON transformation,
     * provider requests or financial database access.
     *
     * Test credentials require livemode=false.
     * Live credentials require livemode=true.
     */

    const event = signedEvent(
      raw,

      signature,

      settings.webhookSecret,

      undefined,

      mode === "live"
    );

    /* ----------------------------------------------------
       7. Ignore authenticated unsupported events
       ---------------------------------------------------- */

    if (!supportedEvents.has(event.type)) {
      return json({
        received: true,

        outcome: "ignored",
      });
    }

    /* ----------------------------------------------------
       8. Verify authoritative Stripe account
       ---------------------------------------------------- */

    try {
      await verifyAccount(settings);

    } catch (error) {
      reportWebhookFailure(
        "stripe_account_verification_failed"
      );

      throw error;
    }

    /* ----------------------------------------------------
       9. Reconcile the financial transaction
       ---------------------------------------------------- */

    /**
     * The canonical store verifies:
     *
     * - Campaign ownership
     * - Tenant mapping
     * - Financial account scope
     * - Existing transaction identity
     * - Stripe Checkout Session integrity
     * - Payment intent integrity
     * - Charge integrity
     * - Refund and dispute amounts
     * - Duplicate event delivery
     *
     * Test and live transactions remain isolated
     * in their respective financial ledgers.
     */

    const outcome =
      await processGiftEvent(
        settings,
        event
      );

    /* ----------------------------------------------------
       10. Report successful event processing
       ---------------------------------------------------- */

    if (
      process.env.NODE_ENV === "development" ||
      process.env.FF_PAYMENT_DIAGNOSTICS === "1"
    ) {
      console.info(
        "[FutureFunded Stripe webhook]",

        {
          mode,

          eventType: event.type,

          outcome,
        }
      );
    }

    /**
     * Only acknowledge successful processing
     * after the financial store has completed.
     *
     * Provider or database failures must return
     * a non-success response to permit retries.
     */

    return json({
      received: true,

      outcome,
    });

  } catch (error) {
    return errorResponse(error);
  }
}


import {
  POST as canonicalWebhookPOST,
} from "@/server/donations/live/webhook";

/**
 * FUTUREFUNDED
 * Canonical Stripe Webhook API
 *
 * Single public entry point for direct-account
 * Stripe payment lifecycle events.
 *
 * Supports:
 *
 * - Local Stripe test payments
 * - Production-hosted Stripe test payments
 * - Authorized live payment confirmations
 * - Checkout completion
 * - Payment intent confirmation
 * - Checkout expiration
 * - Refund reconciliation
 * - Dispute reconciliation
 *
 * The canonical webhook service is responsible for:
 *
 * - Raw request body validation
 * - Cryptographic signature verification
 * - Stripe payment mode verification
 * - Stripe account verification
 * - Tenant and transaction ownership
 * - Duplicate event protection
 * - Financial ledger reconciliation
 *
 * Webhook processing must remain independent
 * of authorization to create new checkout sessions.
 *
 * Existing financial events must still be processed
 * when new contributions are temporarily suspended.
 *
 * No legacy payment-engine dispatch.
 * No preview routing.
 * No synthetic campaign routing.
 */

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const revalidate = 0;

export const maxDuration = 60;

/**
 * POST /api/donations/webhook
 *
 * Forward the original request without reading,
 * parsing or modifying the signed request body.
 *
 * Stripe signature verification must operate
 * on the exact original request bytes.
 */
export async function POST(
  request: Request
): Promise<Response> {
  return canonicalWebhookPOST(request);
}

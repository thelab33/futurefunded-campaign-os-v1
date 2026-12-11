
import {
  POST as canonicalCheckoutPOST,
} from "@/server/donations/live/checkout";

/**
 * FUTUREFUNDED
 * Canonical Donation Checkout API
 *
 * Single public entry point for all authorized
 * fundraising checkout transactions.
 *
 * Supported execution:
 *
 * - Local Stripe test payments
 * - Production-hosted Stripe test payments
 * - Authorized live Stripe payments
 * - Registered direct-account campaigns
 * - Authorized connected-account campaigns
 *
 * All payment validation, account ownership,
 * recipient authorization, transaction reservation,
 * rate limiting, idempotency and Stripe communication
 * are handled by the canonical checkout service.
 *
 * No legacy payment-engine dispatch.
 * No synthetic campaign routing.
 * No automatic fallback to preview checkout.
 */

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const revalidate = 0;

export const maxDuration = 60;

/**
 * POST /api/donations/checkout
 *
 * Application hosting mode does not determine
 * Stripe payment mode.
 *
 * The canonical checkout service independently
 * verifies payment configuration and authorization.
 */
export async function POST(
  request: Request
): Promise<Response> {
  return canonicalCheckoutPOST(request);
}

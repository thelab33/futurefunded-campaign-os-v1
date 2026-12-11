
import {
  GET as canonicalStatusGET,
} from "@/server/donations/live/status";

/**
 * FUTUREFUNDED
 * Canonical Donation Status API
 *
 * Private confirmation of an existing contribution.
 *
 * All ownership, origin, account, payment mode
 * and transaction validation belongs to the
 * canonical status service.
 *
 * No legacy payment-engine dispatch.
 */

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const revalidate = 0;

export const maxDuration = 60;

export async function GET(
  request: Request
): Promise<Response> {
  return canonicalStatusGET(request);
}

import { NextResponse } from "next/server";
import { getDonationLedgerStorageStatus } from "../../../../../lib/donation-ledger";

export const runtime = "nodejs";

export async function GET() {
  const stripeKey = process.env.STRIPE_SECRET_KEY || "";
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";

  return NextResponse.json({
    ok: true,
    stripeConfigured: stripeKey.startsWith("sk_") && !stripeKey.includes("replace_me"),
    webhookConfigured:
      webhookSecret.startsWith("whsec_") && !webhookSecret.includes("replace_me"),
    stripeMode: stripeKey.startsWith("sk_live_")
      ? "live"
      : stripeKey.startsWith("sk_test_")
        ? "test"
        : "missing",
    ledgerStorage: getDonationLedgerStorageStatus(),
  });
}

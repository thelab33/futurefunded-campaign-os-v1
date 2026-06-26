import { NextResponse } from "next/server";

export async function GET() {
  const key = process.env.STRIPE_SECRET_KEY || "";

  return NextResponse.json({
    ok: true,
    stripeConfigured: key.startsWith("sk_"),
    mode: key.startsWith("sk_live_")
      ? "live"
      : key.startsWith("sk_test_")
        ? "test"
        : "missing",
  });
}

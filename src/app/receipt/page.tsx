import type { Metadata } from "next";
import { donationRuntime } from "@/server/donations/runtime-policy";
import { ReceiptRecoveryForm } from "@/components/campaign/checkout/ReceiptRecoveryForm";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Recover payment receipt · FutureFunded", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function ReceiptRecoveryPage() {
  const mode = donationRuntime();
  return <ReceiptRecoveryForm mode={mode === "live" ? (process.env.FF_PAYMENT_MODE === "test" ? "test" : "live") : mode === "hosted-connect" || mode === "local-connect" ? "test" : "unavailable"}/>;
}

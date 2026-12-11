import "server-only";
import { liveCheckoutSettings } from "@/server/donations/live/config";
import { campaignCheckoutContext } from "@/server/donations/context";
// Preserve the existing flagship direct-account UI selection. This is not authorization.
export function canonicalSandboxSelected(slug:string) {
  return slug === "connect-atx-elite" && process.env.VERCEL_ENV === "production" && process.env.FF_PAYMENT_MODE === "test";
}
// Owner-only caller. Use the same configuration and readiness as checkout,
// not the historical reporting adapter. Never return credentials or ledger URLs.
export async function canonicalSandboxStatus(slug:string) {
  if (!canonicalSandboxSelected(slug) || process.env.NODE_ENV !== "production" ||
      process.env.FF_LIVE_CHECKOUT_ENABLED !== "0") return null;
  const settings = liveCheckoutSettings(false);
  if (!settings || settings.connectedPlatform || !settings.key.startsWith("sk_test_") ||
      !Object.prototype.hasOwnProperty.call(settings.tenants, slug)) return null;
  const context = await campaignCheckoutContext(slug);
  const ready = context.mode === "test" && context.ready === true;
  return {mode:"sandbox" as const, integration:"canonical-direct" as const,
    organization:context.details?.recipientName ?? "Connect ATX Elite",
    account:settings.account, state:ready ? "ready" : "setup_required", ready,
    blocker:ready ? null : context.blocker ?? "payment_service_unavailable",
    liveEnabled:false, requirementsDue:null, pendingVerification:null};
}

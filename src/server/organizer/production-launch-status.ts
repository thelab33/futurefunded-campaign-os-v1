import "server-only";
import { productionOrganizerRuntimeConfig } from "./production-config";
import { productionOrganizerMail } from "./production-mail-config";
import { productionCampaignOperationEnabled } from "./production-publication-policy";
import { productionSponsorshipEnabled } from "./production-sponsorship-policy";
import { localInquiryReady } from "./public-partnership-inquiry";
import { readApprovedTrust } from "./campaign-trust";
import { liveFinancialReportSettings } from "./live-financial-report";
import { resolvePublicCampaign } from "@/server/campaigns/public-resolution";
import { campaignCheckoutContext } from "@/server/donations/context";
import { VALID_CAMPAIGN_SLUG } from "./campaign-authority";

type Check = { id: string; label: string; detail: string | null; status: "PASS" | "BLOCKED" | "UNAVAILABLE" };

/** Owner-only operational checks. Never a transaction, payout or release attestation. */
export async function readProductionLaunchStatus(slug: string) {
  if (process.env.VERCEL_ENV !== "production" || !VALID_CAMPAIGN_SLUG.test(slug)) return null;
  const checks: Check[] = [];
  const add = (id: string, label: string, ready: boolean, detail = "Confirm the approved production settings for this capability.") => {
    checks.push({ id, label, detail: ready ? null : detail, status: ready ? "PASS" : "BLOCKED" });
  };
  const runtime = productionOrganizerRuntimeConfig();
  add("organizer", "Production organizer configuration", Boolean(runtime) && process.env.FF_PRODUCTION_ORGANIZER_SESSION_ENABLED === "1");
  add("mail", "Organizer email delivery configuration", productionOrganizerMail() !== null);
  add("publication-policy", "Campaign publication enabled", productionCampaignOperationEnabled(slug, "publication"));
  const attempt = async (id: string, label: string, read: () => Promise<boolean>) => {
    try { add(id, label, await read()); }
    catch { checks.push({ id, label, status: "UNAVAILABLE", detail: "The service could not be checked. Retry or review the private server logs." }); }
  };
  await attempt("publication", "Published campaign record", async () => {
    const record = await resolvePublicCampaign(slug);
    return record.state === "published" && record.persisted && record.campaign.slug === slug;
  });
  const reasons: Partial<Record<NonNullable<Awaited<ReturnType<typeof campaignCheckoutContext>>["blocker"]>, string>> = {
    live_configuration: "Confirm the approved live payment account, webhook and ledger configuration.",
    account_verification: "The provider could not confirm the configured recipient account.",
    ledger_mapping: "The campaign's approved live ledger mapping could not be confirmed.",
    ledger_projection: "The live fundraising totals failed consistency checks.",
    checkout_configuration: "Live checkout activation or its public giving details are incomplete.",
    recipient_approval: "The campaign's payment recipient has not been approved for launch.",
    recipient_details: "The public recipient details do not match the approved ledger recipient.",
    provider_readiness: "The provider account or webhook did not pass live readiness checks.",
    connected_mapping: "The independent organization's live account mapping could not be confirmed.",
    connected_readiness: "The independent account, campaign approvals or webhook are not ready for new contributions.",
    service_unavailable: "The payment service could not be checked. Retry or review the private server logs.",
  };
  try {
    const checkout = await campaignCheckoutContext(slug);
    add("progress", "Verified live fundraising totals available", checkout.funding?.source === "live_payment_ledger", "The live ledger has not returned a verified funding projection.");
    add("giving", "Live checkout availability", checkout.ready && checkout.mode === "live" && Boolean(checkout.details), checkout.blocker ? (reasons[checkout.blocker] ?? "Payment readiness requirements have not been met. Review organizer payment configuration.") : "Confirm live checkout activation, the recipient and provider readiness.");
  } catch {
    for (const [id, label] of [["progress", "Verified live fundraising totals available"], ["giving", "Live checkout availability"]]) {
      checks.push({ id, label, status: "UNAVAILABLE", detail: "The payment service could not be checked. Retry or review the private server logs." });
    }
  }
  await attempt("contact", "Approved organizer contact", async () => {
    if (!productionCampaignOperationEnabled(slug, "contact")) return false;
    return Boolean((await readApprovedTrust(slug))?.supportEmail);
  });
  await attempt("sponsorship", "Sponsorship inquiry intake available", async () =>
    productionSponsorshipEnabled(slug) && await localInquiryReady(slug));
  add("reporting", "Live financial reporting configuration", liveFinancialReportSettings(slug) !== null);
  return {
    campaignSlug: slug, checkedAt: new Date().toISOString(), checks,
    operationalChecksPassed: checks.every(check => check.status === "PASS"),
    releaseAccepted: false,
    verificationStillRequired: [
      "The intended owner signs in and operates Studio.",
      "A donor completes a real contribution and receives its receipt.",
      "The verified recipient receives the funds; reporting reconciles.",
      "A business submits an inquiry and the organizer retrieves it.",
      "An independent customer completes onboarding and tenant isolation qualification.",
    ],
  };
}

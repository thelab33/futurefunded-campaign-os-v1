
import "server-only";

import {
  configuredPaymentMode,
  donationRuntime,
} from "./runtime-policy";

import {
  resolvePublicCampaign,
} from "@/server/campaigns/public-resolution";

import type {
  CheckoutMode,
  FundingSource,
  PublicGivingDetails,
} from "@/domain/campaigns/payment-presentation";

import type {
  TestCheckoutBlocker,
} from "./store";

import {
  liveCheckoutContext,
  type LiveCheckoutBlocker,
} from "./live/store";

/**
 * FUTUREFUNDED
 * Canonical Campaign Checkout Context
 *
 * Single authoritative checkout engine for normal
 * customer-facing fundraising campaigns.
 *
 * Application environment and Stripe payment mode
 * are separate concerns.
 *
 * Never expose unverified payment availability,
 * synthetic financial totals or unauthorized recipients.
 */

export type CampaignCheckoutBlocker =
  | LiveCheckoutBlocker
  | TestCheckoutBlocker
  | "checkout_disabled"
  | "campaign_unpublished"
  | "campaign_capability"
  | "connect_readiness"
  | "payment_mode_invalid"
  | "campaign_resolution_failed"
  | "payment_service_unavailable";

export type CampaignCheckout = {
  ready: boolean;
  mode: CheckoutMode;

  funding: {
    source: FundingSource;
    raised: number;
    gifts: number;
  } | null;

  details: PublicGivingDetails | null;

  configuredMode?: CheckoutMode;

  blocker?: CampaignCheckoutBlocker;
};

/**
 * Validate campaign identifiers before resolving
 * campaign or financial records.
 */
function validCampaignSlug(slug: string): boolean {
  return (
    typeof slug === "string" &&
    /^[a-z0-9][a-z0-9-]{1,79}$/.test(slug)
  );
}

/**
 * Build an explicitly unavailable checkout state.
 *
 * The existing CheckoutMode contract uses "preview"
 * for unavailable payment execution.
 *
 * configuredMode retains the intended Stripe mode,
 * while ready and blocker describe actual availability.
 */
function unavailableCheckout(
  configuredMode: CheckoutMode,
  blocker: CampaignCheckoutBlocker,
  details: PublicGivingDetails | null = null
): CampaignCheckout {
  return {
    ready: false,
    mode: "preview",
    configuredMode,
    funding: null,
    details,
    blocker,
  };
}

/**
 * Report sanitized readiness information.
 *
 * Never log API keys, database URLs, webhook secrets,
 * donor information or raw provider exceptions.
 */
function reportCheckoutBlocker(
  slug: string,
  configuredMode: CheckoutMode,
  blocker: CampaignCheckoutBlocker
): void {
  if (
    process.env.NODE_ENV === "development" ||
    process.env.FF_PAYMENT_DIAGNOSTICS === "1"
  ) {
    console.warn("[FutureFunded checkout]", {
      campaign: slug,
      configuredMode,
      ready: false,
      blocker,
    });
  }
}

/**
 * Validate financial projections before exposing them
 * to the public campaign.
 */
function validFundingProjection(
  funding: {
    raised: number;
    gifts: number;
  }
): boolean {
  return (
    Number.isFinite(funding.raised) &&
    Number.isSafeInteger(Math.round(funding.raised * 100)) &&
    Math.round(funding.raised * 100) / 100 === funding.raised &&
    funding.raised >= 0 &&
    Number.isSafeInteger(funding.gifts) &&
    funding.gifts >= 0
  );
}

/**
 * Resolve the authoritative payment context for
 * a published fundraising campaign.
 */
export async function campaignCheckoutContext(
  slug: string
): Promise<CampaignCheckout> {
  const paymentMode = configuredPaymentMode();

  const configuredMode: CheckoutMode =
    paymentMode ?? "preview";

  const blocked = (
    blocker: CampaignCheckoutBlocker,
    details: PublicGivingDetails | null = null
  ): CampaignCheckout => {
    reportCheckoutBlocker(
      slug,
      configuredMode,
      blocker
    );

    return unavailableCheckout(
      configuredMode,
      blocker,
      details
    );
  };

  // Payment mode must be explicitly configured.
  if (paymentMode === null) {
    return blocked("payment_mode_invalid");
  }

  // Reject invalid campaign identifiers.
  if (!validCampaignSlug(slug)) {
    return blocked("campaign_unpublished");
  }

  // Only the canonical payment engine may process
  // normal customer-facing checkout.
  const runtime = donationRuntime();

  if (runtime !== "live") {
    return blocked("checkout_disabled");
  }

  try {
    /**
     * Resolve campaign publication independently
     * from Stripe payment readiness.
     */
    const resolved = await resolvePublicCampaign(slug);

    if (resolved.state !== "published") {
      return blocked("campaign_unpublished");
    }

    const campaign = resolved.campaign;

    /**
     * Respect the organization's configured
     * donation capability.
     */
    if (campaign.capabilities.donations !== true) {
      return blocked("campaign_capability");
    }

    /**
     * Live fundraising must operate against
     * an authoritative persisted publication.
     *
     * Test-mode campaign content may resolve from
     * the existing published fallback, but checkout
     * still requires downstream tenant mapping,
     * recipient approval and Stripe account verification.
     */
    if (
      paymentMode === "live" &&
      !resolved.persisted
    ) {
      return blocked("campaign_unpublished");
    }

    /**
     * Canonical Stripe engine.
     *
     * This service is responsible for:
     *
     * - Payment configuration validation
     * - Provider account verification
     * - Campaign-to-tenant ledger mapping
     * - Recipient approval
     * - Provider readiness
     * - Verified financial projections
     */
    let context: Awaited<
      ReturnType<typeof liveCheckoutContext>
    >;

    try {
      context = await liveCheckoutContext(slug);
    } catch {
      return blocked("payment_service_unavailable");
    }

    const details = context.details ?? null;

    /**
     * Preserve the actual backend failure reason.
     * Never manufacture a successful readiness state.
     */
    if (context.ready !== true) {
      return blocked(
        context.blocker ?? "payment_service_unavailable",
        details
      );
    }

    /**
     * Financial totals must originate from the
     * verified live ledger.
     *
     * Test transactions must never appear as
     * actual campaign fundraising progress.
     */
    let funding: CampaignCheckout["funding"] = null;

    if (
      paymentMode === "live" &&
      context.funding &&
      validFundingProjection(context.funding)
    ) {
      funding = {
        source: "live_payment_ledger",
        raised: context.funding.raised,
        gifts: context.funding.gifts,
      };
    }

    /**
     * Checkout is genuinely available.
     *
     * Test mode remains test mode even when the
     * application runs on Vercel production.
     */
    return {
      ready: true,
      mode: paymentMode,
      configuredMode: paymentMode,
      funding,
      details,
    };
  } catch {
    return blocked("campaign_resolution_failed");
  }
}

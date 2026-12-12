
import type {
  RecordProps,
} from "@/components/campaign/campaign-types";

import {
  DonationForm,
} from "@/components/campaign/checkout/DonationForm";

import {
  campaignGiftReviewCopy,
  campaignImpactPreview,
  sharedSeasonFundDisclosure,
} from "@/components/campaign/campaign-gift-review-copy";

import {
  resolvePaymentPresentation,
  validCurrencyAmount,
  type CheckoutMode,
} from "@/domain/campaigns/payment-presentation";

/**
 * FUTUREFUNDED
 * Canonical Contribution Review
 *
 * Connect the approved campaign contribution
 * experience to the canonical donation form.
 *
 * Responsibilities:
 *
 * - Validate selected contribution amounts
 * - Present accurate payment availability
 * - Preserve approved recipient information
 * - Display contribution impact
 * - Maintain shared-fund disclosure
 * - Prevent unauthorized payment submission
 *
 * Impact selections illustrate potential support.
 * They do not independently assign financial
 * destinations or restrict campaign funds.
 */

type CampaignGiveDetailProps =
  Omit<
    RecordProps,
    "chapter" | "canonicalUrl"
  > & {
    configuredPaymentMode?: CheckoutMode;
  };

const MIN_AMOUNT_CENTS = 100;

const MAX_AMOUNT_CENTS = 1_000_000;

const SHARED_FUND_ID =
  "shared-season-fund";

/* ========================================================
   CONTRIBUTION VALIDATION
   ======================================================== */

function contributionCents(
  amount: unknown
): number | null {
  if (!validCurrencyAmount(amount)) {
    return null;
  }

  const cents =
    Math.round(amount * 100);

  if (
    !Number.isSafeInteger(cents) ||
    cents < MIN_AMOUNT_CENTS ||
    cents > MAX_AMOUNT_CENTS
  ) {
    return null;
  }

  return cents;
}

/* ========================================================
   CONTRIBUTION REVIEW
   ======================================================== */

export function CampaignGiveDetail({
  campaign,
  amount,
  custom,
  checkoutReady,
  checkoutMode,
  configuredPaymentMode,
  givingDetails,
  onBack,
  onChangeAmount,
}: CampaignGiveDetailProps) {
  /* ------------------------------------------------------
     1. Authoritative payment presentation
     ------------------------------------------------------ */

  const payment =
    resolvePaymentPresentation(
      checkoutMode,

      checkoutReady &&
        campaign.capabilities.donations,

      configuredPaymentMode
    );

  /* ------------------------------------------------------
     2. Validate selected contribution
     ------------------------------------------------------ */

  const amountCents =
    contributionCents(amount);

  const isCustom =
    Boolean(custom.trim());

  const giftCopy =
    campaignGiftReviewCopy(campaign);

  const selectedImpact =
    campaign.impact.find(
      option => option.amount === amount
    );

  /* ------------------------------------------------------
     3. Resolve approved impact presentation
     ------------------------------------------------------ */

  const impactMode: CheckoutMode =
    payment.canCheckout &&
    payment.mode

      ? payment.mode

      : "preview";

  const impactPreview =
    campaignImpactPreview(
      campaign.slug,
      impactMode
    );

  const previewImpact =
    impactPreview?.[amount];

  const impactLabel =
    isCustom

      ? giftCopy.fundLabel

      : previewImpact?.label ??
        selectedImpact?.label ??
        giftCopy.fundLabel;

  const impactDescription =
    isCustom

      ? undefined

      : previewImpact?.detail ??
        selectedImpact?.description;

  /* ------------------------------------------------------
     4. Reject invalid contribution review
     ------------------------------------------------------ */

  if (amountCents === null) {
    return (
      <div data-campaign-gift-review="c3">
        <div role="alert">
          <h3>
            Check your contribution amount
          </h3>

          <p>
            Enter a contribution between $1 and
            $10,000, with up to two decimal places.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChangeAmount ? onChangeAmount(custom) : onBack()}
        >
          Change amount
        </button>

        <button
          type="button"
          onClick={onBack}
        >
          Return to campaign
        </button>
      </div>
    );
  }

  /* ------------------------------------------------------
     5. Verified recipient information
     ------------------------------------------------------ */

  /**
   * Only the original payment-authorized details
   * can establish checkout recipient information.
   *
   * The campaign organization name remains a
   * presentation fallback, not financial authority.
   */

  const recipientName =
    givingDetails?.recipientName ??
    campaign.organization;

  const checkoutConfigured =
    payment.canCheckout &&
    Boolean(givingDetails) &&
    amountCents !== null;

  /**
   * DonationForm currently accepts test or live.
   *
   * Preserve its existing interface while ensuring
   * that an unavailable payment configuration
   * cannot enable checkout.
   *
   * The form contract will be updated separately
   * to support an explicit unavailable state.
   */

  const formMode: CheckoutMode = payment.mode ?? "preview";

  /* ------------------------------------------------------
     6. Render existing approved donation form
     ------------------------------------------------------ */

  return (
    <div data-campaign-gift-review="c3">
      <DonationForm
        campaignSlug={
          campaign.slug
        }

        amountCents={
          amountCents
        }

        purposeId={
          SHARED_FUND_ID
        }

        configured={
          checkoutConfigured
        }

        mode={
          formMode
        }

        ownerTest={
          false
        }

        givingDetails={
          givingDetails
        }

        organizationName={campaign.slug === "connect-atx-elite"
          ? campaign.organization
          : undefined}

        recipientName={
          recipientName
        }

        initialCustomAmount={
          isCustom
            ? custom
            : undefined
        }

        frequency="one_time"

        impactLabel={
          impactLabel
        }

        giftCopy={
          giftCopy
        }

        impactDescription={
          impactDescription
        }

        impactDisclosure={
          sharedSeasonFundDisclosure
        }

        onBack={
          onBack
        }

        onChangeAmount={
          onChangeAmount
        }
      />
    </div>
  );
}

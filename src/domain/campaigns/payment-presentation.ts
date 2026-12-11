
/**
 * FUTUREFUNDED
 * Canonical Payment Presentation
 *
 * Shared customer-facing payment and funding contracts.
 *
 * Application hosting mode, Stripe payment mode,
 * checkout availability and financial reporting
 * are independent concerns.
 *
 * Test transactions must never appear as real
 * campaign fundraising progress.
 *
 * This module contains no provider credentials,
 * database access or server-only dependencies.
 */

/* ========================================================
   PAYMENT MODE CONTRACTS
   ======================================================== */

/**
 * Retain the historical preview value temporarily
 * for compatibility with existing components.
 *
 * New customer-facing presentation should use
 * resolvePaymentPresentation().
 */

export type CheckoutMode =
  | "preview"
  | "test"
  | "live";

export type PaymentMode =
  | "test"
  | "live";

export type CheckoutAvailability =
  | "available"
  | "unavailable";

export type FundingSource =
  | "campaign_record_unreconciled"
  | "test_payment_ledger"
  | "live_payment_ledger";

/* ========================================================
   PUBLIC RECIPIENT INFORMATION
   ======================================================== */

export type PublicGivingDetails = {
  recipientName: string;

  supportEmail: string;

  privacyUrl: string;

  termsUrl: string;
};

/* ========================================================
   PAYMENT PRESENTATION CONTRACT
   ======================================================== */

export type PaymentPresentation = {
  mode: PaymentMode | null;

  availability: CheckoutAvailability;

  ready: boolean;

  isTest: boolean;

  isLive: boolean;

  modeLabel: string;

  statusLabel: string;

  actionLabel: string;

  title: string;

  description: string;

  securityLabel: string;

  disclosure: string;

  canCheckout: boolean;
};

/* ========================================================
   PAYMENT MODE NORMALIZATION
   ======================================================== */

export function isPaymentMode(
  value: unknown
): value is PaymentMode {
  return (
    value === "test" ||
    value === "live"
  );
}

/**
 * Existing compatibility helper.
 *
 * Do not use the returned preview value as
 * a customer-facing label.
 */
export function givingState(
  mode: CheckoutMode | undefined,

  ready: boolean
): CheckoutMode {
  return (
    ready &&
    isPaymentMode(mode)
  )
    ? mode
    : "preview";
}

/* ========================================================
   AUTHORITATIVE CUSTOMER PAYMENT PRESENTATION
   ======================================================== */

/**
 * Resolve payment presentation independently from
 * hosting mode and historical preview terminology.
 *
 * configuredMode describes the intended payment mode.
 *
 * mode describes the effective backend payment mode.
 *
 * ready describes actual checkout availability.
 *
 * A configured test mode alone does not authorize
 * creation of a payment session.
 */
export function resolvePaymentPresentation(
  mode: CheckoutMode | undefined,

  ready: boolean,

  configuredMode?: CheckoutMode
): PaymentPresentation {
  const effectiveMode =
    isPaymentMode(mode)
      ? mode
      : null;

  const intendedMode =
    isPaymentMode(configuredMode)
      ? configuredMode
      : effectiveMode;

  const available =
    ready === true &&
    effectiveMode !== null &&
    effectiveMode === intendedMode;

  const isTest =
    intendedMode === "test";

  const isLive =
    intendedMode === "live";

  /* ------------------------------------------------------
     Operational Stripe test checkout
     ------------------------------------------------------ */

  if (
    available &&
    intendedMode === "test"
  ) {
    return {
      mode: "test",

      availability: "available",

      ready: true,

      isTest: true,

      isLive: false,

      modeLabel:
        "Stripe test mode",

      statusLabel:
        "Test checkout available",

      actionLabel:
        "Continue to secure checkout",

      title:
        "Review your contribution",

      description:
        "Continue to Stripe to complete your test contribution.",

      securityLabel:
        "Secure checkout powered by Stripe",

      disclosure:
        "Test transaction. No real money will be collected.",

      canCheckout: true,
    };
  }

  /* ------------------------------------------------------
     Operational Stripe live checkout
     ------------------------------------------------------ */

  if (
    available &&
    intendedMode === "live"
  ) {
    return {
      mode: "live",

      availability: "available",

      ready: true,

      isTest: false,

      isLive: true,

      modeLabel:
        "Secure online giving",

      statusLabel:
        "Ready for checkout",

      actionLabel:
        "Continue to secure checkout",

      title:
        "Review your contribution",

      description:
        "Confirm your contribution details before continuing to secure payment.",

      securityLabel:
        "Secure checkout powered by Stripe",

      disclosure:
        "Your contribution will be processed securely through Stripe.",

      canCheckout: true,
    };
  }

  /* ------------------------------------------------------
     Temporarily unavailable payment processing
     ------------------------------------------------------ */

  return {
    mode:
      intendedMode,

    availability:
      "unavailable",

    ready: false,

    isTest,

    isLive,

    modeLabel:
      isTest
        ? "Stripe test mode"
        : isLive
          ? "Online giving"
          : "Not configured",

    statusLabel:
      "Checkout temporarily unavailable",

    actionLabel:
      "Checkout unavailable",

    title:
      "Secure checkout is temporarily unavailable",

    description:
      "Your contribution has not been submitted. Please try again or contact campaign support.",

    securityLabel:
      "",

    disclosure:
      isTest
        ? "Test mode. No real money will be collected."
        : "No new payment has been initiated through this review.",

    canCheckout:
      false,
  };
}

/* ========================================================
   CONTRIBUTION AMOUNT PRESENTATION
   ======================================================== */

export function validCurrencyAmount(
  amount: unknown
): amount is number {
  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    return false;
  }

  const cents =
    Math.round(amount * 100);

  return (
    Number.isSafeInteger(cents) &&
    cents / 100 === amount
  );
}

/**
 * Format US dollar amounts consistently across
 * contribution selection, review and confirmation.
 */
export function formatContribution(
  amount: number
): string {
  if (!validCurrencyAmount(amount)) {
    throw new Error(
      "Invalid contribution amount"
    );
  }

  return new Intl.NumberFormat(
    "en-US",

    {
      style: "currency",

      currency: "USD",

      minimumFractionDigits: 2,

      maximumFractionDigits: 2,
    }
  ).format(amount);
}

/* ========================================================
   VERIFIED FUNDING VALIDATION
   ======================================================== */

/**
 * Validate an actual live financial projection.
 *
 * Zero-dollar verified funding is valid.
 *
 * Test records and unreconciled campaign values
 * are never treated as public fundraising totals.
 */
export function isVerifiedFundingProjection(
  source: FundingSource | undefined,

  raised: number,

  gifts: number
): boolean {
  return (
    source === "live_payment_ledger" &&

    validCurrencyAmount(raised) &&

    Number.isSafeInteger(gifts) &&

    gifts >= 0 &&

    (
      (raised > 0) ===
      (gifts > 0)
    )
  );
}

/**
 * Existing compatibility helper.
 *
 * Indicates whether the verified live ledger
 * contains positive fundraising progress.
 */
export function hasVerifiedFunding(
  source: FundingSource | undefined,

  raised: number,

  gifts: number
): boolean {
  return (
    isVerifiedFundingProjection(
      source,
      raised,
      gifts
    ) &&

    raised > 0 &&

    gifts > 0
  );
}

/* ========================================================
   PUBLIC FUNDING SNAPSHOT
   ======================================================== */

export type PublicFundingInput = {
  source?: FundingSource;

  raised: number;

  goal: number;

  supporters: number;
};

export type PublicFundingSnapshot = {
  raised: number;

  goal: number;

  gifts: number;

  percentLabel: string;

  remaining: number;

  exceeded: number;

  progressValue: number;
};

/**
 * Format progress without rounding an incomplete
 * campaign up to 100%.
 */
function fundingPercentLabel(
  percent: number
): string {
  if (
    percent > 0 &&
    percent < 0.1
  ) {
    return "<0.1";
  }

  if (
    percent < 100 &&
    percent >= 99.9
  ) {
    return "99.9";
  }

  return new Intl.NumberFormat(
    "en-US",

    {
      maximumFractionDigits: 1,
    }
  ).format(percent);
}

/**
 * Public funding is an authoritative ledger
 * projection, not checkout readiness,
 * estimated revenue or a Stripe payout total.
 *
 * Preserve verified historical fundraising
 * even when new checkout is temporarily unavailable.
 */
export function publicFundingSnapshot(
  funding: PublicFundingInput
): PublicFundingSnapshot | null {
  const {
    source,
    raised,
    goal,
    supporters,
  } = funding;

  if (
    !isVerifiedFundingProjection(
      source,
      raised,
      supporters
    ) ||

    !validCurrencyAmount(goal) ||

    goal <= 0
  ) {
    return null;
  }

  const raisedCents =
    Math.round(raised * 100);

  const goalCents =
    Math.round(goal * 100);

  const percent =
    raisedCents /
    goalCents *
    100;

  return {
    raised,

    goal,

    gifts:
      supporters,

    percentLabel:
      fundingPercentLabel(
        percent
      ),

    remaining:
      Math.max(
        0,

        goalCents -
          raisedCents
      ) / 100,

    exceeded:
      Math.max(
        0,

        raisedCents -
          goalCents
      ) / 100,

    progressValue:
      Math.min(
        raised,
        goal
      ),
  };
}

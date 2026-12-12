
"use client";

import {
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  resolvePaymentPresentation,
  type CheckoutMode,
  type PublicGivingDetails,
} from "@/domain/campaigns/payment-presentation";

import {
  DEFAULT_ANONYMOUS_GIVING,
} from "@/domain/campaigns/supporter-privacy";

import type {
  CampaignGiftReviewCopy,
} from "@/domain/campaigns/types";

import {
  CheckoutRecovery,
} from "./CheckoutRecovery";

import { CampaignGivingAction } from "../CampaignGivingAction";

import styles from "@/components/campaign/checkout/DonationForm.module.css";

/**
 * FUTUREFUNDED
 * Canonical Donation Form
 *
 * One customer-facing checkout implementation.
 *
 * All financial transactions are submitted to:
 *
 * POST /api/donations/checkout
 *
 * No organizer qualification checkout.
 * No synthetic payment engine.
 * No automatic test-to-live fallback.
 *
 * Payment readiness and financial destination
 * are established by the server.
 */

type GivingFrequency =
  | "one_time"
  | "monthly";

type ErrorOwner =
  | "customAmount"
  | "form"
  | null;

type DonationFormProps = {
  mode?: CheckoutMode;

  /**
   * Compatibility property only.
   * Does not authorize a separate payment path.
   */
  ownerTest?: boolean;

  givingDetails?: PublicGivingDetails | null;

  organizationName?: string;
  recipientName?: string;

  initialCustomAmount?: string;

  campaignSlug: string;

  amountCents: number;

  purposeId: string;

  configured: boolean;

  frequency: GivingFrequency;

  impactLabel: string;

  impactDescription?: string;

  impactDisclosure?: string;

  giftCopy: CampaignGiftReviewCopy;

  onBack: () => void;

  onChangeAmount?: (custom?: string) => void;
};

type CheckoutAttempt = {
  details: string;

  token: string;
};

type CheckoutResponse = {
  ok?: boolean;

  mode?: unknown;

  error?: {
    code?: string;

    message?: string;
  };

  checkout?: {
    attemptId?: unknown;

    returnUrl?: unknown;

    url?: unknown;
  };
};

/* ========================================================
   TRANSACTION CONSTANTS
   ======================================================== */

const MIN_AMOUNT_CENTS = 100;

const MAX_AMOUNT_CENTS = 1_000_000;

const REQUEST_TIMEOUT_MS = 55_000;

const SHARED_FUND_ID =
  "shared-season-fund";

const UUID_PATTERN =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

const SLUG_PATTERN =
  /^[a-z0-9][a-z0-9-]{1,79}$/;

/**
 * Release an uncertain-attempt lock only for
 * errors known to reject the request before
 * financial reservation.
 */
const SAFE_REJECTION_CODES =
  new Set([
    "invalid_amount",
    "amount_below_minimum",
    "amount_above_maximum",
    "invalid_email",
    "invalid_name",
    "purpose_not_allowed",
    "frequency_not_allowed",
    "invalid_json",
    "invalid_request",
    "campaign_not_found",
    "origin_not_allowed",
    "request_too_large",
  ]);

/* ========================================================
   CONTRIBUTION AMOUNT HELPERS
   ======================================================== */

function validCents(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&

    Number.isSafeInteger(value) &&

    value >= MIN_AMOUNT_CENTS &&

    value <= MAX_AMOUNT_CENTS
  );
}

function parseCustomCents(
  value: string
): number | null {
  const text = value.trim();

  const match =
    /^(\d{1,6})(?:\.(\d{1,2}))?$/
      .exec(text);

  if (!match) {
    return null;
  }

  const cents =
    Number(match[1]) * 100 +

    Number(
      (match[2] ?? "")
        .padEnd(2, "0")
    );

  return validCents(cents)
    ? cents
    : null;
}

function currency(
  cents: number
): string {
  return new Intl.NumberFormat(
    "en-US",
    {
      style: "currency",

      currency: "USD",

      minimumFractionDigits:
        cents % 100 === 0 ? 0 : 2,

      maximumFractionDigits: 2,
    }
  ).format(cents / 100);
}

/* ========================================================
   SAFE SOURCE ATTRIBUTION
   ======================================================== */

function attribution(
  value: string | null,

  fallback: string
): string {
  return (
    value &&
    /^[a-z0-9_.:-]{1,80}$/i.test(value)
  )
    ? value
    : fallback;
}

/* ========================================================
   TRUSTED CHECKOUT DESTINATIONS
   ======================================================== */

function validAttemptId(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    UUID_PATTERN.test(value)
  );
}

function trustedStripeURL(
  value: unknown
): string | null {
  if (
    typeof value !== "string"
  ) {
    return null;
  }

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||

      url.hostname !==
        "checkout.stripe.com" ||

      url.username ||

      url.password ||

      url.port
    ) {
      return null;
    }

    return url.href;

  } catch {
    return null;
  }
}

function trustedReturnURL(
  value: unknown,

  slug: string,

  attemptId: string
): string | null {
  if (
    typeof value !== "string" ||

    !validAttemptId(attemptId) ||

    !SLUG_PATTERN.test(slug)
  ) {
    return null;
  }

  try {
    const url = new URL(
      value,
      window.location.origin
    );

    if (
      url.origin !==
        window.location.origin ||

      url.pathname !==
        `/c/${slug}/gift` ||

      url.username ||

      url.password ||

      url.searchParams.get("attempt") !==
        attemptId
    ) {
      return null;
    }

    return url.href;

  } catch {
    return null;
  }
}

/* ========================================================
   CANONICAL DONATION FORM
   ======================================================== */

export function DonationForm({
  campaignSlug,

  amountCents,

  configured,

  frequency,

  impactLabel,

  impactDescription,

  impactDisclosure,

  giftCopy,

  onBack,

  onChangeAmount = onBack,

  mode,

  givingDetails,

  organizationName,
  recipientName,

  initialCustomAmount,
}: DonationFormProps) {
  /* ------------------------------------------------------
     1. Authoritative payment presentation
     ------------------------------------------------------ */

  const payment =
    resolvePaymentPresentation(
      mode,

      configured &&
        Boolean(givingDetails) &&
        SLUG_PATTERN.test(campaignSlug)
    );

  const live =
    payment.mode === "live";

  const test =
    payment.mode === "test";

  const enabled =
    payment.canCheckout &&
    frequency === "one_time";

  /* ------------------------------------------------------
     2. Accessible control identifiers
     ------------------------------------------------------ */

  const instanceId = useId();

  const formId = `${instanceId}-gift-form`;

  const titleId =
    `${instanceId}-checkout-title`;

  const errorId =
    `${instanceId}-checkout-error`;

  const amountErrorId =
    `${instanceId}-amount-error`;

  const amountHelpId =
    `${instanceId}-amount-help`;

  const emailHelpId =
    `${instanceId}-email-help`;

  const privacyHelpId =
    `${instanceId}-privacy-help`;

  /* ------------------------------------------------------
     3. Customer transaction state
     ------------------------------------------------------ */

  const [
    recoveryReady,
    setRecoveryReady,
  ] = useState(false);

  const [
    customAmount,
    setCustomAmount,
  ] = useState(
    initialCustomAmount ?? ""
  );

  const [
    error,
    setError,
  ] = useState("");

  const [
    errorOwner,
    setErrorOwner,
  ] = useState<ErrorOwner>(null);

  const [
    busy,
    setBusy,
  ] = useState(false);

  const [
    redirecting,
    setRedirecting,
  ] = useState(false);

  const [
    retryLockedForRender,
    setRetryLockedForRender,
  ] = useState(false);

  const customAmountInput =
    useRef<HTMLInputElement>(null);

  const inFlight =
    useRef(false);

  const retryLocked =
    useRef(false);

  const attempt =
    useRef<CheckoutAttempt | null>(
      null
    );

  /* ------------------------------------------------------
     4. Contribution calculation
     ------------------------------------------------------ */

  const hasCustomAmount =
    Boolean(customAmount.trim());

  const overrideCents =
    hasCustomAmount

      ? parseCustomCents(customAmount)

      : null;

  const chosenCents =
    hasCustomAmount

      ? overrideCents

      : validCents(amountCents)

        ? amountCents

        : null;

  const invalidAmount =
    chosenCents === null;

  const displayAmount =
    chosenCents !== null

      ? currency(chosenCents)

      : "Check amount";

  const frequencyLabel =
    frequency === "monthly"

      ? "Monthly support"

      : "One-time gift";

  const transactionBusy =
    busy || redirecting;

  /* ------------------------------------------------------
     5. Idempotent retry protection
     ------------------------------------------------------ */

  function updateRetryLock(
    locked: boolean
  ): void {
    retryLocked.current =
      locked;

    setRetryLockedForRender(
      locked
    );
  }

  function clearError(): void {
    setError("");

    setErrorOwner(null);
  }

  function showError(
    message: string,

    owner: ErrorOwner = "form"
  ): void {
    setError(message);

    setErrorOwner(owner);
  }

  function showAmountError(): void {
    showError(
      "Enter a contribution from $1 to $10,000, with up to two decimal places.",

      "customAmount"
    );

    window.requestAnimationFrame(
      () =>
        customAmountInput.current
          ?.focus()
    );
  }

  /* ------------------------------------------------------
     6. Canonical checkout submission
     ------------------------------------------------------ */

  async function submit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    /**
     * Prevent duplicate browser submissions.
     *
     * Never initiate checkout until existing
     * browser-owned attempts have been checked.
     */

    if (
      inFlight.current ||

      redirecting ||

      !enabled ||

      !recoveryReady ||

      !payment.mode ||

      frequency !== "one_time"
    ) {
      return;
    }

    if (
      !validCents(chosenCents)
    ) {
      showAmountError();

      return;
    }

    const form =
      new FormData(
        event.currentTarget
      );

    const query =
      new URLSearchParams(
        window.location.search
      );

    const details = {
      campaignSlug,

      amountCents:
        chosenCents,

      purposeId:
        SHARED_FUND_ID,

      frequency:
        "one_time" as const,

      donorName: String(form.get("donorName") ?? "").trim(),
      donorEmail: String(form.get("donorEmail") ?? "").trim().toLowerCase(),
      anonymous: test || form.get("anonymous") === "on",

      sourceRef:
        attribution(
          query.get("sourceRef"),
          "campaign"
        ),

      sourceChannel:
        attribution(
          query.get("sourceChannel"),
          "web"
        ),
    };

    const serialized =
      JSON.stringify(details);

    /**
     * An uncertain provider response may still
     * correspond to a successfully reserved gift.
     *
     * Never replace its request token with a
     * different transaction while retrying.
     */

    if (
      retryLocked.current &&

      attempt.current?.details !==
        serialized
    ) {
      showError(
        "Your previous checkout request may still be processing. Restore the original contribution details before retrying, or contact the organizer."
      );

      return;
    }

    let navigating = false;

    inFlight.current = true;

    setBusy(true);

    clearError();

    try {
      if (
        !attempt.current ||

        attempt.current.details !==
          serialized
      ) {
        attempt.current = {
          details:
            serialized,

          token:
            crypto.randomUUID(),
        };
      }

      const requestToken =
        attempt.current.token;

      updateRetryLock(true);

      /**
       * One public payment endpoint.
       *
       * No owner-specific checkout API.
       * No alternative sandbox dispatch.
       */

      const response =
        await fetch(
          "/api/donations/checkout",

          {
            method:
              "POST",

            credentials:
              "same-origin",

            cache:
              "no-store",

            headers: {
              "Content-Type":
                "application/json",

              Accept:
                "application/json",
            },

            body:
              JSON.stringify({
                ...details,

                requestToken,
              }),

            signal:
              AbortSignal.timeout(
                REQUEST_TIMEOUT_MS
              ),
          }
        );

      let body: CheckoutResponse;

      try {
        body =
          await response.json();

      } catch {
        throw new Error(
          "Checkout returned an unexpected response. Retry using the same contribution details."
        );
      }

      if (
        !body ||

        typeof body !== "object"
      ) {
        throw new Error(
          "The checkout response could not be verified."
        );
      }

      /* --------------------------------------------------
         7. Process canonical API errors
         -------------------------------------------------- */

      if (
        !response.ok ||

        body.ok !== true
      ) {
        const code =
          body.error?.code;

        if (
          response.status >= 400 &&

          response.status < 500 &&

          typeof code === "string" &&

          SAFE_REJECTION_CODES.has(code)
        ) {
          updateRetryLock(false);
        }

        const message =
          typeof body.error?.message ===
            "string"

            ? body.error.message

            : "Checkout could not be opened. Retry with the same contribution details.";

        throw new Error(message);
      }

      /* --------------------------------------------------
         8. Verify financial response mode
         -------------------------------------------------- */

      if (
        body.mode !== payment.mode
      ) {
        throw new Error(
          "The checkout payment mode could not be verified. Contact the organizer before retrying."
        );
      }

      const checkout =
        body.checkout;

      if (
        !checkout ||

        !validAttemptId(
          checkout.attemptId
        )
      ) {
        throw new Error(
          "The contribution reference could not be verified."
        );
      }

      /* --------------------------------------------------
         9. Recover an existing completed attempt
         -------------------------------------------------- */

      if (
        typeof checkout.returnUrl ===
          "string"
      ) {
        const destination =
          trustedReturnURL(
            checkout.returnUrl,

            campaignSlug,

            checkout.attemptId
          );

        if (!destination) {
          throw new Error(
            "The confirmation destination could not be verified."
          );
        }

        setRedirecting(true);

        window.location.assign(
          destination
        );

        navigating = true;

        return;
      }

      /* --------------------------------------------------
         10. Open secure Stripe Checkout
         -------------------------------------------------- */

      const destination =
        trustedStripeURL(
          checkout.url
        );

      if (!destination) {
        throw new Error(
          "The secure Stripe checkout destination could not be verified."
        );
      }

      setRedirecting(true);

      window.location.assign(
        destination
      );

      navigating = true;

    } catch (failure) {
      setRedirecting(false);

      if (
        failure instanceof DOMException &&

        (
          failure.name === "TimeoutError" ||

          failure.name === "AbortError"
        )
      ) {
        showError(
          "Checkout is taking longer than expected. Retry with the same contribution details so your existing request can be recovered."
        );

      } else if (
        failure instanceof TypeError
      ) {
        showError(
          "The checkout connection was interrupted. Retry with the same contribution details."
        );

      } else {
        showError(
          failure instanceof Error

            ? failure.message

            : "Checkout could not be opened. Please retry."
        );
      }

    } finally {
      if (!navigating) {
        inFlight.current = false;

        setBusy(false);
      }
    }
  }

  /* ------------------------------------------------------
     11. Review amount navigation
     ------------------------------------------------------ */

  function changeAmount(): void {
    if (
      inFlight.current ||

      retryLocked.current ||

      redirecting
    ) {
      return;
    }

    onChangeAmount(
      customAmount || undefined
    );
  }

  /* ------------------------------------------------------
     12. Customer-facing payment labels
     ------------------------------------------------------ */

  const modeLabel =
    live

      ? "Secure online giving"

      : test

        ? "Stripe test mode"

        : "Not configured";

  const submitLabel =
    redirecting

      ? "Redirecting securely…"

      : busy

        ? "Opening secure checkout…"

        : !recoveryReady

          ? "Checking previous checkout…"

          : retryLockedForRender

            ? "Retry secure checkout"

            : "Continue to secure checkout";

  /* ------------------------------------------------------
     13. Render the existing approved donation design
     ------------------------------------------------------ */

  const compactReview = campaignSlug === "connect-atx-elite";
  const organization = organizationName ?? recipientName;
  const sameRecipient = Boolean(
    enabled && organization && organization === givingDetails?.recipientName
  );
  const showImpact = !compactReview || (
    !hasCustomAmount && impactLabel !== giftCopy.fundLabel
  );

  return (
    <form
      id={formId}
      className={styles.form}

      onSubmit={submit}

      aria-labelledby={titleId}

      aria-busy={transactionBusy}

      aria-describedby={
        errorOwner === "form"
          ? errorId
          : undefined
      }
    >
      {/* -----------------------------------------------
          Payment availability notice
          ----------------------------------------------- */}

      {!enabled && (
        <div className={styles.readiness}>
          <span
            className={styles.readinessDot}
            aria-hidden="true"
          />

          <div>
            <h3 id={titleId}>
              {frequency === "monthly"

                ? "Choose a one-time contribution."

                : payment.title}
            </h3>

            <p>
              {frequency === "monthly"

                ? "Monthly giving is not currently available."

                : payment.description}
            </p>
          </div>
        </div>
      )}

      {/* -----------------------------------------------
          Contribution summary
          ----------------------------------------------- */}

      <aside
        className={styles.summary}

        data-r10-review-card={compactReview || undefined}
        aria-label="Selected campaign gift"
      >
        <div
          className={styles.selectionAmount}
        >
          <span>
            Selected gift · USD
          </span>

          <strong>
            {displayAmount}
          </strong>

          <small>
            {frequencyLabel}
          </small>
        </div>

        {showImpact && (
          <div
            className={styles.selectionImpact}
          >
            <span
              className={styles.impactEyebrow}
            >
              {impactDisclosure

                ? "What the shared fund can support"

                : "What your contribution supports"}
            </span>

            <strong>
              {hasCustomAmount

                ? giftCopy.fundLabel

                : impactLabel}
            </strong>

            {!hasCustomAmount &&
              impactDescription && (
                <p>
                  {impactDescription}
                </p>
              )}
          </div>
        )}

        <dl
          className={styles.giftDestination}
        >
          {organization && (
            <div>
              <dt>
                {compactReview && sameRecipient
                  ? "Organizer and payment recipient"
                  : "Campaign organization"}
              </dt>

              <dd>
                {organization}
              </dd>
            </div>
          )}

          {enabled && !(compactReview && sameRecipient) &&
            givingDetails?.recipientName && (
              <div>
                <dt>
                  Payment recipient
                </dt>

                <dd>
                  {givingDetails.recipientName}
                </dd>
              </div>
            )}

          <div>
            <dt>
              Payment mode
            </dt>

            <dd>
              {modeLabel}
            </dd>
          </div>

          <div>
            <dt>
              Checkout
            </dt>

            <dd>
              {enabled

                ? "Available"

                : "Temporarily unavailable"}
            </dd>
          </div>

          <div>
            <dt>
              Destination
            </dt>

            <dd>
              {giftCopy.fundLabel}
            </dd>
          </div>

          {!compactReview && (
            <div>
              <dt>
                Fees
              </dt>

              <dd>
                Review any applicable
                charges before payment.
              </dd>
            </div>
          )}
        </dl>

        {!compactReview && impactDisclosure && (
          <p className={styles.sharedFund}>
            {impactDisclosure}
          </p>
        )}

        <details
          className={styles.summaryContext}
        >
          <summary>
            About this gift

            <span
              className={styles.summaryIndicator}

              aria-hidden="true"
            />
          </summary>

        {compactReview && (
          <p className={styles.sharedFund} data-r10-fee-guidance>
            Review any applicable fees on Stripe before confirming payment.
          </p>
        )}

          <p className={styles.sharedFund}>
            {compactReview ? impactDisclosure || giftCopy.pooledDescription
              : impactLabel === giftCopy.fundLabel ||
              hasCustomAmount

              ? giftCopy.pooledDescription

              : giftCopy.illustrativeDescription}
          </p>
        </details>

        <button
          type="button"

          className={styles.back}

          onClick={changeAmount}

          disabled={
            transactionBusy ||

            retryLockedForRender
          }
        >
          Change amount

          <span aria-hidden="true">
            ←
          </span>
        </button>
      </aside>

      {/* -----------------------------------------------
          Payment details
          ----------------------------------------------- */}

      <div className={styles.details}>
        {enabled && (
          <header className={styles.topline}>
            <p className={styles.eyebrow}>
              {live

                ? "Next · Secure Stripe checkout"

                : "Next · Stripe test checkout"}
            </p>

            <h3 id={titleId}>
              {compactReview ? "Checkout details" : "Review your contribution."}
            </h3>

            <p>
              {payment.description}
            </p>
          </header>
        )}

        {/* ---------------------------------------------
            Existing transaction recovery
            --------------------------------------------- */}

        {enabled && payment.mode && (
          <CheckoutRecovery
            key={`${campaignSlug}:${payment.mode}`}

            slug={campaignSlug}

            mode={payment.mode}

            onReady={setRecoveryReady}
          />
        )}

        {/* ---------------------------------------------
            Contribution amount override
            --------------------------------------------- */}

        {enabled && (
          <>
            {!compactReview && (
              <fieldset
                disabled={
                  transactionBusy ||

                  retryLockedForRender
                }
              >
                <legend>
                  Gift amount
                </legend>

                <label
                  className={styles.override}
                >
                  <span>
                    Other amount

                    {" "}

                    <small>
                      optional
                    </small>
                  </span>

                  <input
                    ref={customAmountInput}

                    name="customAmount"

                    type="text"

                    inputMode="decimal"

                    autoComplete="off"

                    value={customAmount}

                    onChange={event => {
                      setCustomAmount(
                        event.target.value
                      );

                      if (
                        errorOwner ===
                          "customAmount"
                      ) {
                        clearError();
                      }
                    }}

                    placeholder={
                      validCents(amountCents)

                        ? `${currency(amountCents)} selected`

                        : "Enter an amount"
                    }

                    maxLength={9}

                    aria-invalid={
                      errorOwner ===
                        "customAmount"
                    }

                    aria-errormessage={
                      errorOwner ===
                        "customAmount"

                        ? amountErrorId

                        : undefined
                    }

                    aria-describedby={
                      amountHelpId
                    }
                  />

                  <small id={amountHelpId}>
                    Leave blank to keep
                    your selection.
                    $1–$10,000 USD.
                    Custom amounts support the{" "}
                    {giftCopy.fundLabel.toLowerCase()}.
                  </small>
                </label>
              </fieldset>
            )}

            {/* -----------------------------------------
                Authorized donor information
                ----------------------------------------- */}

            {(live || test) ? (
              <fieldset
                disabled={transactionBusy}
              >
                <legend>
                  Your details
                </legend>

                <div className={styles.fields}>
                  <label>
                    Email for your receipt

                    {" "}

                    <small>
                      optional
                    </small>

                    <input
                      name="donorEmail"

                      type="email"

                      autoComplete="email"

                      maxLength={254}

                      readOnly={
                        retryLockedForRender
                      }

                      aria-describedby={
                        emailHelpId
                      }
                    />
                  </label>

                  <p id={emailHelpId}>
                    {test && "Use only your authorized test email. No real money is collected. "}
                    Provide an email to
                    request a receipt after
                    successful payment.
                    Verified receipt access
                    is also available from
                    your confirmation page.
                  </p>

                  <label>
                    Name

                    {" "}

                    <small>
                      optional
                    </small>

                    <input
                      name="donorName"

                      autoComplete="name"

                      maxLength={100}

                      readOnly={
                        retryLockedForRender
                      }
                    />
                  </label>
                </div>

                <label
                  className={styles.anonymous}
                >
                  <input
                    name="anonymous"
                    disabled={test}

                    type="checkbox"

                    defaultChecked={
                      test || DEFAULT_ANONYMOUS_GIVING
                    }

                    onClick={event => {
                      if (
                        retryLocked.current
                      ) {
                        event.preventDefault();
                      }
                    }}

                    aria-describedby={
                      privacyHelpId
                    }
                  />

                  Keep my name private
                  on any future public
                  supporter recognition
                </label>

                <p
                  id={privacyHelpId}

                  className={styles.note}
                >
                  This preference alone
                  does not authorize public
                  recognition.
                </p>
              </fieldset>

            ) : (
              <p className={styles.note}>
                Stripe test mode.
                Test gifts remain private.
                Use test card details only.
                No real money is collected.
              </p>
            )}
          </>
        )}

        {/* ---------------------------------------------
            Pending transaction protection
            --------------------------------------------- */}

        <CampaignGivingAction
          enabled={compactReview}
          amount={displayAmount}
          note={test ? "Test mode · No real money collected" : modeLabel}
        >
        {retryLockedForRender &&
          !transactionBusy && (
            <p
              className={styles.note}

              role="status"
            >
              Your previous checkout
              request may still be processing.
              Retry with the same details
              before starting another gift.
            </p>
          )}

        {/* ---------------------------------------------
            Accessible validation feedback
            --------------------------------------------- */}

        {error && (
          <p
            role="alert"

            id={
              errorOwner ===
                "customAmount"

                ? amountErrorId

                : errorId
            }

            className={styles.error}
          >
            {error}
          </p>
        )}

        {/* ---------------------------------------------
            Primary payment action
            --------------------------------------------- */}

        <div className={styles.actions}>
          {enabled ? (
            <button
              className={styles.submit}

              type="submit"
              form={formId}

              disabled={
                transactionBusy ||

                !recoveryReady ||

                invalidAmount ||

                frequency !== "one_time"
              }
            >
              {submitLabel}

              {!transactionBusy &&
                recoveryReady && (
                  <span aria-hidden="true">
                    →
                  </span>
                )}
            </button>

          ) : (
            <button
              className={styles.returnButton}

              type="button"

              onClick={onBack}
            >
              Return to campaign

              <span aria-hidden="true">
                →
              </span>
            </button>
          )}
        </div>
        </CampaignGivingAction>

        {/* ---------------------------------------------
            Secure payment disclosure
            --------------------------------------------- */}

        {enabled && (
          <p className={styles.note}>
            Payment details are entered
            securely on Stripe.
            {test

              ? " This is a test transaction. No real money will be collected."

              : " Review all applicable charges before confirming your payment."}
          </p>
        )}

        {/* ---------------------------------------------
            Approved organizer and legal information
            --------------------------------------------- */}

        {givingDetails && (
          <p className={styles.note}>
            <a
              href={
                `mailto:${givingDetails.supportEmail}`
              }
            >
              Contact the organizer
            </a>

            {" · "}

            <a href={givingDetails.privacyUrl}>
              Privacy policy
            </a>

            {" · "}

            <a href={givingDetails.termsUrl}>
              Campaign terms
            </a>
          </p>
        )}
      </div>
    </form>
  );
}

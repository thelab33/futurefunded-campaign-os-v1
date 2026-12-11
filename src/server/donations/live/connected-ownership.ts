
import "server-only";

import {
  verifyConnectedAccountForMode,
  type StripeConnectedAccount,
} from "../../connect-sandbox/policy";

/**
 * FUTUREFUNDED
 * Canonical Connected Account Ownership
 *
 * Authoritative validation of persisted organization,
 * campaign, Stripe platform and recipient relationships.
 *
 * Supports explicit Stripe test and live verification.
 *
 * Never derive financial ownership from donor requests,
 * browser metadata or unverified account identifiers.
 */

/* ========================================================
   PAYMENT OWNERSHIP CONTRACTS
   ======================================================== */

export type ConnectedPaymentMode =
  | "test"
  | "live";

export type LiveConnectedMapping = Readonly<{
  tenant_id: string;

  campaign_slug: string;

  stripe_account: string;

  platform_account: string;

  reservation_id: string;

  launch_approved: boolean;

  recipient_label: string;
}>;

export type ConnectedMappingExpectation = {
  slug: string;

  organization: string;

  platform: string;

  flagshipAccount: string;
};

/* ========================================================
   IDENTITY VALIDATION
   ======================================================== */

const ACCOUNT_PATTERN =
  /^acct_[A-Za-z0-9]+$/;

const SLUG_PATTERN =
  /^[a-z0-9][a-z0-9-]{1,79}$/;

const RESERVATION_PATTERN =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

const CONTROL_CHARACTERS =
  /[\u0000-\u001f\u007f]/u;

function validAccount(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    ACCOUNT_PATTERN.test(value)
  );
}

function validSlug(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    SLUG_PATTERN.test(value)
  );
}

function validOrganization(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 255 &&
    value === value.trim() &&
    !CONTROL_CHARACTERS.test(value)
  );
}

function validReservation(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    RESERVATION_PATTERN.test(value)
  );
}

function validRecipient(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    value.trim().length >= 2 &&
    value.length <= 140 &&
    !CONTROL_CHARACTERS.test(value)
  );
}

function validPaymentMode(
  value: unknown
): value is ConnectedPaymentMode {
  return (
    value === "test" ||
    value === "live"
  );
}

/* ========================================================
   PERSISTED FINANCIAL OWNERSHIP
   ======================================================== */

/**
 * Validate a mapping returned by the authoritative
 * financial ownership query.
 *
 * Exactly one matching record must exist.
 *
 * The connected account must not be the platform
 * account or the separately registered direct account.
 *
 * Campaign identity is determined by persisted
 * ownership, not a hardcoded campaign slug.
 */
export function validateLiveConnectedMapping(
  rows: readonly LiveConnectedMapping[],

  expected: ConnectedMappingExpectation
): LiveConnectedMapping | null {
  if (
    !Array.isArray(rows) ||
    rows.length !== 1
  ) {
    return null;
  }

  if (
    !expected ||
    !validSlug(expected.slug) ||
    !validOrganization(
      expected.organization
    ) ||
    !validAccount(
      expected.platform
    ) ||
    !validAccount(
      expected.flagshipAccount
    )
  ) {
    return null;
  }

  const row = rows[0];

  if (
    !row ||
    typeof row !== "object"
  ) {
    return null;
  }

  /* ------------------------------------------------------
     Campaign and organization ownership
     ------------------------------------------------------ */

  if (
    !validSlug(
      row.campaign_slug
    ) ||

    row.campaign_slug !==
      expected.slug ||

    !validOrganization(
      row.tenant_id
    ) ||

    row.tenant_id !==
      expected.organization
  ) {
    return null;
  }

  /* ------------------------------------------------------
     Stripe platform ownership
     ------------------------------------------------------ */

  if (
    !validAccount(
      row.platform_account
    ) ||

    row.platform_account !==
      expected.platform
  ) {
    return null;
  }

  /* ------------------------------------------------------
     Independent connected recipient account
     ------------------------------------------------------ */

  if (
    !validAccount(
      row.stripe_account
    ) ||

    row.stripe_account ===
      expected.platform ||

    row.stripe_account ===
      expected.flagshipAccount
  ) {
    return null;
  }

  /* ------------------------------------------------------
     Persisted account reservation
     ------------------------------------------------------ */

  if (
    !validReservation(
      row.reservation_id
    )
  ) {
    return null;
  }

  /* ------------------------------------------------------
     Recipient authorization
     ------------------------------------------------------ */

  if (
    row.launch_approved !== true ||
    !validRecipient(
      row.recipient_label
    )
  ) {
    return null;
  }

  /**
   * Return only the explicitly approved
   * financial ownership fields.
   *
   * Do not propagate unrelated database columns
   * or mutable caller-controlled objects.
   */
  return Object.freeze({
    tenant_id:
      row.tenant_id,

    campaign_slug:
      row.campaign_slug,

    stripe_account:
      row.stripe_account,

    platform_account:
      row.platform_account,

    reservation_id:
      row.reservation_id,

    launch_approved:
      row.launch_approved,

    recipient_label:
      row.recipient_label,
  });
}

/* ========================================================
   CONNECTED STRIPE PROVIDER READINESS
   ======================================================== */

/**
 * Verify the connected account against the
 * persisted financial ownership mapping.
 *
 * The caller must supply the payment mode resolved
 * from verified server-side Stripe configuration.
 *
 * This function authorizes readiness for new
 * checkout sessions only.
 *
 * Historical reconciliation must continue using
 * the ownership recorded on existing attempts.
 */
export function verifyConnectedReadiness(
  mapping: LiveConnectedMapping,

  account: StripeConnectedAccount,

  mode: ConnectedPaymentMode
): boolean {
  if (
    !validPaymentMode(mode) ||

    !mapping ||

    !validAccount(
      mapping.stripe_account
    ) ||

    !validAccount(
      mapping.platform_account
    ) ||

    mapping.stripe_account ===
      mapping.platform_account ||

    !validOrganization(
      mapping.tenant_id
    ) ||

    !validSlug(
      mapping.campaign_slug
    ) ||

    !validReservation(
      mapping.reservation_id
    ) ||

    !validRecipient(
      mapping.recipient_label
    ) ||

    mapping.launch_approved !== true
  ) {
    return false;
  }

  try {
    const result =
      verifyConnectedAccountForMode(
        account,

        {
          id:
            mapping.stripe_account,

          organization:
            mapping.tenant_id,

          platform:
            mapping.platform_account,

          reservation:
            mapping.reservation_id,
        },

        mode === "test" ? "sandbox" : "live"
      );

    return result.ready === true;

  } catch {
    return false;
  }
}

/**
 * Backward-compatible readiness export.
 *
 * Existing live callers remain compatible.
 *
 * New test-mode callers must explicitly pass "test"
 * after verifying the isolated financial ledger,
 * Stripe credentials and webhook configuration.
 *
 * This function does not activate payment processing.
 */
export function verifyLiveConnectedReadiness(
  mapping: LiveConnectedMapping,

  account: StripeConnectedAccount,

  mode: ConnectedPaymentMode = "live"
): boolean {
  return verifyConnectedReadiness(
    mapping,
    account,
    mode
  );
}

/* ========================================================
   STRIPE CONNECT ACCOUNT SCOPE
   ======================================================== */

/**
 * Construct the Stripe-Account request header
 * for an already validated connected mapping.
 *
 * The header establishes provider request scope.
 *
 * It does not independently prove account ownership
 * or authorize financial transactions.
 */
export function connectedAccountHeader(
  mapping: LiveConnectedMapping
): Readonly<Record<string, string>> {
  if (
    !mapping ||

    !validAccount(
      mapping.stripe_account
    ) ||

    !validAccount(
      mapping.platform_account
    ) ||

    mapping.stripe_account ===
      mapping.platform_account
  ) {
    throw new Error(
      "Invalid connected account scope"
    );
  }

  return Object.freeze({
    "Stripe-Account":
      mapping.stripe_account,
  });
}

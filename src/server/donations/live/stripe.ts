
import "server-only";

import type { LiveCheckoutSettings } from "./config";
import { stripeVersion } from "./config";

import type { GiftInput } from "./protocol";
import { GiftError } from "./protocol";

import type { Campaign } from "@/domain/campaigns/types";

/**
 * FUTUREFUNDED
 * Canonical Stripe Provider Transport
 *
 * Supports direct Stripe accounts and Stripe Connect
 * account-scoped transactions.
 *
 * Application hosting mode is independent of
 * Stripe test/live payment mode.
 *
 * Never bypass:
 * - Account ownership verification
 * - Tenant identity
 * - Payment mode validation
 * - Webhook verification
 * - Payment integrity
 * - Financial reconciliation
 */

const STRIPE_API_ORIGIN = "https://api.stripe.com";

const ACCOUNT_PATTERN = /^acct_[A-Za-z0-9]+$/;

const REQUIRED_WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
  "payment_intent.succeeded",
  "charge.refunded",
  "refund.created",
  "refund.updated",
  "refund.failed",
  "charge.dispute.created",
  "charge.dispute.updated",
  "charge.dispute.closed",
] as const;

/* ========================================================
   STRIPE PROVIDER TYPES
   ======================================================== */

export type StripeCharge = {
  id: string;
  object: string;
  livemode: boolean;
  amount: number;
  amount_refunded: number;
  currency: string;
  paid: boolean;
  captured: boolean;
  payment_intent: string;
};

export type StripeIntent = {
  id: string;
  object: string;
  livemode: boolean;
  amount: number;
  amount_received: number;
  currency: string;
  status: string;
  metadata: Record<string, string>;
  latest_charge: StripeCharge | string | null;
};

export type StripeSession = {
  customer_details?: { email?: string | null } | null;
  id: string;
  object: string;
  livemode: boolean;
  mode: string;
  currency: string;
  amount_total: number;
  payment_status: string;
  status: string;
  metadata: Record<string, string>;
  client_reference_id: string;
  payment_intent: StripeIntent | string | null;
  url: string | null;
  expires_at: number;
};

type StripeAccount = {
  id: string;
  object: string;
  charges_enabled?: boolean;
  payouts_enabled?: boolean;

  capabilities?: {
    card_payments?: string;
    transfers?: string;
  };
};

type StripeWebhookEndpoint = {
  id: string;
  object: string;
  livemode: boolean;
  url: string;
  status: string;
  api_version: string | null;
  application: string | null;
  enabled_events: string[];
};

type StripeDispute = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  livemode: boolean;
};

/* ========================================================
   PAYMENT MODE
   ======================================================== */

export function stripePaymentMode(
  settings: LiveCheckoutSettings
): "test" | "live" {
  if (/^sk_test_[A-Za-z0-9]+$/.test(settings.key)) {
    return "test";
  }

  if (/^sk_live_[A-Za-z0-9]+$/.test(settings.key)) {
    return "live";
  }

  throw new GiftError(
    503,
    "stripe_configuration_invalid",
    "Payment credentials are not configured correctly."
  );
}

function isLiveMode(
  settings: LiveCheckoutSettings
): boolean {
  return stripePaymentMode(settings) === "live";
}

/* ========================================================
   SAFE PROVIDER DIAGNOSTICS
   ======================================================== */

function safeProviderValue(
  value: unknown
): string {
  if (
    typeof value === "string" &&
    /^[a-zA-Z0-9_\[\].-]{1,100}$/.test(value)
  ) {
    return value;
  }

  return "unspecified";
}

function providerUnavailable(): GiftError {
  return new GiftError(
    503,
    "checkout_unavailable",
    "Secure checkout is temporarily unavailable. Retry with the same details."
  );
}

/* ========================================================
   ACCOUNT SCOPE VALIDATION
   ======================================================== */

function validateAccountScope(
  settings: LiveCheckoutSettings
): void {
  stripePaymentMode(settings);

  if (!ACCOUNT_PATTERN.test(settings.account)) {
    throw new GiftError(
      503,
      "stripe_account_invalid",
      "The payment account is not configured correctly."
    );
  }

  if (settings.connectedPlatform) {
    if (
      !ACCOUNT_PATTERN.test(
        settings.connectedPlatform
      ) ||
      settings.account === settings.connectedPlatform
    ) {
      throw new GiftError(
        503,
        "stripe_account_scope_invalid",
        "The connected payment account is not configured correctly."
      );
    }
  }
}

/* ========================================================
   AUTHORITATIVE STRIPE HTTP TRANSPORT
   ======================================================== */

async function requestStripe<T>(
  settings: LiveCheckoutSettings,
  route: string,
  form?: string,
  idempotencyKey?: string,
  scope: "account" | "platform" = "account"
): Promise<T> {
  validateAccountScope(settings);

  if (
    !route.startsWith("/v1/") ||
    route.includes("://") ||
    route.includes("\\") ||
    /[\u0000-\u001f\u007f]/u.test(route)
  ) {
    throw new Error("Invalid Stripe API route");
  }

  const url = new URL(
    route,
    STRIPE_API_ORIGIN
  );

  if (
    url.origin !== STRIPE_API_ORIGIN ||
    !url.pathname.startsWith("/v1/") ||
    url.hash
  ) {
    throw new Error("Invalid Stripe API destination");
  }

  if (
    idempotencyKey !== undefined &&
    (
      idempotencyKey.length === 0 ||
      idempotencyKey.length > 255 ||
      /[\u0000-\u001f\u007f]/u.test(idempotencyKey)
    )
  ) {
    throw new Error("Invalid Stripe idempotency key");
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${settings.key}`,
    "Stripe-Version": stripeVersion,
    Accept: "application/json",
  };

  /**
   * Direct Connect transactions belong to the
   * connected account, not the platform.
   */
  if (
    scope === "account" &&
    settings.connectedPlatform
  ) {
    headers["Stripe-Account"] = settings.account;
  }

  if (form !== undefined) {
    headers["Content-Type"] =
      "application/x-www-form-urlencoded";
  }

  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }

  let response: Response;

  try {
    response = await fetch(url.toString(), {
      method:
        form === undefined ? "GET" : "POST",

      headers,
      body: form,

      signal: AbortSignal.timeout(15000),

      cache: "no-store",
      redirect: "error",
    });
  } catch {
    console.error("[FutureFunded Stripe]", {
      reason: "provider_connection_failed",
      scope,
      mode: stripePaymentMode(settings),
    });

    throw providerUnavailable();
  }

  if (!response.ok) {
    const body = await response
      .json()
      .catch(() => null);

    console.error("[FutureFunded Stripe]", {
      status: response.status,

      code: safeProviderValue(
        body?.error?.code
      ),

      parameter: safeProviderValue(
        body?.error?.param
      ),

      requestId: safeProviderValue(
        response.headers.get("request-id")
      ),

      scope,
      mode: stripePaymentMode(settings),
    });

    throw providerUnavailable();
  }

  try {
    return await response.json() as T;
  } catch {
    throw providerUnavailable();
  }
}

/**
 * Public transport interface retained for existing
 * checkout, refund and reconciliation services.
 */
export async function stripeRequest<T>(
  settings: LiveCheckoutSettings,
  route: string,
  form?: string,
  key?: string
): Promise<T> {
  return requestStripe<T>(
    settings,
    route,
    form,
    key,
    "account"
  );
}

/**
 * Platform-scoped provider requests.
 *
 * Used for verifying Connect platform ownership
 * without accidentally applying Stripe-Account.
 */
export async function stripePlatformRequest<T>(
  settings: LiveCheckoutSettings,
  route: string,
  form?: string,
  key?: string
): Promise<T> {
  return requestStripe<T>(
    settings,
    route,
    form,
    key,
    "platform"
  );
}

/* ========================================================
   STRIPE ACCOUNT IDENTITY
   ======================================================== */

/**
 * Verify the account authenticated by the configured
 * secret key and any explicit connected-account scope.
 *
 * Never automatically change the configured recipient
 * to whichever account happens to own the API key.
 */
export async function verifyAccount(
  settings: LiveCheckoutSettings
): Promise<StripeAccount> {
  validateAccountScope(settings);

  if (settings.connectedPlatform) {
    const platform =
      await stripePlatformRequest<StripeAccount>(
        settings,
        "/v1/account"
      );

    if (
      platform.object !== "account" ||
      platform.id !== settings.connectedPlatform
    ) {
      console.warn("[FutureFunded Stripe]", {
        reason: "stripe_platform_mismatch",
        mode: stripePaymentMode(settings),
      });

      throw new GiftError(
        503,
        "stripe_platform_mismatch",
        "The payment platform could not be verified."
      );
    }
  }

  const account =
    await stripeRequest<StripeAccount>(
      settings,
      "/v1/account"
    );

  if (
    account.object !== "account" ||
    account.id !== settings.account
  ) {
    console.warn("[FutureFunded Stripe]", {
      reason: "stripe_account_mismatch",
      mode: stripePaymentMode(settings),
      connected: Boolean(
        settings.connectedPlatform
      ),
    });

    throw new GiftError(
      503,
      "stripe_account_mismatch",
      "Stripe credentials do not match the configured payment account."
    );
  }

  return account;
}

/* ========================================================
   ACCOUNT AND CHECKOUT READINESS
   ======================================================== */

function localWebhookForwardingAllowed(
  settings: LiveCheckoutSettings
): boolean {
  if (isLiveMode(settings)) {
    return false;
  }

  if (
    process.env.FF_LOCAL_TEST_WEBHOOK_FORWARDING !== "1" ||
    !/^whsec_[A-Za-z0-9]+$/.test(
      settings.webhookSecret
    )
  ) {
    return false;
  }

  try {
    const origin = new URL(settings.origin);

    return (
      !process.env.VERCEL &&
      !process.env.VERCEL_ENV &&
      origin.protocol === "http:" &&
      origin.hostname === "127.0.0.1" &&
      Boolean(origin.port) &&
      !origin.username &&
      !origin.password &&
      origin.pathname === "/" &&
      !origin.search &&
      !origin.hash
    );
  } catch {
    return false;
  }
}

/**
 * Verify new-session readiness.
 *
 * Keep the existing exported name for compatibility.
 * This function supports both test and live credentials.
 *
 * Account readiness is required for new checkout sessions.
 * Existing payment reconciliation must remain available.
 */
export async function verifyLiveReadiness(
  settings: LiveCheckoutSettings
): Promise<void> {
  const account = await verifyAccount(settings);

  const live = isLiveMode(settings);

  const qualifiedLocalSandbox =
    !live &&
    !settings.connectedPlatform &&
    account.id === "acct_1UbbQyPxk6E3yEuI" &&
    (localWebhookForwardingAllowed(settings) ||
      (process.env.NODE_ENV === "production" &&
       process.env.VERCEL_ENV === "production" &&
       process.env.FF_PAYMENT_MODE === "test" &&
       process.env.FF_LIVE_CHECKOUT_ENABLED === "0" &&
       process.env.FF_HOSTED_PRIMARY_SANDBOX_QUALIFIED === "1" &&
       settings.origin === "https://getfuturefunded.com"));

  if (
    account.charges_enabled !== true &&
    !qualifiedLocalSandbox
  ) {
    throw new Error(
      "Stripe account charges are not enabled"
    );
  }

  if (
    live &&
    account.payouts_enabled !== true
  ) {
    throw new Error(
      "Stripe account payouts are not enabled"
    );
  }

  if (
    settings.connectedPlatform &&
    account.capabilities?.card_payments !== "active"
  ) {
    throw new Error(
      "Connected account card payments are not active"
    );
  }

  /**
   * Local Stripe CLI forwarding does not require
   * a registered hosted webhook endpoint ID.
   *
   * This verifies the configured forwarding policy,
   * not whether a CLI process is currently running.
   */
  if (
    localWebhookForwardingAllowed(settings)
  ) {
    return;
  }

  /**
   * Hosted Stripe Connect webhook registration and
   * event scope are verified by connected-runtime.ts.
   *
   * Do not silently treat a direct webhook endpoint
   * as a verified Connect endpoint.
   */
  if (settings.connectedPlatform) {
    throw new Error(
      "Connected webhook readiness requires connected-runtime verification"
    );
  }

  if (
    !/^we_[A-Za-z0-9]+$/.test(
      settings.webhookId
    )
  ) {
    throw new Error(
      "Stripe webhook endpoint is not configured"
    );
  }

  const endpoint =
    await stripeRequest<StripeWebhookEndpoint>(
      settings,
      "/v1/webhook_endpoints/" +
        encodeURIComponent(settings.webhookId)
    );

  const expectedURL =
    settings.origin +
    "/api/donations/webhook";

  if (
    endpoint.id !== settings.webhookId ||
    endpoint.object !== "webhook_endpoint" ||
    endpoint.livemode !== live ||
    endpoint.url !== expectedURL ||
    endpoint.status !== "enabled" ||
    endpoint.api_version !== stripeVersion ||
    endpoint.application !== null ||
    !Array.isArray(endpoint.enabled_events)
  ) {
    throw new Error(
      "Stripe webhook configuration mismatch"
    );
  }

  if (
    !REQUIRED_WEBHOOK_EVENTS.every(
      event =>
        endpoint.enabled_events.includes("*") ||
        endpoint.enabled_events.includes(event)
    )
  ) {
    throw new Error(
      "Stripe webhook event configuration incomplete"
    );
  }
}

/* ========================================================
   CHECKOUT DESTINATION VALIDATION
   ======================================================== */

export function checkoutURL(
  value: unknown
): value is string {
  if (typeof value !== "string") {
    return false;
  }

  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      url.hostname === "checkout.stripe.com" &&
      !url.port &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

/* ========================================================
   CHECKOUT SESSION CREATION FORM
   ======================================================== */

export function sessionForm(
  settings: LiveCheckoutSettings,
  campaign: Campaign,
  gift: GiftInput,
  id: string,
  expires: number
): string {
  validateAccountScope(settings);

  const mode = stripePaymentMode(settings);

  if (
    !/^[a-z0-9][a-z0-9-]{1,79}$/.test(
      campaign.slug
    )
  ) {
    throw new Error("Invalid campaign identity");
  }

  if (
    !Object.hasOwn(
      settings.tenants,
      campaign.slug
    )
  ) {
    throw new GiftError(
      503,
      "campaign_payment_mapping_missing",
      "The campaign payment destination is not available."
    );
  }

  const tenant = settings.tenants[campaign.slug];

  if (
    typeof tenant !== "string" ||
    !/^[a-z0-9][a-z0-9-]{1,79}$/.test(tenant)
  ) {
    throw new Error("Invalid campaign tenant mapping");
  }

  if (
    !Number.isSafeInteger(gift.amountCents) ||
    gift.amountCents <= 0
  ) {
    throw new GiftError(
      400,
      "invalid_amount",
      "Choose a valid contribution amount."
    );
  }

  if (
    typeof id !== "string" ||
    id.length === 0 ||
    id.length > 200 ||
    /[\u0000-\u001f\u007f]/u.test(id)
  ) {
    throw new Error("Invalid checkout attempt identity");
  }

  if (
    !Number.isSafeInteger(expires) ||
    expires <= Math.floor(Date.now() / 1000)
  ) {
    throw new Error("Invalid checkout expiration");
  }

  /**
   * The attempt identity and return destination
   * are generated by the authoritative server.
   */
  const returnPath =
    `${settings.origin}/c/${campaign.slug}/gift`;

  const success = new URL(returnPath);
  success.searchParams.set("attempt", id);
  success.searchParams.set("state", "returned");

  const cancel = new URL(returnPath);
  cancel.searchParams.set("attempt", id);
  cancel.searchParams.set("state", "cancelled");

  const connected = Boolean(
    settings.connectedPlatform
  );

  const productName = connected
    ? `${campaign.organization} · Campaign contribution`
    : `${campaign.organization} · Season gift`;

  const description = connected
    ? "One-time contribution to the shared campaign fund."
    : "One-time gift to the shared season fund.";

  const disclosure = connected
    ? "Your contribution supports the shared campaign fund; impact amounts are examples, not reserved purchases."
    : "Your gift supports the shared season fund; impact amounts are examples, not reserved purchases.";

  const form = new URLSearchParams({
    mode: "payment",

    "payment_method_types[0]": "card",

    submit_type: "donate",

    client_reference_id: id,

    success_url: success.toString(),
    cancel_url: cancel.toString(),

    expires_at: String(expires),

    "line_items[0][quantity]": "1",

    "line_items[0][price_data][currency]":
      "usd",

    "line_items[0][price_data][unit_amount]":
      String(gift.amountCents),

    "line_items[0][price_data][product_data][name]":
      productName,

    "line_items[0][price_data][product_data][description]":
      description,

    "custom_text[submit][message]":
      disclosure,
  });

  /**
   * Preserve the approved FutureFunded checkout
   * appearance for direct-account transactions.
   *
   * Connected accounts use their configured
   * account branding.
   */
  if (!connected) {
    form.set(
      "branding_settings[display_name]",
      `${campaign.organization} · FutureFunded`
    );

    form.set(
      "branding_settings[background_color]",
      "#fdfcf9"
    );

    form.set(
      "branding_settings[button_color]",
      "#e9bd68"
    );

    form.set(
      "branding_settings[font_family]",
      "inter"
    );
  }

  /**
   * Metadata is always derived from trusted
   * server-side campaign and payment settings.
   *
   * Preserve existing financial metadata keys
   * for webhook and ledger compatibility.
   */
  const metadata: Record<string, string> = {
    ff_attempt: id,
    ff_tenant: tenant,
    ff_campaign: campaign.slug,
    ff_mode: mode,
    ff_purpose: "shared-season-fund",
  };

  if (settings.connectedPlatform) {
    metadata.ff_account = settings.account;

    metadata.ff_platform =
      settings.connectedPlatform;
  }

  for (const prefix of [
    "metadata",
    "payment_intent_data[metadata]",
  ]) {
    for (const [key, value] of Object.entries(
      metadata
    )) {
      form.set(
        `${prefix}[${key}]`,
        value
      );
    }
  }

  if (gift.donorEmail) {
    form.set(
      "customer_email",
      gift.donorEmail
    );

    if (mode === "live") {
      form.set("payment_intent_data[receipt_email]", gift.donorEmail);
    }
  }

  return form.toString();
}

/* ========================================================
   CHECKOUT SESSION INTEGRITY
   ======================================================== */

export function assertSession(
  value: StripeSession,

  row: {
    id: string;
    tenant_id: string;
    campaign_slug: string;
    amount_cents: number;
  },

  sessionId?: string,

  settings?: LiveCheckoutSettings
): void {
  /**
   * Existing callers may omit settings for
   * historical live-payment reconciliation.
   *
   * Preserve that compatibility contract.
   */
  const mode = settings
    ? stripePaymentMode(settings)
    : "live";

  const live = mode === "live";

  const sessionPattern =
    mode === "test"
      ? /^cs_test_[A-Za-z0-9]+$/
      : /^cs_live_[A-Za-z0-9]+$/;

  if (
    !value ||
    value.object !== "checkout.session" ||
    value.livemode !== live ||
    !sessionPattern.test(value.id) ||
    (sessionId && value.id !== sessionId) ||
    value.mode !== "payment" ||
    value.currency !== "usd" ||
    value.amount_total !== row.amount_cents ||
    value.client_reference_id !== row.id ||
    value.metadata?.ff_attempt !== row.id ||
    value.metadata?.ff_campaign !==
      row.campaign_slug ||
    value.metadata?.ff_tenant !==
      row.tenant_id ||
    value.metadata?.ff_mode !== mode ||
    value.metadata?.ff_purpose !==
      "shared-season-fund"
  ) {
    throw new Error(
      "Checkout session integrity mismatch"
    );
  }

  if (
    settings &&
    settings.connectedPlatform
  ) {
    if (
      value.metadata.ff_account !==
        settings.account ||

      value.metadata.ff_platform !==
        settings.connectedPlatform
    ) {
      throw new Error(
        "Checkout connected-account integrity mismatch"
      );
    }
  }
}

/* ========================================================
   FINANCIAL PROJECTION
   ======================================================== */

export type PaymentProjection = {
  state:
    | "pending"
    | "paid"
    | "expired"
    | "failed"
    | "refunded"
    | "disputed";

  gross: number;
  refunded: number;
  disputed: number;

  intent: string | null;
  charge: string | null;
};

/* ========================================================
   PAYMENT CONFIRMATION AND RECONCILIATION
   ======================================================== */

export async function paymentProjection(
  settings: LiveCheckoutSettings,

  session: StripeSession,

  row: {
    id: string;
    amount_cents: number;
  }
): Promise<PaymentProjection> {
  const mode = stripePaymentMode(settings);
  const live = mode === "live";

  if (
    session.object !== "checkout.session" ||
    session.livemode !== live ||
    session.mode !== "payment" ||
    session.currency !== "usd" ||
    session.amount_total !== row.amount_cents ||
    session.client_reference_id !== row.id ||
    session.metadata?.ff_attempt !== row.id ||
    session.metadata?.ff_mode !== mode ||
    session.metadata?.ff_purpose !==
      "shared-season-fund"
  ) {
    throw new Error(
      "Payment session projection mismatch"
    );
  }

  const empty: PaymentProjection = {
    state:
      session.status === "expired"
        ? "expired"
        : "pending",

    gross: 0,
    refunded: 0,
    disputed: 0,

    intent: null,
    charge: null,
  };

  if (
    !["open", "complete", "expired"].includes(
      session.status
    ) ||
    ![
      "paid",
      "unpaid",
      "no_payment_required",
    ].includes(session.payment_status)
  ) {
    throw new Error(
      "Unsupported checkout session state"
    );
  }

  if (session.payment_status !== "paid") {
    return empty;
  }

  const intent = session.payment_intent;

  if (
    session.status !== "complete" ||
    !intent ||
    typeof intent === "string" ||
    intent.object !== "payment_intent" ||
    intent.livemode !== live ||
    !/^pi_[A-Za-z0-9]+$/.test(intent.id) ||
    intent.currency !== "usd" ||
    intent.status !== "succeeded" ||
    intent.amount !== row.amount_cents ||
    intent.amount_received !== row.amount_cents ||
    intent.metadata?.ff_attempt !== row.id ||
    typeof session.metadata?.ff_tenant !==
      "string" ||
    !session.metadata.ff_tenant ||
    typeof session.metadata?.ff_campaign !==
      "string" ||
    !session.metadata.ff_campaign ||
    intent.metadata?.ff_tenant !==
      session.metadata.ff_tenant ||
    intent.metadata?.ff_campaign !==
      session.metadata.ff_campaign ||
    intent.metadata?.ff_mode !== mode ||
    intent.metadata?.ff_purpose !==
      "shared-season-fund"
  ) {
    throw new Error(
      "Payment intent integrity mismatch"
    );
  }

  if (settings.connectedPlatform) {
    if (
      session.metadata.ff_account !==
        settings.account ||

      session.metadata.ff_platform !==
        settings.connectedPlatform ||

      intent.metadata.ff_account !==
        settings.account ||

      intent.metadata.ff_platform !==
        settings.connectedPlatform
    ) {
      throw new Error(
        "Payment connected-account integrity mismatch"
      );
    }
  }

  const charge = intent.latest_charge;

  if (
    !charge ||
    typeof charge === "string" ||
    charge.object !== "charge" ||
    charge.livemode !== live ||
    !/^ch_[A-Za-z0-9]+$/.test(charge.id) ||
    charge.paid !== true ||
    charge.captured !== true ||
    charge.currency !== "usd" ||
    charge.payment_intent !== intent.id ||
    charge.amount !== row.amount_cents ||
    !Number.isSafeInteger(
      charge.amount_refunded
    ) ||
    charge.amount_refunded < 0 ||
    charge.amount_refunded > charge.amount
  ) {
    throw new Error(
      "Stripe charge integrity mismatch"
    );
  }

  /* ======================================================
     REFUNDS AND DISPUTES
     ====================================================== */

  const disputes = await stripeRequest<{
    object: string;
    has_more: boolean;
    data: StripeDispute[];
  }>(
    settings,

    "/v1/disputes?charge=" +
      encodeURIComponent(charge.id) +
      "&limit=100"
  );

  if (
    disputes.object !== "list" ||
    disputes.has_more ||
    !Array.isArray(disputes.data)
  ) {
    throw new Error(
      "Incomplete Stripe dispute projection"
    );
  }

  const validStatuses = new Set([
    "won",
    "lost",
    "needs_response",
    "under_review",
    "warning_closed",
    "warning_needs_response",
    "warning_under_review",
    "prevented",
  ]);

  const excludedStatuses = new Set([
    "won",
    "warning_closed",
    "warning_needs_response",
    "warning_under_review",
    "prevented",
  ]);

  let disputed = 0;

  const seen = new Set<string>();

  for (const dispute of disputes.data) {
    if (
      !/^dp_[A-Za-z0-9]+$/.test(
        dispute.id
      ) ||
      seen.has(dispute.id) ||
      !validStatuses.has(dispute.status) ||
      dispute.livemode !== live ||
      dispute.currency !== "usd" ||
      !Number.isSafeInteger(
        dispute.amount
      ) ||
      dispute.amount < 0
    ) {
      throw new Error(
        "Invalid Stripe dispute projection"
      );
    }

    seen.add(dispute.id);

    if (
      !excludedStatuses.has(
        dispute.status
      )
    ) {
      disputed += dispute.amount;

      if (!Number.isSafeInteger(disputed)) {
        throw new Error(
          "Invalid accumulated dispute amount"
        );
      }
    }
  }

  disputed = Math.min(
    charge.amount - charge.amount_refunded,
    disputed
  );

  const state: PaymentProjection["state"] =
    charge.amount_refunded === charge.amount
      ? "refunded"
      : disputed > 0
        ? "disputed"
        : "paid";

  return {
    state,

    gross: charge.amount,
    refunded: charge.amount_refunded,
    disputed,

    intent: intent.id,
    charge: charge.id,
  };
}

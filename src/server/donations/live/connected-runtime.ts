
import "server-only";

import type { PoolClient } from "pg";

import type {
  PublicGivingDetails,
} from "@/domain/campaigns/payment-presentation";

import {
  productionCampaignOperationEnabled,
} from "@/server/organizer/production-publication-policy";

import {
  productionOrganizerRuntimeConfig,
} from "@/server/organizer/production-config";

import {
  donationRuntime,
  configuredPaymentMode,
  isHostedProduction,
  livePaymentsEnabled,
} from "../runtime-policy";

import {
  accountRetrievePath,
  CONNECT_API_VERSION,
} from "../../connect-sandbox/v2";

import type {
  StripeConnectedAccount,
} from "../../connect-sandbox/policy";

import {
  liveCheckoutSettings,
  stripeVersion,
  type LiveCheckoutSettings,
} from "./config";

import {
  validateLiveConnectedMapping,
  verifyLiveConnectedReadiness,
  type LiveConnectedMapping,
} from "./connected-ownership";

import {
  stripeRequest,
  verifyAccount,
  stripePaymentMode,
} from "./stripe";

import {
  publicGivingDetails,
} from "./public";

import { uuid } from "./protocol";
import { commercialV3Approved } from "@/server/organizer/commercial-v3-policy";
import { commercialConnectSettings } from "@/server/connect-sandbox/config";
import { getProvisioningDatabase } from "@/server/organizer/provisioning-database";

/**
 * FUTUREFUNDED
 * Canonical Connected Account Runtime
 *
 * Responsible for:
 *
 * - Stripe Connect platform identity
 * - Connected account ownership
 * - Campaign-to-account mapping
 * - Connected checkout authorization
 * - Historical transaction recovery
 * - Connected webhook routing
 *
 * Account ownership is determined by persisted
 * organization and financial records.
 *
 * Never infer recipient ownership from browser
 * input or from API key accessibility alone.
 */

const SLUG_PATTERN =
  /^[a-z0-9][a-z0-9-]{1,79}$/;

const ACCOUNT_PATTERN =
  /^acct_[A-Za-z0-9]+$/;

const WEBHOOK_SECRET_PATTERN =
  /^whsec_[A-Za-z0-9]+$/;

const WEBHOOK_ID_PATTERN =
  /^we_[A-Za-z0-9]+$/;

/**
 * Existing direct-account campaign identity.
 *
 * Retained until store.ts, checkout.ts and the
 * connected ownership database views are migrated
 * to fully dynamic payment destination routing.
 */
const LEGACY_DIRECT_CAMPAIGN =
  "connect-atx-elite";

function connectedLedgerSchema(base: Base) {
  return stripePaymentMode(base.settings) === "test" ? "ff_donations_production_test" : "ff_donations_live";
}
/** Dedicated Connect test endpoint; direct flagship endpoint stays unchanged. */
function connectedTestBase(): Base | null {
  if (configuredPaymentMode() !== "test" || !isHostedProduction() ||
      donationRuntime() !== "live" || process.env.FF_LIVE_CHECKOUT_ENABLED !== "0" ||
      process.env.FF_COMMERCIAL_V4_RUNTIME !== "1" ||
      !process.env.FF_PRODUCTION_ORGANIZER_PROJECT_ID ||
      process.env.VERCEL_PROJECT_ID !== process.env.FF_PRODUCTION_ORGANIZER_PROJECT_ID) return null;
  const direct = liveCheckoutSettings(false);
  if (!direct || stripePaymentMode(direct) !== "test" || direct.connectedPlatform ||
      direct.account !== process.env.FF_COMMERCIAL_CONNECT_PLATFORM_ACCOUNT) return null;
  const webhookSecret = envValue("FF_COMMERCIAL_V4_WEBHOOK_SECRET"), webhookId = envValue("FF_COMMERCIAL_V4_WEBHOOK_ID");
  if (!WEBHOOK_SECRET_PATTERN.test(webhookSecret) || !WEBHOOK_ID_PATTERN.test(webhookId) ||
      webhookSecret === direct.webhookSecret || webhookId === direct.webhookId) return null;
  try { const db = new URL(direct.databaseUrl);
    if (db.pathname !== "/futurefunded_hosted_test" || !db.hostname.endsWith(".neon.tech") || db.searchParams.get("sslmode") !== "verify-full") return null;
  } catch { return null; }
  return { flagship: direct.account, settings: { ...direct, webhookSecret, webhookId, tenants: Object.create(null) as Record<string,string> } };
}
async function commercialMappingCurrent(slug: string, mapping: LiveConnectedMapping): Promise<boolean> {
  const settings = commercialConnectSettings(slug);
  if (!settings || settings.platform !== mapping.platform_account) return false;
  const result = await getProvisioningDatabase().executor.query<{organization_id:string;connected_account:string;platform_account:string;reservation_id:string;display_name:string}>(`SELECT c.organization_id,x.connected_account,x.platform_account,x.reservation_id,o.display_name
    FROM ff_organizer_dispatch.ff_organization_campaigns c
    JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id
    JOIN ff_organizer_dispatch.ff_campaign_configuration v ON v.campaign_slug=c.campaign_slug
    JOIN ff_commercial_connect.connections x ON x.organization_id=c.organization_id
    WHERE c.campaign_slug=$1 AND c.status='active' AND o.status='active' AND v.visibility='published'`,[slug]);
  const row = result.rows[0];
  return result.rows.length === 1 && row.organization_id === mapping.tenant_id && row.connected_account === mapping.stripe_account && row.platform_account === mapping.platform_account && row.reservation_id === mapping.reservation_id && row.display_name === mapping.recipient_label;
}

export const connectedWebhookPath =
  "/api/donations/connect-webhook";

type Base = {
  settings: LiveCheckoutSettings;
  flagship: string;
};

type HistoryRow = Pick<
  LiveConnectedMapping,
  | "tenant_id"
  | "campaign_slug"
  | "stripe_account"
  | "platform_account"
  | "reservation_id"
>;

type CheckoutRow = LiveConnectedMapping & {
  support_email: string;
  organization_id: string;
};

type ConnectedWebhookEndpoint = {
  id: string;
  object: string;
  livemode: boolean;
  url: string;
  status: string;
  api_version: string | null;
  enabled_events: string[];
};

/* ========================================================
   CONFIGURATION HELPERS
   ======================================================== */

function envValue(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function diagnostic(reason: string): null {
  if (
    process.env.NODE_ENV === "development" ||
    process.env.FF_PAYMENT_DIAGNOSTICS === "1"
  ) {
    console.warn(
      "[FutureFunded Connect]",
      reason
    );
  }

  return null;
}

function validSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug);
}

function validAccount(account: string): boolean {
  return ACCOUNT_PATTERN.test(account);
}

function independentSlug(
  slug: string
): boolean {
  return (
    validSlug(slug) &&
    slug !== LEGACY_DIRECT_CAMPAIGN
  );
}

function validSupportEmail(
  email: unknown
): email is string {
  return (
    typeof email === "string" &&
    email.length > 0 &&
    email.length <= 254 &&
    !/[\u0000-\u001f\u007f]/u.test(email) &&
    /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(
      email
    )
  );
}

/* ========================================================
   CONNECTED LEDGER VALIDATION
   ======================================================== */

/**
 * Preserve verified production database ownership.
 *
 * This runtime still uses the existing connected
 * ownership views under ff_donations_live.
 *
 * Never route test events into these live tables.
 */
function validateConnectedDatabase(
  databaseUrl: string
): boolean {
  try {
    const db = new URL(databaseUrl);

    const host = envValue(
      "FF_PRODUCTION_ORGANIZER_DB_HOST"
    );

    const name = envValue(
      "FF_PRODUCTION_ORGANIZER_DB_NAME"
    );

    const stagingHost = envValue(
      "FF_HOSTED_ORGANIZER_DB_HOST"
    );

    if (
      !/^ep-[a-z0-9-]+(?:\.[a-z0-9-]+)+\.neon\.tech$/.test(
        host
      ) ||
      host.includes("-pooler.") ||
      host === stagingHost ||
      !/^[a-zA-Z0-9_]{1,63}$/.test(name) ||
      /staging|sandbox|test|preview|dev/i.test(
        name
      )
    ) {
      return false;
    }

    if (
      db.protocol !== "postgresql:" ||
      db.hostname !== host ||
      db.pathname !== `/${name}` ||
      (db.port && db.port !== "5432") ||
      db.search !== "?sslmode=verify-full" ||
      db.hash ||
      !db.username ||
      !db.password
    ) {
      return false;
    }

    const restrictedRoles = new Set([
      "ff_org_auth_runtime",
      "ff_org_dispatch_runtime",
      "ff_campaign_public_reader",
      "ff_live_financial_reader",
    ]);

    return !restrictedRoles.has(
      db.username
    );
  } catch {
    return false;
  }
}

/* ========================================================
   CONNECTED PLATFORM CONFIGURATION
   ======================================================== */

/**
 * Resolve the existing connected platform.
 *
 * Financial history and webhook reconciliation
 * remain available when creation of NEW checkout
 * sessions has been suspended.
 *
 * Connected test execution requires coordinated
 * migration of ownership, ledger and event parsing.
 * Until that migration is complete, it stays closed.
 */
export function connectedLiveBase(): Base | null {
  const paymentMode = configuredPaymentMode();

  if (paymentMode === "test") return connectedTestBase();
  if (paymentMode !== "live") return diagnostic("payment_mode_invalid");

  if (
    donationRuntime() !== "live" ||
    !isHostedProduction() ||
    process.env.VERCEL !== "1"
  ) {
    return diagnostic(
      "connected_runtime_not_authorized"
    );
  }

  /**
   * Use the configured authoritative production
   * project identity instead of a hardcoded
   * staging project identifier.
   */
  const approvedProject = envValue(
    "FF_PRODUCTION_ORGANIZER_PROJECT_ID"
  );

  const currentProject = envValue(
    "VERCEL_PROJECT_ID"
  );

  if (
    !approvedProject ||
    currentProject !== approvedProject
  ) {
    return diagnostic(
      "connected_project_identity_mismatch"
    );
  }

  if (
    envValue(
      "FF_LIVE_CONNECTED_RUNTIME_ENABLED"
    ) !== "1" ||

    envValue(
      "FF_LIVE_CONNECTED_DB_VERIFIED"
    ) !== "1"
  ) {
    return diagnostic(
      "connected_runtime_configuration_incomplete"
    );
  }

  /**
   * Read-only configuration resolution.
   *
   * Do not require the new-checkout activation
   * switch for historical payment recovery.
   */
  const direct = liveCheckoutSettings(false);

  if (!direct) {
    return diagnostic(
      "canonical_payment_configuration_invalid"
    );
  }

  const key = envValue(
    "FF_LIVE_CONNECTED_STRIPE_KEY"
  );

  const platform = envValue(
    "FF_LIVE_CONNECTED_PLATFORM_ACCOUNT"
  );

  const webhookSecret = envValue(
    "FF_LIVE_CONNECTED_WEBHOOK_SECRET"
  );

  const webhookId = envValue(
    "FF_LIVE_CONNECTED_WEBHOOK_ID"
  );

  if (
    !/^sk_live_[A-Za-z0-9]+$/.test(key) ||
    !validAccount(platform) ||
    !validAccount(direct.account)
  ) {
    return diagnostic(
      "connected_platform_credentials_invalid"
    );
  }

  if (
    !WEBHOOK_SECRET_PATTERN.test(
      webhookSecret
    ) ||
    webhookSecret === direct.webhookSecret ||
    !WEBHOOK_ID_PATTERN.test(webhookId) ||
    webhookId === direct.webhookId
  ) {
    return diagnostic(
      "connected_webhook_configuration_invalid"
    );
  }

  /**
   * The same secret key cannot authenticate
   * two different platform account identities.
   */
  if (
    key === direct.key &&
    platform !== direct.account
  ) {
    return diagnostic(
      "connected_platform_identity_conflict"
    );
  }

  if (
    !validateConnectedDatabase(
      direct.databaseUrl
    )
  ) {
    return diagnostic(
      "connected_ledger_configuration_invalid"
    );
  }

  const settings: LiveCheckoutSettings = {
    ...direct,

    key,
    account: platform,

    webhookSecret,
    webhookId,

    // Platform operations are never performed
    // using a connected account header.
    connectedPlatform: undefined,
    connectedRecipient: undefined,

    // The authoritative mapping is loaded
    // separately for each connected account.
    tenants: Object.create(null) as Record<
      string,
      string
    >,
  };

  return {
    flagship: direct.account,
    settings,
  };
}

/* ========================================================
   HISTORICAL ACCOUNT OWNERSHIP
   ======================================================== */

/**
 * Construct a connected account scope using
 * persisted financial ownership records only.
 */
export function historicalScope(
  base: Base,
  rows: readonly HistoryRow[],
  account: string
): LiveCheckoutSettings | null {
  if (
    !validAccount(account) ||
    account === base.flagship ||
    account === base.settings.account ||
    rows.length < 1 ||
    rows.length > 100
  ) {
    return null;
  }

  const owner = rows[0].tenant_id;
  const reservation = rows[0].reservation_id;

  if (!owner || !uuid(reservation)) {
    return null;
  }

  const tenants: Record<string, string> =
    Object.create(null);

  for (const row of rows) {
    if (
      !independentSlug(
        row.campaign_slug
      ) ||
      row.tenant_id !== owner ||
      row.reservation_id !== reservation ||
      row.platform_account !==
        base.settings.account ||
      row.stripe_account !== account ||
      Object.hasOwn(
        tenants,
        row.campaign_slug
      )
    ) {
      return null;
    }

    tenants[row.campaign_slug] = owner;
  }

  return {
    ...base.settings,

    account,

    connectedPlatform:
      base.settings.account,

    tenants,
  };
}

/* ========================================================
   HISTORICAL LEDGER QUERIES
   ======================================================== */

const historySQL = (base: Base) => `
  SELECT
    tenant_id,
    campaign_slug,
    stripe_account,
    platform_account,
    reservation_id
  FROM
    ${connectedLedgerSchema(base)}.connected_history_scope
`;

/**
 * Resolve historical financial ownership
 * independently of new checkout availability.
 */
export async function connectedHistoricalSettings(
  slug: string,

  attempt?: string,

  reader?: Pick<PoolClient, "query">
): Promise<LiveCheckoutSettings | null> {
  if (
    !independentSlug(slug) ||
    (
      attempt !== undefined &&
      !uuid(attempt)
    )
  ) {
    return null;
  }

  const base = connectedLiveBase();

  if (!base) {
    return null;
  }

  const pool =
    reader ??
    (await import("./store")).giftPool(
      base.settings
    );

  const result =
    attempt === undefined

      ? await pool.query<HistoryRow>(
          `
          ${historySQL(base)}
          WHERE campaign_slug = $1
          AND platform_account = $2
          `,
          [
            slug,
            base.settings.account,
          ]
        )

      : await pool.query<HistoryRow>(
          `
          SELECT
            h.tenant_id,
            h.campaign_slug,
            h.stripe_account,
            h.platform_account,
            h.reservation_id
          FROM
            ${connectedLedgerSchema(base)}.connected_history_scope h
          JOIN
            ${connectedLedgerSchema(base)}.attempts a
          USING (
            tenant_id,
            campaign_slug,
            stripe_account
          )
          WHERE
            a.campaign_slug = $1
            AND a.id = $2
            AND a.origin = $3
            AND h.platform_account = $4
          `,
          [
            slug,
            attempt,
            base.settings.origin,
            base.settings.account,
          ]
        );

  if (
    result.rows.length !== 1 ||
    result.rows[0].campaign_slug !== slug
  ) {
    return null;
  }

  return historicalScope(
    base,
    result.rows,
    result.rows[0].stripe_account
  );
}

/* ========================================================
   CONNECTED WEBHOOK ACCOUNT ROUTING
   ======================================================== */

/**
 * Called only after the webhook route has
 * verified event signatures and payment mode.
 */
export async function connectedEventSettings(
  base: Base,
  account: string
): Promise<LiveCheckoutSettings | null> {
  if (stripePaymentMode(base.settings) !== configuredPaymentMode()) throw new Error("Connected ledger mode mismatch");

  if (
    !validAccount(account) ||
    account === base.flagship ||
    account === base.settings.account
  ) {
    return null;
  }

  const { giftPool } =
    await import("./store");

  const pool = giftPool(base.settings);

  const result =
    await pool.query<HistoryRow>(
      `
      ${historySQL(base)}
      WHERE stripe_account = $1
      AND platform_account = $2
      LIMIT 101
      `,
      [
        account,
        base.settings.account,
      ]
    );

  const rows = result.rows;

  if (!rows.length) {
    /**
     * An existing payment with missing ownership
     * mapping is an operational failure, not an
     * event that may be silently discarded.
     */
    const existing =
      await pool.query(
        `
        SELECT 1
        FROM ${connectedLedgerSchema(base)}.attempts
        WHERE stripe_account = $1
        LIMIT 1
        `,
        [account]
      );

    if (existing.rows.length) {
      throw new Error(
        "Connected history mapping unavailable"
      );
    }

    return null;
  }

  const scoped = historicalScope(
    base,
    rows,
    account
  );

  if (!scoped) {
    throw new Error(
      "Connected history scope mismatch"
    );
  }

  return scoped;
}

/* ========================================================
   NEW CHECKOUT AUTHORIZATION
   ======================================================== */

/**
 * Authorization applies only to new checkout
 * sessions, not historical financial processing.
 */
function checkoutEnabled(
  slug: string
): boolean {
  if (configuredPaymentMode() === "test") return independentSlug(slug) && commercialV3Approved(slug) &&
    process.env.FF_COMMERCIAL_V4_CHECKOUT === "1" && process.env.FF_PRODUCTION_TEST_CHECKOUT_ENABLED === "1" && !!connectedTestBase() && productionCampaignOperationEnabled(slug,"publication");
  if (
    !independentSlug(slug) ||
    !livePaymentsEnabled()
  ) {
    return false;
  }

  return (
    process.env
      .FF_LIVE_CONNECTED_CHECKOUT_ENABLED === "1" &&

    process.env
      .FF_LIVE_CONNECTED_WEBHOOK_VERIFIED === "1" &&

    Boolean(
      productionOrganizerRuntimeConfig()
    ) &&

    productionCampaignOperationEnabled(
      slug,
      "publication"
    ) &&

    productionCampaignOperationEnabled(
      slug,
      "contact"
    )
  );
}

/* ========================================================
   CONNECTED PROVIDER READINESS
   ======================================================== */

/**
 * Verify platform identity, persisted connected
 * ownership, provider capability and webhook
 * configuration before creating a new payment.
 */
async function verifyNewCheckout(
  base: Base,

  mapping: LiveConnectedMapping,

  settings: LiveCheckoutSettings
): Promise<void> {
  if (
    stripePaymentMode(base.settings) !== configuredPaymentMode() ||
    stripePaymentMode(settings) !== stripePaymentMode(base.settings)
  ) {
    throw new Error(
      "Connected checkout ledger mode mismatch"
    );
  }

  await verifyAccount(base.settings);

  if (
    !validAccount(
      mapping.stripe_account
    ) ||
    mapping.platform_account !==
      base.settings.account ||
    settings.account !==
      mapping.stripe_account ||
    settings.connectedPlatform !==
      base.settings.account
  ) {
    throw new Error(
      "Connected account ownership mismatch"
    );
  }

  /**
   * Stripe Accounts V2 verification.
   *
   * This request belongs to the platform.
   * Never attach a Stripe-Account header here.
   */
  const response = await fetch(
    "https://api.stripe.com" +
      accountRetrievePath(
        mapping.stripe_account
      ),

    {
      method: "GET",

      headers: {
        Authorization:
          `Bearer ${base.settings.key}`,

        "Stripe-Version":
          CONNECT_API_VERSION,

        Accept: "application/json",
      },

      cache: "no-store",
      redirect: "error",

      signal: AbortSignal.timeout(15000),
    }
  );

  if (!response.ok) {
    console.warn(
      "[FutureFunded Connect]",
      {
        reason:
          "connected_provider_verification_failed",

        status: response.status,
      }
    );

    throw new Error(
      "Connected account verification failed"
    );
  }

  const providerAccount =
    await response.json() as StripeConnectedAccount;

  if (
    !verifyLiveConnectedReadiness(
      mapping,
      providerAccount,
      stripePaymentMode(settings)
    )
  ) {
    throw new Error(
      "Connected account ownership or readiness mismatch"
    );
  }

  /**
   * Verify the actual account-scoped Stripe
   * transaction transport.
   */
  const account =
    await verifyAccount(settings);

  if (
    account.charges_enabled !== true ||
    account.payouts_enabled !== true
  ) {
    throw new Error(
      "Connected account payments are not enabled"
    );
  }

  /**
   * Webhook endpoints belong to the platform.
   *
   * A verified direct-account webhook is not
   * interchangeable with the Connect endpoint.
   */
  const endpoint =
    await stripeRequest<ConnectedWebhookEndpoint>(
      base.settings,

      "/v1/webhook_endpoints/" +
        encodeURIComponent(
          base.settings.webhookId
        )
    );

  const { supportedEvents } =
    await import("./store");

  if (
    endpoint.id !== base.settings.webhookId ||
    endpoint.object !== "webhook_endpoint" ||
    endpoint.livemode !== (stripePaymentMode(settings) === "live") ||
    endpoint.url !==
      base.settings.origin +
        connectedWebhookPath ||
    endpoint.status !== "enabled" ||
    endpoint.api_version !== stripeVersion ||
    !Array.isArray(
      endpoint.enabled_events
    )
  ) {
    throw new Error(
      "Connected webhook configuration mismatch"
    );
  }

  if (
    ![...supportedEvents].every(
      event =>
        endpoint.enabled_events.includes("*") ||
        endpoint.enabled_events.includes(event)
    )
  ) {
    throw new Error(
      "Connected webhook event scope incomplete"
    );
  }
}

/* ========================================================
   AUTHORITATIVE CONNECTED CHECKOUT
   ======================================================== */

export async function connectedCheckoutSettings(
  slug: string
): Promise<{
  settings: LiveCheckoutSettings;
  details: PublicGivingDetails;
} | null> {
  if (
    !independentSlug(slug) ||
    !checkoutEnabled(slug)
  ) {
    return null;
  }

  const base = connectedLiveBase();

  if (!base) {
    return null;
  }

  const { giftPool } =
    await import("./store");

  const result =
    await giftPool(base.settings)
      .query<CheckoutRow>(
        `
        SELECT *
        FROM
          ${connectedLedgerSchema(base)}.connected_checkout_scope
        WHERE
          campaign_slug = $1
          AND platform_account = $2
        `,
        [
          slug,
          base.settings.account,
        ]
      );

  const rows = result.rows;

  if (
    rows.length !== 1 ||
    rows[0].tenant_id !==
      rows[0].organization_id
  ) {
    return diagnostic(
      "connected_campaign_ownership_invalid"
    );
  }

  const mapping =
    validateLiveConnectedMapping(
      rows,

      {
        slug,

        organization:
          rows[0].organization_id,

        platform:
          base.settings.account,

        flagshipAccount:
          base.flagship,
      }
    );

  if (!mapping) {
    return diagnostic(
      "connected_campaign_mapping_invalid"
    );
  }

  if (stripePaymentMode(base.settings) === "test" && !(await commercialMappingCurrent(slug,mapping))) return null;
  const email = rows[0].support_email;

  if (!validSupportEmail(email)) {
    return diagnostic(
      "connected_support_contact_invalid"
    );
  }

  const scope = historicalScope(
    base,
    [mapping],
    mapping.stripe_account
  );

  if (!scope) {
    return diagnostic(
      "connected_account_scope_invalid"
    );
  }

  const settings: LiveCheckoutSettings = {
    ...scope,

    connectedRecipient:
      mapping.recipient_label,
  };

  /**
   * Reuse validated platform legal policies.
   *
   * Recipient identity and support contact
   * continue to come from the approved
   * connected organization record.
   */
  const policies = publicGivingDetails();

  if (!policies) {
    return diagnostic(
      "connected_public_policies_invalid"
    );
  }

  await verifyNewCheckout(
    base,
    mapping,
    settings
  );

  /**
   * Recheck authorization after provider I/O.
   */
  if (!checkoutEnabled(slug)) {
    return null;
  }

  return {
    settings,

    details: {
      recipientName:
        mapping.recipient_label,

      supportEmail: email,

      privacyUrl:
        policies.privacyUrl,

      termsUrl:
        policies.termsUrl,
    },
  };
}

/* ========================================================
   CHECKOUT ATTEMPT RECOVERY
   ======================================================== */

/**
 * Caller must verify the donor's recovery cookie
 * or signed ownership proof before this lookup.
 *
 * Recovery remains available independently of
 * new checkout activation.
 */
export async function liveAttemptSettings(
  base: LiveCheckoutSettings,
  slug: string,
  attempt: string
): Promise<LiveCheckoutSettings | null> {
  if (!validSlug(slug) || !uuid(attempt)) {
    return null;
  }

  if (Object.hasOwn(base.tenants, slug)) {
    return base;
  }

  return connectedHistoricalSettings(
    slug,
    attempt
  );
}

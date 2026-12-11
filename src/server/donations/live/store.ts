
import "server-only";
import { enqueueTestReceipt, dispatchTestReceipt } from "./receipt-dispatch";

import {
  receiptEligible,
  type ReceiptRecord,
} from "@/server/donations/receipt-policy";

import { randomUUID } from "node:crypto";
import { Pool, type PoolClient } from "pg";

import type { Campaign } from "@/domain/campaigns/types";

import {
  liveCheckoutSettings,
  directTestAuthorized,
  type LiveCheckoutSettings,
} from "./config";

import type {
  PublicGivingDetails,
} from "@/domain/campaigns/payment-presentation";

import { publicGivingDetails } from "./public";

import {
  GiftError,
  hash,
  uuid,
  type GiftInput,
} from "./protocol";

import {
  assertSession,
  checkoutURL,
  paymentProjection,
  sessionForm,
  stripeRequest,
  stripePaymentMode,
  verifyAccount,
  verifyLiveReadiness,
  type StripeSession,
} from "./stripe";

/**
 * FUTUREFUNDED
 * Canonical Financial Store
 *
 * Payment configuration, tenant mapping, Stripe account
 * verification, transaction reservation, reconciliation
 * and historical financial records.
 *
 * Test and live financial records remain isolated.
 * Checkout availability is never manufactured.
 */

async function synchronizeTestReceiptEmail(db: PoolClient, id: string, session: StripeSession) {
  if (session.livemode !== false || session.payment_status !== "paid") return;
  const email = session.customer_details?.email?.trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  const allowed = (process.env.FF_TEST_RECEIPT_RECIPIENTS ?? "").split(",")
    .map(v => v.trim().toLowerCase());
  if (!allowed.includes(email)) return;
  await db.query(`UPDATE ff_donations_production_test.attempts
    SET donor_email=$2 WHERE id=$1 AND anonymous IS TRUE
    AND state='paid' AND verified_at IS NOT NULL AND gross_cents>0
    AND refunded_cents=0 AND disputed_cents=0
    AND coalesce(donor_email,'')=''`, [id,email]);
}

function ledgerSchema(s: LiveCheckoutSettings) {
  const mode = stripePaymentMode(s);

  // Connected test attempts use the existing isolated production-test ledger.

  return mode === "test"
    ? "ff_donations_production_test"
    : "ff_donations_live";
}

export type GiftRow = {
  id: string;
  tenant_id: string;
  campaign_slug: string;
  stripe_account: string;
  details_hash: string;
  amount_cents: number;
  origin: string;
  stripe_form: string;
  created_at: Date;
  expires_at: Date;
  stripe_session_id: string | null;
  checkout_url: string | null;
  payment_intent_id: string | null;
  charge_id: string | null;
  state: string;
  gross_cents: number;
  refunded_cents: number;
  disputed_cents: number;
  verified_at: Date | null;
};

const cache = globalThis as typeof globalThis & {
  ffLiveGiftPool?: {
    url: string;
    pool: Pool;
  };
};

/* ========================================================
   FINANCIAL DATABASE
   ======================================================== */

export function giftPool(s: LiveCheckoutSettings) {
  ledgerSchema(s);

  if (cache.ffLiveGiftPool?.url !== s.databaseUrl) {
    if (cache.ffLiveGiftPool) {
      throw new Error(
        "Live ledger database changed; restart required"
      );
    }

    const pool = new Pool({
      connectionString: s.databaseUrl,
      max: 4,
      connectionTimeoutMillis: 5000,
      statement_timeout: 15000,
      idle_in_transaction_session_timeout: 60000,
    });

    pool.on("error", () =>
      console.error(
        "Donation database connection failed."
      )
    );

    cache.ffLiveGiftPool = {
      url: s.databaseUrl,
      pool,
    };
  }

  return cache.ffLiveGiftPool.pool;
}

/* ========================================================
   DATABASE TRANSACTIONS
   ======================================================== */

export async function inTransaction<T>(
  pool: Pool,
  work: (db: PoolClient) => Promise<T>
): Promise<T> {
  const db = await pool.connect();

  let discard = false;

  try {
    await db.query("BEGIN");

    await db.query(
      "SET LOCAL lock_timeout='5s'"
    );

    const result = await work(db);

    await db.query("COMMIT");

    return result;
  } catch (error) {
    try {
      await db.query("ROLLBACK");
    } catch {
      discard = true;
    }

    throw error;
  } finally {
    db.release(discard);
  }
}

/* ========================================================
   DURABLE RATE LIMITING
   ======================================================== */

async function limit(
  db: PoolClient,
  s: LiveCheckoutSettings,
  key: string,
  max: number
) {
  const schema = ledgerSchema(s);

  const result = await db.query<{
    hits: number;
  }>(
    `INSERT INTO ${schema}.rate_limits
      (key, starts_at, hits)
     VALUES ($1, date_trunc('hour', now()), 1)

     ON CONFLICT(key) DO UPDATE SET

       starts_at = EXCLUDED.starts_at,

       hits = CASE

         WHEN ${schema}.rate_limits.starts_at =
              EXCLUDED.starts_at

         THEN LEAST(
           ${schema}.rate_limits.hits + 1,
           10000
         )

         ELSE 1

       END

     RETURNING hits`,
    [key]
  );

  return result.rows[0].hits <= max;
}

/* ========================================================
   CAMPAIGN CHECKOUT READINESS
   ======================================================== */

export type LiveCheckoutBlocker =
  | "live_configuration"
  | "account_verification"
  | "ledger_mapping"
  | "ledger_projection"
  | "checkout_configuration"
  | "recipient_approval"
  | "recipient_details"
  | "provider_readiness"
  | "connected_mapping"
  | "connected_readiness"
  | "service_unavailable";

type Readiness = {
  ready: boolean;

  funding: {
    raised: number;
    gifts: number;
  } | null;

  details?: PublicGivingDetails | null;

  blocker?: LiveCheckoutBlocker;
};

function closed(
  blocker: LiveCheckoutBlocker
): Readiness {
  return {
    ready: false,
    funding: null,
    blocker,
  };
}

function hasTenant(
  s: LiveCheckoutSettings,
  slug: string
): boolean {
  return (
    Object.hasOwn(s.tenants, slug) &&
    typeof s.tenants[slug] === "string" &&
    Boolean(s.tenants[slug])
  );
}

function fundingProjection(
  net: string,
  count: string
) {
  const cents = Number(net);
  const gifts = Number(count);

  if (
    !Number.isSafeInteger(cents) ||
    !Number.isSafeInteger(gifts) ||
    cents < 0 ||
    gifts < 0 ||
    (cents > 0) !== (gifts > 0)
  ) {
    throw new Error(
      "Invalid funding projection"
    );
  }

  return {
    raised: cents / 100,
    gifts,
  };
}

/* ========================================================
   AUTHORITATIVE CAMPAIGN PAYMENT CONTEXT
   ======================================================== */

export async function liveCheckoutContext(
  slug: string
): Promise<Readiness> {
  if (
    !/^[a-z0-9][a-z0-9-]{1,79}$/.test(
      slug
    )
  ) {
    return closed("ledger_mapping");
  }

  const s = liveCheckoutSettings(false);

  if (!s) {
    return closed("live_configuration");
  }

  /**
   * A registered direct-account mapping wins.
   *
   * Never switch financial recipients automatically
   * when a direct account fails readiness.
   */

  if (!hasTenant(s, slug)) {
    // Connected history and readiness are independently scoped in connected-runtime.

    let blocker: LiveCheckoutBlocker =
      "connected_mapping";

    try {
      const {
        connectedHistoricalSettings,
        connectedCheckoutSettings,
      } = await import("./connected-runtime");

      const scoped =
        await connectedHistoricalSettings(
          slug
        );

      if (
        !scoped ||
        !hasTenant(scoped, slug)
      ) {
        return closed(blocker);
      }

      blocker = "ledger_mapping";

      const schema = ledgerSchema(scoped);

      const totals = (
        await giftPool(scoped).query<{
          net_cents: string;
          gifts: string;
        }>(
          `SELECT
             COALESCE(t.net_cents,0)::text
               AS net_cents,

             COALESCE(t.gifts,0)::text
               AS gifts

           FROM
             ${schema}.connected_history_scope c

           JOIN
             ${schema}.schema_version v
             ON v.version=1

           LEFT JOIN
             ${schema}.campaign_totals t
             USING(tenant_id,campaign_slug)

           WHERE c.campaign_slug=$1
             AND c.tenant_id=$2
             AND c.stripe_account=$3`,

          [
            slug,
            scoped.tenants[slug],
            scoped.account,
          ]
        )
      ).rows;

      if (totals.length !== 1) {
        return closed(blocker);
      }

      blocker = "ledger_projection";

      const funding = fundingProjection(
        totals[0].net_cents,
        totals[0].gifts
      );

      const ready =
        await connectedCheckoutSettings(
          slug
        ).catch(() => null);

      const allowed =
        Boolean(ready) &&
        ready!.settings.account ===
          scoped.account &&
        ready!.settings.connectedPlatform ===
          scoped.connectedPlatform &&
        ready!.settings.tenants[slug] ===
          scoped.tenants[slug] &&
        ready!.settings.databaseUrl ===
          scoped.databaseUrl;

      return {
        ready: allowed,
        funding,

        details: allowed
          ? ready!.details
          : null,

        ...(!allowed
          ? {
              blocker:
                "connected_readiness" as const,
            }
          : {}),
      };
    } catch {
      return closed(blocker);
    }
  }

  /* ======================================================
     DIRECT ACCOUNT CHECKOUT
     ====================================================== */

  let blocker: LiveCheckoutBlocker =
    "account_verification";

  try {
    await verifyAccount(s);

    blocker = "ledger_mapping";

    const schema = ledgerSchema(s);

    const result = await giftPool(s).query<{
      net_cents: string;
      gifts: string;
      launch_approved: boolean;
      recipient_label: string;
    }>(
      `SELECT
         COALESCE(t.net_cents,0)::text
           AS net_cents,

         COALESCE(t.gifts,0)::text
           AS gifts,

         c.launch_approved,
         c.recipient_label

       FROM ${schema}.campaigns c

       JOIN ${schema}.schema_version v
         ON v.version=1

       LEFT JOIN ${schema}.campaign_totals t
         USING(tenant_id,campaign_slug)

       WHERE c.tenant_id=$1
         AND c.campaign_slug=$2
         AND c.stripe_account=$3
         AND length(c.recipient_label)>0`,

      [
        s.tenants[slug],
        slug,
        s.account,
      ]
    );

    if (result.rows.length !== 1) {
      return closed(blocker);
    }

    blocker = "ledger_projection";

    const row = result.rows[0];

    const funding = fundingProjection(
      row.net_cents,
      row.gifts
    );

    const details =
      publicGivingDetails(slug);

    let ready = false;

    if (row.launch_approved !== true && !directTestAuthorized(s)) {
      blocker = "recipient_approval";

    } else if (
      !details ||
      details.recipientName !==
        row.recipient_label
    ) {
      blocker = "recipient_details";

    } else {
      const enabled =
        liveCheckoutSettings(true);

      if (
        !enabled ||
        enabled.account !== s.account ||
        enabled.key !== s.key ||
        enabled.origin !== s.origin ||
        enabled.databaseUrl !== s.databaseUrl ||
        enabled.tenants[slug] !==
          s.tenants[slug] ||
        enabled.webhookId !== s.webhookId ||
        enabled.webhookSecret !==
          s.webhookSecret ||
        enabled.secret !== s.secret
      ) {
        blocker =
          "checkout_configuration";

      } else {
        blocker = "provider_readiness";

        try {
          await verifyLiveReadiness(s);

          ready = true;
        } catch {
          // Historical financial records remain
          // available when new checkout is closed.
        }
      }
    }

    return {
      ready,
      funding,

      details:
        details?.recipientName ===
          row.recipient_label
          ? details
          : null,

      ...(!ready ? { blocker } : {}),
    };

  } catch {
    return closed(blocker);
  }
}

/* ========================================================
   TRANSACTION RESERVATION
   ======================================================== */

export async function reserveGift(
  s: LiveCheckoutSettings,
  campaign: Campaign,
  gift: GiftInput
) {
  if (
    !hasTenant(s, campaign.slug) ||
    gift.campaignSlug !== campaign.slug
  ) {
    throw new GiftError(
      503,
      "checkout_not_configured",
      "Checkout is not configured."
    );
  }

  const schema = ledgerSchema(s);

  const tenant = s.tenants[campaign.slug];

  const candidate = randomUUID();

  const expires =
    Math.floor(Date.now() / 1000) + 3600;

  const {
    requestToken,
    ...details
  } = gift;

  const digest = hash(
    JSON.stringify(details)
  );

  const result = await inTransaction(
    giftPool(s),

    async db => {
      const registered =
        s.connectedPlatform

          ? await db.query(
              `SELECT 1

               FROM
                 ${schema}.connected_checkout_scope

               WHERE tenant_id=$1
                 AND campaign_slug=$2
                 AND stripe_account=$3
                 AND launch_approved
                 AND recipient_label=$4
                 AND platform_account=$5`,

              [
                tenant,
                campaign.slug,
                s.account,
                s.connectedRecipient ?? "",
                s.connectedPlatform,
              ]
            )

          : await db.query(
              `SELECT 1

               FROM ${schema}.campaigns

               WHERE tenant_id=$1
                 AND campaign_slug=$2
                 AND stripe_account=$3
                 AND (launch_approved OR $5::boolean)
                 AND recipient_label=$4`,

              [
                tenant,
                campaign.slug,
                s.account,

                publicGivingDetails(
                  campaign.slug
                )?.recipientName ?? "",
                directTestAuthorized(s),
              ]
            );

      if (!registered.rowCount) {
        throw new GiftError(
          503,
          "checkout_not_configured",
          "Checkout is not configured."
        );
      }

      /**
       * Shared quota first, followed by tenant quota.
       * Preserve consistent database lock ordering.
       */

      if (
        !await limit(
          db, s, "checkout:global", 120
        ) ||
        !await limit(
          db, s, "checkout:" + tenant, 60
        )
      ) {
        return null;
      }

      await db.query(
        `INSERT INTO ${schema}.attempts(
           id,
           tenant_id,
           campaign_slug,
           stripe_account,
           request_token,
           details_hash,
           amount_cents,
           donor_name,
           donor_email,
           anonymous,
           origin,
           stripe_form,
           expires_at
         )

         VALUES(
           $1,$2,$3,$4,$5,$6,$7,
           $8,$9,$10,$11,$12,
           to_timestamp($13)
         )

         ON CONFLICT(
           tenant_id,
           campaign_slug,
           request_token
         ) DO NOTHING`,

        [
          candidate,
          tenant,
          campaign.slug,
          s.account,
          requestToken,
          digest,
          gift.amountCents,
          gift.donorName,
          gift.donorEmail,
          gift.anonymous,
          s.origin,

          sessionForm(
            s,
            campaign,
            gift,
            candidate,
            expires
          ),

          expires,
        ]
      );

      const row = (
        await db.query<GiftRow>(
          `SELECT *

           FROM ${schema}.attempts

           WHERE tenant_id=$1
             AND campaign_slug=$2
             AND request_token=$3

           FOR UPDATE`,

          [
            tenant,
            campaign.slug,
            requestToken,
          ]
        )
      ).rows[0];

      if (
        !row ||
        row.stripe_account !== s.account ||
        row.origin !== s.origin ||
        row.details_hash !== digest
      ) {
        throw new GiftError(
          409,
          "request_conflict",
          "The previous request has different details. Restore them before retrying."
        );
      }

      return row;
    }
  );

  if (!result) {
    throw new GiftError(
      429,
      "checkout_rate_limited",
      "Checkout is busy. Please try again later."
    );
  }

  return result;
}

/* ========================================================
   STRIPE SESSION BINDING
   ======================================================== */

export async function bindSession(
  s: LiveCheckoutSettings,
  row: GiftRow,
  session: StripeSession
) {
  const schema = ledgerSchema(s);

  if (
    !hasTenant(s, row.campaign_slug) ||
    s.tenants[row.campaign_slug] !==
      row.tenant_id ||
    row.stripe_account !== s.account ||
    row.origin !== s.origin
  ) {
    throw new Error(
      "Checkout binding scope mismatch"
    );
  }

  assertSession(
    session,
    row,
    undefined,
    s
  );

  if (
    s.connectedPlatform &&
    (
      session.metadata?.ff_account !==
        s.account ||
      session.metadata?.ff_platform !==
        s.connectedPlatform
    )
  ) {
    throw new Error(
      "Connected session scope mismatch"
    );
  }

  if (
    session.status !== "open" ||
    !checkoutURL(session.url) ||
    !Number.isSafeInteger(
      session.expires_at
    )
  ) {
    throw new Error(
      "Invalid open checkout"
    );
  }

  return inTransaction(
    giftPool(s),

    async db => {
      const current = (
        await db.query<GiftRow>(
          `SELECT *
           FROM ${schema}.attempts
           WHERE id=$1
           FOR UPDATE`,

          [row.id]
        )
      ).rows[0];

      if (
        !current ||
        current.tenant_id !== row.tenant_id ||
        current.campaign_slug !==
          row.campaign_slug ||
        current.origin !== s.origin ||
        current.stripe_account !== s.account ||
        (
          current.stripe_session_id &&
          current.stripe_session_id !==
            session.id
        )
      ) {
        throw new Error(
          "Checkout binding mismatch"
        );
      }

      await db.query(
        `UPDATE ${schema}.attempts

         SET stripe_session_id=$2,
             checkout_url=$3,
             expires_at=to_timestamp($4)

         WHERE id=$1`,

        [
          row.id,
          session.id,
          session.url,
          session.expires_at,
        ]
      );
    }
  );
}

/* ========================================================
   PAYMENT STATUS AND RECOVERY
   ======================================================== */

export async function giftStatus(
  s: LiveCheckoutSettings,
  slug: string,
  id: string
) {
  if (
    !hasTenant(s, slug) ||
    !uuid(id)
  ) {
    return null;
  }

  const schema = ledgerSchema(s);

  const row = (
    await giftPool(s).query<GiftRow>(
      `SELECT *

       FROM ${schema}.attempts

       WHERE tenant_id=$1
         AND campaign_slug=$2
         AND stripe_account=$3
         AND id=$4`,

      [
        s.tenants[slug],
        slug,
        s.account,
        id,
      ]
    )
  ).rows[0];

  if (
    !row ||
    row.origin !== s.origin
  ) {
    return null;
  }

  const expired =
    row.state === "pending" &&
    row.expires_at.getTime() <=
      Date.now();

  let resumeURL =
    row.state === "pending" &&
    !expired &&
    checkoutURL(row.checkout_url)
      ? row.checkout_url
      : null;

  if (
    resumeURL &&
    s.connectedPlatform
  ) {
    const ready = await (
      await import("./connected-runtime")
    ).connectedCheckoutSettings(
      slug
    ).catch(() => null);

    if (
      !ready ||
      ready.settings.account !==
        s.account ||
      ready.settings.tenants[slug] !==
        row.tenant_id
    ) {
      resumeURL = null;
    }
  }

  return {
    id: row.id,

    campaign: row.campaign_slug,

    state: expired
      ? "expired"
      : row.state,

    amountCents: row.amount_cents,

    refundedCents:
      row.refunded_cents,

    disputedCents:
      row.disputed_cents,

    verified: Boolean(
      row.verified_at
    ),

    resumeURL,
  };
}

/* ========================================================
   PRIVATE DONOR RECEIPTS
   ======================================================== */

export async function receiptRecord(
  s: LiveCheckoutSettings,
  slug: string,
  id: string
) {
  if (
    !hasTenant(s, slug) ||
    !uuid(id)
  ) {
    return null;
  }

  const schema = ledgerSchema(s);

  return inTransaction(
    giftPool(s),

    async db => {
      const row = (
        await db.query<ReceiptRecord>(
          `SELECT
             id,
             state,
             verified_at,
             amount_cents,
             gross_cents,
             payment_intent_id,
             charge_id

           FROM ${schema}.attempts

           WHERE tenant_id=$1
             AND campaign_slug=$2
             AND stripe_account=$3
             AND id=$4
             AND origin=$5`,

          [
            s.tenants[slug],
            slug,
            s.account,
            id,
            s.origin,
          ]
        )
      ).rows[0] ?? null;

      if (!receiptEligible(row)) {
        return null;
      }

      if (
        !await limit(
          db,
          s,
          "receipt:" + id,
          12
        )
      ) {
        throw new GiftError(
          429,
          "receipt_rate_limited",
          "Too many receipt requests. Try again later."
        );
      }

      return row;
    }
  );
}

/* ========================================================
   SUPPORTED STRIPE EVENTS
   ======================================================== */

export const supportedEvents = new Set([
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
]);

/* ========================================================
   VERIFIED STRIPE EVENT PROCESSING
   ======================================================== */

export async function processGiftEvent(
  s: LiveCheckoutSettings,

  event: {
    id: string;
    type: string;
    account?: string;

    data: {
      object: {
        id: string;
        metadata?: Record<string, string>;
        payment_intent?: string;
        object?: string;
        charge?: string;
      };
    };
  }
) {
  const schema = ledgerSchema(s);

  const mode = stripePaymentMode(s);

  const live = mode === "live";

  if (
    s.connectedPlatform
      ? event.account !== s.account
      : event.account != null
  ) {
    throw new GiftError(
      400,
      "account_mismatch",
      "Payment event account mismatch."
    );
  }

  if (
    !supportedEvents.has(event.type)
  ) {
    return "ignored";
  }

  const object = event.data.object;

  const pi =
    object.object === "payment_intent"
      ? object.id
      : object.payment_intent;

  const charge =
    object.object === "charge"
      ? object.id
      : object.charge;

  let candidate =
    object.metadata?.ff_attempt;

  const sessionPattern =
    mode === "test"
      ? /^cs_test_[A-Za-z0-9]+$/
      : /^cs_live_[A-Za-z0-9]+$/;

  /* ======================================================
     CONNECTED EVENT OWNERSHIP
     ====================================================== */

  if (s.connectedPlatform) {
    const sessionEvent =
      event.type.startsWith(
        "checkout.session."
      );

    const validPI =
      typeof pi === "string" &&
      /^pi_[A-Za-z0-9]+$/.test(pi);

    const validCharge =
      typeof charge === "string" &&
      /^ch_[A-Za-z0-9]+$/.test(charge);

    if (
      sessionEvent

        ? object.object !== "checkout.session" ||
          !sessionPattern.test(object.id)

        : event.type === "payment_intent.succeeded"

          ? object.object !== "payment_intent" ||
            !validPI

          : event.type === "charge.refunded"

            ? object.object !== "charge" ||
              !validCharge

            : event.type.startsWith("refund.")

              ? object.object !== "refund" ||
                !/^re_[A-Za-z0-9]+$/.test(
                  object.id
                ) ||
                (!validPI && !validCharge)

              : object.object !== "dispute" ||
                !/^dp_[A-Za-z0-9]+$/.test(
                  object.id
                ) ||
                (!validPI && !validCharge)
    ) {
      throw new Error(
        "Invalid connected event object"
      );
    }

    if (!uuid(candidate)) {
      const lookup =
        await giftPool(s).query<{
          id: string;
        }>(
          `SELECT id

           FROM ${schema}.attempts

           WHERE stripe_account=$1
             AND origin=$2
             AND (
               stripe_session_id=$3
               OR payment_intent_id=$4
               OR charge_id=$5
             )

           LIMIT 2`,

          [
            s.account,
            s.origin,

            sessionEvent
              ? object.id
              : null,

            validPI
              ? pi
              : null,

            validCharge
              ? charge
              : null,
          ]
        );

      if (lookup.rows.length > 1) {
        throw new Error(
          "Ambiguous connected event ownership"
        );
      }

      candidate = lookup.rows[0]?.id;
    }

    if (!uuid(candidate)) {
      let intentId =
        typeof pi === "string" &&
        /^pi_[A-Za-z0-9]+$/.test(pi)
          ? pi
          : null;

      if (
        !intentId &&
        typeof charge === "string" &&
        /^ch_[A-Za-z0-9]+$/.test(charge)
      ) {
        const value =
          await stripeRequest<{
            id: string;
            object: string;
            livemode: boolean;
            payment_intent: string;
          }>(
            s,

            "/v1/charges/" +
              encodeURIComponent(charge)
          );

        if (
          value.id !== charge ||
          value.object !== "charge" ||
          value.livemode !== live ||
          !/^pi_[A-Za-z0-9]+$/.test(
            value.payment_intent
          )
        ) {
          throw new Error(
            "Event charge lookup mismatch"
          );
        }

        intentId =
          value.payment_intent;
      }

      if (intentId) {
        const value =
          await stripeRequest<{
            id: string;
            object: string;
            livemode: boolean;
            metadata?: Record<string, string>;
          }>(
            s,

            "/v1/payment_intents/" +
              encodeURIComponent(intentId)
          );

        if (
          value.id !== intentId ||
          value.object !== "payment_intent" ||
          value.livemode !== live
        ) {
          throw new Error(
            "Event intent lookup mismatch"
          );
        }

        if (
          value.metadata?.ff_account ===
            s.account &&
          value.metadata?.ff_platform ===
            s.connectedPlatform &&
          value.metadata?.ff_mode === mode
        ) {
          candidate =
            value.metadata.ff_attempt;
        }
      }
    }
  }

  /* ======================================================
     DIRECT ACCOUNT EVENT LOOKUP
     ====================================================== */

  if (
    !s.connectedPlatform &&
    !candidate &&
    typeof object.payment_intent === "string" &&
    /^pi_[A-Za-z0-9]+$/.test(
      object.payment_intent
    )
  ) {
    const row = (
      await giftPool(s).query<{
        id: string;
      }>(
        `SELECT id

         FROM ${schema}.attempts

         WHERE stripe_account=$1
           AND payment_intent_id=$2`,

        [
          s.account,
          object.payment_intent,
        ]
      )
    ).rows[0];

    candidate = row?.id;

    if (!candidate) {
      const intent =
        await stripeRequest<{
          metadata?: Record<string, string>;
        }>(
          s,

          "/v1/payment_intents/" +
            encodeURIComponent(
              object.payment_intent
            )
        );

      candidate =
        intent.metadata?.ff_attempt;
    }
  }

  if (!uuid(candidate)) {
    if (
      s.connectedPlatform &&
      object.metadata?.ff_mode === mode &&
      object.metadata?.ff_account ===
        s.account
    ) {
      throw new Error(
        "Connected attempt unavailable"
      );
    }

    return "ignored";
  }

  /* ======================================================
     AUTHORITATIVE FINANCIAL RECONCILIATION
     ====================================================== */

  const outcome = await inTransaction(
    giftPool(s),

    async db => {
      const row = (
        await db.query<GiftRow>(
          `SELECT *

           FROM ${schema}.attempts

           WHERE id=$1
             AND stripe_account=$2

           FOR UPDATE`,

          [
            candidate,
            s.account,
          ]
        )
      ).rows[0];

      if (
        !row ||
        !hasTenant(s, row.campaign_slug) ||
        s.tenants[row.campaign_slug] !==
          row.tenant_id ||
        row.origin !== s.origin
      ) {
        if (
          s.connectedPlatform &&
          object.metadata?.ff_mode === mode &&
          object.metadata?.ff_account ===
            s.account
        ) {
          throw new Error(
            "Connected attempt scope unavailable"
          );
        }

        return "ignored";
      }

      /* Duplicate provider event protection. */

      const prior =
        await db.query<{
          event_type: string;
          object_id: string;
        }>(
          `SELECT
             event_type,
             object_id

           FROM ${schema}.events

           WHERE stripe_account=$1
             AND event_id=$2`,

          [
            s.account,
            event.id,
          ]
        );

      if (prior.rowCount) {
        if (
          prior.rows[0].event_type !==
            event.type ||
          prior.rows[0].object_id !==
            object.id
        ) {
          throw new Error(
            "Event identity mismatch"
          );
        }

        if (mode !== "test" || !row.stripe_session_id) return "duplicate";
        // Revalidate the bound provider session before recovering an eligible receipt.
        const recovered = await stripeRequest<StripeSession>(s,
          "/v1/checkout/sessions/" + encodeURIComponent(row.stripe_session_id));
        assertSession(recovered, row, row.stripe_session_id, s);
        if (row.state === "paid" && row.gross_cents > 0 &&
            row.refunded_cents === 0 && row.disputed_cents === 0 &&
            row.verified_at && recovered.payment_status === "paid") {
          await synchronizeTestReceiptEmail(db, row.id, recovered);
          await enqueueTestReceipt(db, row.id);
        }
        return "duplicate";
      }

      const isSession =
        event.type.startsWith(
          "checkout.session."
        );

      const sessionId =
        row.stripe_session_id ??

        (
          isSession &&
          sessionPattern.test(object.id)
            ? object.id
            : null
        );

      if (!sessionId) {
        throw new Error(
          "Checkout binding pending; retry event"
        );
      }

      if (
        isSession &&
        object.id !== sessionId
      ) {
        throw new Error(
          "Event session mismatch"
        );
      }

      const session =
        await stripeRequest<StripeSession>(
          s,

          "/v1/checkout/sessions/" +
            encodeURIComponent(sessionId) +
            "?expand%5B%5D=payment_intent.latest_charge"
        );

      assertSession(
        session,
        row,
        sessionId,
        s
      );

      if (
        s.connectedPlatform &&
        (
          session.metadata?.ff_account !==
            s.account ||
          session.metadata?.ff_platform !==
            s.connectedPlatform
        )
      ) {
        throw new Error(
          "Connected session scope mismatch"
        );
      }

      const projection =
        await paymentProjection(
          s,
          session,
          row
        );

      const sessionIntent =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id;

      if (
        pi &&
        pi !== sessionIntent
      ) {
        throw new Error(
          "Event payment intent mismatch"
        );
      }

      if (
        charge &&
        charge !== projection.charge
      ) {
        throw new Error(
          "Event charge mismatch"
        );
      }

      if (
        s.connectedPlatform &&
        projection.gross > 0 &&
        typeof session.payment_intent === "object" &&
        (
          session.payment_intent?.metadata
            ?.ff_account !== s.account ||

          session.payment_intent?.metadata
            ?.ff_platform !== s.connectedPlatform
        )
      ) {
        throw new Error(
          "Connected intent scope mismatch"
        );
      }

      /**
       * Never overwrite an already-paid financial
       * record with an unpaid provider snapshot.
       */

      if (
        row.gross_cents > 0 &&
        projection.gross === 0
      ) {
        throw new Error(
          "Refusing paid-state regression"
        );
      }

      if (
        event.type ===
          "checkout.session.async_payment_failed" &&
        projection.gross === 0 &&
        (
          !s.connectedPlatform ||
          (
            session.status === "complete" &&
            session.payment_status === "unpaid"
          )
        )
      ) {
        projection.state = "failed";
      }

      await db.query(
        `UPDATE ${schema}.attempts

         SET stripe_session_id=$2,
             payment_intent_id=$3,
             charge_id=$4,
             state=$5,
             gross_cents=$6,
             refunded_cents=$7,
             disputed_cents=$8,
             verified_at=now()

         WHERE id=$1`,

        [
          row.id,
          sessionId,
          projection.intent,
          projection.charge,
          projection.state,
          projection.gross,
          projection.refunded,
          projection.disputed,
        ]
      );

      await db.query(
        `INSERT INTO ${schema}.events(
           stripe_account,
           event_id,
           event_type,
           object_id,
           attempt_id
         )

         VALUES($1,$2,$3,$4,$5)`,

        [
          s.account,
          event.id,
          event.type,
          object.id,
          row.id,
        ]
      );

      if (mode === "test" && projection.state === "paid" && projection.gross > 0 &&
          projection.refunded === 0 && projection.disputed === 0 && session.payment_status === "paid") {
        await synchronizeTestReceiptEmail(db, row.id, session);
        await enqueueTestReceipt(db, row.id);
      }
      return "processed";
    }
  );
  if (mode === "test" && (outcome === "processed" || outcome === "duplicate")) {
    await dispatchTestReceipt(giftPool(s), candidate!);
  }
  return outcome;
}

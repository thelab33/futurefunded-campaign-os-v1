import "server-only";
import type { PoolClient } from "pg";
import type { PublicGivingDetails } from "@/domain/campaigns/payment-presentation";
import { productionCampaignOperationEnabled } from "@/server/organizer/production-publication-policy";
import { productionOrganizerRuntimeConfig } from "@/server/organizer/production-config";
import { donationRuntime } from "../runtime-policy";
import { accountRetrievePath, CONNECT_API_VERSION } from "../../connect-sandbox/v2";
import type { StripeConnectedAccount } from "../../connect-sandbox/policy";
import { liveCheckoutSettings, stripeVersion, type LiveCheckoutSettings } from "./config";
import { validateLiveConnectedMapping, verifyLiveConnectedReadiness, type LiveConnectedMapping } from "./connected-ownership";
import { stripeRequest, verifyAccount } from "./stripe";
import { uuid } from "./protocol";

const slugPattern = /^[a-z0-9][a-z0-9-]{1,79}$/;
const accountPattern = /^acct_[A-Za-z0-9]+$/;
export const connectedWebhookPath = "/api/donations/connect-webhook";
type Base = { settings: LiveCheckoutSettings; flagship: string };
type HistoryRow = Pick<LiveConnectedMapping,"tenant_id"|"campaign_slug"|"stripe_account"|"platform_account"|"reservation_id">;
type CheckoutRow = LiveConnectedMapping & { support_email: string; organization_id: string };

/** Separate live Connect transport. History remains available when new checkout is disabled. */
export function connectedLiveBase(): Base | null {
  const e = process.env;
  if (donationRuntime() !== "live" || e.VERCEL !== "1" || !e.FF_PRODUCTION_ORGANIZER_PROJECT_ID ||
      e.VERCEL_PROJECT_ID !== e.FF_PRODUCTION_ORGANIZER_PROJECT_ID || e.VERCEL_PROJECT_ID === "prj_VaCcpRhkoyjlCEd6J3iSShK2kou7" ||
      e.FF_LIVE_CONNECTED_RUNTIME_ENABLED !== "1" || e.FF_LIVE_CONNECTED_DB_VERIFIED !== "1") return null;
  const direct = liveCheckoutSettings(false);
  if (!direct) return null;
  const key = e.FF_LIVE_CONNECTED_STRIPE_KEY ?? "", platform = e.FF_LIVE_CONNECTED_PLATFORM_ACCOUNT ?? "";
  const webhookSecret = e.FF_LIVE_CONNECTED_WEBHOOK_SECRET ?? "", webhookId = e.FF_LIVE_CONNECTED_WEBHOOK_ID ?? "";
  if (!/^sk_live_[A-Za-z0-9]+$/.test(key) || !accountPattern.test(platform) ||
      !/^whsec_[A-Za-z0-9]+$/.test(webhookSecret) || webhookSecret === direct.webhookSecret ||
      !/^we_[A-Za-z0-9]+$/.test(webhookId) || webhookId === direct.webhookId ||
      (key === direct.key && platform !== direct.account)) return null;
  try {
    const db = new URL(direct.databaseUrl);
    const host = e.FF_PRODUCTION_ORGANIZER_DB_HOST ?? "", name = e.FF_PRODUCTION_ORGANIZER_DB_NAME ?? "";
    if (!/^ep-[a-z0-9-]+(?:\.[a-z0-9-]+)+\.neon\.tech$/.test(host) || host.includes("-pooler.") ||
        host === e.FF_HOSTED_ORGANIZER_DB_HOST || !/^[a-zA-Z0-9_]{1,63}$/.test(name) || /staging|sandbox|test|preview|dev/i.test(name) ||
        db.protocol !== "postgresql:" || db.hostname !== host || db.pathname !== `/${name}` ||
        (db.port && db.port !== "5432") || db.search !== "?sslmode=verify-full" ||
        ["ff_org_auth_runtime","ff_org_dispatch_runtime","ff_campaign_public_reader","ff_live_financial_reader"].includes(db.username) ||
        !db.username || !db.password) return null;
  } catch { return null; }
  return { flagship: direct.account, settings: { ...direct, key, account: platform, webhookSecret, webhookId, tenants: Object.create(null) as Record<string,string> } };
}
function independentSlug(slug: string) { return slugPattern.test(slug) && slug !== "connect-atx-elite"; }
export function historicalScope(base: Base, rows: readonly HistoryRow[], account: string): LiveCheckoutSettings | null {
  if (!accountPattern.test(account) || account === base.flagship || account === base.settings.account || rows.length < 1 || rows.length > 100) return null;
  const tenants: Record<string,string> = Object.create(null);
  const owner = rows[0].tenant_id, reservation = rows[0].reservation_id;
  if (!owner || !uuid(reservation)) return null;
  for (const row of rows) {
    if (!independentSlug(row.campaign_slug) || row.tenant_id !== owner || row.reservation_id !== reservation ||
        row.platform_account !== base.settings.account || row.stripe_account !== account || Object.hasOwn(tenants,row.campaign_slug)) return null;
    tenants[row.campaign_slug] = owner;
  }
  return { ...base.settings, account, connectedPlatform: base.settings.account, tenants };
}
const historySQL = `SELECT tenant_id,campaign_slug,stripe_account,platform_account,reservation_id FROM ff_donations_live.connected_history_scope`;
export async function connectedHistoricalSettings(slug: string, attempt?: string, reader?: Pick<PoolClient,"query">): Promise<LiveCheckoutSettings | null> {
  if (!independentSlug(slug) || (attempt !== undefined && !uuid(attempt))) return null;
  const base = connectedLiveBase(); if (!base) return null;
  const pool = reader ?? (await import("./store")).giftPool(base.settings);
  const result = attempt === undefined
    ? await pool.query<HistoryRow>(`${historySQL} WHERE campaign_slug=$1 AND platform_account=$2`,[slug,base.settings.account])
    : await pool.query<HistoryRow>(`SELECT h.tenant_id,h.campaign_slug,h.stripe_account,h.platform_account,h.reservation_id FROM ff_donations_live.connected_history_scope h JOIN ff_donations_live.attempts a USING (tenant_id,campaign_slug,stripe_account) WHERE a.campaign_slug=$1 AND a.id=$2 AND a.origin=$3 AND h.platform_account=$4`,[slug,attempt,base.settings.origin,base.settings.account]);
  if (result.rows.length !== 1 || result.rows[0].campaign_slug !== slug) return null;
  return historicalScope(base,result.rows,result.rows[0].stripe_account);
}
/** Called only after connected event signature and mode checks. */
export async function connectedEventSettings(base: Base, account: string): Promise<LiveCheckoutSettings | null> {
  if (!accountPattern.test(account) || account === base.flagship || account === base.settings.account) return null;
  const { giftPool } = await import("./store");
  const pool = giftPool(base.settings);
  const rows = (await pool.query<HistoryRow>(`${historySQL} WHERE stripe_account=$1 AND platform_account=$2 LIMIT 101`,[account,base.settings.account])).rows;
  if (!rows.length) {
    // A missing mapping for an existing attempt is an operational fault, not an ignorable event.
    if ((await pool.query(`SELECT 1 FROM ff_donations_live.attempts WHERE stripe_account=$1 LIMIT 1`,[account])).rows.length) throw new Error("Connected history mapping unavailable");
    return null;
  }
  const scoped = historicalScope(base,rows,account);
  if (!scoped) throw new Error("Connected history scope mismatch");
  return scoped;
}
function checkoutEnabled(slug: string) {
  return process.env.FF_LIVE_CONNECTED_CHECKOUT_ENABLED === "1" && process.env.FF_LIVE_CONNECTED_WEBHOOK_VERIFIED === "1" &&
    !!productionOrganizerRuntimeConfig() && productionCampaignOperationEnabled(slug,"publication") && productionCampaignOperationEnabled(slug,"contact");
}
/** Verify platform endpoint, then the specific connected account; never send a connected header on platform operations. */
async function verifyNewCheckout(base: Base, mapping: LiveConnectedMapping, settings: LiveCheckoutSettings) {
  await verifyAccount(base.settings);
  const response = await fetch("https://api.stripe.com"+accountRetrievePath(mapping.stripe_account), {
    method:"GET", headers:{Authorization:"Bearer "+base.settings.key,"Stripe-Version":CONNECT_API_VERSION},
    cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000),
  });
  if (!response.ok || !verifyLiveConnectedReadiness(mapping,await response.json() as StripeConnectedAccount)) throw new Error("Connected account not ready");
  const account = await verifyAccount(settings);
  if (account.charges_enabled !== true || account.payouts_enabled !== true) throw new Error("Connected account not ready");
  const endpoint = await stripeRequest<{id:string;object:string;livemode:boolean;url:string;status:string;api_version:string|null;enabled_events:string[]}>(base.settings,"/v1/webhook_endpoints/"+encodeURIComponent(base.settings.webhookId));
  const { supportedEvents } = await import("./store");
  if (endpoint.id !== base.settings.webhookId || endpoint.object !== "webhook_endpoint" || endpoint.livemode !== true ||
      endpoint.url !== base.settings.origin+connectedWebhookPath || endpoint.status !== "enabled" || endpoint.api_version !== stripeVersion ||
      !Array.isArray(endpoint.enabled_events) || ![...supportedEvents].every(e=>(endpoint.enabled_events.includes("*") || endpoint.enabled_events.includes(e)))) throw new Error("Connected webhook not ready");
}
export async function connectedCheckoutSettings(slug: string): Promise<{settings:LiveCheckoutSettings;details:PublicGivingDetails}|null> {
  if (!independentSlug(slug) || !checkoutEnabled(slug)) return null;
  const base = connectedLiveBase(); if (!base) return null;
  const { giftPool } = await import("./store");
  const rows = (await giftPool(base.settings).query<CheckoutRow>(`SELECT * FROM ff_donations_live.connected_checkout_scope WHERE campaign_slug=$1 AND platform_account=$2`,[slug,base.settings.account])).rows;
  if (rows.length !== 1 || rows[0].tenant_id !== rows[0].organization_id) return null;
  const mapping = validateLiveConnectedMapping(rows,{slug,organization:rows[0].organization_id,platform:base.settings.account,flagshipAccount:base.flagship});
  const email = rows[0].support_email;
  if (!mapping || typeof email !== "string" || email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  const scope = historicalScope(base,[mapping],mapping.stripe_account); if (!scope) return null;
  const settings = {...scope,connectedRecipient:mapping.recipient_label};
  await verifyNewCheckout(base,mapping,settings);
  if (!checkoutEnabled(slug)) return null;
  return {settings,details:{recipientName:mapping.recipient_label,supportEmail:email,privacyUrl:settings.origin+"/privacy",termsUrl:settings.origin+"/terms"}};
}
/** Caller must verify cookie/recovery proof before this lookup. */
export async function liveAttemptSettings(base: LiveCheckoutSettings, slug: string, attempt: string): Promise<LiveCheckoutSettings|null> {
  if (!uuid(attempt)) return null;
  if (slug === "connect-atx-elite") return Object.hasOwn(base.tenants,slug) ? base : null;
  return connectedHistoricalSettings(slug,attempt);
}

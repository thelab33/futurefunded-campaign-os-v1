import "server-only";
import { createHash } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import { productionCampaignOperationEnabled } from "./production-publication-policy";
import { authorizedOrganizerRuntime } from "./authorized-runtime";
import { liveCheckoutSettings } from "@/server/donations/live/config";
import { getOrganizerDispatchDatabase } from "./dispatch-database";
import { readVerifiedOrganizerIdentity } from "./studio-session";
import { readCampaignAuthority } from "./campaign-authority";
import type { Settlement } from "@/server/donations/live/settlement";
import type { ChargeAccounting, ChargeAccountingRow } from "@/server/donations/live/charge-accounting";
import { projectLedger, type LedgerRow } from "./financial-report-model";

/** Read-only live reporting. Never selects sandbox rows or donor PII. */
export function liveFinancialReportSettings(slug: string) {
  if(process.env.FF_PAYMENT_MODE === "test")return null;
  if ((slug !== "connect-atx-elite" && process.env.FF_LIVE_CONNECTED_RUNTIME_ENABLED !== "1") || process.env.FF_PRODUCTION_FINANCIAL_REPORTING_ENABLED !== "1" ||
      process.env.FF_PRODUCTION_FINANCIAL_READER_VERIFIED !== "1" || !productionCampaignOperationEnabled(slug, "publication")) return null;
  const runtime = authorizedOrganizerRuntime(), live = liveCheckoutSettings(false);
  if (!runtime || !live || runtime.origin !== live.origin || (slug === "connect-atx-elite" && !live.tenants[slug])) return null;
  try {
    const raw = process.env.FF_PRODUCTION_FINANCIAL_READER_URL ?? "";
    const reader = new URL(raw), payment = new URL(live.databaseUrl);
    if (reader.protocol !== "postgresql:" || reader.hostname !== payment.hostname || reader.pathname !== payment.pathname ||
        reader.hostname !== new URL(runtime.dispatchUrl).hostname || reader.pathname !== new URL(runtime.dispatchUrl).pathname ||
        (reader.port && reader.port !== "5432") || reader.username !== "ff_live_financial_reader" || !reader.password ||
        reader.search !== "?sslmode=verify-full" || reader.hash || /staging|sandbox|test|preview|dev/i.test(reader.pathname)) return null;
    const passwords = [runtime.authUrl, runtime.dispatchUrl, runtime.publicUrl, live.databaseUrl].map(u => decodeURIComponent(new URL(u).password));
    if (passwords.includes(decodeURIComponent(reader.password)) || payment.username === reader.username) return null;
    return { origin: runtime.origin, url: raw, tenant: slug === "connect-atx-elite" ? live.tenants[slug] : null, account: slug === "connect-atx-elite" ? live.account : null };
  } catch { return null; }
}
const cache = globalThis as typeof globalThis & { ffLiveReportingPool?: {url:string; pool:Pool} };
function readerPool(raw:string) {
  if (cache.ffLiveReportingPool && cache.ffLiveReportingPool.url !== raw) throw new Error("Reporting database changed");
  if (!cache.ffLiveReportingPool) {
    const u = new URL(raw);
    const pool = new Pool({host:u.hostname,port:5432,database:u.pathname.slice(1),user:u.username,password:decodeURIComponent(u.password),ssl:{rejectUnauthorized:true,minVersion:"TLSv1.2",servername:u.hostname},max:2,connectionTimeoutMillis:5000,statement_timeout:10000,options:"-c search_path=pg_catalog"});
    pool.on("error",()=>console.error("Live reporting database unavailable."));
    cache.ffLiveReportingPool={url:raw,pool};
  }
  return cache.ffLiveReportingPool.pool;
}
/** Release the client exactly once; discard it if rollback fails. */
async function readWithCleanup<T>(db: PoolClient, read: () => Promise<T>): Promise<T> {
  let rollbackFailed = false;
  let result: T;
  try {
    result = await read();
  } finally {
    try {
      await db.query("ROLLBACK");
    } catch {
      rollbackFailed = true;
    } finally {
      db.release(rollbackFailed);
    }
  }
  // A failed read already propagates its original exception. A failed cleanup
  // after a successful read must also fail closed rather than return a report.
  if (rollbackFailed) throw new Error("Live reporting cleanup failed");
  return result;
}
export async function readLiveFinancialReport(slug:string) {
  const config=liveFinancialReportSettings(slug);
  if (!config) return null;
  const identity=await readVerifiedOrganizerIdentity();
  if (!identity) return null;
  return getOrganizerDispatchDatabase().transaction(async tx=>{
    if (await readCampaignAuthority(tx,slug,identity.actor)!=="owner") return null;
    const scope=await tx.query<{id:string;display_name:string}>(`SELECT o.id,o.display_name FROM ff_organizer_dispatch.ff_organization_campaigns c JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id WHERE c.campaign_slug=$1 AND c.status='active' AND o.status='active'`,[slug]);
    if(scope.rows.length!==1 || (slug==="connect-atx-elite" && scope.rows[0].id!==config.tenant)) return null;
    const db=await readerPool(config.url).connect();
    const snapshot = await readWithCleanup(db, async () => {
      await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      const connected=slug!=="connect-atx-elite" ? await (await import("@/server/donations/live/connected-runtime")).connectedHistoricalSettings(slug,undefined,db) : null;
      const tenant=connected?.tenants[slug]??config.tenant,account=connected?.account??config.account;
      if(!tenant||!account||scope.rows[0].id!==tenant) return null;
      const args=[slug,tenant,account];
      const mapping=await db.query(`SELECT 1 FROM ff_donations_live.campaigns WHERE campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3${connected?"":" AND launch_approved=true"}`,args);
      if(mapping.rows.length!==1) return null;
      const mismatch=await db.query(`SELECT 1 FROM ff_donations_live.attempts WHERE campaign_slug=$1 AND (tenant_id IS DISTINCT FROM $2 OR stripe_account IS DISTINCT FROM $3) LIMIT 1`,args);
      if(mismatch.rows.length) throw new Error("Live ledger routing mismatch");
      const rows=await db.query<LedgerRow>(`SELECT id,state,amount_cents,gross_cents,refunded_cents,disputed_cents,verified_at FROM ff_donations_live.attempts WHERE campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3 ORDER BY created_at DESC,id LIMIT 501`,args);
      const model=projectLedger(rows.rows,id=>createHash("sha256").update(id).digest("hex").slice(0,16));
      const chargeRows = process.env.FF_PRODUCTION_CHARGE_ACCOUNTING_ENABLED === "1" ? (await db.query<ChargeAccountingRow>(`SELECT charge_id,gross_cents,refunded_cents FROM ff_donations_live.attempts WHERE campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3 AND gross_cents>0 AND verified_at IS NOT NULL ORDER BY created_at DESC,id LIMIT 10`,args)).rows : null;
      return {model, chargeRows, connected, tenant, account};
    });
    if (!snapshot) return null;
    let providerAccounting: ChargeAccounting | null = null;
    if (snapshot.chargeRows && snapshot.chargeRows.length > 0) {
      const settings = snapshot.connected ?? liveCheckoutSettings(false);
      if (settings && settings.account === snapshot.account && settings.tenants[slug] === snapshot.tenant && settings.origin === config.origin) {
        try {
          const { readOriginalChargeAccounting } = await import("@/server/donations/live/charge-accounting");
          providerAccounting = await readOriginalChargeAccounting(settings, snapshot.chargeRows);
        } catch { /* Preserve verified ledger; never fabricate provider accounting. */ }
      }
    }
    let settlement: Settlement | null = null;
    if (process.env.FF_PRODUCTION_SETTLEMENT_ENABLED === "1") {
      const settings = snapshot.connected ?? liveCheckoutSettings(false);
      if (settings && settings.account === snapshot.account && settings.tenants[slug] === snapshot.tenant && settings.origin === config.origin) {
        try {
          const { settlementScopeApproved, readProviderSettlement } = await import("@/server/donations/live/settlement");
          if (settlementScopeApproved(slug, settings.account)) settlement = await readProviderSettlement(settings);
        } catch { /* Keep ledger visible; provider settlement remains unavailable. */ }
      }
    }
    return {organization:scope.rows[0].display_name,campaignSlug:slug,environment:"live" as const,currency:"usd" as const,...snapshot.model,providerAccounting,settlement,payoutReconciled:false,receiptDeliveryVerified:false};
  });
}

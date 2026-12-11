import "server-only";
import { createHash } from "node:crypto";
import { Pool } from "pg";
import { liveCheckoutSettings } from "@/server/donations/live/config";
import { authorizedOrganizerRuntime } from "./authorized-runtime";
import { readVerifiedOrganizerIdentity } from "./studio-session";
import { readCampaignAuthority } from "./campaign-authority";
import { getOrganizerDispatchDatabase } from "./dispatch-database";
import { projectLedger, type LedgerRow } from "./financial-report-model";
import { connectedHistoricalSettings, connectedLiveBase } from "@/server/donations/live/connected-runtime";
import { commercialV3Approved } from "./commercial-v3-policy";

// Explicitly limited to the qualified direct-account flagship sandbox.
// Never select live or connected-account records through this reader.
export function hostedSandboxReportSettings(slug: string) {
  if (process.env.NODE_ENV !== "production" ||
      process.env.VERCEL_ENV !== "production" || process.env.FF_PAYMENT_MODE !== "test" ||
      process.env.FF_LIVE_CHECKOUT_ENABLED !== "0" ||
      process.env.FF_HOSTED_PRIMARY_SANDBOX_QUALIFIED !== "1") return null;
  const runtime = authorizedOrganizerRuntime(), payment = liveCheckoutSettings(false);
  if (!runtime || !payment || payment.origin !== runtime.origin || payment.connectedPlatform ||
      !payment.key.startsWith("sk_test_") || payment.account !== "acct_1UbbQyPxk6E3yEuI" ||
      payment.tenants["connect-atx-elite"] !== "connect-atx-elite") return null;
  try {
    const db = new URL(payment.databaseUrl);
    if (db.pathname !== "/futurefunded_hosted_test" || !db.hostname.endsWith(".neon.tech") ||
        db.searchParams.get("sslmode") !== "verify-full") return null;
    if (slug === "connect-atx-elite") return { origin: runtime.origin, url: payment.databaseUrl, tenant: payment.tenants[slug], account: payment.account };
    if (!commercialV3Approved(slug) || !connectedLiveBase()) return null;
    return { origin: runtime.origin, url: payment.databaseUrl, tenant: null, account: null };
  } catch { return null; }
}
const cache = globalThis as typeof globalThis & { ffHostedSandboxReportPool?: {url:string;pool:Pool} };
function reader(url:string) {
  if (cache.ffHostedSandboxReportPool && cache.ffHostedSandboxReportPool.url !== url) throw new Error("Sandbox report configuration changed");
  if (!cache.ffHostedSandboxReportPool) {
    const pool = new Pool({connectionString:url,max:2,connectionTimeoutMillis:5000,statement_timeout:10000,options:"-c search_path=pg_catalog"});
    pool.on("error",()=>console.error("Sandbox reporting database unavailable."));
    cache.ffHostedSandboxReportPool={url,pool};
  }
  return cache.ffHostedSandboxReportPool.pool;
}
export async function readHostedSandboxReport(slug:string) {
  const settings=hostedSandboxReportSettings(slug);
  if (!settings) return null;
  const identity=await readVerifiedOrganizerIdentity();
  if (!identity) return null;
  return getOrganizerDispatchDatabase().transaction(async tx=>{
    if (await readCampaignAuthority(tx,slug,identity.actor)!=="owner") return null;
    const scope=await tx.query<{id:string;display_name:string}>(`SELECT o.id,o.display_name FROM ff_organizer_dispatch.ff_organization_campaigns c JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id WHERE c.campaign_slug=$1 AND c.status='active' AND o.status='active'`,[slug]);
    if(scope.rows.length!==1) return null;
    const db=await reader(settings.url).connect();
    let cleanupFailed=false;
    const result = await (async () => {
    try {
      await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      const target=await db.query<{name:string}>("SELECT current_database() AS name");
      if(target.rows[0]?.name!=="futurefunded_hosted_test") return null;
      const connected = slug === "connect-atx-elite" ? null : await connectedHistoricalSettings(slug,undefined,db);
      const tenant = connected?.tenants[slug] ?? settings.tenant, account = connected?.account ?? settings.account;
      if (!tenant || !account || (slug !== "connect-atx-elite" && (!connected || scope.rows[0].id !== tenant))) return null;
      const args=[slug,tenant,account];
      const mapping=await db.query(`SELECT 1 FROM ff_donations_production_test.campaigns WHERE campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3${connected?"":" AND launch_approved=true AND recipient_label='Connect ATX Elite'"}`,args);
      if(mapping.rows.length!==1) return null;
      const mismatch=await db.query(`SELECT 1 FROM ff_donations_production_test.attempts WHERE campaign_slug=$1 AND (tenant_id IS DISTINCT FROM $2 OR stripe_account IS DISTINCT FROM $3) LIMIT 1`,args);
      if(mismatch.rows.length) throw new Error("Sandbox ledger routing mismatch");
      const rows=await db.query<LedgerRow>(`SELECT id,state,amount_cents,gross_cents,refunded_cents,disputed_cents,verified_at FROM ff_donations_production_test.attempts WHERE campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3 ORDER BY created_at DESC,id LIMIT 501`,args);
      const model=projectLedger(rows.rows,id=>createHash("sha256").update(id).digest("hex").slice(0,16));
      return {organization:scope.rows[0].display_name,campaignSlug:slug,environment:"sandbox" as const,currency:"usd" as const,...model,providerAccounting:null,payoutReconciled:false,receiptDeliveryVerified:false};
    } finally {
      try {await db.query("ROLLBACK");} catch {cleanupFailed=true;} finally {db.release(cleanupFailed);}
    }
    })();
    if (cleanupFailed) throw new Error("Sandbox report cleanup failed");
    return result;
  });
}

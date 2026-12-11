import { readHostedSandboxReport, hostedSandboxReportSettings } from "./hosted-sandbox-report";
import { readLiveFinancialReport, liveFinancialReportSettings } from "./live-financial-report";
import "server-only";
import { createHash } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import { combinedTestCampaignAllowed, hostedConnectSettings } from "@/server/donations/runtime-policy";
import { hostedOrganizerPreviewConfig, hostedOrganizerRequestAllowed } from "./hosted-preview-config";
import { readVerifiedOrganizerIdentity } from "./studio-session";
import { readCampaignAuthority, VALID_CAMPAIGN_SLUG } from "./campaign-authority";
import { getOrganizerDispatchDatabase } from "./dispatch-database";
import { projectLedger, type LedgerRow } from "./financial-report-model";

const origin = "http://127.0.0.1:3386";
export class FinancialReportDenied extends Error {}
export function localFinancialReportingEnabled() {
  const e=process.env;
  return e.FF_HOSTED_COMBINED_TEST!=="1" && e.FF_HOSTED_FINANCIAL_REPORTING!=="1" && e.FF_PAYMENT_RUNTIME!=="hosted-connect" && e.FF_HOSTED_CONNECT_ENABLED!=="1" && e.NODE_ENV==="development" && !e.VERCEL && !e.VERCEL_ENV && e.FF_V743_LOCAL_STUDIO==="1" && e.FF_DEVELOPMENT_STUDIO==="1" && e.BETTER_AUTH_URL===origin && e.FF_LIVE_CHECKOUT_ENABLED==="0" && e.FF_TEST_CHECKOUT_ENABLED==="0" && e.FF_CONNECT_PAYMENTS_LOCAL_RUNTIME==="1" && e.FF_CONNECT_PAYMENTS_SANDBOX_ENABLED==="1" && e.FF_CONNECT_PAYMENTS_TEST_FIXTURE==="1" && e.FF_CONNECT_SANDBOX_ENABLED==="0";
}
/** Financial reporting is separately opted in; it never grants financial ownership. */
export function hostedFinancialReportingSettings(slug: string, env: NodeJS.ProcessEnv = process.env) {
  if (env.FF_HOSTED_FINANCIAL_REPORTING !== "1" || env.FF_HOSTED_FINANCIAL_DB_VERIFIED !== "1" ||
      env.FF_HOSTED_COMBINED_TEST !== "1" || !combinedTestCampaignAllowed(slug, env)) return null;
  const payment = hostedConnectSettings(env), organizer = hostedOrganizerPreviewConfig(env);
  if (!payment || !organizer || payment.origin !== organizer.origin) return null;
  const ownershipUrl = env.FF_HOSTED_FINANCIAL_OWNERSHIP_DATABASE_URL ?? "";
  try {
    const u = new URL(ownershipUrl), target = new URL(payment.databaseUrl);
    if (u.protocol !== "postgresql:" || u.hostname !== target.hostname || (u.port && u.port !== "5432") ||
        u.pathname !== "/futurefunded_staging" || u.username !== "ff_connect_onboarding_runtime" ||
        !u.password || u.hash || u.search !== "?sslmode=verify-full") return null;
    const urls = [ownershipUrl, payment.databaseUrl, organizer.authUrl, organizer.dispatchUrl, organizer.publicUrl];
    if (new Set(urls.map(url => decodeURIComponent(new URL(url).password))).size !== 5) return null;
    return {origin: organizer.origin, ownershipUrl, paymentUrl: payment.databaseUrl, platform: payment.platform};
  } catch { return null; }
}
export function financialRequestAllowed(h: Pick<Headers,"get"|"has">, slug?: string) {
  if (process.env.NODE_ENV === "production") {
    if (process.env.VERCEL_ENV === "production") {
      const live = slug ? (process.env.FF_PAYMENT_MODE === "test" ? hostedSandboxReportSettings(slug) : liveFinancialReportSettings(slug)) : null;
      return !!live && h.get("sec-fetch-site") !== "cross-site" && hostedOrganizerRequestAllowed(h, live.origin);
    }
    const hosted = slug ? hostedFinancialReportingSettings(slug) : null;
    return !!hosted && h.get("sec-fetch-site") !== "cross-site" && hostedOrganizerRequestAllowed(h, hosted.origin);
  }
  return localFinancialReportingEnabled() && h.get("host")==="127.0.0.1:3386" && (!h.has("x-forwarded-host") || h.get("x-forwarded-host")==="127.0.0.1:3386") && (!h.has("x-forwarded-proto") || h.get("x-forwarded-proto")==="http") && (!h.has("origin") || h.get("origin")===origin) && h.get("sec-fetch-site")!=="cross-site";
}
const cache=globalThis as typeof globalThis & { ffE2ReportPools?: Record<string,{url:string;pool:Pool}> };
function pool(role:"onboarding"|"payment", hosted: ReturnType<typeof hostedFinancialReportingSettings>) {
  const user=role==="onboarding"?"ff_connect_onboarding_runtime":"ff_connect_payment_runtime";
  const url=hosted ? (role==="onboarding" ? hosted.ownershipUrl : hosted.paymentUrl) : (process.env[role==="onboarding"?"FF_CONNECT_ONBOARDING_DATABASE_URL":"FF_CONNECT_PAYMENTS_DATABASE_URL"]??"");
  const u=new URL(url);
  if (!hosted && (u.protocol!=="postgresql:" || u.hostname!=="127.0.0.1" || u.port!=="55473" || u.pathname!=="/futurefunded_v743_studio" || u.username!==user || !/^[a-f0-9]{64}$/.test(u.password) || u.search || u.hash || url!==`postgresql://${user}:${u.password}@127.0.0.1:55473/futurefunded_v743_studio`)) throw new Error("Unapproved reporting database");
  const pools=cache.ffE2ReportPools??(cache.ffE2ReportPools={});
  if(pools[role] && pools[role].url!==url) throw new Error("Reporting database changed");
  if(!pools[role]) {
    // Do not mix sslmode URL parameters with explicit TLS options in node-postgres.
    const connection = hosted ? {host:u.hostname,port:5432,database:"futurefunded_staging",user:decodeURIComponent(u.username),password:decodeURIComponent(u.password),ssl:{rejectUnauthorized:true,minVersion:"TLSv1.2" as const,servername:u.hostname}} : {connectionString:url};
    const p=new Pool({...connection,max:2,connectionTimeoutMillis:5000,statement_timeout:10000,idle_in_transaction_session_timeout:30000,options:"-c search_path=pg_catalog"});p.on("error",()=>console.error("Financial reporting database unavailable."));pools[role]={url,pool:p};}
  return pools[role].pool;
}
const scopeSQL=`SELECT o.id AS organization_id,o.display_name,x.connected_account,x.platform_account,x.reservation_id FROM ff_organizer_dispatch.ff_organization_campaigns c JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id JOIN ff_organizer_dispatch.ff_campaign_organizer_members m ON m.campaign_slug=c.campaign_slug AND m.actor_subject=$2 AND m.role='owner' JOIN ff_connect_sandbox.organization_owners a ON a.organization_id=o.id AND a.actor_subject=$2 JOIN ff_connect_sandbox.connections x ON x.organization_id=o.id WHERE c.campaign_slug=$1 AND c.status='active' AND o.status='active'`;
type Scope={organization_id:string;display_name:string;connected_account:string;platform_account:string;reservation_id:string};
const sameScope=(a:Scope,b:Scope)=>a.organization_id===b.organization_id&&a.display_name===b.display_name&&a.connected_account===b.connected_account&&a.platform_account===b.platform_account&&a.reservation_id===b.reservation_id;
const deny=()=>{throw new FinancialReportDenied("Financial owner access required");};

async function closeReportingTransaction(
  client: PoolClient,
  failureMessage: string
): Promise<void> {
  try {
    await client.query("ROLLBACK");
  } catch {
    client.release(true);
    throw new Error(failureMessage);
  }
  client.release();
}

export type FinancialOperation=(scope:{organization_id:string;display_name:string;connected_account:string;platform_account:string;reservation_id:string},db:PoolClient,actor:string)=>Promise<Record<string,unknown>>;
export async function readFinancialReport(slug:string,operation?:FinancialOperation) {
  if (process.env.VERCEL_ENV === "production") {
    if(operation) return deny(); // Live financial writes require separate activation.
    const result = process.env.FF_PAYMENT_MODE === "test" ? await readHostedSandboxReport(slug) : await readLiveFinancialReport(slug);
    if (!result) return deny();
    return result;
  }
  const hosted = hostedFinancialReportingSettings(slug);
  if((!hosted && !localFinancialReportingEnabled()) || !VALID_CAMPAIGN_SLUG.test(slug)) return deny();
  const identity=await readVerifiedOrganizerIdentity();
  if(!identity) return deny();
  // Retain the existing membership/status lock through the entire protected read.
  return getOrganizerDispatchDatabase().transaction(async tx=>{
    if(await readCampaignAuthority(tx,slug,identity.actor)!=="owner") return deny();
    const authority=await pool("onboarding",hosted).connect();
    try {
      await authority.query("BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY");
      await authority.query("SET LOCAL lock_timeout='5s'");
      const first=await authority.query<Scope>(scopeSQL,[slug,identity.actor.subject]);
      if(first.rows.length!==1) return deny();
      // Match the existing onboarding service's organization-level coordination key.
      const lockKey=await authority.query<{same_key:boolean}>("SELECT hashtext($1)=hashtext($2) AS same_key",[slug,first.rows[0].organization_id]);
      if(lockKey.rows[0]?.same_key!==true) await authority.query("SELECT pg_advisory_xact_lock(72402,hashtext($1))",[first.rows[0].organization_id]);
      const current=await authority.query<Scope>(scopeSQL,[slug,identity.actor.subject]);
      if(current.rows.length!==1 || !sameScope(first.rows[0],current.rows[0])) return deny();
      const s=current.rows[0];
      if(!/^acct_[A-Za-z0-9]+$/.test(s.connected_account)||s.platform_account!==(hosted?.platform ?? process.env.FF_TEST_STRIPE_ACCOUNT)||!/^acct_[A-Za-z0-9]+$/.test(s.platform_account)||s.connected_account===s.platform_account) return deny();
      const db=await pool("payment",hosted).connect();
      try {
        await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
        const args=[slug,s.organization_id,s.connected_account,s.platform_account,s.reservation_id];
        const mapping=await db.query(`SELECT 1 FROM ff_organizer_dispatch.ff_organization_campaigns c JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id JOIN ff_connect_sandbox.connections x ON x.organization_id=o.id WHERE c.campaign_slug=$1 AND o.id=$2 AND x.connected_account=$3 AND x.platform_account=$4 AND x.reservation_id=$5 AND c.status='active' AND o.status='active'`,args);
        if(mapping.rows.length!==1) return deny();
        const mismatch=await db.query(`SELECT 1 FROM ff_donations_connect_test.attempts WHERE campaign_slug=$1 AND (tenant_id IS DISTINCT FROM $2 OR stripe_account IS DISTINCT FROM $3 OR platform_account IS DISTINCT FROM $4 OR reservation_id IS DISTINCT FROM $5) LIMIT 1`,args);
        if(mismatch.rows.length) throw new Error("Ledger routing mismatch");
        const records=await db.query<LedgerRow>(`SELECT id,state,amount_cents,gross_cents,refunded_cents,disputed_cents,verified_at FROM ff_donations_connect_test.attempts WHERE campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3 AND platform_account=$4 AND reservation_id=$5 ORDER BY created_at DESC,id LIMIT 501`,args);
        const model=projectLedger(records.rows,id=>createHash("sha256").update(id).digest("hex").slice(0,16));
        const operationResult=operation?await operation(s,db,identity.actor.subject):undefined;
        const finalScope=await authority.query<Scope>(scopeSQL,[slug,identity.actor.subject]);
        if(finalScope.rows.length!==1||!sameScope(s,finalScope.rows[0])) return deny();
        return {organization:s.display_name,campaignSlug:slug,environment:"sandbox" as const,currency:"usd" as const,...model,providerAccounting:null,payoutReconciled:false,receiptDeliveryVerified:false,...(operationResult?{operationResult}:{})};
      } finally {await closeReportingTransaction(db, "Reporting transaction cleanup failed");}
    } finally {await closeReportingTransaction(authority, "Reporting authority cleanup failed");}
  });
}

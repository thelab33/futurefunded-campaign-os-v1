import "server-only";
import { randomUUID } from "node:crypto";
import {CONNECT_API_VERSION,accountRetrievePath,accountCreateBody,accountLinkBody,nextAccountPage} from "./v2";
import type { SqlExecutor, SqlTransactionRunner } from "@/server/database/sql-client";
import type { StudioPrincipal } from "@/server/organizer/studio-session";
import type { ConnectSandboxSettings } from "./config";
import { ConnectSandboxError, requireOwner, safeOnboardingURL, validSlug, verifyConnectedAccount, type StripeConnectedAccount } from "./policy";
type Connection = { organization_id: string; reservation_id: string; connected_account: string | null; platform_account: string; created_at: Date | string; v2_started_at: Date | string | null };
type Provider = <T>(route: string, form?: Record<string,unknown>, idempotency?: string) => Promise<T>;
export function stripeSandboxProvider(settings: ConnectSandboxSettings): Provider {
  return async <T>(route: string, form?: Record<string,unknown>, idempotency?: string) => {
    if (!/^sk_test_[A-Za-z0-9]+$/.test(settings.key) || (!route.startsWith("/v1/")&&!route.startsWith("/v2/core/")) || route.includes("://") || (form && route.startsWith("/v1/"))) throw new ConnectSandboxError(503, "sandbox_only", "Stripe sandbox is unavailable.");
    const response = await fetch("https://api.stripe.com" + route, { method: form ? "POST" : "GET", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(8000), headers: { Authorization: "Bearer " + settings.key, "Stripe-Version": route.startsWith("/v2/")?CONNECT_API_VERSION:"2025-09-30.clover", ...(form ? {"Content-Type": "application/json"} : {}), ...(idempotency ? {"Idempotency-Key": idempotency} : {}) }, body: form?JSON.stringify(form):undefined });
    if (!response.ok) {
      const body=await response.json().catch(()=>null),error=new ConnectSandboxError(503,"stripe_unavailable","Stripe setup could not be completed. Retry this organization’s setup.");
      error.providerHTTP=response.status;
      error.providerCode=typeof body?.error?.code==="string"&&/^[a-z0-9_]{1,80}$/.test(body.error.code)?body.error.code:"not_provided";
      // Report only structural identifiers. Never expose the response body, credentials,
      // account identifiers, field values, or onboarding URLs in application logs.
      const fieldPath = (value: unknown): value is string => typeof value === "string" && /^[a-zA-Z][a-zA-Z0-9_.\[\]-]{0,119}$/.test(value);
      const fields = new Set<string>();
      const details: unknown[] = [body?.error?.param, body?.error?.field];
      for (const collection of [body?.error?.invalid_fields, body?.error?.fields, body?.error?.details]) {
        if (Array.isArray(collection)) {
          for (const item of collection.slice(0, 25)) {
            if (typeof item === "string") details.push(item);
            else if (item && typeof item === "object") {
              const record = item as Record<string, unknown>;
              details.push(record.field, record.field_name, record.fieldName, record.name, record.param, record.path);
            }
          }
        } else if (collection && typeof collection === "object") {
          details.push(...Object.keys(collection).slice(0, 25));
        }
      }
      for (const value of details) if (fieldPath(value)) fields.add(value);
      const requestId = response.headers.get("request-id");
      if (requestId && /^req_[a-zA-Z0-9]{1,80}$/.test(requestId)) error.providerRequestId = requestId;
      if (error.providerCode === "configuration_creation_invalid") {
        error.message = "Stripe rejected the account configuration. Platform support must review the Stripe request before retrying. No live giving was enabled.";
      }
      console.error("FF_CONNECT_V2_SANITIZED_ERROR", JSON.stringify({
        endpoint: route.split("?")[0].replace(/acct_[A-Za-z0-9]+/g, "acct_REDACTED"),
        http: response.status,
        code: error.providerCode,
        requestId: requestId && /^req_[a-zA-Z0-9]{1,80}$/.test(requestId) ? requestId : null,
        fields: [...fields].slice(0, 25)
      }));
      throw error;
    }
    return await response.json() as T;
  };
}
async function authorize(tx: SqlExecutor, slug: string, actor: string, local: boolean, commercial = false) {
  // Shares the membership-change lock, so revocation cannot race a link mint.
  if (local || commercial) {
    const lock = await tx.query<{ allowed: boolean }>("SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation($1) AS allowed", [slug]);
    if (lock.rows[0]?.allowed !== true) throw new ConnectSandboxError(403, "owner_required", "Organization owner access required.");
  } else {
    await tx.query("SELECT pg_advisory_xact_lock(72401,hashtext($1))", [slug]);
  }
  const scope = await tx.query<{organization_id: string; display_name: string}>(`SELECT o.id AS organization_id,o.display_name FROM ff_organizer_dispatch.ff_organization_campaigns c JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id JOIN ff_organizer_dispatch.ff_campaign_organizer_members m ON m.campaign_slug=c.campaign_slug AND m.actor_subject=$2 ${commercial ? "" : "JOIN ff_connect_sandbox.organization_owners x ON x.organization_id=o.id AND x.actor_subject=$2"} WHERE c.campaign_slug=$1 AND c.status='active' AND o.status='active' AND m.role='owner' ${commercial ? "AND NOT EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_organization_campaigns f WHERE f.campaign_slug<>c.campaign_slug AND f.organization_id=o.id)" : ""}`, [slug, actor]);
  if (scope.rows.length !== 1) throw new ConnectSandboxError(403, "owner_required", "Organization owner access required.");
  await tx.query("SELECT pg_advisory_xact_lock(72402,hashtext($1))", [scope.rows[0].organization_id]);
  return scope.rows[0];
}
export async function connectSandboxOperation(db: SqlTransactionRunner, settings: ConnectSandboxSettings, slug: string, candidate: StudioPrincipal | null, action: "status" | "onboard", provider: Provider = stripeSandboxProvider(settings)) {
  const principal = requireOwner(candidate);
  if (!validSlug(slug)) throw new ConnectSandboxError(403, "owner_required", "Organization owner access required.");
  if (action !== "status" && action !== "onboard") throw new ConnectSandboxError(400, "invalid_request", "Invalid Stripe setup request.");
  const actor = principal.actor.subject;
  const local = settings.origin === "http://127.0.0.1:3386";
  if (settings.hostedSlug && settings.hostedSlug !== slug) throw new ConnectSandboxError(403,"owner_required","Organization owner access required.");
  const statusAware = local || Boolean(settings.hostedSlug);
  const schema = settings.commercialV3 ? "ff_commercial_connect" : "ff_connect_sandbox";
  // Persist the creation reservation before provider I/O. An uncertain POST can
  // retry the same immutable account request instead of creating another account.
  if (action === "onboard" && !local) await db.transaction(async tx => {
    const scope = await authorize(tx, slug, actor, statusAware, settings.commercialV3 === true);
    await tx.query(`INSERT INTO ${schema}.connections(organization_id,reservation_id,platform_account,created_by) VALUES($1,$2,$3,$4) ON CONFLICT(organization_id) DO NOTHING`, [scope.organization_id, randomUUID(), settings.platform, actor]);
    await tx.query(`UPDATE ${schema}.connections SET v2_started_at=COALESCE(v2_started_at,now()) WHERE organization_id=$1 AND connected_account IS NULL`,[scope.organization_id]);
  });
  if (action === "onboard") {
    const hits = await db.transaction(async tx => {
      const scope = await authorize(
        tx, slug, actor, statusAware,
        settings.commercialV3 === true
      );
      const quota = await tx.query<{hits: number}>(
        `INSERT INTO ${schema}.link_limits
         (organization_id,window_start,hits)
         VALUES($1,date_trunc('hour',now()),1)
         ON CONFLICT(organization_id) DO UPDATE
         SET window_start=EXCLUDED.window_start,
         hits=CASE
           WHEN ${schema}.link_limits.window_start
             =EXCLUDED.window_start
           THEN ${schema}.link_limits.hits+1
           ELSE 1
         END RETURNING hits`,
        [scope.organization_id]
      );
      return quota.rows[0]?.hits ?? 21;
    });

    if (hits > 20) {
      throw new ConnectSandboxError(
        429,
        "setup_limited",
        "Please wait before requesting another Stripe setup link."
      );
    }
  }

  const resolved = await db.transaction(async tx => {
    const scope = await authorize(tx, slug, actor, statusAware, settings.commercialV3 === true);
    const stored = await tx.query<Connection>(local ? `SELECT * FROM ${schema}.connections WHERE organization_id=$1` : `SELECT * FROM ${schema}.connections WHERE organization_id=$1 FOR UPDATE`, [scope.organization_id]);
    const connection = stored.rows[0];
    if (local && action === "onboard" && !connection?.connected_account) throw new ConnectSandboxError(409, "creation_recovery_required", "Recover and authorize the existing test recipient before requesting onboarding.");
    if (!connection || (local && !connection.connected_account)) {
      if (settings.commercialV3) {
        const platform = await provider<{id:string;object:string;country:string}>("/v1/account");
        if (platform.id!==settings.platform || platform.object!=="account" || platform.country!=="US") throw new ConnectSandboxError(503,"platform_mismatch","The approved US test platform could not be verified.");
        const inventory = await provider<{data:unknown[]}>("/v2/core/accounts?limit=1&closed=false");
        if (!Array.isArray(inventory.data)) throw new ConnectSandboxError(503,"inventory_unavailable","Stripe Connect access is unavailable.");
      }
      return { organization: scope.display_name, state: "unconnected", ready: false, mode: "sandbox" as const };
    }
    if (connection.platform_account !== settings.platform) throw new ConnectSandboxError(409, "platform_mismatch", "This organization’s Stripe setup belongs to another sandbox platform.");

    const platform = await provider<{id:string;object:string;country:string}>("/v1/account");
    if (platform.id !== settings.platform || platform.object !== "account" || platform.country !== "US") throw new ConnectSandboxError(503, "platform_mismatch", "The approved US test platform could not be verified.");
    let account: StripeConnectedAccount;
    if (!connection.connected_account) {
      if (action === "status") return { organization: scope.display_name, state: "unconnected", ready: false, mode: "sandbox" as const };
      // Reconcile both open and closed v2 inventories before account creation.
      // The original reservation is retained across the API upgrade and retries.
      const matches:StripeConnectedAccount[]=[];
      for(const closed of [false,true]){
        let page:string|null="/v2/core/accounts?limit=20&closed="+closed;
        let count=0;
        while(page){
          if(++count>10)throw new ConnectSandboxError(409,"inventory_incomplete","Account inventory needs support before another setup attempt.");
          const list=await provider<{data:StripeConnectedAccount[];next_page_url:string|null}>(page);
          if(!Array.isArray(list.data)||!("next_page_url" in list))throw new ConnectSandboxError(503,"inventory_unavailable","Stripe account inventory is unavailable.");
          matches.push(...list.data.filter(a=>a.metadata?.ff_reservation===connection.reservation_id));
          page=nextAccountPage(list.next_page_url);
        }
      }
      if(matches.length>1)throw new ConnectSandboxError(409,"creation_recovery_required","More than one account matches this setup. Platform support is required.");
      if(matches.length===1){
        account=await provider<StripeConnectedAccount>(accountRetrievePath(matches[0].id));
      }else{
        const started=connection.v2_started_at?new Date(connection.v2_started_at).getTime():NaN;
        if(!Number.isFinite(started)||Date.now()-started>29*24*3600000||started>Date.now())throw new ConnectSandboxError(409,"creation_recovery_required","An earlier account request needs platform support before another setup attempt.");
        account=await provider<StripeConnectedAccount>("/v2/core/accounts",accountCreateBody(scope.organization_id,settings.platform,connection.reservation_id),"ff-connect-sandbox-v2:"+settings.platform+":"+connection.reservation_id);
      }
      verifyConnectedAccount(account,{organization:scope.organization_id,platform:settings.platform,reservation:connection.reservation_id});
      await tx.query(`UPDATE ${schema}.connections SET connected_account=$2,linked_at=now() WHERE organization_id=$1 AND connected_account IS NULL`, [scope.organization_id, account.id]);
      await tx.query(`INSERT INTO ${schema}.audit(organization_id,actor_subject,action) VALUES($1,$2,'account_bound')`, [scope.organization_id, actor]);
    } else {
      account = await provider<StripeConnectedAccount>(accountRetrievePath(connection.connected_account));
    }
    const status = verifyConnectedAccount(account, { id: connection.connected_account ?? account.id, organization: scope.organization_id, platform: settings.platform, reservation: connection.reservation_id });
    const result = { organization: scope.display_name, state: status.ready ? "ready" : "setup_required", ...status, mode: "sandbox" as const };
    if (action === "status") return result;
    return result;
  });

  if (action === "status") return resolved;

  // Account binding has committed. Reauthorize before
  // minting a new, short-lived onboarding link.
  return db.transaction(async tx => {
    const scope = await authorize(
      tx, slug, actor, statusAware,
      settings.commercialV3 === true
    );

    const stored = await tx.query<Connection>(
      `SELECT * FROM ${schema}.connections
       WHERE organization_id=$1 FOR UPDATE`,
      [scope.organization_id]
    );

    const connection = stored.rows[0];

    if (
      !connection?.connected_account ||
      connection.platform_account !== settings.platform
    ) {
      throw new ConnectSandboxError(
        409,
        "account_mismatch",
        "Verified account binding is unavailable."
      );
    }

    const platform = await provider<{
      id:string; object:string; country:string
    }>("/v1/account");

    if (
      platform.id !== settings.platform ||
      platform.object !== "account" ||
      platform.country !== "US"
    ) {
      throw new ConnectSandboxError(
        503,
        "platform_mismatch",
        "The approved US test platform could not be verified."
      );
    }

    const account = await provider<StripeConnectedAccount>(
      accountRetrievePath(connection.connected_account)
    );

    const status = verifyConnectedAccount(account, {
      id: connection.connected_account,
      organization: scope.organization_id,
      platform: settings.platform,
      reservation: connection.reservation_id
    });

    const result = {
      organization: scope.display_name,
      state: status.ready ? "ready" : "setup_required",
      ...status,
      mode: "sandbox" as const
    };

    const link=await provider<{object:string;account:string;url:string;expires_at:string;livemode:boolean}>("/v2/core/account_links",accountLinkBody(account.id,settings.origin,slug),"ff-connect-link-v2:"+connection.reservation_id+":"+randomUUID());
    const expiry=typeof link.expires_at==="string"?Date.parse(link.expires_at):NaN;
    if(link.object!=="v2.core.account_link"||link.account!==account.id||link.livemode!==false||!safeOnboardingURL(link.url)||!Number.isFinite(expiry)||expiry<=Date.now())throw new ConnectSandboxError(503,"link_unavailable","Stripe did not return a valid setup link.");
    await tx.query(`INSERT INTO ${schema}.audit(organization_id,actor_subject,action) VALUES($1,$2,'onboarding_link')`, [scope.organization_id, actor]);
    return {...result, url: link.url};
  });
}

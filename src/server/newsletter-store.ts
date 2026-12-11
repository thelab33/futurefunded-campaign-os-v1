import "server-only";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import type { NewsletterSettings } from "./newsletter-config";

export const consentVersion = "futurefunded-season-updates-v1";
export const consentText = (organization: string) => `I agree to receive occasional campaign updates from ${organization}. I can unsubscribe anytime.`;
const cache = globalThis as typeof globalThis & { ffNewsletterPool?: { url: string; pool: Pool } };
export function newsletterPool(settings: NewsletterSettings) {
  if (cache.ffNewsletterPool?.url !== settings.databaseUrl) {
    if (cache.ffNewsletterPool) throw new Error("Newsletter database configuration changed; restart required.");
    const pool = new Pool({ connectionString: settings.databaseUrl, max: 4, connectionTimeoutMillis: 5000, statement_timeout: 10000, idle_in_transaction_session_timeout: 45000 });
    pool.on("error", () => console.error("Newsletter database connection failed."));
    cache.ffNewsletterPool = { url: settings.databaseUrl, pool };
  }
  return cache.ffNewsletterPool.pool;
}
export function tokenHash(token: string) { return createHash("sha256").update(token).digest("hex"); }
export async function newsletterReady(slug: string): Promise<boolean> {
  const { newsletterSettings } = await import("./newsletter-config");
  const settings = newsletterSettings();
  if (!settings?.campaigns[slug]) return false;
  try { const r = await newsletterPool(settings).query("SELECT version FROM ff_newsletter.schema_version WHERE version = 1 AND to_regclass('ff_newsletter.subscriptions') IS NOT NULL AND to_regclass('ff_newsletter.subscription_events') IS NOT NULL AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='ff_newsletter' AND table_name='subscriptions' AND column_name='provider_optout_pending')"); return r.rowCount === 1; }
  catch { return false; }
}
export async function transaction<T>(pool: Pool, work: (db: PoolClient) => Promise<T>): Promise<T> {
  const db = await pool.connect();
  try { await db.query("BEGIN"); await db.query("SET LOCAL lock_timeout = '5s'"); const result = await work(db); await db.query("COMMIT"); return result; }
  catch (error) { await db.query("ROLLBACK").catch(() => {}); throw error; }
  finally { db.release(); }
}
async function limit(db: PoolClient, key: string, maximum: number) {
  const r = await db.query<{ hits: number }>(`INSERT INTO ff_newsletter.rate_limits (key, starts_at, hits)
    VALUES ($1, date_trunc('hour', now()), 1)
    ON CONFLICT (key) DO UPDATE SET starts_at = EXCLUDED.starts_at,
    hits = CASE WHEN ff_newsletter.rate_limits.starts_at = EXCLUDED.starts_at THEN ff_newsletter.rate_limits.hits + 1 ELSE 1 END RETURNING hits`, [key]);
  return r.rows[0].hits <= maximum;
}
// Serialize requests and confirmations for one campaign/address without exposing PII in logs.
async function lockRecipient(db: PoolClient, slug: string, email: string) {
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [JSON.stringify(["ff-newsletter", slug, email])]);
}
export async function reserve(settings: NewsletterSettings, slug: string, organization: string, email: string) {
  const token = randomBytes(32).toString("hex"), id = randomUUID();
  const emailKey = createHmac("sha256", settings.secret).update(email).digest("hex");
  const accepted = await transaction(newsletterPool(settings), async db => {
    // Database-backed across processes; no untrusted forwarded-IP headers. Global cap bounds confirmation-email costs.
    const globalOK = await limit(db, "send:global", 60);
    if (!globalOK) return "limited" as const;
    const emailOK = await limit(db, `send:${slug}:${emailKey}`, 3);
    await db.query("DELETE FROM ff_newsletter.rate_limits WHERE starts_at < now() - interval '2 days'");
    await db.query("DELETE FROM ff_newsletter.requests WHERE confirmed_at IS NULL AND expires_at < now() - interval '7 days'");
    if (!emailOK) return "quiet" as const;
    await lockRecipient(db, slug, email);
    await db.query(`INSERT INTO ff_newsletter.requests (id,token_hash,campaign_slug,organization,email,consent_version,consent_text)
      VALUES ($1,$2,$3,$4,$5,$6,$7)`, [id, tokenHash(token), slug, organization, email, consentVersion, consentText(organization)]);
    return "reserved" as const;
  });
  return { accepted, token, id };
}
export type Confirmation = { id: string; campaign_slug: string; organization: string; email: string; confirmed_at: string | null; outcome: "subscribed" | "suppressed" | null; valid: boolean };
export async function confirm(settings: NewsletterSettings, token: string, subscribe: (email: string, slug: string) => Promise<"subscribed" | "suppressed">) {
  const pool = newsletterPool(settings);
  if (!await transaction(pool, db => limit(db, "confirm:global", 300))) return { kind: "limited" as const };
  return transaction(pool, async db => {
    const identity = await db.query<Pick<Confirmation, "campaign_slug" | "email">>("SELECT campaign_slug,email FROM ff_newsletter.requests WHERE token_hash=$1", [tokenHash(token)]);
    const target = identity.rows[0];
    if (!target || !settings.campaigns[target.campaign_slug]) return { kind: "invalid" as const };
    await lockRecipient(db, target.campaign_slug, target.email);
    const found = await db.query<Confirmation>(`SELECT id,campaign_slug,organization,email,confirmed_at,outcome,
      expires_at > now() AND mail_accepted AS valid FROM ff_newsletter.requests WHERE token_hash=$1 FOR UPDATE`, [tokenHash(token)]);
    const row = found.rows[0];
    if (!row || row.campaign_slug !== target.campaign_slug || row.email !== target.email || !settings.campaigns[row.campaign_slug] || (!row.confirmed_at && !row.valid)) return { kind: "invalid" as const };
    if (row.confirmed_at) return { kind: "already-confirmed" as const, slug: row.campaign_slug };
    // Fail closed before any provider operation if the persistent state schema is absent.
    const current = (await db.query<{state: string; anchor_request: string; provider_topic: string; provider_optout_pending: boolean}>("SELECT state,anchor_request,provider_topic,provider_optout_pending FROM ff_newsletter.subscriptions WHERE campaign_slug=$1 AND email=$2 FOR UPDATE", [row.campaign_slug,row.email])).rows[0];
    const topic = settings.campaigns[row.campaign_slug].topic.toLowerCase();
    if (current && (current.provider_optout_pending || current.provider_topic !== topic)) throw new Error("Newsletter preference synchronization required.");
    const outcome = await subscribe(row.email, row.campaign_slug);
    const anchor = current?.state === "active" && outcome === "subscribed" ? current.anchor_request : row.id;
    const state = outcome === "subscribed" ? "active" : "suppressed";
    await db.query(`INSERT INTO ff_newsletter.subscriptions (campaign_slug,email,state,anchor_request,unsubscribe_hash,last_request,changed_at,provider_topic)
      VALUES ($1,$2,$3,$4,$5,$6,now(),$7) ON CONFLICT (campaign_slug,email) DO UPDATE SET state=EXCLUDED.state,anchor_request=EXCLUDED.anchor_request,unsubscribe_hash=EXCLUDED.unsubscribe_hash,last_request=EXCLUDED.last_request,changed_at=now()`,
      [row.campaign_slug,row.email,state,anchor,tokenHash(unsubscribeToken(settings,row.campaign_slug,anchor)),row.id,topic]);
    await db.query("INSERT INTO ff_newsletter.subscription_events (campaign_slug,email,state,request_id) VALUES ($1,$2,$3,$4)", [row.campaign_slug,row.email,state,row.id]);
    await db.query("UPDATE ff_newsletter.requests SET confirmed_at=now(), outcome=$2 WHERE token_hash=$1", [tokenHash(token), outcome]);
    // Older pending links must not independently reactivate this recipient later.
    await db.query("UPDATE ff_newsletter.requests SET expires_at=now() WHERE campaign_slug=$1 AND email=$2 AND confirmed_at IS NULL AND expires_at > now()", [row.campaign_slug, row.email]);
    return { kind: outcome, slug: row.campaign_slug, unsubscribeCapability: outcome === "subscribed" ? unsubscribeToken(settings, row.campaign_slug, anchor) : undefined };
  });
}

// Server-only, domain-separated capability. Never serialize this token in organizer/public payloads.
// Delivery can derive the token for the current consent epoch; raw tokens are not stored.
export function unsubscribeToken(settings: NewsletterSettings, slug: string, anchor: string) {
  return createHmac("sha256", settings.secret).update(JSON.stringify(["ff-newsletter-unsubscribe-v1",slug,anchor])).digest("hex");
}
export async function unsubscribeLocal(settings: NewsletterSettings, token: string) {
  return transaction(newsletterPool(settings), async db => {
    const hash = tokenHash(token);
    const target = (await db.query<{campaign_slug:string;email:string}>("SELECT campaign_slug,email FROM ff_newsletter.subscriptions WHERE unsubscribe_hash=$1", [hash])).rows[0];
    if (!target || !settings.campaigns[target.campaign_slug]) return false;
    await lockRecipient(db,target.campaign_slug,target.email);
    const current = (await db.query<{state:string;last_request:string}>("SELECT state,last_request FROM ff_newsletter.subscriptions WHERE campaign_slug=$1 AND email=$2 AND unsubscribe_hash=$3 FOR UPDATE", [target.campaign_slug,target.email,hash])).rows[0];
    if (!current) return false;
    if (current.state !== "unsubscribed") {
      await db.query("UPDATE ff_newsletter.subscriptions SET state='unsubscribed',changed_at=now(),provider_optout_pending=true WHERE campaign_slug=$1 AND email=$2", [target.campaign_slug,target.email]);
      await db.query("INSERT INTO ff_newsletter.subscription_events (campaign_slug,email,state,request_id) VALUES ($1,$2,'unsubscribed',$3)", [target.campaign_slug,target.email,current.last_request]);
    }
    await db.query("UPDATE ff_newsletter.requests SET expires_at=now() WHERE campaign_slug=$1 AND email=$2 AND confirmed_at IS NULL AND expires_at > now()", [target.campaign_slug,target.email]);
    return true;
  });
}

// Local withdrawal is committed first. A failed provider call cannot restore consent.
// Repeat the same valid withdrawal link to retry; no automatic sender is enabled here.
export async function syncWithdrawal(settings: NewsletterSettings, token: string, withdraw: (email: string, slug: string) => Promise<void>): Promise<boolean> {
  const pool = newsletterPool(settings);
  const hash = tokenHash(token);
  return transaction(pool, async db => {
    const target = (await db.query<{campaign_slug:string;email:string}>("SELECT campaign_slug,email FROM ff_newsletter.subscriptions WHERE unsubscribe_hash=$1", [hash])).rows[0];
    if (!target || !settings.campaigns[target.campaign_slug]) return false;
    await lockRecipient(db,target.campaign_slug,target.email);
    const current = (await db.query<{state:string;provider_topic:string;provider_optout_pending:boolean}>("SELECT state,provider_topic,provider_optout_pending FROM ff_newsletter.subscriptions WHERE campaign_slug=$1 AND email=$2 AND unsubscribe_hash=$3 FOR UPDATE", [target.campaign_slug,target.email,hash])).rows[0];
    if (!current || current.state !== "unsubscribed" || current.provider_topic !== settings.campaigns[target.campaign_slug].topic.toLowerCase()) return false;
    if (!current.provider_optout_pending) return true;
    if (!await limit(db, "withdraw:global", 60) || !await limit(db, `withdraw:${hash}`, 5)) return false;
    // Catch provider failures inside this transaction so rate limits persist; the pending marker remains.
    try { await withdraw(target.email,target.campaign_slug); }
    catch { return false; }
    await db.query("UPDATE ff_newsletter.subscriptions SET provider_optout_pending=false WHERE campaign_slug=$1 AND email=$2", [target.campaign_slug,target.email]);
    return true;
  });
}

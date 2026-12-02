import "server-only";
import { productionCampaignOperationEnabled } from "@/server/organizer/production-publication-policy";

import { hostedPublicOperationsEnabled } from "./hosted-public-policy";
import { hostedPrivateOperationsEnabled } from "./commercial-preview-policy";
import { getCampaignCanonicalUrl } from "@/config/site";
import { publicCampaignInformation } from "@/server/campaigns/public-information";
import { getOrganizerDispatchDatabase } from "./dispatch-database";
import { lockActiveCampaignAuthority, readCampaignAuthority, type OrganizerIdentity } from "./campaign-authority";
import { OrganizerAccessError } from "./dispatch-store";
import { emptyTrust, type TrustFields, type TrustSettings, type TrustMutation } from "@/domain/organizer/campaign-trust";

const table = "ff_organizer_dispatch.ff_campaign_trust_settings";
const columns = "revision, draft_email, draft_url, approved_email, approved_url, approved";
type Row = { revision: number; draft_email: string | null; draft_url: string | null; approved_email: string | null; approved_url: string | null; approved: boolean };
export function localTrustEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV === "development" && !env.VERCEL && !env.VERCEL_ENV &&
    env.FF_V743_LOCAL_STUDIO === "1" && env.FF_DEVELOPMENT_STUDIO === "1" &&
    env.BETTER_AUTH_URL === "http://127.0.0.1:3386" &&
    env.FF_LIVE_CHECKOUT_ENABLED === "0" && env.FF_TEST_CHECKOUT_ENABLED === "0";
}
export function privateTrustEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return localTrustEnabled(env) || hostedPrivateOperationsEnabled(env);
}
export function campaignTrustEnabled(slug: string, env: NodeJS.ProcessEnv = process.env): boolean {
  return env.VERCEL_ENV === "production" ? productionCampaignOperationEnabled(slug, "contact", env) : privateTrustEnabled(env);
}
export function trustActionAllowed(action: TrustMutation["action"], env: NodeJS.ProcessEnv = process.env, slug = ""): boolean {
  if (env.VERCEL_ENV === "production") return productionCampaignOperationEnabled(slug, "contact", env);
  return localTrustEnabled(env) || hostedPublicOperationsEnabled(slug, env) || (action === "save" && hostedPrivateOperationsEnabled(env));
}
function safeFields(slug: string, fields: TrustFields): TrustFields {
  const info = publicCampaignInformation({ publicInformation: { supportEmail: fields.supportEmail ?? undefined },
    sponsorship: { tiers: [], recognizedSponsors: [], inquiryUrl: fields.inquiryUrl ?? undefined } },
    getCampaignCanonicalUrl(slug), process.env.FF_PUBLIC_SPONSOR_ALLOWED_ORIGINS);
  return { supportEmail: info.supportEmail, inquiryUrl: info.sponsorInquiryUrl };
}
function settings(row?: Row): TrustSettings {
  return row ? { revision: row.revision, draft: { supportEmail: row.draft_email, inquiryUrl: row.draft_url },
    approved: row.approved ? { supportEmail: row.approved_email, inquiryUrl: row.approved_url } : null } : emptyTrust();
}
export async function readTrustSettings(slug: string, actor: OrganizerIdentity): Promise<TrustSettings> {
  if (!campaignTrustEnabled(slug)) throw new OrganizerAccessError("forbidden");
  return getOrganizerDispatchDatabase().transaction(async tx => {
    if (await readCampaignAuthority(tx, slug, actor) !== "owner") throw new OrganizerAccessError("forbidden");
    const { rows } = await tx.query<Row>(`SELECT ${columns} FROM ${table} WHERE campaign_slug = $1`, [slug]);
    return settings(rows[0]);
  });
}
export async function mutateTrustSettings(slug: string, actor: OrganizerIdentity, input: TrustMutation): Promise<TrustSettings> {
  if (!trustActionAllowed(input.action, process.env, slug)) throw new OrganizerAccessError("forbidden");
  return getOrganizerDispatchDatabase().transaction(async tx => {
    if (await readCampaignAuthority(tx, slug, actor) !== "owner") throw new OrganizerAccessError("forbidden");
    const { rows } = await tx.query<Row>(`SELECT ${columns} FROM ${table} WHERE campaign_slug = $1`, [slug]);
    const previous = settings(rows[0]);
    if (previous.revision !== input.revision) throw new OrganizerAccessError("conflict");
    if (input.action === "save") {
      const { supportEmail, inquiryUrl } = input.draft;
      const { rows: saved } = await tx.query<Row>(`INSERT INTO ${table} AS existing (campaign_slug, draft_email, draft_url)
        VALUES ($1,$2,$3) ON CONFLICT (campaign_slug) DO UPDATE SET draft_email = EXCLUDED.draft_email,
        draft_url = EXCLUDED.draft_url, revision = existing.revision + 1
        WHERE existing.revision = $4 RETURNING ${columns}`, [slug, supportEmail, inquiryUrl, input.revision]);
      if (!saved[0]) throw new OrganizerAccessError("conflict");
      await audit(tx, slug, actor.subject, saved[0].revision, input.action);
      return settings(saved[0]);
    }
    if (!rows[0]) throw new OrganizerAccessError("conflict");
    if (input.action === "approve") {
      const checked = safeFields(slug, previous.draft);
      if (checked.supportEmail !== previous.draft.supportEmail || checked.inquiryUrl !== previous.draft.inquiryUrl ||
          (!checked.supportEmail && !checked.inquiryUrl)) throw new TrustApprovalError();
    }
    const { rows: saved } = await tx.query<Row>(`UPDATE ${table} SET approved = $3,
      approved_email = CASE WHEN $3 THEN draft_email ELSE NULL END,
      approved_url = CASE WHEN $3 THEN draft_url ELSE NULL END,
      revision = revision + 1 WHERE campaign_slug = $1 AND revision = $2 RETURNING ${columns}`,
      [slug, input.revision, input.action === "approve"]);
    if (!saved[0]) throw new OrganizerAccessError("conflict");
    await audit(tx, slug, actor.subject, saved[0].revision, input.action);
    return settings(saved[0]);
  });
}
async function audit(tx: import("@/server/database/sql-client").SqlExecutor, slug: string, actor: string, revision: number, action: string) {
  await tx.query("INSERT INTO ff_organizer_dispatch.ff_campaign_trust_audit (campaign_slug, actor_subject, revision, action) VALUES ($1,$2,$3,$4)", [slug, actor, revision, action]);
}
export class TrustApprovalError extends Error {}
/** Public read selects approved columns only, never draft fields or audit metadata. */
export async function readApprovedTrust(slug: string): Promise<TrustFields | null> {
  const production = productionCampaignOperationEnabled(slug, "contact");
  if (!localTrustEnabled() && !hostedPublicOperationsEnabled(slug) && !production) return null;
  return getOrganizerDispatchDatabase().transaction(async tx => {
    if (hostedPublicOperationsEnabled(slug) || production) {
      if (!await lockActiveCampaignAuthority(tx,slug)) return null;
      const {rows:[publication]}=await tx.query<{visibility:string}>(
        "SELECT visibility FROM ff_organizer_dispatch.ff_public_campaign_resolution WHERE campaign_slug=$1",[slug]);
      if (publication?.visibility !== "published") return null;
    }
    const { rows } = await tx.query<{ supportEmail: string | null; inquiryUrl: string | null }>(
      `SELECT t.approved_email AS "supportEmail", t.approved_url AS "inquiryUrl" FROM ${table} t
       JOIN ff_organizer_dispatch.ff_organization_campaigns c ON c.campaign_slug = t.campaign_slug
       JOIN ff_organizer_dispatch.ff_organizations o ON o.id = c.organization_id
       WHERE t.campaign_slug = $1 AND t.approved AND c.status = 'active' AND o.status = 'active'`, [slug]);
    return rows[0] ? safeFields(slug, rows[0]) : null;
  });
}

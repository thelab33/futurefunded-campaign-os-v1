import { productionSponsorshipEnabled } from "./production-sponsorship-policy";
import "server-only";
import { hostedPublicOperationsEnabled } from "./hosted-public-policy";
import { developmentConnection } from "@/server/database/development";
import { randomUUID } from "node:crypto";
import { getCampaign } from "@/data/campaigns";
import { localTrustEnabled } from "./campaign-trust";
import { getOrganizerDispatchDatabase } from "./dispatch-database";
import { VALID_CAMPAIGN_SLUG, lockActiveCampaignAuthority } from "./campaign-authority";
import { partnershipTiers } from "./partnerships";
import { validatePublicInquiry } from "@/domain/organizer/public-partnership-inquiry";
import type { SqlExecutor } from "@/server/database/sql-client";
const table = "ff_organizer_dispatch.ff_campaign_partnerships";
const audit = "ff_organizer_dispatch.ff_campaign_partnership_audit";
const marker = "public-inquiry:local";
export function localInquiryConfigured(slug: string): boolean {
  if (!VALID_CAMPAIGN_SLUG.test(slug) || (!localTrustEnabled() && !hostedPublicOperationsEnabled(slug) && !productionSponsorshipEnabled(slug))) return false;
  const campaign = getCampaign(slug);
  if (campaign && (!campaign.capabilities.sponsorships || !campaign.sponsorship?.tiers.length)) return false;
  if (hostedPublicOperationsEnabled(slug) || productionSponsorshipEnabled(slug)) return true;
  try {
    developmentConnection("FF_M3_DISPATCH_DATABASE_URL");
    return true;
  } catch { return false; }
}
async function activeOwner(tx: SqlExecutor, slug: string): Promise<boolean> {
  if (!await lockActiveCampaignAuthority(tx, slug)) return false;
  if (hostedPublicOperationsEnabled(slug) || productionSponsorshipEnabled(slug) || !getCampaign(slug)) {
    const { rows: [publication] } = await tx.query<{ visibility: string }>(
      "SELECT visibility FROM ff_organizer_dispatch.ff_public_campaign_resolution WHERE campaign_slug=$1", [slug]);
    if (publication?.visibility !== "published") return false;
  }
  const { rows } = await tx.query<{ ready: boolean }>(`SELECT EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_organizer_members WHERE campaign_slug=$1 AND role='owner') AS ready`, [slug]);
  return rows[0]?.ready === true;
}
export async function localInquiryReady(slug: string): Promise<boolean> {
  if (!localInquiryConfigured(slug)) return false;
  return getOrganizerDispatchDatabase().transaction(async tx => {
    if (!await activeOwner(tx, slug)) return false;
    const { rows } = await tx.query<{ count: number }>(`SELECT count(*)::int AS count FROM ${table} WHERE campaign_slug=$1`, [slug]);
    return !!rows[0] && rows[0].count < 100;
  });
}
export async function submitLocalInquiry(slug: string, value: unknown): Promise<"saved" | "invalid" | "disabled" | "limited"> {
  if (!localInquiryConfigured(slug)) return "disabled";
  const input = validatePublicInquiry(value, partnershipTiers(slug));
  if (!input) return "invalid";
  return getOrganizerDispatchDatabase().transaction(async tx => {
    // Shared authority lock serializes this with owner creation, status changes and revocations.
    if (!await activeOwner(tx, slug)) return "disabled";
    const { rows: duplicates } = await tx.query<{ found: boolean }>(`SELECT EXISTS (SELECT 1 FROM ${table} WHERE campaign_slug=$1 AND business=$2 AND lower(email)=$3 AND tier=$4 AND note=$5) AS found`, [slug,input.business,input.email,input.tier,input.note]);
    if (duplicates[0]?.found) return "saved";
    const { rows: limits } = await tx.query<{ total: number; recent: number }>(`SELECT count(*)::int AS total, count(*) FILTER (WHERE created_at >= now() - interval '1 minute')::int AS recent FROM ${table} WHERE campaign_slug=$1`, [slug]);
    if (!limits[0] || limits[0].total >= 100 || limits[0].recent >= 5) return "limited";
    const id = randomUUID();
    await tx.query(`INSERT INTO ${table}(campaign_slug,id,business,email,tier,note) VALUES($1,$2,$3,$4,$5,$6)`, [slug,id,input.business,input.email,input.tier,input.note]);
    // Reserved service marker records public intake, not an authenticated organizer identity.
    await tx.query(`INSERT INTO ${audit}(campaign_slug,partnership_id,revision,actor_subject,status) VALUES($1,$2,1,$3,'new')`, [slug,id,productionSponsorshipEnabled(slug) ? "public-inquiry:production" : marker]);
    return "saved";
  });
}

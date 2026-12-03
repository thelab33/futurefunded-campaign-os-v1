import "server-only";
import { cache } from "react";
import { Pool } from "pg";
import { getCampaign } from "@/data/campaigns";
import type { MediaSlot } from "@/domain/organizer/campaign-media";
import type { Campaign } from "@/domain/campaigns/types";
import { campaignWithDraftCopy, type CampaignCopy } from "@/domain/organizer/campaign-copy";
import { campaignWithDraftBrand, type CampaignBrand } from "@/domain/organizer/campaign-brand";
import { PostgresTransactionRunner } from "@/server/database/postgres";
import type { SqlExecutor } from "@/server/database/sql-client";
import { VALID_CAMPAIGN_SLUG, type OrganizerIdentity } from "@/server/organizer/campaign-authority";
import { readPrivateConfiguration, type Configuration } from "@/server/organizer/campaign-configuration";
import { localPersistentPreviewEnabled } from "./persistent-local";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { productionOrganizerRuntimeConfig } from "@/server/organizer/production-config";
import { hostedOrganizerPreviewConfig } from "@/server/organizer/hosted-preview-config";

type Outcome = { state: "published"; campaign: Campaign; persisted: boolean }
  | { state: "unknown" | "private" | "unavailable" };

export function campaignFromConfiguration(slug: string, record: Pick<Configuration, "display_name" | "headline" | "summary" | "goal_cents">, organization = record.display_name): Campaign {
  return {
    slug, organization, location: "", season: record.display_name, headline: record.headline, subhead: record.summary,
    raised: 0, supporters: 0, goal: Number(record.goal_cents) / 100,
    capabilities: { donations: true, sponsorships: true, commerce: false, peerFundraising: false, events: false },
    story: { heading: "Our story", lede: "", narrative: "", summary: record.summary, facts: [] },
    publicPage: { programGroups: [] },
    sponsorship: { tiers: [], recognizedSponsors: [] },
    impact: [], teams: [], gear: [], supporterDesk: [],
  };
}

export async function readStudioCampaign(slug: string, actor: OrganizerIdentity) {
  const source = getCampaign(slug);
  // Preserve the legacy bundled workspace when persistent campaign operations are not configured.
  if (source && process.env.VERCEL_ENV !== "production" && !localPersistentPreviewEnabled() && !hostedOrganizerPreviewConfig()) return source;
  const record = await readPrivateConfiguration(getOrganizerDispatchDatabase(), slug, actor).catch(error => {
    // Previous Studio installations may have membership and finance data but no campaign configuration migration.
    if (error && typeof error === "object" && "code" in error && error.code === "42P01") return null;
    throw error;
  });
  // The caller has established campaign authority; only the authorized record can
  // override organization identity. Keep the existing flagship presentation.
  if (!record) return process.env.VERCEL_ENV === "production" ? null : source ?? null;
  return source ? { ...source, organization: record.organization_name }
    : campaignFromConfiguration(slug, record, record.organization_name);
}

export async function resolveCampaignRecord(db: SqlExecutor | null, slug: string, env: NodeJS.ProcessEnv = process.env): Promise<Outcome> {
  if (!VALID_CAMPAIGN_SLUG.test(slug)) return { state: "unknown" };
  const source = getCampaign(slug);
  // Production publication must be established by the persisted public reader.
  // Keep the bundled flagship for payment-disabled local and staging previews.
  const production = env.VERCEL_ENV === "production";
  const fallback: Outcome = source && !production ? { state: "published", campaign: source, persisted: false } : { state: "unknown" };
  if (!db) return production ? { state: "unavailable" } : fallback;
  try {
    const { rows: [row] } = await db.query<Configuration & {
      organization_name: string; active: boolean; configured: boolean; approved_copy: CampaignCopy | null; approved_brand: CampaignBrand | null;
      approved_media: Partial<Record<MediaSlot, { alt: string; focalX: number; focalY: number }>> | null;
    }>(
      `SELECT organization_name, active, configured, display_name, headline, summary, goal_cents,
              visibility, approved_copy, approved_brand, approved_media, revision
       FROM ff_organizer_dispatch.ff_public_campaign_resolution WHERE campaign_slug=$1`, [slug]);
    if (!row) return fallback;
    if (!row.active) return { state: "private" };
    if (!row.visibility) return production || row.configured || !source ? { state: "private" } : fallback;
    // Only an explicitly published persisted record can enter a public projection.
    if (row.visibility !== "published") return { state: "private" };
    const goal = Number(row.goal_cents) / 100;
    if (typeof row.organization_name !== "string" || !row.organization_name.trim() || !Number.isFinite(goal) || goal <= 0) return { state: "unavailable" };
    let campaign = source
      ? { ...source, organization: row.organization_name, headline: row.headline, subhead: row.summary, goal: Number(row.goal_cents) / 100 }
      : campaignFromConfiguration(slug, row, row.organization_name);
    if (row.approved_copy) campaign = campaignWithDraftCopy(campaign, row.approved_copy);
    if (row.approved_brand) campaign = campaignWithDraftBrand(campaign, row.approved_brand);
    if (row.approved_media) {
      const media = { ...campaign.media };
      for (const slot of ["logo", "hero"] as const) {
        const asset = row.approved_media[slot];
        if (!asset || (slot === "logo" && row.approved_brand?.mark === "none")) continue;
        const focus = `${asset.focalX}% ${asset.focalY}%`;
        media[slot] = { src: `/c/${slug}/media/${slot}?revision=${row.revision}`, alt: asset.alt,
          objectPosition: focus, mobileObjectPosition: focus };
      }
      campaign = { ...campaign, media };
    }
    return { state: "published", campaign, persisted: true };
  } catch {
    return { state: "unavailable" };
  }
}

let publicPool: Pool | undefined;
function publicCampaignExecutor(): SqlExecutor | null {
  const url = process.env.FF_CAMPAIGN_PUBLIC_DATABASE_URL;
  if (process.env.VERCEL_ENV === "production" && process.env.FF_PRODUCTION_ORGANIZER_SESSION_ENABLED === "1" && (!productionOrganizerRuntimeConfig() || productionOrganizerRuntimeConfig()?.publicUrl !== url)) throw new Error("Unapproved production public reader");
  if (process.env.FF_HOSTED_ORGANIZER_PREVIEW === "1" && (!hostedOrganizerPreviewConfig() || hostedOrganizerPreviewConfig()?.publicUrl !== url)) throw new Error("Unapproved hosted public reader");
  if (url) {
    const parsed = new URL(url);
    if (!["postgres:", "postgresql:"].includes(parsed.protocol) || parsed.username !== "ff_campaign_public_reader" ||
        (process.env.NODE_ENV === "production" &&
          (parsed.searchParams.get("sslmode") !== "verify-full" || parsed.searchParams.has("options"))))
      throw new Error("Public campaign database unavailable");
    if (!publicPool) {
      publicPool = new Pool({ connectionString: url, max: 4, connectionTimeoutMillis: 5000, statement_timeout: 5000 });
      publicPool.on("error", () => console.error("Public campaign lookup unavailable."));
    }
    return new PostgresTransactionRunner(publicPool).executor;
  }
  if (localPersistentPreviewEnabled())
    return getOrganizerDispatchDatabase().executor;
  return null;
}

export const resolvePublicCampaign = cache(async (slug: string): Promise<Outcome> => {
  if (!VALID_CAMPAIGN_SLUG.test(slug)) return { state: "unknown" };
  try {
    return resolveCampaignRecord(publicCampaignExecutor(), slug);
  } catch {
    return { state: "unavailable" };
  }
});

export async function readApprovedCampaignMedia(slug: string, slot: MediaSlot, revision: number) {
  if (!VALID_CAMPAIGN_SLUG.test(slug) || !Number.isSafeInteger(revision) || revision < 1 || revision > 2147483647) return null;
  const db = publicCampaignExecutor();
  if (!db) return null;
  const { rows: [asset] } = await db.query<{ bytes: Buffer | null }>(
    `SELECT ${slot === "logo" ? "approved_logo" : "approved_hero"} AS bytes
     FROM ff_organizer_dispatch.ff_public_campaign_media WHERE campaign_slug=$1 AND revision=$2`, [slug, revision]);
  return asset?.bytes ?? null;
}

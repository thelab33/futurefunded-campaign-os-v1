import type { Campaign } from "./types";

/** Defense in depth for public surfaces; server-side publication remains authoritative. */
export function publicCampaignUpdates(campaign: Campaign) {
  return (campaign.community?.updates ?? []).filter(update =>
    update.status === "published" && Boolean(update.title?.trim()) && Boolean(update.summary?.trim()) &&
    typeof update.publishedAt === "string" && Number.isFinite(Date.parse(update.publishedAt))
  ).sort((a, b) => Date.parse(b.publishedAt!) - Date.parse(a.publishedAt!) || a.id.localeCompare(b.id));
}

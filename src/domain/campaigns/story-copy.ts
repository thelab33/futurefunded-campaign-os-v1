import type { Campaign } from "./types";

export function campaignStorySummary(campaign: Campaign) {
  return campaign.publicPage?.storySummary ?? campaign.story?.summary ?? campaign.story?.lede;
}

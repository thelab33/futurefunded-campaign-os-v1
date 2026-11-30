import { campaignStorySummary } from "@/domain/campaigns/story-copy";
import type { Campaign } from "@/domain/campaigns/types";

export const campaignCopyFields = [
  { key: "headline", label: "Campaign headline", limit: 120 },
  { key: "subhead", label: "Hero supporting message", limit: 240 },
  { key: "storySummary", label: "Our story", limit: 600 },
] as const;

export type CampaignCopy = Record<(typeof campaignCopyFields)[number]["key"], string>;
export type CampaignCopyDraft = CampaignCopy & { revision: number };
export type CampaignCopySave = CampaignCopyDraft & { saveId: string };

export function campaignCopyDefaults(source: Campaign): CampaignCopy {
  return {
    headline: source.headline,
    subhead: source.subhead,
    storySummary: campaignStorySummary(source) ?? "",
  };
}

export function campaignWithDraftCopy(source: Campaign, copy: CampaignCopy): Campaign {
  return {
    ...source,
    headline: copy.headline,
    subhead: copy.subhead,
    publicPage: { ...source.publicPage, storySummary: copy.storySummary },
    story: source.story && { ...source.story, summary: copy.storySummary },
  };
}

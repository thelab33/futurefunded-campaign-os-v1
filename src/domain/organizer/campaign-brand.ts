import { campaignContrast } from "@/components/campaign/campaign-branding";
import type { Campaign } from "@/domain/campaigns/types";

export const campaignBrandFields = [
  { key: "primary", label: "Primary color", limit: 7 },
  { key: "accent", label: "Accent color", limit: 7 },
  { key: "mark", label: "Organization mark", limit: 8 },
] as const;

export type CampaignBrand = Record<(typeof campaignBrandFields)[number]["key"], string>;
export type CampaignBrandDraft = CampaignBrand & { revision: number };
export type CampaignBrandSave = CampaignBrandDraft & { saveId: string };

const color = /^#[0-9a-f]{6}$/i;

export function validPrimary(value: string) {
  return color.test(value) && campaignContrast(value, "#ffffff") >= 4.5
    && campaignContrast(value, "#fff3eb") >= 4.5;
}

export function validAccent(value: string) {
  return color.test(value) && campaignContrast(value, "#0b0d10") >= 4.5;
}

export function campaignBrandDefaults(campaign: Campaign): CampaignBrand {
  const { actionColor = "", accent = "" } = campaign.branding ?? {};
  return {
    primary: validPrimary(actionColor) ? actionColor.toLowerCase() : "#b5411b",
    accent: validAccent(accent) ? accent.toLowerCase() : "#f0c75e",
    mark: campaign.media?.logo ? "campaign" : "none",
  };
}

export function campaignWithDraftBrand(campaign: Campaign, brand: CampaignBrand): Campaign {
  return {
    ...campaign,
    branding: { ...campaign.branding, actionColor: brand.primary, accent: brand.accent },
    media: campaign.media && {
      ...campaign.media,
      logo: brand.mark === "campaign" ? campaign.media.logo : undefined,
    },
  };
}

import type { Campaign, CampaignSupportCopy } from "@/domain/campaigns/types";

/** Public wording only; does not change pooled funds, recipients, or payment rules. */
export function campaignSupportCopy(campaign: Campaign): CampaignSupportCopy {
  // Match the existing gift-review fallback; retain published athletic wording.
  const season = /\bseason\b/i.test(campaign.season);
  const defaults: CampaignSupportCopy = season ? {
    fundSummary: "One season fund supports the program’s shared needs.",
    givingDescription: "How gifts support the season.",
  } : {
    fundSummary: "One shared fund supports the campaign’s priorities.",
    givingDescription: "How gifts support the campaign.",
  };
  const resolve = (key: keyof CampaignSupportCopy): string => {
    const text = campaign.publicPage?.support?.[key]?.trim();
    return text && text.length <= 320 ? text : defaults[key];
  };
  return { fundSummary: resolve("fundSummary"), givingDescription: resolve("givingDescription") };
}

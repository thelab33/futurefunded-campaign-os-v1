import type { Campaign, CampaignGiftReviewCopy } from "@/domain/campaigns/types";

/** Presentation-only wording. Never derives or alters Stripe purposes or recipients. */
export function campaignGiftReviewCopy(campaign: Campaign): CampaignGiftReviewCopy {
  // Existing athletic campaigns keep their published copy. For other campaigns
  // the fallback is deliberately sector-neutral until the organizer configures it.
  const season = /\bseason\b/i.test(campaign.season);
  const defaults: CampaignGiftReviewCopy = season ? {
    title: "Your gift. Their season.",
    fundLabel: "Shared season fund",
    previewLabel: "Season fund preview",
    previewMessage: "No payment or card details are collected. Return to the campaign to explore the season.",
    pooledDescription: "Contributions are pooled across the program.",
    illustrativeDescription: "All gifts support the shared season fund. Amounts illustrate support, rather than a reserved purchase.",
  } : {
    title: "Your gift. Their mission.",
    fundLabel: "Campaign support fund",
    previewLabel: "Campaign fund preview",
    previewMessage: "No payment or card details are collected. Return to the campaign to explore its purpose.",
    pooledDescription: "Contributions support the organizer-directed campaign fund.",
    illustrativeDescription: "Gifts support the campaign fund. Suggested amounts illustrate needs, rather than a reserved purchase.",
  };
  const custom = campaign.publicPage?.giftReview;
  const resolve = (key: keyof CampaignGiftReviewCopy): string => {
    const text = custom?.[key]?.trim();
    return text && text.length <= (key === "title" || key === "fundLabel" || key === "previewLabel" ? 96 : 320)
      ? text : defaults[key];
  };
  return {
    title: resolve("title"),
    fundLabel: resolve("fundLabel"),
    previewLabel: resolve("previewLabel"),
    previewMessage: resolve("previewMessage"),
    pooledDescription: resolve("pooledDescription"),
    illustrativeDescription: resolve("illustrativeDescription"),
  };
}

const connectAtxImpactPreview: Partial<Record<number, {
  label: string;
  example: string;
  detail: string;
}>> = {
  25: {
    label: "Hydration & snacks",
    example: "Water, hydration drinks, and healthy snacks for athletes.",
    detail: "Help players stay hydrated and fueled around workouts.",
  },
  75: {
    label: "Game-day meals",
    example: "Player meals at games and tournaments.",
    detail: "Help feed the team on game days. The fund can help cover player meals during games and tournaments.",
  },
  150: {
    label: "Gym time",
    example: "Court rentals for team practices.",
    detail: "Help the team secure consistent court time to practice together.",
  },
  300: {
    label: "Coach travel support",
    example: "Coaches’ fuel, lodging, and meals.",
    detail: "Coaches currently pay for their own fuel, lodging, and meals on away trips. If the program approves coach travel assistance, the shared season fund could help cover eligible costs.",
  },
  500: {
    label: "Player scholarships",
    example: "Help families with AAU season fees.",
    detail: "Help more athletes join and stay on the court. Player scholarships help families with season fees so more kids can practice and compete throughout the AAU season. Scholarship support comes from the shared season fund, and Connect ATX Elite decides how to allocate it.",
  },
  1000: {
    label: "Season support",
    example: "Help cover costs across the season.",
    detail: "Give the program flexibility to cover needs across the season.",
  },
};

export const sharedSeasonFundDisclosure =
  "Every gift supports the shared season fund. Suggested amounts illustrate impact, not a reserved purchase.";

export function campaignImpactPreview(slug: string, mode: string) {
  return slug === "connect-atx-elite" && ["preview", "test", "live"].includes(mode)
    ? connectAtxImpactPreview
    : undefined;
}

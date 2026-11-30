import type { Campaign, CampaignMediaAsset } from "@/domain/campaigns/types";

export const mediaSlots = ["logo", "hero"] as const;
export type MediaSlot = typeof mediaSlots[number];

export function isMediaSlot(value: string): value is MediaSlot {
  return value === "logo" || value === "hero";
}

export const mediaUploadLimit = 5 * 1024 * 1024;

export type PrivateMediaAsset = {
  id: string;
  alt: string;
  focalX: number;
  focalY: number;
  width: number;
  height: number;
};

export type PrivateMediaSlots = Record<MediaSlot, { revision: number; asset: PrivateMediaAsset | null }>;

export function mediaEndpoint(slug: string, slot: MediaSlot) {
  return `/api/organizer/${encodeURIComponent(slug)}/media/${slot}`;
}

export function privateMediaUrl(slug: string, slot: MediaSlot, id: string) {
  return `${mediaEndpoint(slug, slot)}?asset=${encodeURIComponent(id)}`;
}

function previewAsset(slug: string, slot: MediaSlot, asset: PrivateMediaAsset): CampaignMediaAsset {
  const focus = `${asset.focalX}% ${asset.focalY}%`;
  return { src: privateMediaUrl(slug, slot, asset.id), alt: asset.alt, objectPosition: focus, mobileObjectPosition: focus };
}

export function campaignWithPrivateMedia(campaign: Campaign, slots: PrivateMediaSlots, textOnly: boolean): Campaign {
  const { logo, hero } = slots;
  return {
    ...campaign,
    media: {
      ...campaign.media,
      ...(logo.asset && !textOnly ? { logo: previewAsset(campaign.slug, "logo", logo.asset) } : {}),
      ...(hero.asset ? { hero: previewAsset(campaign.slug, "hero", hero.asset) } : {}),
    },
  };
}

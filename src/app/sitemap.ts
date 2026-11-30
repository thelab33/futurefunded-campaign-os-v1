import type { MetadataRoute } from "next";
import { campaignIndexingEnabled, getCampaignCanonicalUrl, getPublicOrigin } from "@/config/site";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getPublicOrigin();
  if (!origin) return [];
  const entries = [{ url: `${origin}/` }];
  const campaign = campaignIndexingEnabled() ? getCampaignCanonicalUrl("connect-atx-elite") : null;
  if (campaign) entries.push({ url: campaign });
  return entries;
}

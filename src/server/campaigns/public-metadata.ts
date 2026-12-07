import type { Metadata } from "next";
import { headers } from "next/headers";
import { getPublicOrigin } from "@/config/site";
import type { Campaign } from "@/domain/campaigns/types";
import { campaignPublicIdentity } from "@/components/campaign/campaign-public-identity";

export async function campaignMetadataOrigin(localPreview = false): Promise<string | null> {
  const origin = getPublicOrigin();
  if (origin && !localPreview) return origin;
  if (process.env.NODE_ENV !== "development") return null;
  const host = (await headers()).get("host") ?? "";
  return /^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host) ? `http://${host}` : null;
}
export function campaignPublicMetadata(campaign: Campaign, canonical: string | null, origin: string | null, imagePath: string, allowIndexing = false): Metadata {
  const identity = campaignPublicIdentity(campaign);
  const image = origin ? new URL(imagePath, origin).href : null;
  const iconPath=imagePath.replace(/\/social-image$/, "/icon");
  const icon=origin?new URL(iconPath,origin).href:iconPath;
  return {
    title: {absolute: identity.title}, description: identity.description,
    alternates: canonical ? {canonical} : undefined,
    robots: {index:Boolean(canonical) && allowIndexing,follow:Boolean(canonical) && allowIndexing,
      googleBot:{index:Boolean(canonical) && allowIndexing,follow:Boolean(canonical) && allowIndexing,"max-image-preview":"large","max-snippet":-1,"max-video-preview":-1}},
    icons: identity.logo ? {icon:[{url:icon,sizes:"64x64",type:"image/png"}],shortcut:[icon]} : undefined,
    openGraph: {title:identity.title,description:identity.description,siteName:identity.organization,type:"website",url:canonical ?? undefined,
      ...(image ? {images:[{url:image,width:1200,height:630,alt:`${identity.organization} · ${identity.headline}`}]} : {})},
    twitter: {card:"summary_large_image",title:identity.title,description:identity.description,...(image?{images:[image]}:{})},
  };
}

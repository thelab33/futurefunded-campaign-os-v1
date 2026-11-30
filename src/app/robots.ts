import type { MetadataRoute } from "next";
import { getPublicOrigin } from "@/config/site";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const origin = getPublicOrigin();
  return { rules: { userAgent: "*", allow: "/" }, sitemap: origin ? `${origin}/sitemap.xml` : undefined };
}

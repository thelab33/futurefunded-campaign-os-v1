import { resolvePublicCampaign } from "@/server/campaigns/public-resolution";
import { campaignSocialImage } from "@/server/campaigns/social-image";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(_request: Request,{params}:{params:Promise<{slug:string}>}) {
  const { slug } = await params;
  const result = await resolvePublicCampaign(slug);
  if (result.state === "published") return campaignSocialImage(result.campaign);
  return new Response(result.state === "unavailable" ? "Campaign unavailable" : "Not found", {
    status: result.state === "unavailable" ? 503 : 404, headers: { "Cache-Control": "no-store" },
  });
}

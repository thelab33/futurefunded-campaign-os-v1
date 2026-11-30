import { proofCampaign, proofIds, type ProofId } from "@/components/campaign/brand-proof/fixtures";
import { campaignSocialImage } from "@/server/campaigns/social-image";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{fixture:string}>}) {
  if(process.env.NODE_ENV!=="development")return new Response("Not found",{status:404});
  const {fixture}=await params;
  return proofIds.includes(fixture as ProofId)?campaignSocialImage(proofCampaign(fixture as ProofId)):new Response("Not found",{status:404});
}

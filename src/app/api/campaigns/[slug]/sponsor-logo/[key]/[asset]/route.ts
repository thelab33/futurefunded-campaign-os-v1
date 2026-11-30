import { resolvePublicCampaign } from "@/server/campaigns/public-resolution";
import { validRecognitionId } from "@/domain/organizer/sponsor-recognition";
import { campaignCheckoutContext } from "@/server/donations/context";
import { recognitionOperationsEnabled } from "@/server/organizer/sponsor-recognition";
import { hostedPublicOperationsEnabled } from "@/server/organizer/hosted-public-policy";
import { hostedOrganizerPreviewConfig, hostedOrganizerRequestAllowed } from "@/server/organizer/hosted-preview-config";
import { readPublicRecognitionLogo } from "@/server/organizer/sponsor-recognition";
import { sponsorLogoResponse } from "@/server/organizer/sponsor-logo-response";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request,{params}:{params:Promise<{slug:string;key:string;asset:string}>}) {
  try {
    const {slug,key,asset}=await params;
    const hosted=hostedPublicOperationsEnabled(slug);
    const config=hosted ? hostedOrganizerPreviewConfig() : null;
    if (hosted && (!config || !hostedOrganizerRequestAllowed(request.headers,config.origin))) return sponsorLogoResponse(null);
    if (!recognitionOperationsEnabled(slug)||!validRecognitionId(key)||!validRecognitionId(asset)) return sponsorLogoResponse(null);
    const result = await resolvePublicCampaign(slug);
    if (result.state !== "published") return sponsorLogoResponse(null);
    const { campaign } = result;
    if (!campaign?.capabilities.sponsorships||!campaign.sponsorship) return sponsorLogoResponse(null);
    const checkout=await campaignCheckoutContext(slug);
    if (checkout.ready||checkout.mode!=="preview") return sponsorLogoResponse(null);
    return sponsorLogoResponse(await readPublicRecognitionLogo(slug,key,asset));
  } catch {return sponsorLogoResponse(null);}
}

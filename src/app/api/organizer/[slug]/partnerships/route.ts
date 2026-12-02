import { productionSponsorshipEnabled } from "@/server/organizer/production-sponsorship-policy";
import { readStudioCampaign } from "@/server/campaigns/public-resolution";
import { privateTrustEnabled } from "@/server/organizer/campaign-trust";
import { authorizeStudio, parseMutation, studioError, studioResponse } from "@/server/organizer/studio-http";
import { readPartnerships, changePartnership, partnershipTiers } from "@/server/organizer/partnerships";
import { validatePartnershipMutation } from "@/domain/organizer/partnerships";
type Context = { params: Promise<{slug:string}> };
export async function GET(_request:Request,{params}:Context) {
  try {
    const {slug}=await params;
    if (!privateTrustEnabled() && !productionSponsorshipEnabled(slug)) return studioResponse({error:"Partnership workspace unavailable."},404);
    const {principal,error}=await authorizeStudio(slug);
    if (!principal) return error;
    if (principal.role!=="owner" || !await readStudioCampaign(slug, principal.actor)) return studioResponse({error:"Access denied."},403);
    return studioResponse(await readPartnerships(slug,principal.actor));
  } catch(error) { return studioError(error); }
}
export async function POST(request:Request,{params}:Context) {
  try {
    const {slug}=await params;
    if (!privateTrustEnabled() && !productionSponsorshipEnabled(slug)) return studioResponse({error:"Partnership workspace unavailable."},404);
    const {principal,error}=await authorizeStudio(slug);
    if (!principal) return error;
    if (principal.role!=="owner" || !await readStudioCampaign(slug, principal.actor)) return studioResponse({error:"Access denied."},403);
    const raw=await parseMutation(request);
    if (!raw) return studioResponse({error:"Invalid request or origin."},400);
    const input=validatePartnershipMutation(raw,partnershipTiers(slug));
    if (!input) return studioResponse({error:"Invalid partnership details or status."},422);
    return studioResponse(await changePartnership(slug,principal.actor,input),input.action==="create"?201:200);
  } catch(error) { return studioError(error); }
}

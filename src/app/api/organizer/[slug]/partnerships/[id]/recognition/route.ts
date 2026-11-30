import { readStudioCampaign } from "@/server/campaigns/public-resolution";
import { validRecognitionId, validateRecognitionMutation } from "@/domain/organizer/sponsor-recognition";
import { recognitionOperationsEnabled } from "@/server/organizer/sponsor-recognition";
import { readRecognition, changeRecognition } from "@/server/organizer/sponsor-recognition";
import { authorizeStudio, parseMutation, studioError, studioResponse } from "@/server/organizer/studio-http";
type Context={params:Promise<{slug:string;id:string}>};
export async function GET(_request:Request,{params}:Context) {
  try {
    const {slug,id}=await params;
    if (!recognitionOperationsEnabled(slug)) return studioResponse({error:"Recognition unavailable."},404);
    const {principal,error}=await authorizeStudio(slug);
    if (!principal) return error;
    if (principal.role!=="owner"||!await readStudioCampaign(slug, principal.actor)||!validRecognitionId(id)) return studioResponse({error:"Access denied."},403);
    return studioResponse(await readRecognition(slug,id,principal.actor));
  } catch(error) {return studioError(error);}
}
export async function POST(request:Request,{params}:Context) {
  try {
    const {slug,id}=await params;
    if (!recognitionOperationsEnabled(slug)) return studioResponse({error:"Recognition unavailable."},404);
    const {principal,error}=await authorizeStudio(slug);
    if (!principal) return error;
    if (principal.role!=="owner"||!await readStudioCampaign(slug, principal.actor)||!validRecognitionId(id)) return studioResponse({error:"Access denied."},403);
    const raw=await parseMutation(request);
    if (!raw) return studioResponse({error:"Invalid request or origin."},400);
    const input=validateRecognitionMutation(raw);
    if (!input) return studioResponse({error:"Invalid recognition details."},422);
    return studioResponse(await changeRecognition(slug,id,principal.actor,input));
  } catch(error) {return studioError(error);}
}

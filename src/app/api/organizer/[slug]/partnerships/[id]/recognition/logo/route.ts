import { readStudioCampaign } from "@/server/campaigns/public-resolution";
import { validRecognitionId, logoRevision, sponsorLogoLimit } from "@/domain/organizer/sponsor-recognition";
import { recognitionOperationsEnabled } from "@/server/organizer/sponsor-recognition";
import { changeRecognitionLogo, readPrivateRecognitionLogo, readRecognition } from "@/server/organizer/sponsor-recognition";
import { MediaInputError, normalizePrivateImage } from "@/server/organizer/media-image";
import { sponsorLogoResponse } from "@/server/organizer/sponsor-logo-response";
import { authorizeStudio, requireSameOrigin, studioError, studioResponse } from "@/server/organizer/studio-http";
export const runtime="nodejs";
type Context={params:Promise<{slug:string;id:string}>};
async function scope({params}:Context) {
  const {slug,id}=await params;
  if (!recognitionOperationsEnabled(slug)) return {error:studioResponse({error:"Recognition unavailable."},404)};
  const {principal,error}=await authorizeStudio(slug);
  if (!principal) return {error};
  if (principal.role!=="owner"||!await readStudioCampaign(slug, principal.actor)||!validRecognitionId(id)) return {error:studioResponse({error:"Access denied."},403)};
  return {slug,id,actor:principal.actor};
}
export async function GET(request:Request,context:Context) {
  try {
    const s=await scope(context); if (!s.actor) return s.error;
    const key=new URL(request.url).searchParams.get("asset")??"";
    return sponsorLogoResponse(validRecognitionId(key)?await readPrivateRecognitionLogo(s.slug,s.id,s.actor,key):null);
  } catch(error) {return studioError(error);}
}
async function mutate(request:Request,context:Context,remove:boolean) {
  try {
    const s=await scope(context); if (!s.actor) return s.error;
    if (!requireSameOrigin(request)) return studioResponse({error:"Invalid origin."},400);
    const revision=logoRevision(request.headers.get("x-recognition-revision"));
    if (revision===null) return studioResponse({error:"Invalid recognition revision."},422);
    const state=await readRecognition(s.slug,s.id,s.actor);
    if (!state.eligible||!state.draft||state.revision!==revision) return studioResponse({error:"Save a current recognition draft first."},409);
    if (remove) return studioResponse(await changeRecognitionLogo(s.slug,s.id,s.actor,revision,null));
    const normalized=await normalizePrivateImage(request,"logo");
    if (normalized.bytes.byteLength>sponsorLogoLimit) return studioResponse({error:"Normalized logo exceeds 1 MiB."},413);
    return studioResponse(await changeRecognitionLogo(s.slug,s.id,s.actor,revision,normalized.bytes));
  } catch(error) {
    if (error instanceof MediaInputError) return studioResponse({error:error.message},error.status);
    return studioError(error);
  }
}
export async function POST(request:Request,context:Context) {return mutate(request,context,false);}
export async function DELETE(request:Request,context:Context) {return mutate(request,context,true);}

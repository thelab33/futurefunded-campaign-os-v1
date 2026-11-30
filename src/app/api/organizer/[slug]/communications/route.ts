import { Resend } from "resend";
import { authorizeStudio,parseMutation,studioResponse,studioError } from "@/server/organizer/studio-http";
import { hostedInvitationsEnabled,acceptanceRecipient } from "@/server/organizer/hosted-public-policy";
import { hostedOrganizerPreviewConfig } from "@/server/organizer/hosted-preview-config";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function POST(request:Request,{params}:{params:Promise<{slug:string}>}){try{
 const {slug}=await params;if(!hostedInvitationsEnabled(slug))return studioResponse({error:"Unavailable."},403);
 const {principal,error}=await authorizeStudio(slug);if(!principal)return error;if(principal.role!=="owner")return studioResponse({error:"Owner access required."},403);
 const input=await parseMutation(request);
 if(!input||Object.keys(input).length!==1||typeof input.requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.requestId))return studioResponse({error:"Invalid test identifier."},400);
 const r=await new Resend(process.env.RESEND_API_KEY!).emails.send({from:process.env.FF_M3_FROM_EMAIL!,to:[acceptanceRecipient],subject:"[FutureFunded staging test] Communication check",text:"Authorized FF09D staging communication check. No payment was made.\nOrganizer Studio: "+hostedOrganizerPreviewConfig()!.origin+"/organizer/"+slug},{idempotencyKey:"ff09d-communication/"+input.requestId,signal:AbortSignal.timeout(10000)});
 if(r.error||!r.data?.id)return studioResponse({status:"uncertain",retryAutomatically:false},409);
 return studioResponse({status:"provider_accepted",deliveryConfirmed:false},202);
}catch(error){return studioError(error);}}

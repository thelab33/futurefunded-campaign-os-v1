import { authorizeStudio,parseMutation,studioResponse,studioError } from "@/server/organizer/studio-http";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { deliverHostedInvitation } from "@/server/organizer/hosted-invitation-delivery";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function POST(request:Request,{params}:{params:Promise<{slug:string;id:string}>}){try{
 const {slug,id}=await params;const {principal,error}=await authorizeStudio(slug);if(!principal)return error;
 if(principal.role!=="owner")return studioResponse({error:"Owner access required."},403);
 const input=await parseMutation(request);if(!input||Object.keys(input).length)return studioResponse({error:"Invalid request."},400);
 const result=await deliverHostedInvitation(getOrganizerDispatchDatabase(),slug,id,principal.actor);return studioResponse(result,result.outcome==="provider_accepted"?202:409);
}catch(error){return studioError(error);}}

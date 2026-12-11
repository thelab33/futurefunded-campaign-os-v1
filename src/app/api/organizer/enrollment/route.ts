import { readVerifiedOrganizerIdentity } from "@/server/organizer/studio-session";
import { parseMutation,studioResponse } from "@/server/organizer/studio-http";
import { acceptEnrollment } from "@/server/platform/enrollment";
export const runtime="nodejs";
export async function POST(request:Request){try{const identity=await readVerifiedOrganizerIdentity();if(!identity)return studioResponse({error:"Sign in with the invited email"},403);const input=await parseMutation(request);if(!input||typeof input.id!=="string"||! /^[0-9a-f-]{36}$/.test(input.id))return studioResponse({error:"Invalid request"},400);return studioResponse(await acceptEnrollment(input.id,identity.email));}catch{return studioResponse({error:"Invitation unavailable or already accepted. Check your organizer workspace."},409);}}

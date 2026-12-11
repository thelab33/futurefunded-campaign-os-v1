import { currentOperator } from "@/server/platform/operator-auth";
import { operatorEmail,operatorOrigin } from "@/server/platform/operator-config";
import { organizerSubject } from "@/lib/organizer-identity";
import { parseNewOrganizationCampaign } from "@/domain/organizer/provisioning";
import { parseMutation,studioResponse } from "@/server/organizer/studio-http";
import { issueEnrollment,listEnrollments,revokeEnrollment } from "@/server/platform/enrollment";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(){try{if(!await currentOperator())return studioResponse({error:"Access denied"},403);return studioResponse({enrollments:await listEnrollments()});}catch{return studioResponse({error:"Enrollment unavailable"},503);}}
export async function POST(request:Request){try{const op=await currentOperator();if(!op)return studioResponse({error:"Access denied"},403);const input=await parseMutation(request,operatorOrigin);if(!input)return studioResponse({error:"Invalid request"},400);if(input.action==='revoke'){if(typeof input.id!=="string"||! /^[0-9a-f-]{36}$/.test(input.id))return studioResponse({error:"Invalid request"},400);await revokeEnrollment(input.id);return studioResponse({status:"revoked"});}const email=operatorEmail(input.ownerEmail);const {ownerEmail,...fields}=input;const campaign=parseNewOrganizationCampaign(fields);if(!email||!campaign)return studioResponse({error:"Invalid details"},422);return studioResponse(await issueEnrollment(campaign,email,organizerSubject(op.email)),202);}catch{return studioResponse({error:"Enrollment not confirmed. Review existing records before retrying."},503);}}

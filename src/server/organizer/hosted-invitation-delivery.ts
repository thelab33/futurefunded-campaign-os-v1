import "server-only";
import { Resend } from "resend";
import { hostedInvitationsEnabled, acceptanceRecipient } from "./hosted-public-policy";
import { hostedOrganizerPreviewConfig } from "./hosted-preview-config";
import { readCampaignAuthority, type OrganizerIdentity } from "./campaign-authority";
import { OrganizerAccessError } from "./dispatch-store";
import { sendClaimedInvitationDelivery } from "./invitation-delivery-process";
import type { SqlTransactionRunner } from "@/server/database/sql-client";
export async function deliverHostedInvitation(db:SqlTransactionRunner,slug:string,id:string,actor:OrganizerIdentity){
 if(!hostedInvitationsEnabled(slug)||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw new OrganizerAccessError("forbidden");
 const claim=await db.transaction(async tx=>{
  if(await readCampaignAuthority(tx,slug,actor)!=="owner")throw new OrganizerAccessError("forbidden");
  const {rows}=await tx.query<{invitation_id:string;attempt_count:number;leased_until:string}>(`UPDATE ff_organizer_dispatch.ff_invitation_delivery_outbox o
   SET status='sending',attempt_count=attempt_count+1,leased_until=now()+interval '2 minutes',updated_at=now()
   FROM ff_organizer_dispatch.ff_organizer_invitations i WHERE o.invitation_id=i.id AND i.id=$1 AND i.campaign_slug=$2 AND i.recipient_email=$3 AND i.invited_by=$4
   AND i.status='pending' AND i.expires_at>now() AND o.status='queued' AND o.attempt_count=0 AND o.next_attempt_at<=now()
   RETURNING o.invitation_id,o.attempt_count,o.leased_until`,[id,slug,acceptanceRecipient,actor.subject]);
  if(!rows[0])throw new OrganizerAccessError("conflict");
  return {invitationId:rows[0].invitation_id,attemptCount:rows[0].attempt_count,leasedUntil:rows[0].leased_until};
 });
 return sendClaimedInvitationDelivery(db,claim,{async send(message){
  if(!hostedInvitationsEnabled(slug)||message.to!==acceptanceRecipient||!message.text.includes(hostedOrganizerPreviewConfig()!.origin+"/organizer/invitations/accept#token="))throw new Error("Unavailable");
  const r=await new Resend(process.env.RESEND_API_KEY!).emails.send({from:process.env.FF_M3_FROM_EMAIL!,to:[message.to],subject:"[FutureFunded staging test] Organizer invitation",text:message.text},{idempotencyKey:message.idempotencyKey,signal:AbortSignal.timeout(10000)});
  if(r.error||!r.data?.id)throw new Error("Uncertain provider outcome");return {id:r.data.id};
 }},slug);
}

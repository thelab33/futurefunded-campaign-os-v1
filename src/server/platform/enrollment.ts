import "server-only";
import { randomUUID } from "node:crypto";
import { Resend } from "resend";
import { getProvisioningDatabase } from "@/server/organizer/provisioning-database";
import { provisionPrivateCampaign } from "@/server/organizer/provisioning";
import { parseNewOrganizationCampaign, type NewOrganizationCampaign } from "@/domain/organizer/provisioning";
import { productionOrganizerMail } from "@/server/organizer/production-mail-config";
const table = "ff_organizer_dispatch.ff_customer_enrollment";
export function enrollmentEnabled() { try { const u=new URL(process.env.FF_CAMPAIGN_PROVISIONING_DATABASE_URL??""); return process.env.VERCEL_ENV === "production" && process.env.FF_CUSTOMER_ENROLLMENT_ENABLED === "1" && u.hostname===process.env.FF_PRODUCTION_ORGANIZER_DB_HOST && u.pathname===`/${process.env.FF_PRODUCTION_ORGANIZER_DB_NAME}`; } catch { return false; } }
export async function pendingEnrollment(email:string) {
  if (!enrollmentEnabled()) return false;
  const r=await getProvisioningDatabase().executor.query<{allowed:boolean}>(`SELECT EXISTS (SELECT 1 FROM ${table} WHERE owner_email=$1 AND status IN ('pending','invited') AND expires_at>now()) AS allowed`,[email]);
  return r.rows[0]?.allowed===true;
}
type Row={id:string; owner_email:string; campaign_slug:string; organization_slug:string; payload:NewOrganizationCampaign; status:string; expires_at:Date; operator_subject:string};
export async function issueEnrollment(campaign:NewOrganizationCampaign,email:string,operator:string) {
  if (!enrollmentEnabled()) throw new Error("Enrollment unavailable");
  const mail=productionOrganizerMail(); if(!mail) throw new Error("Mail unavailable");
  const db=getProvisioningDatabase();
  const row=await db.transaction(async tx=>{
    await tx.query("SELECT pg_advisory_xact_lock(72403, hashtext($1))",[campaign.campaignSlug]);
    const prior=await tx.query<Row>(`SELECT * FROM ${table} WHERE campaign_slug=$1 OR organization_slug=$2 FOR UPDATE`,[campaign.campaignSlug,campaign.organizationSlug]);
    if(prior.rows.length){const r=prior.rows[0]; if(prior.rows.length!==1||r.owner_email!==email||r.operator_subject!==operator||r.status==='active'||r.status==='revoked'||new Date(r.expires_at).getTime()<=Date.now()||JSON.stringify(parseNewOrganizationCampaign(r.payload))!==JSON.stringify(parseNewOrganizationCampaign(campaign)))throw new Error("Enrollment conflict"); return r;}
    const existing=await tx.query<{present:boolean}>(`SELECT EXISTS(SELECT 1 FROM ff_organizer_dispatch.ff_organization_campaigns WHERE campaign_slug=$1) OR EXISTS(SELECT 1 FROM ff_organizer_dispatch.ff_organizations WHERE slug=$2) AS present`,[campaign.campaignSlug,campaign.organizationSlug]);
    if(existing.rows[0]?.present)throw new Error("Existing organization or campaign");
    const r=await tx.query<Row>(`INSERT INTO ${table}(id,owner_email,campaign_slug,organization_slug,payload,operator_subject) VALUES($1,$2,$3,$4,$5::jsonb,$6) RETURNING *`,[randomUUID(),email,campaign.campaignSlug,campaign.organizationSlug,JSON.stringify(campaign),operator]); return r.rows[0];
  });
  if(row.status==='invited')return {status:'invited',campaignSlug:row.campaign_slug};
  const sent=await new Resend(mail.apiKey).emails.send({from:mail.from,to:[email],subject:"Your FutureFunded owner invitation",text:"You have been invited to manage a private FutureFunded campaign. Verify your invited email and accept at https://getfuturefunded.com/organizer/enrollment . This invitation expires in 24 hours. No payments or public publication are enabled by acceptance."},{idempotencyKey:`ff-customer-enrollment-${row.id}`,signal:AbortSignal.timeout(10000)});
  if(sent.error||!sent.data?.id)return {status:'pending',campaignSlug:row.campaign_slug};
  await db.executor.query(`UPDATE ${table} SET status='invited', provider_id=$2 WHERE id=$1 AND status='pending'`,[row.id,sent.data.id]);
  return {status:'invited',campaignSlug:row.campaign_slug};
}
export async function listEnrollments(email?:string){
  if(!enrollmentEnabled())return [];
  const r=await getProvisioningDatabase().executor.query<{id:string;campaign_slug:string;organization_slug:string;status:string;expires_at:Date}>(`SELECT id,campaign_slug,organization_slug,CASE WHEN status IN ('pending','invited') AND expires_at<=now() THEN 'expired' ELSE status END AS status,expires_at FROM ${table} ${email?'WHERE owner_email=$1 AND status IN (\'pending\',\'invited\') AND expires_at>now()':''} ORDER BY expires_at DESC LIMIT 100`,email?[email]:[]);return r.rows;
}
export async function revokeEnrollment(id:string){
  if(!enrollmentEnabled())throw new Error("Unavailable");
  await getProvisioningDatabase().executor.query(`UPDATE ${table} SET status='revoked' WHERE id=$1 AND status IN ('pending','invited')`,[id]);
}
export async function acceptEnrollment(id:string,email:string){
  if(!enrollmentEnabled())throw new Error("Enrollment unavailable");
  return getProvisioningDatabase().transaction(async tx=>{
    const hint=await tx.query<Row>(`SELECT * FROM ${table} WHERE id=$1 AND owner_email=$2`,[id,email]);
    if(hint.rows.length!==1)throw new Error("Invitation unavailable");
    await tx.query("SELECT pg_advisory_xact_lock(72403, hashtext($1))",[hint.rows[0].campaign_slug]);
    const r=await tx.query<Row>(`SELECT * FROM ${table} WHERE id=$1 AND owner_email=$2 FOR UPDATE`,[id,email]);const row=r.rows[0];
    if(!row||!['pending','invited'].includes(row.status)||new Date(row.expires_at).getTime()<=Date.now())throw new Error("Invitation unavailable");
    const existing=await tx.query<{present:boolean}>(`SELECT EXISTS(SELECT 1 FROM ff_organizer_dispatch.ff_organization_campaigns WHERE campaign_slug=$1) OR EXISTS(SELECT 1 FROM ff_organizer_dispatch.ff_organizations WHERE slug=$2) AS present`,[row.campaign_slug,row.organization_slug]);
    if(existing.rows[0]?.present)throw new Error("Existing organization or campaign");
    const result=await provisionPrivateCampaign({executor:tx,transaction:work=>work(tx)},row.payload,email,row.operator_subject);
    await tx.query(`UPDATE ${table} SET status='active',accepted_at=now() WHERE id=$1`,[id]);return result;
  });
}

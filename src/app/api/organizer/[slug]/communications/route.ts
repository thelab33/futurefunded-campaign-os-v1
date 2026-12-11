import { Resend } from "resend";
import { createHash } from "node:crypto";
import { authorizeStudio, parseMutation, studioResponse, studioError } from "@/server/organizer/studio-http";
import { productionOrganizerMail } from "@/server/organizer/production-mail-config";
import { productionCampaignOperationEnabled } from "@/server/organizer/production-publication-policy";
import { productionSponsorshipEnabled, productionRecognitionEnabled } from "@/server/organizer/production-sponsorship-policy";
import { newsletterSettings } from "@/server/newsletter-config";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{slug:string}> };
function available(slug:string) {
  return productionCampaignOperationEnabled(slug,"updates") && Boolean(productionOrganizerMail());
}
export async function GET(_request:Request,{params}:Context) {
  try {
    const {slug}=await params;
    const {principal,error}=await authorizeStudio(slug);
    if (!principal) return error!;
    if (principal.role!=="owner") return studioResponse({error:"Owner access required."},403);
    const newsletter=newsletterSettings();
    return studioResponse({previewAvailable:available(slug), newsletterConfigured:Boolean(newsletter && Object.hasOwn(newsletter.campaigns,slug)), updatesEnabled:productionCampaignOperationEnabled(slug,"updates"), publicationEnabled:productionCampaignOperationEnabled(slug,"publication"), sponsorshipEnabled:productionSponsorshipEnabled(slug), recognitionEnabled:productionRecognitionEnabled(slug), bulkDeliveryEnabled:false});
  } catch(error) {return studioError(error);}
}
export async function POST(request:Request,{params}:Context) {
  try {
    const {slug}=await params;
    const {principal,error}=await authorizeStudio(slug);
    if (!principal) return error!;
    if (principal.role!=="owner") return studioResponse({error:"Owner access required."},403);
    const input=await parseMutation(request);
    if (!input || Object.keys(input).sort().join(",")!=="body,confirm,requestId,subject" || input.confirm!==true || typeof input.requestId!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.requestId) || typeof input.subject!=="string" || typeof input.body!=="string") return studioResponse({error:"Invalid preview request."},400);
    const subject=input.subject.trim(), body=input.body.trim();
    if (!subject || subject.length>120 || /[\r\n\u0000-\u001f\u007f]/.test(subject) || !body || body.length>3000) return studioResponse({error:"Check preview subject and message length."},422);
    const mail=productionOrganizerMail();
    if (!available(slug)||!mail) return studioResponse({error:"Approved organizer mail is unavailable."},503);
    // Recipient is exclusively the verified owner session; no client recipient or subscriber list.
    const recipient=principal.email;
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(recipient)) return studioResponse({error:"Verified owner email unavailable."},403);
    const id=createHash("sha256").update(JSON.stringify([slug,principal.actor.subject,input.requestId])).digest("hex");
    const r=await new Resend(mail.apiKey).emails.send({from:mail.from,to:[recipient],subject:"[Private preview] "+subject,text:body+"\n\nPrivate FutureFunded organizer preview. No subscribers were contacted.\nhttps://getfuturefunded.com/c/"+encodeURIComponent(slug)},{idempotencyKey:"ff-owner-preview/"+id,signal:AbortSignal.timeout(10000)});
    if (r.error || !r.data?.id) return studioResponse({status:"uncertain",retryAutomatically:false},409);
    return studioResponse({status:"provider_accepted",deliveryConfirmed:false},202);
  } catch(error) {return studioError(error);}
}

import "server-only";
import {qualificationSettings} from "./config";
import {productionOrganizerRuntimeConfig} from "@/server/organizer/production-config";
import {requireOrganizerPrincipal} from "@/server/organizer/studio-session";
import {resolvePublicCampaign} from "@/server/campaigns/public-resolution";
import {giftPool,mappedSettings,inTransaction,reserveGift,bindSession,giftStatus,receiptRecord,eventSettings,processGiftEvent,supportedEvents,type GiftRow} from "@/server/connect-payments-sandbox/store";
import {stripeRequest,verifyAccount,checkoutURL,assertSession,paymentProjection,type StripeSession} from "@/server/connect-payments-sandbox/stripe";
import {GiftError,boundedBody,sameOrigin,uuid,signedEvent,hash} from "@/server/connect-payments-sandbox/protocol";
import {receiptEligible,verifiedReceiptURL} from "@/server/donations/receipt-policy";
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}});
function fail(){return json({ok:false,error:"Qualification unavailable or access denied. No live payment is enabled."},503);}
async function scope(request:Request,slug:string,mutation:boolean){
 const q=qualificationSettings();if(!q||!productionOrganizerRuntimeConfig()||!q.campaigns[slug])throw new Error("Unconfigured");
 sameOrigin(request,q.origin,mutation);
 const identity=await requireOrganizerPrincipal(slug);if(!identity||identity.role!=="owner")throw new Error("Owner required");
 const s=await mappedSettings(q.campaigns[slug]);if(!s||s.platform!==q.platform)throw new Error("Unmapped");
 return {q,s};
}
async function rowFor(s:NonNullable<Awaited<ReturnType<typeof mappedSettings>>>,attempt:unknown){
 if(!uuid(attempt))throw new Error("Invalid attempt");
 const r=await giftPool(s).query<GiftRow>("SELECT * FROM ff_donations_connect_test.attempts WHERE id=$1 AND campaign_slug=$2 AND tenant_id=$3 AND stripe_account=$4 AND platform_account=$5 AND reservation_id=$6 AND origin=$7",[attempt,Object.keys(s.tenants)[0],s.organization,s.account,s.platform,s.reservation,s.origin]);
 if(r.rows.length!==1)throw new Error("Attempt unavailable");return r.rows[0];
}
// Same owner, production origin, connected account and test-only policy as the existing workspace.
export async function ownerCampaignTestReady(request:Request,slug:string):Promise<boolean>{
 let stage = "qualification";
 try {
   stage = "qualification-config";
   if (!qualificationSettings()) throw new Error();

   stage = "organizer-config";
   if (!productionOrganizerRuntimeConfig()) throw new Error();

   stage = "authorization-and-mapping";
   const {s} = await scope(request,slug,false);

   stage = "stripe-account-verification";
   await verifyAccount(s);

   console.info("[FF_CHECKOUT] READY");
   return true;
 } catch {
   console.warn("[FF_CHECKOUT] BLOCKED:", stage);
   return false;
 }
}
export async function getQualification(request:Request,slug:string){
 try{
  const {s}=await scope(request,slug,false),u=new URL(request.url),attempt=u.searchParams.get("attempt");
  await verifyAccount(s);
  if(attempt){
   const row=await rowFor(s,attempt),gift=await giftStatus(s,row.campaign_slug,row.id);
   const events=await giftPool(s).query<{event_type:string}>("SELECT event_type FROM ff_donations_connect_test.events WHERE stripe_account=$1 AND attempt_id=$2 ORDER BY event_id",[s.account,row.id]);
   return json({ok:true,mode:"test",gift,events:events.rows.map(r=>r.event_type),liveFunds:false});
  }
  const rows=await giftPool(s).query<{state:string;gross_cents:number;refunded_cents:number;disputed_cents:number;verified_at:Date|null}>("SELECT state,gross_cents,refunded_cents,disputed_cents,verified_at FROM ff_donations_connect_test.attempts WHERE campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3 AND platform_account=$4 AND reservation_id=$5 AND origin=$6 ORDER BY created_at DESC LIMIT 501",[Object.keys(s.tenants)[0],s.organization,s.account,s.platform,s.reservation,s.origin]);
  if(rows.rows.length>500)throw new Error("Report truncated");
  let gross=0,refunded=0,disputed=0,verified=0;
  for(const r of rows.rows){if(!r.verified_at)continue;for(const n of [r.gross_cents,r.refunded_cents,r.disputed_cents])if(!Number.isSafeInteger(n)||n<0)throw new Error("Invalid ledger");if(r.refunded_cents+r.disputed_cents>r.gross_cents)throw new Error("Invalid projection");gross+=r.gross_cents;refunded+=r.refunded_cents;disputed+=r.disputed_cents;verified++;}
  return json({ok:true,mode:"test",ready:true,campaignSlug:slug,testFixture:Object.keys(s.tenants)[0],account:s.account,organization:s.organization,report:{verifiedAttempts:verified,grossCents:gross,refundedCents:refunded,disputedCents:disputed,netCents:gross-refunded-disputed},liveFunds:false,payoutVerified:false});
 }catch{return fail();}
}
export async function postQualification(request:Request,slug:string){
 try{
  const {q,s}=await scope(request,slug,true);
  if(request.headers.get("content-type")?.split(";")[0]!=="application/json")return fail();
  const input:unknown=JSON.parse((await boundedBody(request,2048)).toString("utf8"));
  if(!input||typeof input!=="object"||Array.isArray(input))return fail();
  const b=input as Record<string,unknown>;
  if(b.action==="checkout"||b.action==="campaign-checkout"){
   if(Object.keys(b).some(k=>!["action","requestToken","amountCents"].includes(k))||!uuid(b.requestToken)||!Number.isSafeInteger(b.amountCents)||Number(b.amountCents)<100||Number(b.amountCents)>(b.action==="campaign-checkout"?1000000:1000))return fail();
   const source=await resolvePublicCampaign(slug);if(source.state!=="published")return fail();
   await verifyAccount(s);
   const campaign={...source.campaign,slug:q.campaigns[slug]};
   const gift={campaignSlug:campaign.slug,amountCents:Number(b.amountCents),purposeId:"shared-season-fund",frequency:"one_time" as const,donorName:"",donorEmail:"",anonymous:true,sourceRef:"",sourceChannel:"direct",requestToken:b.requestToken};
   const row=await reserveGift(s,campaign,gift);
   if(row.state!=="pending"||row.expires_at.getTime()<=Date.now()||(!row.stripe_session_id&&Date.now()-row.created_at.getTime()>15*60000))return json({ok:true,mode:"test",attemptId:row.id,returnOnly:true});
   let url=row.checkout_url;
   if(!row.stripe_session_id){
    const form=new URLSearchParams(row.stripe_form);
    for(const state of ["success","cancel"]){const target=new URL(`/organizer/${slug}/qualification`,q.origin);target.searchParams.set("attempt",row.id);target.searchParams.set("state",state);form.set(state==="success"?"success_url":"cancel_url",target.toString());}
    const encoded=form.toString();
    await giftPool(s).query("UPDATE ff_donations_connect_test.attempts SET stripe_form=$2 WHERE id=$1 AND stripe_session_id IS NULL",[row.id,encoded]);
    const session=await stripeRequest<StripeSession>(s,"/v1/checkout/sessions",encoded,"ff-connect-test:"+s.account+":"+row.id);await bindSession(s,row,session);url=session.url;
   }
   if(!checkoutURL(url))throw new Error("Invalid checkout");return json({ok:true,mode:"test",attemptId:row.id,url});
  }
  if(!["refund","receipt","email"].includes(String(b.action)))return fail();
  if(Object.keys(b).some(k=>!["action","attempt","amountCents","requestToken"].includes(k)))return fail();
  const row=await rowFor(s,b.attempt);await verifyAccount(s);
  if(b.action==="refund"){
   if(!uuid(b.requestToken)||!Number.isSafeInteger(b.amountCents)||Number(b.amountCents)<1||Number(b.amountCents)>row.amount_cents||!row.verified_at||!row.charge_id||!row.stripe_session_id)return fail();
   const fingerprint=hash(JSON.stringify([row.id,b.requestToken,b.amountCents]));
   const intentKey="qrefund:"+s.account+":"+row.id+":"+String(b.requestToken);
   await inTransaction(giftPool(s),async db=>{
    await db.query("INSERT INTO ff_donations_connect_test.rate_limits(key,starts_at,hits) VALUES($1,now(),$2) ON CONFLICT DO NOTHING",[intentKey,b.amountCents]);
    const intent=await db.query<{hits:number}>("SELECT hits FROM ff_donations_connect_test.rate_limits WHERE key=$1",[intentKey]);
    if(intent.rows[0]?.hits!==b.amountCents)throw new Error("Refund request changed");
   });
   return await inTransaction(giftPool(s),async db=>{
    await db.query("SELECT id FROM ff_donations_connect_test.attempts WHERE id=$1 FOR UPDATE",[row.id]);
    const session=await stripeRequest<StripeSession>(s,"/v1/checkout/sessions/"+row.stripe_session_id+"?expand%5B%5D=payment_intent.latest_charge");assertSession(session,row,row.stripe_session_id!);const projection=await paymentProjection(s,session,row);
    if(projection.charge!==row.charge_id||projection.gross!==row.amount_cents||projection.disputed>0)throw new Error("Not refundable");
    const list=await stripeRequest<{object:string;has_more:boolean;data:{id:string;amount:number;charge:string;metadata:Record<string,string>;status:string}[]}>(s,"/v1/refunds?charge="+row.charge_id+"&limit=100");
    if(list.object!=="list"||list.has_more||!Array.isArray(list.data))throw new Error("Incomplete refund history");
    const prior=list.data.find(r=>r.metadata?.ff_request===b.requestToken);
    if(prior){if(prior.metadata.ff_fingerprint!==fingerprint||prior.charge!==row.charge_id||prior.amount!==b.amountCents)throw new Error("Refund conflict");return json({ok:true,mode:"test",refundId:prior.id,status:prior.status,awaitWebhook:true});}
    const age=await db.query<{recent:boolean}>("SELECT starts_at>now()-interval '23 hours' AS recent FROM ff_donations_connect_test.rate_limits WHERE key=$1",[intentKey]);
    if(age.rows[0]?.recent!==true||Number(b.amountCents)>projection.gross-projection.refunded)throw new Error("Refund unavailable; inspect Stripe");
    const form=new URLSearchParams({charge:row.charge_id!,amount:String(b.amountCents),reason:"requested_by_customer","metadata[ff_request]":String(b.requestToken),"metadata[ff_fingerprint]":fingerprint,"metadata[ff_attempt]":row.id});
    const refund=await stripeRequest<{id:string;object:string;amount:number;charge:string;status:string}>(s,"/v1/refunds",form.toString(),"ff-qrefund:"+s.account+":"+row.id+":"+String(b.requestToken));
    if(refund.object!=="refund"||!/^re_[A-Za-z0-9]+$/.test(refund.id)||refund.charge!==row.charge_id||refund.amount!==b.amountCents)throw new Error("Refund mismatch");
    return json({ok:true,mode:"test",refundId:refund.id,status:refund.status,awaitWebhook:true});
   });
  }
  const record=await receiptRecord(s,row.campaign_slug,row.id);if(!receiptEligible(record))return fail();
  const url=verifiedReceiptURL(record,await stripeRequest<unknown>(s,"/v1/charges/"+encodeURIComponent(record.charge_id)),false);if(!url)return fail();
  if(b.action==="receipt")return json({ok:true,mode:"test",receiptURL:url,emailDelivered:false});
  if(!/^re_[A-Za-z0-9_-]+$/.test(q.mailKey)||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(q.mailFrom))return fail();
  const sendKey="qreceipt:"+row.id;
  await giftPool(s).query("INSERT INTO ff_donations_connect_test.rate_limits(key,starts_at,hits) VALUES($1,now(),1) ON CONFLICT DO NOTHING",[sendKey]);
  const age=await giftPool(s).query<{recent:boolean}>("SELECT starts_at>now()-interval '23 hours' AS recent FROM ff_donations_connect_test.rate_limits WHERE key=$1",[sendKey]);if(age.rows[0]?.recent!==true)return fail();
  const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+q.mailKey,"Content-Type":"application/json","Idempotency-Key":"ff-qreceipt-"+row.id},body:JSON.stringify({from:q.mailFrom,to:[q.recipient],subject:"FutureFunded TEST payment receipt — no real funds",text:`TEST ONLY. No real funds moved. This is not a donation or tax receipt.\nCampaign: ${slug}\nTest amount: $${(row.amount_cents/100).toFixed(2)}\nStripe test receipt: ${url}\nReference: ${row.id}`}),signal:AbortSignal.timeout(10000),redirect:"error",cache:"no-store"});
  if(!response.ok)throw new Error("Mail not accepted");const sent=await response.json();if(typeof sent.id!=="string")throw new Error("Invalid email response");
  return json({ok:true,mode:"test",emailAccepted:true,emailDelivered:false,providerMessageId:sent.id});
 }catch(error){if(error instanceof GiftError)return json({ok:false,error:error.message},error.status);return fail();}
}
export async function qualificationWebhook(request:Request){
 try{const q=qualificationSettings();if(!q)return fail();const event=signedEvent(await boundedBody(request,262144),request.headers.get("stripe-signature"),q.webhookSecret);if(!supportedEvents.has(event.type))return json({received:true,outcome:"ignored"});const s=await eventSettings(q,event);if(!s)return json({received:true,outcome:"ignored"});return json({received:true,outcome:await processGiftEvent(s,event)});}catch{return json({received:false},400);}
}

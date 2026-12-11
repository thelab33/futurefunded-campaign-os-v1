import { hostedSandboxCheckoutAllowed, publicTestFixture, publicTestLedgerSlug, publicTestReturnSlug } from "@/server/donations/runtime-policy";
import { resolvePublicCampaign } from "@/server/campaigns/public-resolution";
import { recoverTestCheckout } from "./recovery";
import { cookies } from "next/headers";
import { fixtureCampaign, fixtureOrigin, fixtureSlug, giftReturnPath, type PaymentCampaign } from "./test-fixture";
import { baseSettings, type PaymentSettings } from "@/server/connect-payments-sandbox/config";
import { boundedBody,errorResponse,GiftError,json,proof,sameOrigin,validateGift,uuid,ownsCookie,signedEvent } from "@/server/connect-payments-sandbox/protocol";
import { bindSession,reserveGift,testCheckoutContext,mappedSettings,giftStatus,ownedAttemptSettings,eventSettings,supportedEvents,processGiftEvent } from "@/server/connect-payments-sandbox/store";
import { checkoutURL,stripeRequest,verifyAccount,type StripeSession } from "@/server/connect-payments-sandbox/stripe";
async function publishedPaymentCampaign(origin:string,slug:unknown):Promise<PaymentCampaign|null>{
  if(typeof slug!=="string"||!/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug))return null;
  if(origin===fixtureOrigin)return fixtureCampaign(slug);
  if(slug===fixtureSlug)return null;
  if(origin.startsWith("https://")&&!hostedSandboxCheckoutAllowed(slug)&&!publicTestFixture(slug))return null;
  const result=await resolvePublicCampaign(slug);
  if(result.state!=="published"||!result.campaign.capabilities.donations)return null;
  if(origin.startsWith("https://")&&!result.persisted)return null;
  // Static fallback remains only for the established flagship outside the combined acceptance mode.
  return result.persisted||slug==="connect-atx-elite"?result.campaign:null;
}
async function canResume(origin:string,slug:string,previous:PaymentSettings){
  try {
    if(!await publishedPaymentCampaign(origin,slug))return false;
    const current=await mappedSettings(publicTestLedgerSlug(slug));
    if(!current||current.origin!==origin||current.account!==previous.account||current.organization!==previous.organization||current.reservation!==previous.reservation||current.platform!==previous.platform)return false;
    await verifyAccount(current);
    return true;
  } catch { return false; }
}
export async function checkoutPOST(request:Request){
  try{
    const base=baseSettings();if(!base)throw new GiftError(503,'checkout_disabled','Test checkout is not configured. No real payments are available.');
    sameOrigin(request,base.origin);
    if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')throw new GiftError(415,'invalid_json','Use the campaign checkout form.');
    let raw;try{raw=JSON.parse((await boundedBody(request,4096)).toString('utf8'));}catch(error){if(error instanceof GiftError)throw error;throw new GiftError(400,'invalid_json','Invalid checkout request.');}
    const campaign=await publishedPaymentCampaign(base.origin,raw?.campaignSlug);
    if(!campaign||!campaign.capabilities.donations)throw new GiftError(404,'campaign_not_found','Campaign is unavailable.');
    const validated=validateGift(raw,campaign);
    const ledgerSlug=publicTestLedgerSlug(campaign.slug);
    const gift={...validated,campaignSlug:ledgerSlug};
    if(base.origin.startsWith("https://")&&(gift.donorName||gift.donorEmail||!gift.anonymous))throw new GiftError(400,"invalid_request","Use anonymous test gifts without donor details.");
    if(base.origin===fixtureOrigin&&(gift.donorName||gift.donorEmail||!gift.anonymous))throw new GiftError(400,"invalid_request","Use anonymous test gifts without donor details.");
    const s=await mappedSettings(ledgerSlug);if(!s)throw new GiftError(503,"account_not_connected","This organization has no approved sandbox payment account.");
    await verifyAccount(s);
    if(!(await testCheckoutContext(ledgerSlug)).ready)throw new GiftError(503,'checkout_not_configured','Test payment ledger readiness could not be verified.');
    const row=await reserveGift(s,{...campaign,slug:ledgerSlug},gift);
    const setOwnerCookie=async()=>{(await cookies()).set('ff_connect_test_gift',row.id+'.'+proof(s,row.id),{httpOnly:true,sameSite:'lax',secure:base.origin.startsWith("https://"),path:'/',maxAge:86400});};
    await setOwnerCookie();
    // Never recreate an old ambiguous request after Stripe's retry window.
    // Completed/expired attempts recover ownership and return to their existing record.
    const returnOnly=row.state!=='pending'||row.expires_at.getTime()<=Date.now()||(!row.stripe_session_id&&Date.now()-row.created_at.getTime()>15*60000);
    if(returnOnly){
      return json({ok:true,mode:'test',checkout:{attemptId:row.id,returnUrl:giftReturnPath(campaign.slug,row.id,"returned")}});
    }
    let url=row.checkout_url;
    if(!row.stripe_session_id){
      const session=await stripeRequest<StripeSession>(s,'/v1/checkout/sessions',row.stripe_form,'ff-connect-test:'+s.account+':'+row.id);
      await bindSession(s,row,session);url=session.url;
    }
    if(!checkoutURL(url))throw new Error('Invalid checkout destination');
    return json({ok:true,mode:'test',checkout:{url,attemptId:row.id}});
  }catch(error){return errorResponse(error);}
}

export async function statusGET(request:Request){
 try{
  const base=baseSettings();if(!base)throw new GiftError(503,'checkout_disabled','Connect sandbox is disabled.');
  sameOrigin(request,base.origin,false);
  const url=new URL(request.url),slug=url.searchParams.get('campaign')??'',id=url.searchParams.get('attempt')??'';
  const cookie=(await cookies()).get('ff_connect_test_gift')?.value;
  if(!uuid(id)||!ownsCookie(cookie,base,id))throw new GiftError(404,'confirmation_unavailable','Use the browser that started this checkout.');
  const s=await ownedAttemptSettings(base,publicTestLedgerSlug(slug),id);if(!s)throw new GiftError(404,'confirmation_unavailable','Confirmation is unavailable.');
  const stored=await giftStatus(s,publicTestLedgerSlug(slug),id);
  const gift=stored?{...stored,campaign:publicTestReturnSlug(stored.campaign)}:null;
  if(!gift)throw new GiftError(404,'confirmation_unavailable','Confirmation is unavailable.');
  const open=gift.resumeURL?await canResume(base.origin,slug,s):false;
  return json({ok:true,mode:'test',gift:open?gift:{...gift,resumeURL:null}});
 }catch(error){return errorResponse(error);}
}
export async function recoveryGET(request:Request){
 try{
  const base=baseSettings();if(!base)return json({ok:true,mode:'preview',available:false,gift:null});
  sameOrigin(request,base.origin,false);
  const slug=new URL(request.url).searchParams.get('campaign')??'',cookie=(await cookies()).get('ff_connect_test_gift')?.value,id=cookie?.split('.')[0]??'';
  if(!ownsCookie(cookie,base,id))return json({ok:true,mode:'test',available:true,gift:null});
  const s=await ownedAttemptSettings(base,publicTestLedgerSlug(slug),id);
  const stored=s?await giftStatus(s,publicTestLedgerSlug(slug),id):null;
  const gift=stored?{...stored,campaign:publicTestReturnSlug(stored.campaign)}:null;
  const open=gift?.resumeURL&&s?await canResume(base.origin,slug,s):false;
  return json({ok:true,mode:'test',available:true,gift:gift&&!open?{...gift,resumeURL:null}:gift});
 }catch(error){return errorResponse(error);}
}
export async function recoveryPOST(request:Request){
 try{
  const base=baseSettings();if(!base)throw new GiftError(503,'checkout_disabled','Connect sandbox is disabled.');
  sameOrigin(request,base.origin);
  if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')throw new GiftError(415,'invalid_json','Use the campaign checkout.');
  let raw;try{raw=JSON.parse((await boundedBody(request,1024)).toString('utf8'));}catch(error){if(error instanceof GiftError)throw error;throw new GiftError(400,'invalid_json','Invalid recovery request.');}
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==1||typeof raw.campaignSlug!=='string')throw new GiftError(400,'invalid_request','Invalid recovery request.');
  const cookie=(await cookies()).get('ff_connect_test_gift')?.value,id=cookie?.split('.')[0]??'';
  if(!ownsCookie(cookie,base,id))throw new GiftError(404,'confirmation_unavailable','Use the browser that started this checkout.');
  const s=await ownedAttemptSettings(base,publicTestLedgerSlug(raw.campaignSlug),id);if(!s)throw new GiftError(404,'confirmation_unavailable','Recovery is unavailable.');
  if(!await publishedPaymentCampaign(base.origin,raw.campaignSlug))throw new GiftError(409,'campaign_not_found','Giving is closed. Check your existing confirmation.');
  if(!await canResume(base.origin,raw.campaignSlug,s))throw new GiftError(409,'account_mapping_changed','Payment routing or account availability changed. Check your existing confirmation.');
  return json({ok:true,mode:'test',checkout:await recoverTestCheckout(s,publicTestLedgerSlug(raw.campaignSlug),id)});
 }catch(error){return errorResponse(error);}
}
export async function webhookPOST(request:Request){
 try{
  const base=baseSettings();if(!base)throw new GiftError(503,'checkout_disabled','Connect sandbox is disabled.');
  const raw=await boundedBody(request,262144),event=signedEvent(raw,request.headers.get('stripe-signature'),base.webhookSecret);
  if(!supportedEvents.has(event.type))return json({received:true,outcome:'ignored'});
  const s=await eventSettings(base,event);if(!s)return json({received:true,outcome:'ignored'});
  return json({received:true,outcome:await processGiftEvent(s,event)});
 }catch(error){return errorResponse(error);}
}

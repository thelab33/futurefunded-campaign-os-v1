import { cookies } from "next/headers";
import { donationRuntime } from "@/server/donations/runtime-policy";
import { baseSettings } from "@/server/connect-payments-sandbox/config";
import { ownedAttemptSettings, receiptRecord as connectReceipt } from "@/server/connect-payments-sandbox/store";
import { stripeRequest as connectStripe } from "@/server/connect-payments-sandbox/stripe";
import { boundedBody, GiftError, ownsCookie, sameOrigin, uuid } from "@/server/connect-payments-sandbox/protocol";
import { liveCheckoutSettings } from "@/server/donations/live/config";
import { ownsCookie as ownsLiveCookie, GiftError as LiveGiftError } from "@/server/donations/live/protocol";
import { receiptRecord as liveReceipt } from "@/server/donations/live/store";
import { stripeRequest as liveStripe, verifyAccount } from "@/server/donations/live/stripe";
import { receiptEligible, verifiedReceiptURL } from "@/server/donations/receipt-policy";
import { issueReceiptRecovery, readReceiptRecovery } from "@/server/donations/receipt-recovery";
export const runtime="nodejs";
export const maxDuration=60;
function reply(body:unknown,status=200){return Response.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer",...(status===429?{"Retry-After":"3600"}:{})}});}
function denied(status=404){return reply({ok:false,error:{message:status===429?"Too many receipt requests. Try again later.":status===403?"Open the receipt from your confirmation page.":status===503?"Receipt access is temporarily unavailable. Try again or contact the organizer.":"No verified receipt is available in this browser. Use the original checkout browser or contact the organizer."}},status);}
export async function POST(request:Request){
  try{
    const mode=donationRuntime(), live=mode==="live";
    const base=live?null:mode==="hosted-connect"||mode==="local-connect"?baseSettings():null;
    const direct=live?liveCheckoutSettings(false):null;
    const origin=direct?.origin??base?.origin;
    if(!origin)return denied(503);
    sameOrigin(request,origin);
    if(request.headers.get("content-type")?.split(";")[0].trim()!=="application/json")return denied(400);
    let input:unknown;try{input=JSON.parse((await boundedBody(request,1024)).toString("utf8"));}catch(error){if(error instanceof GiftError)throw error;return denied(400);}
    if(!input||typeof input!=="object"||Array.isArray(input))return denied(400);
    const fields=input as Record<string,unknown>;
    const context=direct??base;
    if(!context)return denied(503);
    const recovery=Object.hasOwn(fields,"recoveryCode");
    if(recovery?Object.keys(fields).length!==1:Object.keys(fields).length!==2)return denied(400);
    const recovered=recovery?readReceiptRecovery(context,live?"live":"test",fields.recoveryCode):null;
    if(recovery&&!recovered)return denied();
    const {campaign,attempt}=recovered??fields;
    if(typeof campaign!=="string"||! /^[a-z0-9][a-z0-9-]{1,79}$/.test(campaign)||!uuid(attempt))return denied(400);
    const jar=await cookies();
    if(direct){
      if(!recovery&&!ownsLiveCookie(jar.get("__Host-ff_live_gift")?.value,direct,attempt))return denied();
      const {liveAttemptSettings}=await import("@/server/donations/live/connected-runtime");
      const scoped=await liveAttemptSettings(direct,campaign,attempt);
      if(!scoped)return denied();
      const row=await liveReceipt(scoped,campaign,attempt);
      if(!receiptEligible(row))return denied();
      await verifyAccount(scoped);
      const url=verifiedReceiptURL(row,await liveStripe<unknown>(scoped,"/v1/charges/"+encodeURIComponent(row.charge_id)),true);
      return url?reply({ok:true,mode:"live",receiptURL:url,...(!recovery?{recoveryCode:issueReceiptRecovery(direct,"live",campaign,attempt)}:{})}):denied(503);
    }
    if(!base||(!recovery&&!ownsCookie(jar.get("ff_connect_test_gift")?.value,base,attempt)))return denied();
    const settings=await ownedAttemptSettings(base,campaign,attempt);
    if(!settings)return denied();
    const row=await connectReceipt(settings,campaign,attempt);
    if(!receiptEligible(row))return denied();
    const url=verifiedReceiptURL(row,await connectStripe<unknown>(settings,"/v1/charges/"+encodeURIComponent(row.charge_id)),false);
    return url?reply({ok:true,mode:"test",receiptURL:url,...(!recovery?{recoveryCode:issueReceiptRecovery(base,"test",campaign,attempt)}:{})}):denied(503);
  }catch(error){
    if(error instanceof GiftError||error instanceof LiveGiftError)return denied([400,403,404,413,429].includes(error.status)?error.status:503);
    return denied(503);
  }
}

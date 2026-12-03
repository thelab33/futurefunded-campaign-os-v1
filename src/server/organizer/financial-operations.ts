import "server-only";
import { createHash } from "node:crypto";
import { readFinancialReport, FinancialReportDenied } from "./financial-report";
import { baseSettings, type PaymentSettings } from "@/server/connect-payments-sandbox/config";
import { giftPool, inTransaction, type GiftRow } from "@/server/connect-payments-sandbox/store";
import { stripeRequest, assertSession, paymentProjection, type StripeSession } from "@/server/connect-payments-sandbox/stripe";
import { GiftError, hash, uuid } from "@/server/connect-payments-sandbox/protocol";
import { receiptEligible, verifiedReceiptURL } from "@/server/donations/receipt-policy";
import { issueReceiptRecovery } from "@/server/donations/receipt-recovery";
export type FinancialAction={action:"receipt"|"refund"|"reconcile"|"receipt-email";reference:string;amountCents?:number;requestToken?:string};
export function financialAction(value:unknown):FinancialAction {
 if(!value||typeof value!=="object"||Array.isArray(value))throw new GiftError(400,"invalid_request","Invalid financial action.");
 const b=value as Record<string,unknown>;
 if(!["receipt","refund","reconcile","receipt-email"].includes(String(b.action))||typeof b.reference!=="string"||!(/^[a-f0-9]{16}$/.test(b.reference)||uuid(b.reference)))throw new GiftError(400,"invalid_request","Select a transaction from the financial report.");
 const allowed=b.action==="refund"?["action","reference","amountCents","requestToken"]:b.action==="receipt-email"?["action","reference","requestToken"]:["action","reference"];
 if(Object.keys(b).some(k=>!allowed.includes(k)))throw new GiftError(400,"invalid_request","Unexpected financial fields.");
 if((b.action==="refund"||b.action==="receipt-email")&&!uuid(b.requestToken))throw new GiftError(400,"invalid_request","A stable request reference is required.");
 if(b.action==="refund"&&(!Number.isSafeInteger(b.amountCents)||Number(b.amountCents)<1||Number(b.amountCents)>1000000))throw new GiftError(400,"invalid_amount","Refund amounts are positive integer cents.");
 return b as FinancialAction;
}
type Refund={id:string;object:string;amount:number;charge:string;status:string;metadata:Record<string,string>};
const ref=(id:string)=>createHash("sha256").update(id).digest("hex").slice(0,16);
/** Persist intent outside the provider operation transaction so ambiguous errors retain the same binding. */
async function bindIntent(s:PaymentSettings,key:string,value:number){
 return inTransaction(giftPool(s),async db=>{
  await db.query("INSERT INTO ff_donations_connect_test.rate_limits(key,starts_at,hits) VALUES($1,now(),$2) ON CONFLICT DO NOTHING",[key,value]);
  const r=await db.query<{hits:number;recent:boolean}>("SELECT hits,starts_at>now()-interval '23 hours' AS recent FROM ff_donations_connect_test.rate_limits WHERE key=$1",[key]);
  if(r.rows.length!==1||r.rows[0].hits!==value)throw new GiftError(409,"request_conflict","Restore the original request details before retrying.");return r.rows[0].recent;
 });
}
export async function performFinancialAction(slug:string,input:FinancialAction){
 const result=await readFinancialReport(slug,async(scope,db,actor)=>{
  const base=baseSettings();if(!base||!/^sk_test_[A-Za-z0-9]+$/.test(base.key)||scope.platform_account!==base.platform)throw new FinancialReportDenied();
  const s:PaymentSettings={...base,account:scope.connected_account,platform:scope.platform_account,organization:scope.organization_id,reservation:scope.reservation_id,tenants:{[slug]:scope.organization_id}};
  const rows=await db.query<GiftRow>("SELECT * FROM ff_donations_connect_test.attempts WHERE campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3 AND platform_account=$4 AND reservation_id=$5 AND origin=$6 ORDER BY created_at DESC,id LIMIT 501",[slug,s.organization,s.account,s.platform,s.reservation,s.origin]);
  if(rows.rows.length>500)throw new GiftError(409,"report_limit","Narrow the reporting range before operating on this ledger.");
  const match=rows.rows.filter(r=>r.id===input.reference||ref(r.id)===input.reference);if(match.length!==1)throw new FinancialReportDenied();
  const row=match[0];if(!receiptEligible(row)||!row.stripe_session_id)throw new GiftError(409,"unverified_payment","A verified provider payment is required.");
  const session=await stripeRequest<StripeSession>(s,"/v1/checkout/sessions/"+encodeURIComponent(row.stripe_session_id)+"?expand%5B%5D=payment_intent.latest_charge");assertSession(session,row,row.stripe_session_id);
  const provider=await paymentProjection(s,session,row);
  if(input.action==="reconcile"){
   const differences=[...(row.gross_cents!==provider.gross?["gross"]:[]),...(row.refunded_cents!==provider.refunded?["refunded"]:[]),...(row.disputed_cents!==provider.disputed?["disputed"]:[]),...(row.state!==provider.state?["state"]:[]),...(row.charge_id!==provider.charge?["charge"]:[]),...(row.payment_intent_id!==provider.intent?["payment_intent"]:[])];
   return {mode:"test",reference:ref(row.id),reconciled:differences.length===0,differences,ledger:{grossCents:row.gross_cents,refundedCents:row.refunded_cents,disputedCents:row.disputed_cents,remainingPrincipalCents:row.gross_cents-row.refunded_cents-row.disputed_cents},provider:{grossCents:provider.gross,refundedCents:provider.refunded,disputedCents:provider.disputed,remainingPrincipalCents:provider.gross-provider.refunded-provider.disputed},payoutReconciled:false};
  }
  if(input.action==="refund"){
   if(provider.disputed>0||provider.gross!==row.amount_cents||provider.charge!==row.charge_id)throw new GiftError(409,"refund_unavailable","This payment is not eligible for a refund.");
   const recent=await bindIntent(s,`financial-refund:${s.account}:${row.id}:${input.requestToken}`,input.amountCents!);
   const fingerprint=hash(JSON.stringify([row.id,input.requestToken,input.amountCents,actor]));
   return inTransaction(giftPool(s),async locked=>{
    const current=await locked.query<GiftRow>("SELECT * FROM ff_donations_connect_test.attempts WHERE id=$1 AND stripe_account=$2 FOR UPDATE",[row.id,s.account]);
    if(current.rows.length!==1||current.rows[0].tenant_id!==s.organization||current.rows[0].reservation_id!==s.reservation)throw new FinancialReportDenied();
    const refunds=await stripeRequest<{object:string;has_more:boolean;data:Refund[]}>(s,"/v1/refunds?charge="+encodeURIComponent(row.charge_id!)+"&limit=100");
    if(refunds.object!=="list"||refunds.has_more||!Array.isArray(refunds.data))throw new GiftError(409,"refund_history_incomplete","Review the complete provider refund history before proceeding.");
    const prior=refunds.data.filter(r=>r.metadata?.ff_request===input.requestToken);
    if(prior.length>1)throw new GiftError(409,"request_conflict","Conflicting refund records require review.");
    if(prior.length===1){const r=prior[0];if(r.metadata.ff_fingerprint!==fingerprint||r.charge!==row.charge_id||r.amount!==input.amountCents)throw new GiftError(409,"request_conflict","Refund request details differ.");return {mode:"test",reference:ref(row.id),refundId:r.id,status:r.status,reused:true,awaitWebhook:true};}
    const outstanding=refunds.data.filter(r=>!["failed","canceled"].includes(r.status)).reduce((n,r)=>{if(r.charge!==row.charge_id||!Number.isSafeInteger(r.amount)||r.amount<1)throw new Error("Invalid provider refund");return n+r.amount;},0);
    if(!recent||input.amountCents!>provider.gross-outstanding)throw new GiftError(409,"refund_unavailable","Refund exceeds the available amount or its retry window has ended.");
    const form=new URLSearchParams({charge:row.charge_id!,amount:String(input.amountCents),reason:"requested_by_customer","metadata[ff_request]":input.requestToken!,"metadata[ff_fingerprint]":fingerprint,"metadata[ff_attempt]":row.id,"metadata[ff_actor]":hash(actor)});
    const refund=await stripeRequest<Refund>(s,"/v1/refunds",form.toString(),`ff-financial-refund:${s.account}:${row.id}:${input.requestToken}`);
    if(refund.object!=="refund"||!/^re_[A-Za-z0-9]+$/.test(refund.id)||refund.charge!==row.charge_id||refund.amount!==input.amountCents)throw new Error("Refund response mismatch");
    return {mode:"test",reference:ref(row.id),refundId:refund.id,status:refund.status,reused:false,awaitWebhook:true};
   });
  }
  const charge=await stripeRequest<unknown>(s,"/v1/charges/"+encodeURIComponent(row.charge_id));const url=verifiedReceiptURL(row,charge,false);if(!url)throw new GiftError(503,"receipt_unavailable","The provider receipt could not be verified.");
  if(input.action==="receipt")return {mode:"test",reference:ref(row.id),organization:scope.display_name,amountCents:row.amount_cents,receiptURL:url,recoveryCode:issueReceiptRecovery(base,"test",slug,row.id),emailDelivered:false};
  const key=process.env.FF_FINANCIAL_TEST_RECEIPT_MAIL_KEY??process.env.RESEND_API_KEY??"",from=process.env.FF_FINANCIAL_TEST_RECEIPT_FROM??process.env.FF_M3_FROM_EMAIL??"",to=process.env.FF_FINANCIAL_TEST_RECEIPT_TO;
  if(process.env.FF_FINANCIAL_TEST_RECEIPT_ENABLED!=="1"||to!=="arodgps@gmail.com"||!/^re_[A-Za-z0-9_-]+$/.test(key)||!from||/[\r\n]/.test(from))throw new GiftError(503,"receipt_delivery_not_configured","Receipt access is available; email delivery is not configured for this test.");
  if(!await bindIntent(s,`financial-email:${row.id}:${input.requestToken}`,1))throw new GiftError(409,"delivery_window_ended","Inspect the previous receipt delivery before sending again.");
  const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":`ff-financial-receipt:${row.id}:${input.requestToken}`},body:JSON.stringify({from,to:[to],subject:"FutureFunded TEST payment receipt — no real funds",text:`TEST MODE — no real funds moved. Not a tax receipt.\nOrganization: ${scope.display_name}\nCampaign: ${slug}\nAmount: $${(row.amount_cents/100).toFixed(2)}\nReference: ${ref(row.id)}\nProvider receipt: ${url}`}),signal:AbortSignal.timeout(10000),cache:"no-store",redirect:"error"});
  if(!response.ok)throw new GiftError(503,"receipt_delivery_unavailable","The email service did not accept the receipt.");
  const sent=await response.json();if(typeof sent.id!=="string"||!/^[a-f0-9-]{36}$/i.test(sent.id))throw new Error("Invalid mail response");
  const status=await fetch("https://api.resend.com/emails/"+sent.id,{headers:{Authorization:"Bearer "+key},signal:AbortSignal.timeout(10000),cache:"no-store",redirect:"error"});
  const delivery=status.ok?await status.json():null;
  return {mode:"test",reference:ref(row.id),emailAccepted:true,emailDelivered:delivery?.last_event==="delivered",deliveryEvent:["sent","delivered","delivery_delayed","bounced","complained","failed"].includes(delivery?.last_event)?delivery.last_event:"unconfirmed",providerMessageId:sent.id};
 });
 if(!("operationResult" in result)||!result.operationResult)throw new FinancialReportDenied();return result.operationResult;
}

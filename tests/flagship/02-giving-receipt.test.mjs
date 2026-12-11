import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadSource } from "../cli/campaign-loader.mjs";
const id=randomUUID(), campaign="community-one", origin="https://fixture.invalid";
const base={origin,secret:"a".repeat(64),platform:"acct_Platform",databaseUrl:"fixture-only"};
const settings={...base,account:"acct_One",tenants:{[campaign]:"org-one"}};
const row={id,state:"paid",verified_at:new Date(),amount_cents:100,gross_cents:100,payment_intent_id:"pi_Fixture",charge_id:"ch_Fixture"};
const url="https://pay.stripe.com/receipts/payment/Fixture_123";
const charge={object:"charge",id:row.charge_id,payment_intent:row.payment_intent_id,livemode:false,paid:true,captured:true,currency:"usd",amount:100,amount_captured:100,receipt_url:url};
const protocol=loadSource("src/server/donations/live/protocol.ts");
const policy=loadSource("src/server/donations/receipt-policy.ts");
test("receipt requires verified ledger and exact charge identity, mode and amount; rejects foreign URLs",()=>{
 assert.equal(policy.verifiedReceiptURL(row,charge,false),url);
 for(const state of ["paid","refunded","disputed"])assert.equal(policy.verifiedReceiptURL({...row,state},charge,false),url);
 for(const altered of [{state:"pending"},{verified_at:null},{gross_cents:0},{charge_id:null}])assert.equal(policy.verifiedReceiptURL({...row,...altered},charge,false),null);
 for(const altered of [{livemode:true},{id:"ch_Foreign"},{payment_intent:"pi_Foreign"},{amount:101},{amount_captured:99},{paid:false},{captured:false},{currency:"eur"},{receipt_url:null},{receipt_url:"https://pay.stripe.com.evil.invalid/receipts/payment/Foo"},{receipt_url:"https://pay.stripe.com@evil.invalid/receipts/payment/Foo"},{receipt_url:"https://pay.stripe.com/other/Foo"}])assert.equal(policy.verifiedReceiptURL(row,{...charge,...altered},false),null);
});
test("receipt endpoint denies preview, foreign origin, missing owner, wrong tenant and unverified payments before provider access",async()=>{
 let mode="preview",cookie,record=row,provider=0,lookup=0,rateLimited=false;
 const route=loadSource("src/app/api/donations/receipt/route.ts",{
  "next/headers":{cookies:async()=>({get:()=>cookie?{value:cookie}:undefined})},
  "@/server/donations/runtime-policy":{configuredPaymentMode:()=>mode==="preview"?"unavailable":"test"},
  "@/server/donations/live/config":{liveCheckoutSettings:()=>mode==="preview"?null:base},
  "@/server/donations/live/connected-runtime":{liveAttemptSettings:async(_b,c,a)=>c===campaign&&a===id?settings:null},
  "@/server/donations/live/store":{receiptRecord:async(s,c,a)=>{lookup++;assert.equal(s.account,"acct_One");assert.equal(c,campaign);assert.equal(a,id);if(rateLimited)throw new protocol.GiftError(429,"receipt_rate_limited","limit");return record;}},
  "@/server/donations/live/stripe":{stripePaymentMode:()=>"test",verifyAccount:async(s)=>{assert.equal(s.account,"acct_One");},stripeRequest:async(s,path)=>{provider++;assert.equal(s.account,"acct_One");assert.equal(path,"/v1/charges/ch_Fixture");return charge;}},
  "@/server/donations/live/protocol":protocol,
 });
 const request=(body={campaign,attempt:id},o=origin)=>new Request(origin+"/api/donations/receipt",{method:"POST",headers:{origin:o,"content-type":"application/json"},body:JSON.stringify(body)});
 assert.equal((await route.POST(request())).status,503);mode="hosted-connect";
 assert.equal((await route.POST(request(undefined,"https://foreign.invalid"))).status,403);
 assert.equal((await route.POST(request())).status,404);
 cookie=id+"."+protocol.proof(base,id);
 assert.equal((await route.POST(request({campaign:"community-two",attempt:id}))).status,404);
 assert.equal((await route.POST(request({campaign,attempt:id,account:"acct_Foreign"}))).status,400);
 record={...row,verified_at:null};assert.equal((await route.POST(request())).status,404);
 assert.equal(provider,0);assert.equal(lookup,1);
 record=row;rateLimited=true;assert.equal((await route.POST(request())).status,429);assert.equal(provider,0);
 rateLimited=false;const response=await route.POST(request());assert.equal(response.status,200);assert.match(response.headers.get("cache-control"),/no-store/);const issued=await response.json();assert.equal(issued.ok,true);assert.equal(issued.mode,"test");assert.equal(issued.receiptURL,url);assert.equal(typeof issued.recoveryCode,"string");assert.equal(provider,1);
 cookie=undefined;
 assert.equal((await route.POST(request())).status,404);
 const code=issued.recoveryCode;
 assert.equal((await route.POST(request({recoveryCode:code.slice(0,-1)+(code.endsWith("0")?"1":"0")}))).status,404);
 assert.equal((await route.POST(request({recoveryCode:code,campaign:"community-two"}))).status,400);
 assert.equal((await route.POST(request({recoveryCode:code},"https://foreign.invalid"))).status,403);
 assert.equal(provider,1);
 const recovered=await route.POST(request({recoveryCode:code}));assert.equal(recovered.status,200);assert.deepEqual(await recovered.json(),{ok:true,mode:"test",receiptURL:url});assert.equal(provider,2);
 rateLimited=true;assert.equal((await route.POST(request({recoveryCode:code}))).status,429);assert.equal(provider,2);
 mode="preview";assert.equal((await route.POST(request({recoveryCode:code}))).status,503);
});

test("receipt recovery codes are purpose-separated, scoped to environment and expire without renewal",()=>{
 const recovery=loadSource("src/server/donations/receipt-recovery.ts");
 const now=Date.now(), code=recovery.issueReceiptRecovery(base,"test",campaign,id,now);
 assert.deepEqual(recovery.readReceiptRecovery(base,"test",code,now),{campaign,attempt:id});
 assert.equal(recovery.readReceiptRecovery({...base,origin:"https://other.invalid"},"test",code,now),null);
 assert.equal(recovery.readReceiptRecovery({...base,secret:"b".repeat(64)},"test",code,now),null);
 assert.equal(recovery.readReceiptRecovery(base,"live",code,now),null);
 assert.equal(recovery.readReceiptRecovery(base,"test",code.replace(campaign,"community-two"),now),null);
 assert.equal(recovery.readReceiptRecovery(base,"test",code.replace(id,randomUUID()),now),null);
 assert.equal(recovery.readReceiptRecovery(base,"test",code,now+90*86400000),null);
 assert.equal(recovery.readReceiptRecovery(base,"test",id+"."+protocol.proof(base,id),now),null);
 assert.equal(protocol.ownsCookie(code,settings,id),false);
});

import assert from "node:assert/strict";
import {test} from "node:test";
import {loadSource} from "../cli/campaign-loader.mjs";
import {readFileSync} from "node:fs";
const config = loadSource("src/server/donations/live/config.ts", {"./public": {publicGivingDetails:()=>({recipientName:"Fixture"})}});
const stripe = loadSource("src/server/donations/live/stripe.ts", {"./config":config});
const settings={key:"sk_test_Fixture",account:"acct_Fixture",origin:"http://127.0.0.1:3400",webhookSecret:"whsec_Fixture",webhookId:"",tenants:{fixture:"tenant"}};
const env={FF_PAYMENT_MODE:"test",FF_LIVE_CHECKOUT_ENABLED:"0",FF_PRODUCTION_TEST_CHECKOUT_ENABLED:"1",FF_LOCAL_TEST_WEBHOOK_FORWARDING:"1"};
async function isolated(fn){const prior=process.env, fetch=globalThis.fetch;try{process.env={...env};await fn();}finally{process.env=prior;globalThis.fetch=fetch;}}
test("explicit direct test authorization; live and connected cannot use exception",()=>isolated(()=>{
 assert.equal(config.directTestAuthorized(settings),true);
 assert.equal(config.directTestAuthorized({...settings,key:"sk_live_Fixture"}),false);
 assert.equal(config.directTestAuthorized({...settings,connectedPlatform:"acct_Platform"}),false);
 for(const [k,v] of Object.entries(env).slice(0,3)){process.env[k]="";assert.equal(config.directTestAuthorized(settings),false);process.env[k]=v;}
}));
test("provider verifies account and charge readiness with local forwarding",()=>isolated(async()=>{
 let account={object:"account",id:settings.account,charges_enabled:true,payouts_enabled:false};
 globalThis.fetch=async(url,opts)=>{assert.equal(url,"https://api.stripe.com/v1/account");assert.equal(opts.method,"GET");return Response.json(account);};
 await stripe.verifyLiveReadiness(settings);
 account={...account,charges_enabled:false};await assert.rejects(stripe.verifyLiveReadiness(settings),/charges are not enabled/);
 account={...account,id:"acct_Other",charges_enabled:true};await assert.rejects(stripe.verifyLiveReadiness(settings));
 account={...account,id:settings.account};process.env.FF_LOCAL_TEST_WEBHOOK_FORWARDING="0";await assert.rejects(stripe.verifyLiveReadiness(settings),/webhook endpoint/);
}));
test("both direct readiness and reservation use explicit test policy; connected approval retained",()=>{
 const s=readFileSync("src/server/donations/live/store.ts","utf8");
 assert.match(s,/row\.launch_approved !== true && !directTestAuthorized\(s\)/);
 assert.ok(s.includes("AND (launch_approved OR $5::boolean)"));
 assert.ok(s.includes("directTestAuthorized(s),"));
 assert.ok(s.includes("AND launch_approved"));
});

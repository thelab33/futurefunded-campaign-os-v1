import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../cli/campaign-loader.mjs';
const settings={account:'acct_Flagship',origin:'https://getfuturefunded.com',webhookId:'we_Flagship',key:'fixture'};
const events=['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','checkout.session.expired','payment_intent.succeeded','charge.refunded','refund.created','refund.updated','refund.failed','charge.dispute.created','charge.dispute.updated','charge.dispute.closed'];
test('live readiness requires all handled events and accepts a provider wildcard',async()=>{
  const original=globalThis.fetch;let enabled=events;
  globalThis.fetch=async(url,options)=>{
    assert.equal(options.method,'GET');
    return Response.json(url.endsWith('/v1/account')?{object:'account',id:settings.account,charges_enabled:true,payouts_enabled:true}:{object:'webhook_endpoint',id:settings.webhookId,livemode:true,url:settings.origin+'/api/donations/webhook',status:'enabled',api_version:'2025-09-30.clover',application:null,enabled_events:enabled});
  };
  try {
    const {verifyLiveReadiness}=loadSource('src/server/donations/live/stripe.ts');
    await verifyLiveReadiness(settings);
    for(const event of events){enabled=events.filter(e=>e!==event);await assert.rejects(verifyLiveReadiness(settings),/webhook configuration mismatch/);}
    enabled=['*'];await verifyLiveReadiness(settings);
  }finally{globalThis.fetch=original;}
});

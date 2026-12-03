import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../cli/campaign-loader.mjs';
const { parseLivePaymentCard:parse, readLivePaymentCard:read } = loadSource('src/components/organizer/live-payment-card-model.ts');
const slug='connect-atx-elite';
const report=(status,detail=null)=>({campaignSlug:slug,checks:[{id:'giving',status,detail}]});
test('missing live configuration is labeled handoff pending and never ready',()=>{
 assert.equal(parse(report('BLOCKED','Confirm the approved live payment account, webhook and ledger configuration.'),slug).kind,'handoff');
});
test('verified checkout is distinguished from receipt and payout acceptance',()=>{
 const state=parse(report('PASS'),slug);assert.equal(state.kind,'ready');assert.match(state.detail,/not proof/);
 assert.equal(parse(report('BLOCKED','The public recipient details do not match the approved ledger recipient.'),slug).kind,'blocked');
 assert.equal(parse(report('UNAVAILABLE'),slug).kind,'unavailable');
});
test('foreign tenant, sandbox, duplicate or malformed responses cannot become a live ready state',()=>{
 for(const value of [null,[],{ok:true,mode:'sandbox',state:'ready',ready:true},{...report('PASS'),campaignSlug:'foreign'},report('PASS','not verified'),report('unknown'),report('BLOCKED',''),{campaignSlug:slug,checks:[]},{campaignSlug:slug,checks:[{id:'giving',status:'PASS',detail:null},{id:'giving',status:'PASS',detail:null}]}])assert.throws(()=>parse(value,slug));
});
test('status transport uses only the owner production endpoint with same-origin cookies and no caching',async()=>{
 let calls=0;const signal=new AbortController().signal;
 const mock=async(url,options)=>{calls++;assert.equal(url,`/api/organizer/${slug}/launch-status`);assert.equal(options.method,'GET');assert.equal(options.credentials,'same-origin');assert.equal(options.cache,'no-store');assert.equal(options.signal,signal);return Response.json(report('PASS'));};
 assert.equal((await read(slug,signal,mock)).kind,'ready');assert.equal(calls,1);
 await assert.rejects(read('../foreign',signal,mock));assert.equal(calls,1);
});
test('access denial and provider failures cannot be displayed as connected',async()=>{
 const signal=new AbortController().signal;
 for(const status of [401,403])assert.equal((await read(slug,signal,async()=>Response.json({}, {status}))).kind,'denied');
 await assert.rejects(read(slug,signal,async()=>Response.json({}, {status:503})));
 await assert.rejects(read(slug,signal,async()=>Response.json({ok:true,mode:'sandbox',ready:true})));
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const attempt='11111111-1111-4111-8111-111111111111';
const token='22222222-2222-4222-8222-222222222222';
function harness({owner=true,configured=true,signature=true}={}){
 const calls={processed:0,providerRefunds:0,mail:0},intents=new Map(),refunds=[];
 const q={key:'sk_test_test',platform:'acct_platform',origin:'https://getfuturefunded.com',campaigns:{'connect-atx-elite':'ff-qa-existing'},recipient:'arodgps@gmail.com',mailKey:'re_key',mailFrom:'support@getfuturefunded.com'};
 const s={...q,account:'acct_connected',organization:'organization',reservation:'reservation',tenants:{'ff-qa-existing':'organization'}};
 const row={id:attempt,campaign_slug:'ff-qa-existing',tenant_id:'organization',stripe_account:'acct_connected',platform_account:'acct_platform',reservation_id:'reservation',origin:q.origin,amount_cents:500,gross_cents:500,refunded_cents:0,disputed_cents:0,verified_at:new Date(),charge_id:'ch_charge',stripe_session_id:'cs_test_session',state:'paid'};
 const query=async(sql,params=[])=>{
  if(sql.includes('INSERT INTO ff_donations_connect_test.rate_limits')){if(!intents.has(params[0]))intents.set(params[0],{hits:params[1]??1,recent:true});return {rowCount:1,rows:[]};}
  if(sql.includes('SELECT hits')||sql.includes('SELECT starts_at'))return {rows:[intents.get(params[0])],rowCount:1};
  if(sql.includes('FROM ff_donations_connect_test.attempts WHERE id='))return {rows:[row],rowCount:1};
  if(sql.includes('FROM ff_donations_connect_test.attempts'))return {rows:[row],rowCount:1};
  if(sql.includes('FROM ff_donations_connect_test.events'))return {rows:[{event_type:'checkout.session.completed'}],rowCount:1};
  return {rows:[],rowCount:1};
 };
 const pool={query},mocks={
  'server-only':{},'./config':{qualificationSettings:()=>configured?q:null},
  '@/server/organizer/production-config':{productionOrganizerRuntimeConfig:()=>({})},
  '@/server/organizer/studio-session':{requireOrganizerPrincipal:async()=>owner?{role:'owner'}:null},
  '@/server/campaigns/public-resolution':{resolvePublicCampaign:async()=>({state:'published',campaign:{slug:'connect-atx-elite',organization:'Connect ATX Elite'}})},
  '@/server/connect-payments-sandbox/store':{giftPool:()=>pool,mappedSettings:async()=>s,inTransaction:async(p,work)=>work(pool),reserveGift:async()=>row,bindSession:async()=>{},giftStatus:async()=>({state:'paid'}),receiptRecord:async()=>row,eventSettings:async()=>s,processGiftEvent:async()=>{calls.processed++;return 'processed';},supportedEvents:new Set(['checkout.session.completed'])},
  '@/server/connect-payments-sandbox/stripe':{verifyAccount:async()=>{},checkoutURL:()=>true,assertSession:()=>{},paymentProjection:async()=>({charge:'ch_charge',gross:500,refunded:refunds.reduce((sum,r)=>sum+r.amount,0),disputed:0}),stripeRequest:async(settings,path,form)=>{assert.match(settings.key,/^sk_test_/);if(path.startsWith('/v1/refunds?'))return {object:'list',has_more:false,data:refunds};if(path==='/v1/refunds'){calls.providerRefunds++;const p=new URLSearchParams(form);const r={object:'refund',id:'re_refund'+calls.providerRefunds,charge:p.get('charge'),amount:Number(p.get('amount')),status:'succeeded',metadata:{ff_request:p.get('metadata[ff_request]'),ff_fingerprint:p.get('metadata[ff_fingerprint]')}};refunds.push(r);return r;}return {}; }},
  '@/server/connect-payments-sandbox/protocol':{GiftError:class extends Error{},boundedBody:async r=>Buffer.from(await r.text()),sameOrigin:(r,o,required)=>{if(required&&r.headers.get('origin')!==o)throw Error('origin');},uuid:x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x),hash:x=>x,signedEvent:()=>{if(!signature)throw Error('signature');return {type:'checkout.session.completed'};}},
  '@/server/donations/receipt-policy':{receiptEligible:x=>Boolean(x),verifiedReceiptURL:()=> 'https://pay.stripe.com/receipts/test'},
 };
 const module={exports:{}};
 const compiled=ts.transpileModule(fs.readFileSync('src/server/qualification/service.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext('(function(require,module,exports){'+compiled+'})',{Response,Request,URL,URLSearchParams,Buffer,AbortSignal,fetch:async()=>{calls.mail++;return Response.json({id:'email-id'});}})(name=>{if(!(name in mocks))throw Error(name);return mocks[name];},module,module.exports);
 const request=body=>new Request(q.origin+'/api/organizer/connect-atx-elite/qualification',{method:'POST',headers:{origin:q.origin,'content-type':'application/json'},body:JSON.stringify(body)});
 return {...module.exports,calls,intents,request};
}
test('nonowner and disabled configuration cannot read reports or issue refunds',async()=>{for(const flags of [{owner:false},{configured:false}]){const h=harness(flags);const r=await h.postQualification(h.request({action:'refund',attempt,requestToken:token,amountCents:200}),'connect-atx-elite');assert.notEqual(r.status,200);assert.equal(h.calls.providerRefunds,0);}});
test('foreign campaign and missing origin cannot create payment actions',async()=>{const h=harness();assert.notEqual((await h.postQualification(h.request({action:'refund'}),'foreign')).status,200);const r=new Request('https://getfuturefunded.com/api/test',{method:'POST',body:'{}'});assert.notEqual((await h.postQualification(r,'connect-atx-elite')).status,200);assert.equal(h.calls.providerRefunds,0);});
test('partial refund retry returns the same provider refund and rejects changed amount',async()=>{const h=harness();const body={action:'refund',attempt,requestToken:token,amountCents:200};for(let i=0;i<2;i++){const r=await h.postQualification(h.request(body),'connect-atx-elite');assert.equal(r.status,200);assert.equal((await r.json()).awaitWebhook,true);}assert.equal(h.calls.providerRefunds,1);assert.notEqual((await h.postQualification(h.request({...body,amountCents:300}),'connect-atx-elite')).status,200);assert.equal(h.calls.providerRefunds,1);});
test('full remaining refund succeeds while over-refund cannot create a provider call',async()=>{const h=harness();const body={action:'refund',attempt,requestToken:token,amountCents:200};assert.equal((await h.postQualification(h.request(body),'connect-atx-elite')).status,200);assert.notEqual((await h.postQualification(h.request({...body,requestToken:attempt,amountCents:400}),'connect-atx-elite')).status,200);assert.equal((await h.postQualification(h.request({...body,requestToken:'33333333-3333-4333-8333-333333333333',amountCents:300}),'connect-atx-elite')).status,200);assert.equal(h.calls.providerRefunds,2);});
test('bad webhook signature never reaches event processing',async()=>{const h=harness({signature:false});const r=await h.qualificationWebhook(new Request('https://getfuturefunded.com/api/qualification/stripe-webhook',{method:'POST',body:'{}'}));assert.equal(r.status,400);assert.equal(h.calls.processed,0);});
test('mail provider acceptance is never labeled delivered',async()=>{const h=harness();const r=await h.postQualification(h.request({action:'email',attempt}),'connect-atx-elite');const b=await r.json();assert.equal(b.emailAccepted,true);assert.equal(b.emailDelivered,false);assert.equal(h.calls.mail,1);});

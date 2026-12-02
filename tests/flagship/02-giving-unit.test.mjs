import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHmac,randomUUID} from 'node:crypto';
import {loadSource} from '../cli/campaign-loader.mjs';

const origin='https://futurefunded-fixture.vercel.app';
const slug='community-one', id=randomUUID();
const base={origin,secret:'a'.repeat(64),webhookSecret:'fixture-signing-secret',platform:'acct_Platform',databaseUrl:'fixture'};
const settings={...base,account:'acct_One',organization:'org-one',reservation:randomUUID(),tenants:{[slug]:'org-one'}};
const campaign={slug,organization:'Community One',capabilities:{donations:true}};
const body={campaignSlug:slug,amountCents:100,purposeId:'shared-season-fund',frequency:'one_time',donorName:'',donorEmail:'',anonymous:true,sourceRef:'campaign',sourceChannel:'web',requestToken:randomUUID()};
const post=(payload,requestOrigin=origin)=>new Request(origin+'/api/donations/checkout',{method:'POST',headers:{origin:requestOrigin,'content-type':'application/json'},body:JSON.stringify(payload)});
const protocol=loadSource('src/server/connect-payments-sandbox/protocol.ts');
const storePath='@/server/connect-payments-sandbox/store';

test('checkout route uses approved independent publication and server routing; rejects invalid, private, and unmapped requests',async()=>{
 let publication={state:'published',persisted:true,campaign},mapping=settings,cookie,created=0,provider=0,reserved=0;
 let hostedAllowed=false;
 const row={id,state:'pending',created_at:new Date(),expires_at:new Date(Date.now()+3600000),stripe_form:'synthetic',stripe_session_id:null};
 const route=loadSource('src/server/connect-payments-sandbox/handlers.ts',{
  'next/headers':{cookies:async()=>({set:(name,value,options)=>{assert.equal(name,'ff_connect_test_gift');assert.equal(options.httpOnly,true);assert.equal(options.secure,true);cookie=value;},get:()=>({value:cookie})})},
  '@/server/campaigns/public-resolution':{resolvePublicCampaign:async()=>publication},
  // Atlas R3: explicit hosted authorization fixture.
  '@/server/donations/runtime-policy':{hostedSandboxCheckoutAllowed:candidate=>hostedAllowed&&candidate===slug},
  '@/server/connect-payments-sandbox/config':{baseSettings:()=>base},
  '@/server/connect-payments-sandbox/recovery':{recoverTestCheckout:async()=>{created++;return {attemptId:id,url:'https://checkout.stripe.com/c/pay/fixture'};}},
  [storePath]:{mappedSettings:async()=>mapping,testCheckoutContext:async()=>({ready:true}),reserveGift:async(s,c,g)=>{assert.equal(s.account,'acct_One');assert.equal(c.organization,'Community One');assert.equal(g.amountCents,100);reserved++;return row;},bindSession:async()=>{},ownedAttemptSettings:async(_b,c,a)=>c===slug&&a===id?settings:null,giftStatus:async()=>({id,campaign:slug,state:'pending',amountCents:100,verified:false,resumeURL:'https://checkout.stripe.com/c/pay/fixture'}),supportedEvents:new Set(['checkout.session.completed']),eventSettings:async(_b,e)=>e.account===settings.account?settings:null,processGiftEvent:async()=>{provider++;return 'processed';}},
  '@/server/connect-payments-sandbox/stripe':{verifyAccount:async()=>{},stripeRequest:async(s)=>{assert.equal(s.account,'acct_One');created++;return {url:'https://checkout.stripe.com/c/pay/fixture'};},checkoutURL:v=>typeof v==='string'&&v.startsWith('https://checkout.stripe.com/')},
 });
 assert.equal((await route.checkoutPOST(post(body,'https://foreign.invalid'))).status,403);
 assert.equal((await route.checkoutPOST(post(body))).status,404);
 assert.equal(created,0);assert.equal(reserved,0);
 hostedAllowed=true;
 assert.equal((await route.checkoutPOST(post({...body,account:'acct_Foreign'}))).status,400);
 assert.equal((await route.checkoutPOST(post({...body,donorEmail:'donor@example.invalid'}))).status,400);
 publication={state:'private'};assert.equal((await route.checkoutPOST(post(body))).status,404);
 publication={state:'unavailable'};assert.equal((await route.checkoutPOST(post(body))).status,404);
 publication={state:'published',persisted:false,campaign};assert.equal((await route.checkoutPOST(post(body))).status,404);
 publication={state:'published',persisted:true,campaign};mapping=null;assert.equal((await route.checkoutPOST(post(body))).status,503);
 assert.equal(created,0);assert.equal(reserved,0);
 mapping=settings;const response=await route.checkoutPOST(post(body));assert.equal(response.status,200);assert.equal((await response.json()).checkout.attemptId,id);assert.equal(created,1);assert.equal(reserved,1);
 const status=()=>new Request(origin+`/api/donations/status?campaign=${slug}&attempt=${id}`);
 assert.equal((await route.statusGET(status())).status,200);
 assert.equal((await route.statusGET(new Request(origin+`/api/donations/status?campaign=community-two&attempt=${id}`))).status,404);
 publication={state:'private'};assert.equal((await (await route.statusGET(status())).json()).gift.resumeURL,null);
 const retry=()=>new Request(origin+'/api/donations/recovery',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({campaignSlug:slug})});
 assert.equal((await route.recoveryPOST(retry())).status,409);
 publication={state:'published',persisted:true,campaign};mapping={...settings,account:'acct_Other'};assert.equal((await route.recoveryPOST(retry())).status,409);assert.equal(created,1);
 const raw=JSON.stringify({id:'evt_Fixture',object:'event',type:'checkout.session.completed',livemode:false,account:settings.account,data:{object:{id:'cs_test_Fixture'}}});
 const webhook=(raw,sig)=>new Request(origin+'/api/donations/webhook',{method:'POST',headers:{'stripe-signature':sig},body:raw});
 assert.equal((await route.webhookPOST(webhook(raw,'invalid'))).status,400);assert.equal(provider,0);
 const sign=raw=>{const t=Math.floor(Date.now()/1000);return `t=${t},v1=${createHmac('sha256',base.webhookSecret).update(`${t}.${raw}`).digest('hex')}`;};
 const foreign=raw.replace('acct_One','acct_Foreign');assert.equal((await (await route.webhookPOST(webhook(foreign,sign(foreign)))).json()).outcome,'ignored');assert.equal(provider,0);
 assert.equal((await (await route.webhookPOST(webhook(raw,sign(raw)))).json()).outcome,'processed');assert.equal(provider,1);
});

test('first refund delivery resolves via an account-scoped provider intent before ledger binding; foreign account cannot trigger provider lookup',async()=>{
 const row={id,tenant_id:'org-one',campaign_slug:slug,stripe_account:settings.account,platform_account:base.platform,reservation_id:settings.reservation,state:'pending',stripe_session_id:'cs_test_One',payment_intent_id:null,charge_id:null,amount_cents:100,gross_cents:0,expires_at:new Date(0),verified_at:null};
 let lookups=0;
 class Pool {on(){} async query(sql,args){
  if(sql.includes('WHERE tenant_id='))return {rows:[row]};
  if(args[0]!==row.stripe_account||args[1]!==row.platform_account)return {rows:[]};
  if(sql.includes('ORDER BY created_at'))return {rows:[row]};
  if(sql.includes('AND id=$3')&&args[2]===id)return {rows:[row]};
  return {rows:[]};
 }}
 const store=loadSource('src/server/connect-payments-sandbox/store.ts',{
  pg:{Pool},'@/server/connect-payments-sandbox/config':{baseSettings:()=>base},
  '@/server/connect-payments-sandbox/stripe':{checkoutURL:()=>true,stripeRequest:async(s,route)=>{lookups++;assert.equal(s.account,row.stripe_account);assert.equal(route,'/v1/payment_intents/pi_First');return {id:'pi_First',object:'payment_intent',livemode:false,metadata:{ff_attempt:id,ff_account:row.stripe_account,ff_platform:row.platform_account,ff_mode:'connect_test',ff_tenant:row.tenant_id,ff_organization:row.tenant_id,ff_campaign:slug}};}},
 });
 try{
  const event={id:'evt_Refund',type:'refund.created',account:settings.account,data:{object:{id:'re_First',object:'refund',payment_intent:'pi_First'}}};
  assert.equal(await store.eventSettings(base,{...event,account:'acct_Foreign'}),null);assert.equal(lookups,0);
  assert.equal((await store.eventSettings(base,event)).eventAttemptId,id);assert.equal(lookups,1);
  const status=await store.giftStatus(settings,slug,id);assert.equal(status.state,'pending');assert.equal(status.resumeURL,null);
 }finally{delete globalThis.ffConnectGiftPool;}
});

test('signature rejects live and stale events; valid signature does not change the signed bytes',()=>{
 const now=1700000000;const raw=JSON.stringify({id:'evt_Test',object:'event',livemode:false,account:'acct_One',type:'checkout.session.completed',data:{object:{id:'cs_test_One'}}});
 const sign=body=>`t=${now},v1=${createHmac('sha256',base.webhookSecret).update(`${now}.${body}`).digest('hex')}`;
 assert.equal(protocol.signedEvent(Buffer.from(raw),sign(raw),base.webhookSecret,now).account,'acct_One');
 assert.throws(()=>protocol.signedEvent(Buffer.from(raw+' '),sign(raw),base.webhookSecret,now),{code:'invalid_signature'});
 assert.throws(()=>protocol.signedEvent(Buffer.from(raw),sign(raw),base.webhookSecret,now+301),{code:'invalid_signature'});
 const live=raw.replace('false','true');assert.throws(()=>protocol.signedEvent(Buffer.from(live),sign(live),base.webhookSecret,now),{code:'invalid_event'});
});

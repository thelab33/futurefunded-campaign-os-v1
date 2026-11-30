import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {createRequire} from 'node:module';
import {loadSource} from '../cli/campaign-loader.mjs';
const require=createRequire(import.meta.url);
const {Pool}=require('pg');
const {withDisposablePostgres}=require('../organizer/disposable-postgres.cjs');

test('isolated PostgreSQL: two tenant routes, concurrent first reservations, first refund, duplicate and late completion', {timeout:120000}, async()=>{
 await withDisposablePostgres(async config=>{
  const admin=new Pool(config);let runtime;
  const base={origin:'https://futurefunded-fixture.vercel.app',platform:'acct_Platform',databaseUrl:'disposable-fixture',secret:'a'.repeat(64)};
  const reservationOne=randomUUID(),reservationTwo=randomUUID();
  let attempt,refund=2500,providerCalls=0;
  try{
   for(const filename of ['organizer-authority-v1.sql','connect-sandbox-v1.sql','donations-connect-test.sql'])await admin.query(readFileSync('db/migrations/'+filename,'utf8'));
   await admin.query(`INSERT INTO ff_organizer_dispatch.ff_organizations(id,slug,display_name) VALUES ('org-one','org-one','Community One'),('org-two','org-two','Community Two');
    INSERT INTO ff_organizer_dispatch.ff_organization_campaigns(campaign_slug,organization_id) VALUES ('community-one','org-one'),('community-two','org-two');
    CREATE ROLE fixture_payment_runtime;
    GRANT USAGE ON SCHEMA ff_organizer_dispatch,ff_connect_sandbox,ff_donations_connect_test TO fixture_payment_runtime;
    GRANT SELECT ON ff_organizer_dispatch.ff_organizations,ff_organizer_dispatch.ff_organization_campaigns,ff_connect_sandbox.connections TO fixture_payment_runtime;
    GRANT SELECT ON ff_donations_connect_test.schema_version TO fixture_payment_runtime;
    GRANT SELECT,INSERT ON ff_donations_connect_test.campaigns,ff_donations_connect_test.events TO fixture_payment_runtime;
    GRANT SELECT,INSERT,UPDATE ON ff_donations_connect_test.attempts,ff_donations_connect_test.rate_limits TO fixture_payment_runtime;`);
   await admin.query(`INSERT INTO ff_connect_sandbox.connections(organization_id,reservation_id,platform_account,connected_account,created_by) VALUES ('org-one',$1,'acct_Platform','acct_One','fixture'),('org-two',$2,'acct_Platform','acct_Two','fixture')`,[reservationOne,reservationTwo]);
   runtime=new Pool({...config,options:'-c role=fixture_payment_runtime'});
   function FixturePool(){return runtime;}
   const paymentPath='@/server/connect-payments-sandbox/stripe';
   const stripe=loadSource('src/server/connect-payments-sandbox/stripe.ts',{
    '@/server/connect-payments-sandbox/config':{stripeVersion:'fixture'},
    '@/server/connect-sandbox/service':{},'@/server/connect-sandbox/policy':{},'@/server/connect-sandbox/v2':{},
   });
   const metadata=()=>({ff_attempt:attempt.id,ff_tenant:'org-one',ff_organization:'org-one',ff_account:'acct_One',ff_platform:'acct_Platform',ff_campaign:'community-one',ff_mode:'connect_test',ff_purpose:'shared-season-fund'});
   const intent=()=>({id:'pi_One',object:'payment_intent',livemode:false,currency:'usd',status:'succeeded',amount:7500,amount_received:7500,metadata:metadata(),latest_charge:{id:'ch_One',object:'charge',livemode:false,paid:true,captured:true,currency:'usd',amount:7500,amount_refunded:refund,payment_intent:'pi_One'}});
   const session=()=>({id:'cs_test_One',object:'checkout.session',livemode:false,mode:'payment',currency:'usd',amount_total:7500,client_reference_id:attempt.id,metadata:metadata(),status:'complete',payment_status:'paid',payment_intent:intent()});
   const store=loadSource('src/server/connect-payments-sandbox/store.ts',{
    pg:{Pool:FixturePool},'@/server/connect-payments-sandbox/config':{baseSettings:()=>base},
    [paymentPath]:{...stripe,verifyAccount:async()=>{},stripeRequest:async(s,route)=>{providerCalls++;assert.equal(s.account,'acct_One');if(route.startsWith('/v1/payment_intents/'))return intent();if(route.startsWith('/v1/checkout/sessions/'))return session();throw new Error('Unexpected fixture provider lookup');},paymentProjection:async(s,se,row)=>{const before=globalThis.fetch;try{globalThis.fetch=async(url,options)=>{assert.match(String(url),/^https:\/\/api\.stripe\.com\/v1\/disputes\?/);assert.equal(options.headers['Stripe-Account'],s.account);return Response.json({object:'list',has_more:false,data:[]});};return await stripe.paymentProjection({...s,key:'sk_test_'+'Fixture'},se,row);}finally{globalThis.fetch=before;}}},
   });
   const one=await store.mappedSettings('community-one'),two=await store.mappedSettings('community-two');assert.equal(one.account,'acct_One');assert.equal(two.account,'acct_Two');
   const make=(slug,token)=>({campaignSlug:slug,amountCents:7500,purposeId:'shared-season-fund',frequency:'one_time',donorName:'',donorEmail:'',anonymous:true,sourceRef:'campaign',sourceChannel:'web',requestToken:token});
   const token=randomUUID(),campaign={slug:'community-one',organization:'Community One',capabilities:{donations:true}};
   const results=await Promise.all([store.reserveGift(one,campaign,make(campaign.slug,token)),store.reserveGift(one,campaign,make(campaign.slug,token))]);
   assert.equal(results[0].id,results[1].id);attempt=results[0];
   const other=await store.reserveGift(two,{...campaign,slug:'community-two',organization:'Community Two'},make('community-two',token));assert.notEqual(other.id,attempt.id);
   assert.equal(await store.ownedAttemptSettings(base,'community-two',attempt.id),null);
   assert.equal(await store.receiptRecord(one,'community-one',attempt.id),null);
   assert.deepEqual((await store.testCheckoutContext('community-one')).funding,{raised:0,gifts:0});
   await store.bindSession(one,attempt,{...session(),status:'open',payment_status:'unpaid',payment_intent:null,url:'https://checkout.stripe.com/c/pay/fixture',expires_at:Math.floor(Date.now()/1000)+3600});
   const early={id:'evt_FirstRefund',account:'acct_One',type:'refund.created',data:{object:{id:'re_One',object:'refund',payment_intent:'pi_One',charge:'ch_One'}}};
   const first=await store.eventSettings(base,early);assert.equal(first.eventAttemptId,attempt.id);
   assert.equal(await store.processGiftEvent(first,early),'processed');
   assert.equal(await store.processGiftEvent(first,early),'duplicate');
   const late={id:'evt_LateCompletion',account:'acct_One',type:'checkout.session.completed',data:{object:{id:'cs_test_One',object:'checkout.session',payment_intent:'pi_One',metadata:metadata()}}};
   assert.equal(await store.processGiftEvent(await store.eventSettings(base,late),late),'processed');
   assert.deepEqual((await store.testCheckoutContext('community-one')).funding,{raised:50,gifts:1});
   assert.deepEqual((await store.testCheckoutContext('community-two')).funding,{raised:0,gifts:0});
   const before=providerCalls;assert.equal(await store.eventSettings(base,{...early,account:'acct_Foreign'}),null);assert.equal(providerCalls,before);
   refund=7500;const full={...early,id:'evt_FullRefund'};assert.equal(await store.processGiftEvent(await store.eventSettings(base,full),full),'processed');
   assert.deepEqual((await store.testCheckoutContext('community-one')).funding,{raised:0,gifts:0});
   assert.equal((await store.giftStatus(one,'community-one',attempt.id)).state,'refunded');
   await admin.query("UPDATE ff_organizer_dispatch.ff_organization_campaigns SET status='suspended' WHERE campaign_slug=$1",['community-one']);
   assert.equal(await store.mappedSettings('community-one'),null);
   const historical=await store.ownedAttemptSettings(base,'community-one',attempt.id);
   assert.equal(historical.account,'acct_One');
   const receipt=await store.receiptRecord(historical,'community-one',attempt.id);
   assert.equal(receipt.state,'refunded');assert.equal(receipt.charge_id,'ch_One');
   assert.equal(await store.receiptRecord(two,'community-two',attempt.id),null);
   assert.equal(await store.receiptRecord({...historical,origin:'https://different.invalid'},'community-one',attempt.id),null);
   for(let n=1;n<12;n++)assert.ok(await store.receiptRecord(historical,'community-one',attempt.id));
   await assert.rejects(store.receiptRecord(historical,'community-one',attempt.id),{status:429});
   assert.equal(Number((await admin.query('SELECT count(*) FROM ff_donations_connect_test.events')).rows[0].count),3);
   await assert.rejects(runtime.query('UPDATE ff_organizer_dispatch.ff_organizations SET display_name=$1',['forged']),{code:'42501'});
   const dump=path.join(config.host,'synthetic-financial.dump');
   const pg=(name,args)=>execFileSync(process.env.FF_TEST_PG_BIN ? path.join(process.env.FF_TEST_PG_BIN,name):name,args,{timeout:60000,stdio:'pipe',env:{PATH:process.env.PATH,LD_LIBRARY_PATH:process.env.LD_LIBRARY_PATH??''}});
   const connection=['-h',config.host,'-p',String(config.port),'-U',config.user];
   pg('pg_dump',[...connection,'-Fc','-f',dump,config.database]);
   await admin.query('CREATE DATABASE ff_financial_restore TEMPLATE template0');
   pg('pg_restore',[...connection,'--exit-on-error','--single-transaction','-d','ff_financial_restore',dump]);
   const restored=new Pool({...config,database:'ff_financial_restore',options:'-c role=fixture_payment_runtime'});
   try {
    for(const table of ['campaigns','attempts','events','rate_limits','schema_version']){
     const sql=`SELECT to_jsonb(t) AS row FROM ff_donations_connect_test.${table} t ORDER BY to_jsonb(t)::text`;
     assert.deepEqual((await restored.query(sql)).rows,(await runtime.query(sql)).rows,`restored ${table}`);
    }
    assert.deepEqual((await restored.query('SELECT organization_id,connected_account FROM ff_connect_sandbox.connections ORDER BY organization_id')).rows,(await runtime.query('SELECT organization_id,connected_account FROM ff_connect_sandbox.connections ORDER BY organization_id')).rows);
    await assert.rejects(restored.query('UPDATE ff_organizer_dispatch.ff_organizations SET display_name=$1',['forged']),{code:'42501'});
    await assert.rejects(restored.query('DELETE FROM ff_donations_connect_test.events'),{code:'42501'});
    // Rebind only the synthetic store to the restored database, preserving the source.
    const originalPool=runtime;
    runtime=restored;delete globalThis.ffConnectGiftPool;
    try {
     assert.equal(await store.mappedSettings('community-one'),null);
     const recovered=await store.ownedAttemptSettings(base,'community-one',attempt.id);
     assert.equal(recovered.account,'acct_One');
     assert.equal((await store.giftStatus(recovered,'community-one',attempt.id)).state,'refunded');
     assert.equal(await store.receiptRecord(two,'community-two',attempt.id),null);
     assert.equal(await store.processGiftEvent(await store.eventSettings(base,full),full),'duplicate');
     assert.equal(Number((await restored.query('SELECT count(*) FROM ff_donations_connect_test.events')).rows[0].count),3);
    } finally {runtime=originalPool;delete globalThis.ffConnectGiftPool;}
   } finally {await restored.end();}
   console.log('Synthetic financial ledger, routing, deduplication and permissions restored.');

  }finally{if(runtime)await runtime.end();delete globalThis.ffConnectGiftPool;await admin.end();}
 });
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../cli/campaign-loader.mjs';
const { campaignImpactPreview:impact }=loadSource('src/components/campaign/campaign-gift-review-copy.ts');
test('approved impact descriptions remain consistent in all valid modes and are tenant scoped',()=>{
 for(const mode of ['preview','test','live']){assert.equal(impact('connect-atx-elite',mode)[300].label,'Coach travel support');assert.equal(impact('connect-atx-elite',mode)[500].label,'Player scholarships');assert.equal(impact('other',mode),undefined);}
 assert.equal(impact('connect-atx-elite','invalid'),undefined);
});
const {sessionForm}=loadSource('src/server/donations/live/stripe.ts');
const settings={key:'sk_live_fixture',origin:'https://getfuturefunded.com',account:'acct_Flagship',tenants:{'connect-atx-elite':'org-one'}};
const campaign={slug:'connect-atx-elite',organization:'Connect ATX Elite'};
test('direct and connected live checkout explicitly request receipts without using email in routing metadata',()=>{
 for(const extra of [{},{connectedPlatform:'acct_Platform',account:'acct_Independent'}]){
 const form=new URLSearchParams(sessionForm({...settings,...extra},campaign,{amountCents:7500,donorEmail:'donor@example.invalid'},'attempt',1800000000));
 assert.equal(form.get('payment_intent_data[receipt_email]'),'donor@example.invalid');assert.equal(form.get('customer_email'),'donor@example.invalid');
 for(const [k,v]of form)if(k.includes('metadata'))assert.notEqual(v,'donor@example.invalid');}
});
test('blank email is not submitted as a receipt destination',()=>{
 const p=new URLSearchParams(sessionForm(settings,campaign,{amountCents:100,donorEmail:''},'attempt',1800000000));assert.equal(p.has('payment_intent_data[receipt_email]'),false);assert.equal(p.has('customer_email'),false);
});
test('release identity allows hosted preview and production with valid public identity only',async()=>{
 const before=process.env.VERCEL_ENV;
 const id={release:'V2R1',sourceSha256:'a'.repeat(64),revision:'b'.repeat(40),secret:'PRIVATE'};
 const {GET}=loadSource('src/app/api/release/route.ts',{'@/server/release/identity.json':id});
 try {
  for(const environment of ['production','preview']){
   process.env.VERCEL_ENV=environment;
   id.sourceSha256='a'.repeat(64);
   const response=await GET();
   assert.equal(response.status,200);
   assert.deepEqual(await response.json(),{
    release:id.release,revision:id.revision,sourceSha256:id.sourceSha256
   });
   assert.match(response.headers.get('cache-control'),/no-store/);
   assert.match(response.headers.get('x-robots-tag'),/noindex/);
   for(const invalid of ['', 'UNINSTALLED', 'a'.repeat(63), 'g'.repeat(64)]){
    id.sourceSha256=invalid;
    const denied=await GET();
    assert.equal(denied.status,503);
    assert.deepEqual(await denied.json(),{error:'Release identity unavailable.'});
   }
  }
  id.sourceSha256='a'.repeat(64);
  for(const environment of ['development','test','',undefined]){
   if(environment===undefined)delete process.env.VERCEL_ENV;
   else process.env.VERCEL_ENV=environment;
   assert.equal((await GET()).status,503);
  }
 } finally {
  if(before===undefined)delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV=before;
 }
});


test('payment metadata matches explicit Stripe mode',()=>{
  for(const mode of ['test','live']){
    const form = new URLSearchParams(sessionForm(
      {...settings,key:'sk_'+mode+'_fixture'},
      campaign,
      {amountCents:15000,donorEmail:'donor@example.invalid'},
      'attempt',
      1800000000
    ));

    assert.equal(form.get('metadata[ff_mode]'),mode);
    assert.equal(
      form.get('payment_intent_data[metadata][ff_mode]'),
      mode
    );
    assert.equal(
      form.get('payment_intent_data[receipt_email]'),
      'donor@example.invalid'
    );
  }
});

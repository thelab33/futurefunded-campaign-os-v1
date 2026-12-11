import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID, createHmac } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, writeFile, realpath, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, expect } from '@playwright/test';
import { Pool } from 'pg';
import disposable from '../organizer/disposable-postgres.cjs';
import { copyApplication, socketUrl } from '../browser-acceptance/organizer-runner.mjs';

const root=process.cwd();
const {withDisposablePostgres,provisionAuthority}=disposable;
async function port(){const server=createServer();server.listen(0,'127.0.0.1');await once(server,'listening');const value=server.address().port;await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));return value;}
async function deadline(work,ms,label){const signal=AbortSignal.timeout(ms);return Promise.race([work,once(signal,'abort').then(()=>{throw Error(`${label} timed out`);})]);}

// The real authority trigger requires the operation lock on the same backend
// and in the same transaction as every configuration mutation. Do not disable it.
async function withCampaignAuthority(pool,slugs,work){
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  for(const slug of [...new Set(slugs)].sort()){
   const {rows}=await client.query('SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation($1) AS locked',[slug]);
   assert.equal(rows[0]?.locked,true,`Fixture authority unavailable: ${slug}`);
  }
  await work(client);
  await client.query('COMMIT');
 }catch(error){await client.query('ROLLBACK');throw error;}
 finally{client.release();}
}

// All provider operations are replaced ONLY inside a temporary copy. Session form,
// checkout validation, projection, routing, signature verification and SQL stay real.
const providerSource=`
  const stateFile=process.env.FF_GIVING_FIXTURE_PROVIDER!;
  const file=await import('node:fs/promises');
  const state=JSON.parse(await file.readFile(stateFile,'utf8'));
  if(s.account!=='acct_One'&&s.account!=='acct_Two')throw Error('Unknown fixture account');
  if(route==='/v1/checkout/sessions'&&typeof form==='string'){
    const p=new URLSearchParams(form), id=p.get('client_reference_id')!;
    if(key!=='ff-connect-test:'+s.account+':'+id)throw Error('Wrong idempotency key');
    const metadata=Object.fromEntries([...p].filter(([k])=>/^metadata\\[[^\\]]+\\]$/.test(k)).map(([k,v])=>[k.slice(9,-1),v]));
    if(metadata.ff_account!==s.account||metadata.ff_platform!==s.platform||metadata.ff_attempt!==id||p.get('line_items[0][price_data][currency]')!=='usd')throw Error('Wrong fixture payment routing');
    const sid='cs_test_'+id.replaceAll('-','');
    const existing=state.sessions[sid];if(existing){if(existing.form!==form)throw Error('Changed retry form');return existing.session as T;}
    const session={id:sid,object:'checkout.session',livemode:false,mode:'payment',currency:'usd',amount_total:Number(p.get('line_items[0][price_data][unit_amount]')),client_reference_id:id,metadata,status:'open',payment_status:'unpaid',payment_intent:null,url:'https://checkout.stripe.com/c/pay/'+sid,expires_at:Number(p.get('expires_at'))};
    state.sessions[sid]={session,form};await file.writeFile(stateFile,JSON.stringify(state));return session as T;
  }
  if(route.startsWith('/v1/checkout/sessions/')&&form===undefined){const sid=route.split('/').at(-1)!.split('?')[0];const item=state.sessions[sid];if(!item||item.session.metadata.ff_account!==s.account)throw Error('Wrong fixture session');return item.session as T;}
  if(route.startsWith('/v1/disputes?')&&form===undefined)return {object:'list',has_more:false,data:[]} as T;
  if(route.startsWith('/v1/charges/')&&form===undefined){const chargeId=route.split('/').at(-1);for(const item of Object.values(state.sessions) as {session:StripeSession}[]){const session=item.session, intent=session.payment_intent;if(session.metadata.ff_account!==s.account||!intent||typeof intent==='string')continue;const charge=intent.latest_charge;if(charge&&typeof charge!=='string'&&charge.id===chargeId)return charge as T;}throw Error('Wrong fixture charge');}
  throw Error('Unexpected fixture provider operation');
`;

test('Published campaign to checkout: actual Next routes, public resolver, browser and signed ledger events; synthetic provider only',{timeout:240000},async t=>{
 await withDisposablePostgres(async config=>{
  const admin=new Pool({...config,options:'-c search_path=ff_organizer_dispatch'});let browser,child,temporary,exited;let log='';
  const secret=randomBytes(32).toString('hex'), webhookSecret=randomBytes(32).toString('hex');
  const slug='community-one',other='community-two';
  try{
   await provisionAuthority(admin);
   for(const name of ['organizer-provisioning-c071.sql','organizer-configuration-audit-c071.sql','organizer-campaign-copy-draft-v1.sql','organizer-campaign-copy-audit-v2.sql','organizer-campaign-brand-v1.sql','organizer-campaign-media-v1.sql','organizer-campaign-publication-v1.sql','connect-sandbox-v1.sql','donations-connect-test.sql'])await admin.query(await readFile(path.join(root,'db/migrations',name),'utf8'));
   await admin.query(`ALTER ROLE ff_campaign_public_reader LOGIN;
    CREATE ROLE fixture_payment_runtime LOGIN;
    GRANT USAGE ON SCHEMA ff_organizer_dispatch,ff_connect_sandbox,ff_donations_connect_test TO fixture_payment_runtime;
    GRANT SELECT ON ff_organizer_dispatch.ff_organizations,ff_organizer_dispatch.ff_organization_campaigns,ff_connect_sandbox.connections TO fixture_payment_runtime;
    GRANT SELECT ON ff_donations_connect_test.schema_version TO fixture_payment_runtime;
    GRANT SELECT,INSERT ON ff_donations_connect_test.campaigns,ff_donations_connect_test.events TO fixture_payment_runtime;
    GRANT SELECT,INSERT,UPDATE ON ff_donations_connect_test.attempts,ff_donations_connect_test.rate_limits TO fixture_payment_runtime;
    INSERT INTO ff_organizer_dispatch.ff_organizations(id,slug,display_name) VALUES ('org-one','org-one','Community One'),('org-two','org-two','Community Two');
    INSERT INTO ff_organizer_dispatch.ff_organization_campaigns(campaign_slug,organization_id) VALUES ('community-one','org-one'),('community-two','org-two');`);
   await withCampaignAuthority(admin,[slug,other],async client=>{
    await client.query(`INSERT INTO ff_organizer_dispatch.ff_campaign_configuration(campaign_slug,organization_id,display_name,headline,summary,goal_cents,visibility) VALUES
     ('community-one','org-one','Community Fund','Build a neighborhood gathering place','Help our neighborhood thrive.',400000,'published'),
     ('community-two','org-two','Second Community Fund','Help our second neighborhood','A separate campaign.',300000,'published');`);
   });
   // Prove that the lock was released and the trigger still denies an unlocked write.
   await assert.rejects(admin.query('UPDATE ff_organizer_dispatch.ff_campaign_configuration SET visibility=visibility WHERE campaign_slug=$1',[slug]),error=>error.code==='42501'&&error.message==='Campaign authority lock is required');
   t.diagnostic('Both campaign seeds use the existing authority protocol; unlocked mutation denied.');
   await admin.query(`INSERT INTO ff_connect_sandbox.connections(organization_id,reservation_id,platform_account,connected_account,created_by) VALUES ('org-one',$1,'acct_Platform','acct_One','fixture'),('org-two',$2,'acct_Platform','acct_Two','fixture')`,[randomUUID(),randomUUID()]);
   await mkdir(path.join(root,'.next'),{recursive:true});temporary=await mkdtemp(path.join(root,'.next/ff-giving-journey-'));
   copyApplication(temporary);
   const p=await port(),origin=`http://127.0.0.1:${p}`,stateFile=path.join(temporary,'provider.json'),modeFile=path.join(temporary,'payment-mode');
   await writeFile(stateFile,JSON.stringify({sessions:{}}));await writeFile(modeFile,'hosted-connect');
   const edit=async(name,change)=>{const filename=path.join(temporary,name);const original=await readFile(filename,'utf8');const changed=change(original);assert.notEqual(original,changed,`Fixture contract changed: ${name}`);await writeFile(filename,changed);};
   await edit('src/app/layout.tsx',s=>s.replace('import { Geist, Geist_Mono } from "next/font/google";','import localFont from "next/font/local";').replace(/Geist(?:_Mono)?\(\{/g,'localFont({').replaceAll('subsets: ["latin"],','src: "../components/home/fonts/dm-sans.woff2",'));
   const modules=await realpath(path.join(root,'node_modules'));let bundlerRoot=temporary;while(!modules.startsWith(bundlerRoot+path.sep))bundlerRoot=path.dirname(bundlerRoot);
   await edit('next.config.ts',s=>s.replace('devIndicators: false,',`devIndicators: false, turbopack: {root:${JSON.stringify(bundlerRoot)}},`));
   // The hosted environment gate is deliberately not tested here; it was not weakened in application source.
   await edit('src/server/donations/runtime-policy.ts',s=>{const a=s.indexOf('export function donationRuntime('),b=s.indexOf('export function previewDonationDenied(');assert.ok(a>0&&b>a);return s.slice(0,a)+`import {readFileSync} from 'node:fs';export function donationRuntime():DonationRuntime{return readFileSync(process.env.FF_GIVING_FIXTURE_MODE!,'utf8') as DonationRuntime;}\n`+s.slice(b);});
   await writeFile(path.join(temporary,'src/server/connect-payments-sandbox/config.ts'),`export const stripeVersion='fixture'; export function baseSettings(){return {origin:process.env.FF_GIVING_FIXTURE_ORIGIN!,databaseUrl:process.env.FF_GIVING_FIXTURE_DB!,secret:process.env.FF_GIVING_FIXTURE_SECRET!,webhookSecret:process.env.FF_GIVING_FIXTURE_WEBHOOK!,platform:'acct_Platform',key:'sk_'+'test_FixtureOnly'};}`);
   await edit('src/server/connect-payments-sandbox/stripe.ts',s=>{const a=s.indexOf('  if(!/^sk_test_'),b=s.indexOf('\nexport function checkoutURL');assert.ok(a>0&&b>a);return s.slice(0,a)+providerSource+'}\nexport async function verifyAccount(s:PaymentSettings){if(s.platform!=="acct_Platform"||!["acct_One","acct_Two"].includes(s.account))throw Error("Wrong fixture account");}\n'+s.slice(b);});
   child=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'dev','--turbopack','--hostname','127.0.0.1','--port',String(p)],{cwd:temporary,detached:true,env:{PATH:process.env.PATH,HOME:temporary,NODE_ENV:'development',NEXT_TELEMETRY_DISABLED:'1',RAYON_NUM_THREADS:'2',FF_GIVING_FIXTURE_ORIGIN:origin,FF_GIVING_FIXTURE_DB:socketUrl(config,'fixture_payment_runtime'),FF_GIVING_FIXTURE_SECRET:secret,FF_GIVING_FIXTURE_WEBHOOK:webhookSecret,FF_GIVING_FIXTURE_PROVIDER:stateFile,FF_GIVING_FIXTURE_MODE:modeFile,FF_CAMPAIGN_PUBLIC_DATABASE_URL:socketUrl(config,'ff_campaign_public_reader'),FF_LIVE_CHECKOUT_ENABLED:'0',FF_TEST_CHECKOUT_ENABLED:'0'},stdio:['ignore','pipe','pipe']});
   exited=once(child,'exit');for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-8000);});
   for(let i=0;i<150&&!log.includes('Ready in');i++){assert.equal(child.exitCode,null);assert.equal(child.signalCode,null);await delay(200);}assert.match(log,/Ready in/);
   browser=await chromium.launch({headless:true,timeout:15000});
   const donor=await browser.newContext({viewport:{width:390,height:900},serviceWorkers:'block'}),outsider=await browser.newContext({serviceWorkers:'block'});
   for(const context of [donor,outsider]){context.setDefaultTimeout(15000);context.setDefaultNavigationTimeout(25000);await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin===origin)return route.continue();if(url.origin==='https://checkout.stripe.com'&&url.pathname.startsWith('/c/pay/cs_test_'))return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Simulated checkout destination</title><h1>Simulated checkout destination</h1>'});return route.abort();});}
   const post=(context,route,data,source=origin)=>context.request.post(origin+route,{data,headers:{origin:source},timeout:25000});
   const checkout='/api/donations/checkout',webhook='/api/donations/webhook';
   const payload={campaignSlug:slug,amountCents:7500,purposeId:'shared-season-fund',frequency:'one_time',donorName:'',donorEmail:'',anonymous:true,sourceRef:'campaign',sourceChannel:'web',requestToken:randomUUID()};
   await writeFile(modeFile,'preview');assert.equal((await post(donor,checkout,payload)).status(),503);
   await writeFile(modeFile,'hosted-connect');assert.equal((await post(donor,checkout,payload,'https://foreign.invalid')).status(),403);
   assert.equal((await post(donor,checkout,{...payload,stripeAccount:'acct_Two'})).status(),400);
   assert.equal((await post(donor,checkout,{...payload,campaignSlug:'not-a-campaign'})).status(),404);
   const page=await donor.newPage();await page.goto(origin+'/c/'+slug);
   await expect(page.getByRole('heading',{name:'Build a neighborhood gathering place',exact:true})).toBeVisible();
   await expect(page.locator('[data-funding-summary]')).toHaveAttribute('data-funding-state','unavailable');
   await page.locator('[data-donate-entry]').click();
   const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();
   await dialog.getByLabel('Custom gift amount in dollars').fill('75');await dialog.locator('[data-inline-gift-review]').click();
   await expect(dialog.getByRole('heading',{name:'Review your test gift.'})).toBeVisible();
   const submit=dialog.getByRole('button',{name:'Continue to Stripe test checkout'});await expect(submit).toBeEnabled({timeout:25000});
   // Capture the real HTTP response before releasing it to the client. Reading a
   // Chromium Response after window.location changes races document navigation.
   // No mock response, extra checkout POST, or altered payment payload is used.
   let resolveCheckout,rejectCheckout;
   const captured=new Promise((resolve,reject)=>{resolveCheckout=resolve;rejectCheckout=reject;});
   const captureCheckout=async route=>{
    if(route.request().method()!=='POST')return route.fallback();
    let response;
    try{
     const sent=route.request().postDataJSON();
     response=await route.fetch({maxRedirects:0,maxRetries:0,timeout:25000});
     const status=response.status(),result=await response.json();
     await route.fulfill({response});
     resolveCheckout({status,result,sent});
    }catch(error){rejectCheckout(error);await route.abort().catch(()=>{});}
    finally{if(response)await response.dispose();}
   };
   await page.route(origin+checkout,captureCheckout);
   const [{status:checkoutStatus,result,sent}]=await Promise.all([deadline(captured,35000,'Checkout HTTP response capture'),submit.click()]);
   await page.unroute(origin+checkout,captureCheckout);
   assert.equal(checkoutStatus,200);
   assert.equal(sent.amountCents,7500);assert.equal(sent.campaignSlug,slug);assert.equal(sent.anonymous,true);assert.equal(sent.donorEmail,'');assert.equal(result.mode,'test');
   await expect(page.getByRole('heading',{name:'Simulated checkout destination'})).toBeVisible();
   t.diagnostic('Browser checkout response captured before navigation; simulated destination reached.');
   const attempt=result.checkout.attemptId;const row=(await admin.query('SELECT * FROM ff_donations_connect_test.attempts WHERE id=$1',[attempt])).rows[0];assert.equal(row.state,'pending');assert.equal(row.stripe_account,'acct_One');assert.equal(row.tenant_id,'org-one');assert.equal(row.amount_cents,7500);
   const retry=await post(donor,checkout,sent);assert.equal(retry.status(),200);assert.equal((await retry.json()).checkout.attemptId,attempt);
   assert.equal((await post(donor,checkout,{...sent,amountCents:7600})).status(),409);
   const ownPath='/c/'+slug+'/gift?attempt='+attempt;
   await page.goto(origin+ownPath+'&state=cancelled');await expect(page.getByRole('heading',{name:'You left checkout.'})).toBeVisible();
   await expect(page.getByRole('link',{name:'Resume this test checkout'})).toBeVisible();
   await page.goto(origin+ownPath+'&state=returned');await expect(page.getByRole('heading',{name:'Confirmation is still pending.'})).toBeVisible();
   const status='/api/donations/status?campaign='+slug+'&attempt='+attempt;assert.equal((await outsider.request.get(origin+status)).status(),404);
   assert.equal((await donor.request.get(origin+status.replace(slug,other))).status(),404);
   t.diagnostic('Checkout reservation, idempotent retry, cancellation, pending state and ownership checks passed.');
   const second=await post(outsider,checkout,{...payload,campaignSlug:other,requestToken:randomUUID()});assert.equal(second.status(),200);const secondId=(await second.json()).checkout.attemptId;
   assert.equal((await admin.query('SELECT stripe_account FROM ff_donations_connect_test.attempts WHERE id=$1',[secondId])).rows[0].stripe_account,'acct_Two');
   const state=JSON.parse(await readFile(stateFile,'utf8'));const session=state.sessions[row.stripe_session_id].session;
   const pi='pi_FixtureOne',ch='ch_FixtureOne';session.status='complete';session.payment_status='paid';session.payment_intent={id:pi,object:'payment_intent',livemode:false,currency:'usd',status:'succeeded',amount:7500,amount_received:7500,metadata:session.metadata,latest_charge:{id:ch,object:'charge',livemode:false,paid:true,captured:true,currency:'usd',amount:7500,amount_captured:7500,amount_refunded:0,payment_intent:pi,receipt_url:'https://pay.stripe.com/receipts/payment/Fixture123'}};
   await writeFile(stateFile,JSON.stringify(state));
   const event={object:'event',id:'evt_FixtureCompleted',livemode:false,account:'acct_One',type:'checkout.session.completed',data:{object:{id:session.id,object:'checkout.session',metadata:session.metadata,payment_intent:pi}}};
   async function send(event,valid=true){const body=JSON.stringify(event),ts=String(Math.floor(Date.now()/1000)),signature=createHmac('sha256',webhookSecret).update(ts+'.'+body).digest('hex');return donor.request.post(origin+webhook,{data:body,headers:{'content-type':'application/json','stripe-signature':`t=${ts},v1=${valid?signature:'0'.repeat(64)}`},timeout:25000});}
   assert.equal((await send(event,false)).status(),400);
   assert.equal((await send({...event,id:'evt_Foreign',account:'acct_Two'})).status(),200);
   assert.equal((await admin.query('SELECT state FROM ff_donations_connect_test.attempts WHERE id=$1',[attempt])).rows[0].state,'pending');
   const completed=await send(event);assert.equal(completed.status(),200);assert.equal((await completed.json()).outcome,'processed');assert.equal((await (await send(event)).json()).outcome,'duplicate');
   t.diagnostic('Second account routing, invalid signature, foreign event and duplicate delivery checks passed.');
   const refresh=page.getByRole('button',{name:'Refresh test confirmation'});if(await refresh.isVisible()&&await refresh.isEnabled())await refresh.click();
   await expect(page.getByRole('heading',{name:'Your test gift is confirmed.'})).toBeVisible({timeout:25000});
   await page.getByRole('button',{name:'Find test receipt'}).click();await expect(page.getByRole('link',{name:'Open Stripe test receipt'})).toBeVisible({timeout:20000});
   const code=await page.getByLabel('Private receipt recovery code').inputValue();assert.match(code,/^ffr1\.test\./);
   assert.equal((await admin.query('SELECT gross_cents FROM ff_donations_connect_test.attempts WHERE id=$1',[attempt])).rows[0].gross_cents,7500);
   t.diagnostic('Verified confirmation and receipt retrieval passed.');
   // Simulated provider reports a partial refund; actual ledger handles the event.
   session.payment_intent.latest_charge.amount_refunded=2500;await writeFile(stateFile,JSON.stringify(state));
   const refunded={...event,id:'evt_FixtureRefund',type:'charge.refunded',data:{object:{id:ch,object:'charge',payment_intent:pi}}};
   assert.equal((await (await send(refunded)).json()).outcome,'processed');
   assert.equal((await admin.query('SELECT gross_cents-refunded_cents-disputed_cents AS net FROM ff_donations_connect_test.attempts WHERE id=$1',[attempt])).rows[0].net,5000);
   assert.equal((await admin.query('SELECT gross_cents FROM ff_donations_connect_test.attempts WHERE id=$1',[secondId])).rows[0].gross_cents,0);
   const secondRow=(await admin.query('SELECT stripe_session_id FROM ff_donations_connect_test.attempts WHERE id=$1',[secondId])).rows[0];
   const secondSession=state.sessions[secondRow.stripe_session_id].session;
   secondSession.status='expired';await writeFile(stateFile,JSON.stringify(state));
   const expired={object:'event',id:'evt_FixtureExpired',livemode:false,account:'acct_Two',type:'checkout.session.expired',data:{object:{id:secondSession.id,object:'checkout.session',metadata:secondSession.metadata}}};
   const expiry=await send(expired);assert.equal(expiry.status(),200);assert.equal((await expiry.json()).outcome,'processed');
   const secondStatus=await outsider.request.get(origin+'/api/donations/status?campaign='+other+'&attempt='+secondId);
   assert.equal(secondStatus.status(),200);const secondGift=(await secondStatus.json()).gift;assert.equal(secondGift.state,'expired');assert.equal(secondGift.resumeURL,null);

   t.diagnostic('Partial refund and second-account expiration passed.');
   await page.goto(origin+'/c/'+slug);await expect(page.locator('[data-funding-summary]')).toHaveAttribute('data-funding-state','unavailable'); // Test money must not appear as live fundraising.
   await withCampaignAuthority(admin,[slug],async client=>{
    await client.query("UPDATE ff_organizer_dispatch.ff_campaign_configuration SET visibility='private',revision=revision+1,updated_at=now() WHERE campaign_slug=$1",[slug]);
   });
   assert.equal((await donor.request.get(origin+'/c/'+slug)).status(),404);assert.equal((await post(donor,checkout,{...payload,requestToken:randomUUID()})).status(),404);
   assert.equal((await post(donor,'/api/donations/recovery',{campaignSlug:slug})).status(),409);
   await page.goto(origin+ownPath);await expect(page.getByRole('heading',{name:'Your test gift is confirmed.'})).toBeVisible();
   const recovery=await post(outsider,'/api/donations/receipt',{recoveryCode:code});assert.equal(recovery.status(),200);assert.equal((await recovery.json()).mode,'test');
   assert.equal(Number((await admin.query('SELECT count(*) FROM ff_donations_connect_test.events')).rows[0].count),3);
   t.diagnostic('Actual publication resolver, campaign drawer, checkout, restricted PostgreSQL, signed webhook, duplicate, refund, receipt, withdrawal and second tenant passed. No external payment calls. Provider and hosted runtime configuration simulated.');
  }catch(error){t.diagnostic(log.replaceAll(temporary??'[fixture]','[fixture]').replace(/token=[^&\s]+/g,'token=[redacted]'));throw error;}
  finally{if(browser)await deadline(browser.close(),8000,'Browser shutdown').catch(()=>{});if(child&&child.exitCode===null&&child.signalCode===null){try{process.kill(-child.pid,'SIGTERM');}catch{}try{await deadline(exited,8000,'Next shutdown');}catch{try{process.kill(-child.pid,'SIGKILL');}catch{}await deadline(exited,4000,'Next forced shutdown').catch(()=>{});}}await admin.end();if(temporary)await rm(temporary,{recursive:true,force:true});}
 });
});

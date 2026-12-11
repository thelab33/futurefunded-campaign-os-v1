const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');

// The actual production modules run against entirely in-memory database and Stripe adapters.
// Unknown imports and provider calls fail; neither real credentials nor networking are used.
const root=path.resolve(__dirname,'../..');
const origin='https://getfuturefunded.com',slug='community-one',tenant='org-one';
const account='acct_Connected',platform='acct_Platform',flagship='acct_Flagship';
const reservation='12345678-1234-4234-8234-123456789abc';
const campaign={slug,organization:'Community One',capabilities:{donations:true}};
const sessionId='cs_live_Fixture', intentId='pi_Fixture', chargeId='ch_Fixture';
const receiptURL='https://pay.stripe.com/receipts/payment/Fixture';
const gift={campaignSlug:slug,amountCents:7500,purposeId:'shared-season-fund',frequency:'one_time',donorName:'',donorEmail:'',anonymous:true,sourceRef:'campaign',sourceChannel:'web',requestToken:reservation};
function fixture(overrides={}){
  const dbHost='ep-fixture.us-east-1.aws.neon.tech';
  const dbURL=(role,pw)=>`postgresql://${role}:${pw}@${dbHost}/futurefunded_prod?sslmode=verify-full`;
  const e={NODE_ENV:'production',FF_PAYMENT_MODE:'live',FF_LIVE_RECIPIENT_NAME:'Flagship Legal',FF_LIVE_SUPPORT_EMAIL:'support@example.invalid',FF_LIVE_PRIVACY_URL:origin+'/privacy',FF_LIVE_TERMS_URL:origin+'/terms',FF_LIVE_CHECKOUT_ENABLED:'1',FF_PRODUCTION_TEST_CHECKOUT_ENABLED:'0',VERCEL:'1',VERCEL_ENV:'production',VERCEL_PROJECT_ID:'prj_fixture',FF_PRODUCTION_ORGANIZER_PROJECT_ID:'prj_fixture',
    FF_PRODUCTION_ORGANIZER_DB_HOST:dbHost,FF_PRODUCTION_ORGANIZER_DB_NAME:'futurefunded_prod',
    FF_LIVE_CHECKOUT_DATABASE_URL:dbURL('payment','fixture'),FF_LIVE_CHECKOUT_TENANTS:JSON.stringify({'connect-atx-elite':'org-flagship'}),FF_LIVE_CHECKOUT_ORIGIN:origin,
    FF_LIVE_STRIPE_KEY:'sk_live_'+'DirectFixture',FF_LIVE_STRIPE_ACCOUNT:flagship,FF_LIVE_STRIPE_WEBHOOK_SECRET:'whsec_'+'DirectFixture',FF_LIVE_STRIPE_WEBHOOK_ID:'we_Direct',FF_LIVE_CHECKOUT_SECRET:'a'.repeat(64),
    FF_LIVE_CONNECTED_RUNTIME_ENABLED:'1',FF_LIVE_CONNECTED_DB_VERIFIED:'1',FF_LIVE_CONNECTED_STRIPE_KEY:'sk_live_'+'PlatformFixture',FF_LIVE_CONNECTED_PLATFORM_ACCOUNT:platform,FF_LIVE_CONNECTED_WEBHOOK_SECRET:'whsec_'+'ConnectedFixture',FF_LIVE_CONNECTED_WEBHOOK_ID:'we_Connected',FF_LIVE_CONNECTED_WEBHOOK_VERIFIED:'1',FF_LIVE_CONNECTED_CHECKOUT_ENABLED:'1',
    FF_PRODUCTION_FINANCIAL_REPORTING_ENABLED:'1',FF_PRODUCTION_FINANCIAL_READER_VERIFIED:'1',FF_PRODUCTION_FINANCIAL_READER_URL:dbURL('ff_live_financial_reader','reader'),...overrides};
  const controls={approved:true,public:true,owner:true,organization:tenant,ready:true,webhook:true,history:true,refund:0,dispute:0,paid:false};
  const calls=[],queries=[],events=new Map(),rows=[];let cookie,session;
  const mapping={tenant_id:tenant,campaign_slug:slug,stripe_account:account,platform_account:platform,reservation_id:reservation,launch_approved:true,recipient_label:'Community One Legal',support_email:'support@example.invalid',organization_id:tenant};
  const result=(rows=[])=>({rows,rowCount:rows.length});
  const runtime={origin,authUrl:dbURL('auth','auth'),dispatchUrl:dbURL('dispatch','dispatch'),publicUrl:dbURL('public','public')};
  const scopeRows=()=>controls.history?[mapping]:[];
  const query=async(sql,args=[])=>{
    sql=sql.replace(/\s+/g," ").replace(/,\s+/g,",").replace(/\s*=\s*/g,"=").replace(/\(\s+/g,"(").replace(/\s+\)/g,")").trim();
    queries.push({sql,args});
    if(/^(BEGIN|COMMIT|ROLLBACK|SET LOCAL)/.test(sql))return result();
    if(sql.includes('connected_checkout_scope')){
      if(!controls.approved||!controls.public||!controls.history)return result();
      return sql.trimStart().startsWith('SELECT 1')?result(args[0]===mapping.tenant_id&&args[1]===slug&&args[2]===mapping.stripe_account&&args[3]===mapping.recipient_label&&args[4]===platform?[{}]:[]):result(args[0]===slug&&args[1]===platform?[mapping]:[]);
    }
    if(sql.includes('connected_history_scope')){
      if(sql.includes('campaign_totals'))return result(scopeRows().filter(r=>args[0]===r.campaign_slug&&args[1]===r.tenant_id&&args[2]===r.stripe_account).map(()=>({net_cents:String(rows.reduce((a,r)=>a+r.gross_cents-r.refunded_cents-r.disputed_cents,0)),gifts:String(rows.filter(r=>r.gross_cents-r.refunded_cents-r.disputed_cents>0).length)})));
      if(sql.includes('JOIN ff_donations_live.attempts a'))return result(scopeRows().filter(r=>r.campaign_slug===args[0]&&r.platform_account===args[3]&&rows.some(a=>a.id===args[1]&&a.origin===args[2]&&a.campaign_slug===r.campaign_slug&&a.tenant_id===r.tenant_id&&a.stripe_account===r.stripe_account)));
      return result(scopeRows().filter(r=>r.platform_account===args[1]&&(sql.includes('WHERE stripe_account=')?r.stripe_account===args[0]:r.campaign_slug===args[0])));
    }
    if(sql.includes('rate_limits'))return result([{hits:1}]);
    if(sql.startsWith('INSERT INTO ff_donations_live.attempts')){
      const [id,tenant_id,campaign_slug,stripe_account,request_token,details_hash,amount_cents,donor_name,donor_email,anonymous,origin,stripe_form,expires]=args;
      if(!rows.some(r=>r.request_token===request_token&&r.tenant_id===tenant_id&&r.campaign_slug===campaign_slug))rows.push({id,tenant_id,campaign_slug,stripe_account,request_token,details_hash,amount_cents,donor_name,donor_email,anonymous,origin,stripe_form,expires_at:new Date(expires*1000),created_at:new Date(),stripe_session_id:null,checkout_url:null,state:'pending',gross_cents:0,refunded_cents:0,disputed_cents:0,verified_at:null,payment_intent_id:null,charge_id:null});
      return result();
    }
    if(sql.includes('SELECT * FROM ff_donations_live.attempts WHERE tenant_id=$1 AND campaign_slug=$2 AND request_token=$3'))return result(rows.filter(r=>r.tenant_id===args[0]&&r.campaign_slug===args[1]&&r.request_token===args[2]));
    if(sql.includes('SELECT * FROM ff_donations_live.attempts WHERE id=$1'))return result(rows.filter(r=>r.id===args[0]&&(args.length===1||r.stripe_account===args[1])));
    if(sql.includes('WHERE stripe_account=$1 AND origin=$2 AND (stripe_session_id='))return result(rows.filter(r=>r.stripe_account===args[0]&&r.origin===args[1]&&((args[2]&&r.stripe_session_id===args[2])||(args[3]&&r.payment_intent_id===args[3])||(args[4]&&r.charge_id===args[4]))));
    if(sql.includes('SELECT 1 FROM ff_donations_live.attempts WHERE stripe_account=$1'))return result(rows.filter(r=>r.stripe_account===args[0]).slice(0,1));
    if(sql.includes('SELECT event_type,object_id FROM ff_donations_live.events'))return result(events.has(args.join(':'))?[events.get(args.join(':'))]:[]);
    if(sql.startsWith('INSERT INTO ff_donations_live.events')){events.set(args.slice(0,2).join(':'),{event_type:args[2],object_id:args[3]});return result();}
    if(sql.startsWith('UPDATE ff_donations_live.attempts SET stripe_session_id=$2,checkout_url')){const row=rows.find(r=>r.id===args[0]);Object.assign(row,{stripe_session_id:args[1],checkout_url:args[2],expires_at:new Date(args[3]*1000)});return result();}
    if(sql.startsWith('UPDATE ff_donations_live.attempts SET stripe_session_id=$2,payment_intent_id')){const row=rows.find(r=>r.id===args[0]);Object.assign(row,{stripe_session_id:args[1],payment_intent_id:args[2],charge_id:args[3],state:args[4],gross_cents:args[5],refunded_cents:args[6],disputed_cents:args[7],verified_at:new Date()});return result();}
    if(sql.includes('FROM ff_donations_live.attempts WHERE tenant_id=$1 AND campaign_slug=$2 AND stripe_account=$3 AND id=$4'))return result(rows.filter(r=>r.tenant_id===args[0]&&r.campaign_slug===args[1]&&r.stripe_account===args[2]&&r.id===args[3]&&(args.length===4||r.origin===args[4])));
    if(sql.includes('FROM ff_donations_live.campaigns WHERE campaign_slug=$1'))return result(args[0]===slug&&args[1]===tenant&&args[2]===account?[{}]:[]);
    if(sql.includes('IS DISTINCT FROM'))return result(rows.filter(r=>r.campaign_slug===args[0]&&(r.tenant_id!==args[1]||r.stripe_account!==args[2])));
    if(sql.includes('FROM ff_donations_live.attempts WHERE campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3'))return result(rows.filter(r=>r.campaign_slug===args[0]&&r.tenant_id===args[1]&&r.stripe_account===args[2]));
    throw new Error('Unexpected fixture SQL: '+sql);
  };
  class Pool{on(){} query= query;async connect(){return {query,release(){}};}}
  function charge(){return {object:'charge',id:chargeId,payment_intent:intentId,livemode:true,paid:true,captured:true,currency:'usd',amount:7500,amount_captured:7500,amount_refunded:controls.refund,receipt_url:receiptURL};}
  const fetch=async(input,options)=>{
    const u=new URL(input),route=u.pathname,headers=options.headers,scope=headers['Stripe-Account'];
    calls.push({route,method:options.method,scope,body:options.body,headers});
    assert.equal(u.origin,'https://api.stripe.com');
    if(route==='/v1/account')return Response.json({object:'account',id:scope|| (headers.Authorization==='Bearer '+e.FF_LIVE_STRIPE_KEY?flagship:platform),charges_enabled:controls.ready,payouts_enabled:controls.ready});
    if(route.startsWith('/v2/core/accounts/')){
      assert.equal(scope,undefined);assert.equal(route,'/v2/core/accounts/'+account);
      return Response.json({object:'v2.core.account',id:account,livemode:true,closed:false,identity:{country:'us'},applied_configurations:['merchant'],metadata:{ff_mode:'live',ff_organization:tenant,ff_platform:platform,ff_reservation:reservation},dashboard:'full',defaults:{responsibilities:{fees_collector:'stripe',losses_collector:'stripe',requirements_collector:'stripe'}},configuration:{merchant:{capabilities:{card_payments:{status:controls.ready?'active':'pending'},stripe_balance:{payouts:{status:'active'}}}}},requirements:{entries:[]}});
    }
    if(route==='/v1/webhook_endpoints/we_Connected'){
      assert.equal(scope,undefined);
      return Response.json({object:'webhook_endpoint',id:'we_Connected',livemode:true,url:origin+'/api/donations/connect-webhook',status:controls.webhook?'enabled':'disabled',api_version:'2025-09-30.clover',enabled_events:controls.wildcard?['*']:[...load('src/server/donations/live/store.ts').supportedEvents]});
    }
    assert.equal(scope,account);
    if(route==='/v1/checkout/sessions'&&options.method==='POST'){
      const form=new URLSearchParams(options.body);const meta={};for(const [k,v] of form)if(k.startsWith('metadata['))meta[k.slice(9,-1)]=v;
      session={object:'checkout.session',id:sessionId,livemode:true,mode:'payment',currency:'usd',amount_total:Number(form.get('line_items[0][price_data][unit_amount]')),client_reference_id:form.get('client_reference_id'),metadata:meta,status:'open',payment_status:'unpaid',payment_intent:null,url:'https://checkout.stripe.com/c/pay/Fixture',expires_at:Number(form.get('expires_at'))};return Response.json(session);
    }
    if(route==='/v1/checkout/sessions/'+sessionId){const intent={object:'payment_intent',id:intentId,livemode:true,amount:7500,amount_received:7500,currency:'usd',status:'succeeded',metadata:session.metadata,latest_charge:charge()};return Response.json({...session,status:controls.paid?'complete':'open',payment_status:controls.paid?'paid':'unpaid',payment_intent:controls.paid?intent:null});}
    if(route==='/v1/disputes')return Response.json({object:'list',has_more:false,data:controls.dispute?[{id:'dp_Fixture',amount:controls.dispute,currency:'usd',status:'under_review',livemode:true}]:[]});
    if(route==='/v1/charges/'+chargeId)return Response.json(charge());
    if(route==='/v1/payment_intents/'+intentId)return Response.json({object:'payment_intent',id:intentId,livemode:true,metadata:session.metadata});
    throw Error('Unexpected fixture provider route: '+route);
  };
  const mods={
    'server-only':{},'node:crypto':crypto,pg:{Pool},'next/headers':{cookies:async()=>({set(_name,value){cookie=value;},get(){return cookie?{value:cookie}:undefined;}})},
    '@/server/organizer/production-publication-policy':{productionCampaignOperationEnabled:(s)=>s===slug&&controls.public},
    '@/server/connect-sandbox/config':{commercialConnectSettings:()=>{throw Error('Unexpected sandbox settings in live fixture');}},
    '@/server/organizer/provisioning-database':{getProvisioningDatabase:()=>{throw Error('Unexpected provisioning database in live fixture');}},
    '@/server/organizer/production-config':{productionOrganizerRuntimeConfig:()=>runtime},
    '@/server/campaigns/public-resolution':{resolvePublicCampaign:async s=>controls.public&&s===slug?{state:'published',persisted:true,campaign}:{state:'private'}},
    '@/data/campaigns':{getCampaign:()=>null},
    '@/server/connect-payments-sandbox/config':{baseSettings:()=>null},
    '@/server/connect-payments-sandbox/store':{},'@/server/connect-payments-sandbox/stripe':{},
    '@/server/organizer/authorized-runtime':{authorizedOrganizerRuntime:()=>runtime},
    '@/server/organizer/dispatch-database':{getOrganizerDispatchDatabase:()=>({transaction:async f=>f({query:async()=>result([{id:controls.organization,display_name:campaign.organization}])})})},
    '@/server/organizer/studio-session':{readVerifiedOrganizerIdentity:async()=>({actor:{subject:'fixture'}})},
    '@/server/organizer/campaign-authority':{readCampaignAuthority:async()=>controls.owner?'owner':'editor'},
  };
  const context=vm.createContext({URL,URLSearchParams,Buffer,Request,Response,Headers,AbortSignal,console:{error(){},log(){},warn(){}},process:{env:e},fetch,Date,setTimeout,clearTimeout});
  const loaded=new Map();
  function load(rel){
    const normalized=path.posix.normalize(rel);if(loaded.has(normalized))return loaded.get(normalized).exports;
    const filename=path.join(root,normalized),source=fs.readFileSync(filename,'utf8');
    const c=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS},reportDiagnostics:true});
    assert.equal((c.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,normalized);
    const mod={exports:{}};loaded.set(normalized,mod);
    function req(id){
      if(Object.hasOwn(mods,id))return mods[id];
      const r=id.startsWith('@/')?'src/'+id.slice(2):id.startsWith('.')?path.posix.join(path.posix.dirname(normalized),id):null;
      if(!r)throw Error('Unexpected import: '+id);
      if(Object.hasOwn(mods,'@/'+r.replace(/^src\//,'')))return mods['@/'+r.replace(/^src\//,'')];
      return load(r.endsWith('.ts')?r:r+'.ts');
    }
    vm.runInContext('(function(require,module,exports){'+c.outputText+'\n})',context,{filename})(req,mod,mod.exports);return mod.exports;
  }
  const post=(payload=gift,reqOrigin=origin)=>new Request(origin+'/api/donations/checkout',{method:'POST',headers:{origin:reqOrigin,'content-type':'application/json'},body:JSON.stringify(payload)});
  const checkout=()=>load('src/server/donations/live/checkout.ts').POST(post());
  const event=(type='checkout.session.completed',extra={})=>({id:'evt_Fixture',object:'event',type,livemode:true,account,data:{object:{object:'checkout.session',id:sessionId,metadata:session?.metadata||{},payment_intent:intentId}},...extra});
  const webhook=(ev=event(),key=e.FF_LIVE_CONNECTED_WEBHOOK_SECRET)=>{const raw=JSON.stringify(ev),t=Math.floor(Date.now()/1000),sig=`t=${t},v1=${crypto.createHmac('sha256',key).update(t+'.'+raw).digest('hex')}`;return load('src/app/api/donations/connect-webhook/route.ts').POST(new Request(origin+'/api/donations/connect-webhook',{method:'POST',headers:{'stripe-signature':sig},body:raw}));};
  return {e,controls,calls,queries,rows,events,mapping,load,post,checkout,event,webhook,mod:()=>load('src/server/donations/live/connected-runtime.ts'),getCookie:()=>cookie,setCookie:v=>{cookie=v;},getSession:()=>session};
}
const scope=(f)=>f.mod().connectedLiveBase();
const writes=f=>f.calls.filter(c=>c.method==='POST');
const response=async r=>{assert.equal(r.status,200,await r.clone().text());return r.json();};
const pay=async f=>{await response(await f.checkout());f.controls.paid=true;assert.equal((await response(await f.webhook())).outcome,'processed');return f.rows[0];};
test('runtime is disabled without explicit approval; preview and credential reuse fail closed',()=>{
  assert.ok(scope(fixture()));for(const change of [{FF_LIVE_CONNECTED_RUNTIME_ENABLED:'0'},{FF_LIVE_CONNECTED_DB_VERIFIED:'0'},{VERCEL_ENV:'preview'},{FF_LIVE_CONNECTED_STRIPE_KEY:'sk_test_Fixture'},{FF_LIVE_CONNECTED_WEBHOOK_SECRET:'whsec_DirectFixture'},{FF_LIVE_CONNECTED_WEBHOOK_ID:'we_Direct'},{FF_PRODUCTION_ORGANIZER_DB_NAME:'staging'}])assert.equal(scope(fixture(change)),null);
});
test('history scope rejects account substitution, foreign owner and duplicates',()=>{
  const f=fixture(),base=scope(f),r=f.mapping,m=f.mod();assert.equal(m.historicalScope(base,[r],account).tenants[slug],tenant);
  for(const bad of [{stripe_account:flagship},{stripe_account:platform},{platform_account:'acct_Foreign'},{campaign_slug:'connect-atx-elite'},{reservation_id:'bad'}])assert.equal(m.historicalScope(base,[{...r,...bad}],account),null);
  assert.equal(m.historicalScope(base,[r,r],account),null);assert.equal(m.historicalScope(base,[r,{...r,campaign_slug:'community-two',tenant_id:'other'}],account),null);
});
test('disabled checkout makes no Stripe or database request; history remains resolvable',async()=>{
  const f=fixture({FF_LIVE_CONNECTED_CHECKOUT_ENABLED:'0'});assert.equal(await f.mod().connectedCheckoutSettings(slug),null);assert.equal(f.calls.length,0);assert.equal(f.queries.length,0);assert.equal((await f.mod().connectedHistoricalSettings(slug)).account,account);assert.equal(f.calls.length,0);
});
test('direct Stripe transport is unscoped; Connect transport uses the exact account',async()=>{
  const f=fixture(),stripe=f.load('src/server/donations/live/stripe.ts'),base=scope(f);await stripe.verifyAccount(base.settings);await stripe.verifyAccount(f.mod().historicalScope(base,[f.mapping],account));assert.equal(f.calls[0].scope,undefined);assert.equal(f.calls[1].scope,undefined);assert.equal(f.calls[2].scope,account);await assert.rejects(stripe.verifyAccount({...base.settings,connectedPlatform:platform}));assert.equal(f.calls.length,3);
});
test('signature verification separates direct, connected, sandbox and stale events',()=>{
  const f=fixture(),p=f.load('src/server/donations/live/protocol.ts'),secret=f.e.FF_LIVE_CONNECTED_WEBHOOK_SECRET,now=1700000000;
  const sign=ev=>{const b=Buffer.from(JSON.stringify(ev));return [b,`t=${now},v1=${crypto.createHmac('sha256',secret).update(now+'.').update(b).digest('hex')}`];};
  const ev=f.event(),[b,s]=sign(ev);assert.equal(p.signedConnectedEvent(b,s,secret,now).account,account);assert.throws(()=>p.signedEvent(b,s,secret,now));assert.throws(()=>p.signedConnectedEvent(b,s,secret,now+301));assert.throws(()=>p.signedConnectedEvent(b,s,'other',now));
  const [b2,s2]=sign({...ev,livemode:false});assert.throws(()=>p.signedConnectedEvent(b2,s2,secret,now));
  const [b3,s3]=sign({...ev,account:undefined});assert.throws(()=>p.signedConnectedEvent(b3,s3,secret,now));assert.ok(p.signedEvent(b3,s3,secret,now));
});
test('connected checkout creates one scoped session, persists ownership and retries idempotently',async()=>{
  const f=fixture();const first=await response(await f.checkout());assert.equal(first.checkout.url,'https://checkout.stripe.com/c/pay/Fixture');assert.equal(f.rows.length,1);assert.equal(f.rows[0].stripe_account,account);assert.equal(f.rows[0].tenant_id,tenant);assert.equal(writes(f).length,1);
  const form=new URLSearchParams(writes(f)[0].body);assert.equal(form.get('metadata[ff_account]'),account);assert.equal(form.get('payment_intent_data[metadata][ff_platform]'),platform);assert.equal(writes(f)[0].scope,account);assert.match(writes(f)[0].headers['Idempotency-Key'],/^ff-live:acct_Connected:/);assert.ok(f.getCookie());
  const again=await response(await f.checkout());assert.equal(again.checkout.attemptId,first.checkout.attemptId);assert.equal(writes(f).length,1);
});
test('wrong origin, account injection, missing publication and disabled checkout never create a payment',async()=>{
  const f=fixture(),route=f.load('src/server/donations/live/checkout.ts');assert.equal((await route.POST(f.post(gift,'https://foreign.invalid'))).status,403);assert.equal((await route.POST(f.post({...gift,account:'acct_Foreign'}))).status,400);f.controls.public=false;assert.equal((await f.checkout()).status,404);f.controls.public=true;f.e.FF_LIVE_CONNECTED_CHECKOUT_ENABLED='0';assert.equal((await f.checkout()).status,503);assert.equal(writes(f).length,0);assert.equal(f.rows.length,0);
});
test('unapproved mapping, unready account and disabled webhook prevent checkout',async()=>{
  for(const change of [{approved:false},{ready:false},{webhook:false}]){const f=fixture();Object.assign(f.controls,change);assert.equal((await f.checkout()).status,503);assert.equal(writes(f).length,0);assert.equal(f.rows.length,0);}
});
test('signed connected webhook confirms payment and ignores duplicate delivery',async()=>{
  const f=fixture(),row=await pay(f);assert.equal(row.state,'paid');assert.equal(row.gross_cents,7500);assert.equal(f.events.size,1);assert.equal((await response(await f.webhook())).outcome,'duplicate');assert.equal(f.events.size,1);assert.equal(writes(f).length,1);
});
test('foreign or invalid signed event cannot mutate known contribution',async()=>{
  const f=fixture();await response(await f.checkout());f.controls.paid=true;const bad=f.event('checkout.session.completed',{account:'acct_Foreign'});assert.equal((await response(await f.webhook(bad))).outcome,'ignored');assert.equal(f.rows[0].state,'pending');assert.equal((await f.webhook(f.event(),f.e.FF_LIVE_STRIPE_WEBHOOK_SECRET)).status,400);assert.equal(f.events.size,0);
});
test('wrong intent on an otherwise correctly signed event is rejected',async()=>{
  const f=fixture();await response(await f.checkout());f.controls.paid=true;const ev=f.event('payment_intent.succeeded',{data:{object:{object:'payment_intent',id:'pi_Foreign',metadata:f.getSession().metadata}}});assert.equal((await f.webhook(ev)).status,503);assert.equal(f.rows[0].state,'pending');assert.equal(f.events.size,0);
});
test('refund and dispute continue after checkout shutdown and publication withdrawal',async()=>{
  const f=fixture(),row=await pay(f);f.e.FF_LIVE_CONNECTED_CHECKOUT_ENABLED='0';f.controls.public=false;f.controls.refund=1000;
  const refund=f.event('refund.updated',{id:'evt_Refund',data:{object:{object:'refund',id:'re_Fixture',charge:chargeId}}});assert.equal((await response(await f.webhook(refund))).outcome,'processed');assert.equal(row.refunded_cents,1000);
  f.controls.dispute=2000;const dispute=f.event('charge.dispute.created',{id:'evt_Dispute',data:{object:{object:'dispute',id:'dp_Fixture',charge:chargeId}}});assert.equal((await response(await f.webhook(dispute))).outcome,'processed');assert.equal(row.state,'disputed');assert.equal(row.disputed_cents,2000);
});
test('missing historical mapping for a known account fails closed rather than acknowledging an event',async()=>{
  const f=fixture();await response(await f.checkout());f.controls.history=false;assert.equal((await f.webhook()).status,503);assert.equal(f.events.size,0);
});
test('donor status requires browser proof and original stored campaign, and survives disabled new checkout',async()=>{
  const f=fixture(),row=await pay(f),route=f.load('src/server/donations/live/status.ts');f.e.FF_LIVE_CONNECTED_CHECKOUT_ENABLED='0';const get=s=>route.GET(new Request(origin+`/api/donations/status?campaign=${s}&attempt=${row.id}`));
  const good=await response(await get(slug));assert.equal(good.gift.state,'paid');assert.equal((await get('community-two')).status,404);f.setCookie(undefined);assert.equal((await get(slug)).status,404);
});
test('receipt lookup and recovery use original connected account, reject cross-campaign and missing proof',async()=>{
  const f=fixture(),row=await pay(f),route=f.load('src/app/api/donations/receipt/route.ts');f.e.FF_LIVE_CONNECTED_CHECKOUT_ENABLED='0';const request=(body)=>route.POST(new Request(origin+'/api/donations/receipt',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}));
  assert.equal((await request({campaign:'community-two',attempt:row.id})).status,404);const r=await response(await request({campaign:slug,attempt:row.id}));assert.equal(r.receiptURL,receiptURL);assert.equal(f.calls.filter(x=>x.route==='/v1/charges/'+chargeId).at(-1).scope,account);f.setCookie(undefined);assert.equal((await request({campaign:slug,attempt:row.id})).status,404);const recovered=await response(await request({recoveryCode:r.recoveryCode}));assert.equal(recovered.receiptURL,receiptURL);
});
test('owner reporting returns scoped ledger; different owner and tenant never get financial rows',async()=>{
  const f=fixture();await pay(f);const report=f.load('src/server/organizer/live-financial-report.ts');const r=await report.readLiveFinancialReport(slug);assert.equal(r.totals.grossCents,7500);f.controls.owner=false;assert.equal(await report.readLiveFinancialReport(slug),null);f.controls.owner=true;f.controls.organization='other';assert.equal(await report.readLiveFinancialReport(slug),null);
});

test('connected readiness accepts the provider all-events subscription',async()=>{const f=fixture();f.controls.wildcard=true;await response(await f.checkout());});

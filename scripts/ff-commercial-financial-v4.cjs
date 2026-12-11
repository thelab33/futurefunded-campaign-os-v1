'use strict';
// Existing sandbox only. No live credentials, no account creation, no gifts or refunds.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'), crypto=require('node:crypto');
const {spawnSync}=require('node:child_process'), {Pool}=require('pg');
const home=os.homedir(), root=process.cwd(), base=path.join(home,'.config/futurefunded');
const stateFile=path.join(base,'credentials/commercial-financial-v4.json');
const origin='https://getfuturefunded.com', scope='thelab33s-projects', version='2025-09-30.clover';
const ledger='ff_donations_production_test', dbName='futurefunded_hosted_test', flagship='connect-atx-elite';
const events=['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','checkout.session.expired','payment_intent.succeeded','charge.refunded','refund.created','refund.updated','refund.failed','charge.dispute.created','charge.dispute.updated','charge.dispute.closed'];
let stage='preflight', key, platform, state;
function need(v,code){if(!v)throw Error(code);}
function privateRead(file){const st=fs.lstatSync(file);need(st.isFile()&&!st.isSymbolicLink()&&(st.mode&0o077)===0,'PRIVATE_FILE_PERMISSIONS');return fs.readFileSync(file,'utf8');}
function save(){const dir=path.dirname(stateFile);need(!fs.lstatSync(dir).isSymbolicLink()&&(fs.statSync(dir).mode&0o077)===0,'PRIVATE_DIRECTORY_PERMISSIONS');const tmp=stateFile+'.'+crypto.randomUUID();try{fs.writeFileSync(tmp,JSON.stringify(state,null,2)+'\n',{flag:'wx',mode:0o600});fs.renameSync(tmp,stateFile);}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}}
function run(cmd,args,opts={}){const r=spawnSync(cmd,args,{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:4*1024*1024,...opts});need(r.status===0,'CLI_FAILED_'+cmd.toUpperCase().replace(/[^A-Z0-9]/g,'_'));return r.stdout||'';}
function dbUrl(s){const u=new URL(s);need(['postgres:','postgresql:'].includes(u.protocol)&&u.hostname.endsWith('.neon.tech')&&u.username&&u.password&&!u.hash&&!u.searchParams.has('options')&&u.searchParams.get('sslmode')==='verify-full','DATABASE_URL_MISMATCH');return u;}
async function withDB(u,fn){const pool=new Pool({connectionString:u.href,max:1,connectionTimeoutMillis:15000,statement_timeout:30000});let db;try{db=await pool.connect();return await fn(db);}finally{if(db)db.release();await pool.end();}}
async function stripe(route,{form,account,idempotency,apiVersion=version}={}){const r=await fetch('https://api.stripe.com'+route,{method:form?'POST':'GET',headers:{Authorization:'Bearer '+key,'Stripe-Version':apiVersion,...(account?{'Stripe-Account':account}:{}),...(form?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...(idempotency?{'Idempotency-Key':idempotency}:{})},body:form,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});need(r.ok,'STRIPE_HTTP_'+r.status);return r.json();}
function validAccount(v){return typeof v==='string'&&/^acct_[A-Za-z0-9]+$/.test(v);}
function checkEndpoint(ep,directId){need(ep.object==='webhook_endpoint'&&ep.id===state.webhookId&&ep.id!==directId&&ep.livemode===false&&ep.status==='enabled'&&ep.url===origin+'/api/donations/connect-webhook'&&ep.api_version===version&&events.every(e=>ep.enabled_events?.includes(e))&&ep.metadata?.ff_commercial_v4===state.nonce,'CONNECT_ENDPOINT_MISMATCH');}
async function main(){
 process.umask(0o077);
 need(root===path.join(home,'futurefunded-canonical'),'CANONICAL_REPO_REQUIRED');
 need(run('git',['branch','--show-current']).trim()==='release/signature-v1','BRANCH_MISMATCH');
 const args=process.argv.slice(2), action=args[0], slug=args[1];
 need(['--prepare','--approve','--status','--verify','--reconcile'].includes(action)&&args.length===2,'USAGE_PREPARE_APPROVE_OR_STATUS_AND_SLUG');
 need(typeof slug==='string'&&/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug)&&slug!==flagship&&!/^(ff(?:[a-z0-9]{1,12})?-qa-|qa-|synthetic-|test-)/.test(slug),'INVALID_CUSTOMER_SLUG');
 const project=JSON.parse(fs.readFileSync('.vercel/project.json','utf8'));need(project.projectName==='futurefunded'&&project.projectId&&project.orgId,'VERCEL_PROJECT_MISMATCH');
 const registry=JSON.parse(privateRead(path.join(base,'infrastructure.json'))), reg=registry.neon?.provisioning;
 need(reg?.project==='odd-frog-28224713'&&reg.branch==='main'&&reg.database==='neondb'&&reg.role==='ff_campaign_provisioner','REGISTRY_MISMATCH');
 const raw=privateRead(path.join(base,'credentials/provisioning.env'));const provision=dbUrl(JSON.parse(raw.slice(raw.indexOf('=')+1).trim()));
 need(provision.username===reg.role&&provision.pathname==='/'+reg.database,'PROVISIONER_MISMATCH');
 const cfg=JSON.parse(privateRead(path.join(home,'.futurefunded-canonical-test.json'))), hosted=JSON.parse(privateRead(path.join(home,'.futurefunded-hosted-sandbox/state.json')));
 key=cfg.FF_PRODUCTION_TEST_STRIPE_KEY;platform=cfg.FF_PRODUCTION_TEST_STRIPE_ACCOUNT;
 need(cfg.FF_PAYMENT_MODE==='test'&&cfg.FF_LIVE_CHECKOUT_ENABLED==='0'&&/^sk_test_[A-Za-z0-9]+$/.test(key||'')&&validAccount(platform)&&hosted.account===platform&&hosted.projectId===project.projectId&&hosted.database===dbName&&/^we_[A-Za-z0-9]+$/.test(hosted.webhookId||''),'SAVED_TEST_CONFIGURATION_MISMATCH');
 const tenants=JSON.parse(cfg.FF_PRODUCTION_TEST_TENANTS);need(Object.hasOwn(tenants,flagship)&&!Object.hasOwn(tenants,slug),'DIRECT_MAPPING_CONFLICT');
 const payment=dbUrl(cfg.FF_PRODUCTION_TEST_DATABASE_URL || cfg.FF_LOCAL_TEST_DATABASE_URL);
 // The retained hosted-sandbox installer derived its URL from the canonical test DB on this endpoint.
 need([`/${dbName}`,'/futurefunded_primary_test'].includes(payment.pathname),'SAVED_LEDGER_DATABASE_MISMATCH');
 payment.hostname=payment.hostname.replace('-pooler.','.');payment.pathname='/'+dbName;
 const stripePlatform=await stripe('/v1/account');need(stripePlatform.id===platform&&stripePlatform.object==='account','STRIPE_PLATFORM_MISMATCH');
 const directEndpoint=await stripe('/v1/webhook_endpoints/'+hosted.webhookId);need(directEndpoint.id===hosted.webhookId&&directEndpoint.livemode===false&&directEndpoint.url===origin+'/api/donations/webhook','FLAGSHIP_WEBHOOK_MISMATCH');
 stage='customer mapping';
 const customer=await withDB(provision,async db=>{
  const r=await db.query(`SELECT c.organization_id,o.display_name,v.visibility,x.connected_account,x.platform_account,x.reservation_id FROM ff_organizer_dispatch.ff_organization_campaigns c JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id JOIN ff_organizer_dispatch.ff_campaign_configuration v ON v.campaign_slug=c.campaign_slug LEFT JOIN ff_commercial_connect.connections x ON x.organization_id=c.organization_id WHERE c.campaign_slug=$1 AND c.status='active' AND o.status='active' AND EXISTS(SELECT 1 FROM ff_organizer_dispatch.ff_customer_enrollment e WHERE e.campaign_slug=c.campaign_slug AND e.status='active') AND EXISTS(SELECT 1 FROM ff_organizer_dispatch.ff_campaign_organizer_members m WHERE m.campaign_slug=c.campaign_slug AND m.role='owner') AND NOT EXISTS(SELECT 1 FROM ff_organizer_dispatch.ff_organization_campaigns z WHERE z.organization_id=c.organization_id AND z.campaign_slug<>c.campaign_slug)`,[slug]);
  need(r.rows.length===1,'ACTIVE_INDEPENDENT_CUSTOMER_REQUIRED');return r.rows[0];
 });
 need(typeof customer.organization_id==='string'&&/^[a-z0-9][a-z0-9-]{1,79}$/.test(customer.organization_id)&&typeof customer.display_name==='string'&&customer.display_name.length>=2&&customer.display_name.length<=140&&!/[\u0000-\u001f\u007f]/.test(customer.display_name),'CUSTOMER_IDENTITY_INVALID');
 stage='hosted test ledger identity';
 await withDB(payment,async db=>{const id=await db.query('SELECT current_database() AS name,current_user AS role');need(id.rows[0].name===dbName,'WRONG_LEDGER_DATABASE');const flag=await db.query(`SELECT 1 FROM ${ledger}.campaigns WHERE campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3`,[flagship,tenants[flagship],platform]);need(flag.rowCount===1,'FLAGSHIP_LEDGER_MAPPING_MISMATCH');const live=await db.query("SELECT to_regnamespace('ff_donations_live') IS NULL AS isolated");need(live.rows[0].isolated,'LIVE_SCHEMA_IN_TEST_DATABASE');});
 console.log('Existing Stripe platform, flagship endpoint, isolated hosted test ledger and independent customer: VERIFIED');
 console.log('Customer:',slug,'| Publication:',customer.visibility,'| Connected account:',customer.connected_account?'BOUND':'NOT YET BOUND');
 if(action==='--status')return;
 if(action==='--reconcile'){
  stage='read-only account reconciliation';
  need(validAccount(customer.platform_account)&&customer.platform_account===platform&&/^[0-9a-f-]{36}$/i.test(customer.reservation_id||''),'NO_VERIFIED_RESERVATION');
  const matches=[];
  for(const closed of [false,true]){
   let next='/v2/core/accounts?limit=20&closed='+closed;let pages=0;
   while(next){
    need(++pages<=100,'INVENTORY_INCOMPLETE');
    const list=await stripe(next,{apiVersion:'2026-10-28.endive'});
    need(Array.isArray(list.data)&&Object.hasOwn(list,'next_page_url'),'INVENTORY_INCOMPLETE');
    matches.push(...list.data.filter(a=>a.metadata?.ff_reservation===customer.reservation_id));
    if(list.next_page_url===null){next=null;continue;}
    const u=new URL(list.next_page_url,'https://api.stripe.com');
    need(u.origin==='https://api.stripe.com'&&!u.username&&!u.password&&!u.hash&&u.pathname==='/v2/core/accounts','INVALID_PAGINATION');next=u.pathname+u.search;
   }
  }
  need(matches.length<=1,'AMBIGUOUS_RESERVATION');
  if(!matches.length){console.log('No account found for reservation. No account created.');return;}
  const match=matches[0];need(validAccount(match.id)&&match.id!==platform,'ACCOUNT_MISMATCH');
  const q=new URLSearchParams();['configuration.merchant','defaults','identity','requirements'].forEach((v,i)=>q.set(`include[${i}]`,v));
  const a=await stripe('/v2/core/accounts/'+match.id+'?'+q,{apiVersion:'2026-10-28.endive'});
  need(a.id===match.id&&a.object==='v2.core.account'&&a.livemode===false&&a.closed!==true&&a.metadata?.ff_mode==='sandbox'&&a.metadata?.ff_organization===customer.organization_id&&a.metadata?.ff_platform===platform&&a.metadata?.ff_reservation===customer.reservation_id&&(!customer.connected_account||customer.connected_account===a.id),'ACCOUNT_MISMATCH');
  console.log(customer.connected_account?'Existing binding matches provider.':'Existing account recovered in inventory; owner setup can bind it without creation.');return;
 }
 if(action!=='--verify'){
 if(fs.existsSync(stateFile)){state=JSON.parse(privateRead(stateFile));need(state.platform===platform&&state.projectId===project.projectId&&state.database===dbName&&state.slug===slug,'EXISTING_V4_STATE_MISMATCH');}else{need(action==='--prepare','PREPARE_REQUIRED');state={platform,projectId:project.projectId,database:dbName,slug,nonce:crypto.randomUUID(),synced:[]};save();}
 if(action==='--prepare'){
  stage='test-only schema migration';
  await withDB(payment,async db=>{await db.query('BEGIN');try{await db.query(fs.readFileSync('db/migrations/commercial-financial-v4.sql','utf8'));await db.query(`SELECT tenant_id,campaign_slug,stripe_account,platform_account,reservation_id FROM ${ledger}.connected_history_scope LIMIT 0`);await db.query(`SELECT support_email,organization_id,launch_approved,recipient_label FROM ${ledger}.connected_checkout_scope LIMIT 0`);await db.query('COMMIT');}catch(e){await db.query('ROLLBACK');throw e;}});
  console.log('Connected test ledger views: READY (no customer payment mapping inserted)');
  stage='media backend permission verification';
  // Only enable the existing authorized Postgres media backend if all required objects/grants exist.
  const cli=spawnSync('neon',['--version'],{stdio:'ignore'}).status===0?'neon':'neonctl';
  const adminText=run(cli,['connection-string',reg.branch,'--project-id',reg.project,'--database-name',reg.database,'--role-name','neondb_owner']);
  const match=adminText.match(/postgres(?:ql)?:\/\/[^\s"'`]+/);need(match,'NEON_ADMIN_UNAVAILABLE');const admin=new URL(match[0]);admin.searchParams.set('sslmode','verify-full');need(admin.hostname===provision.hostname&&admin.pathname===provision.pathname&&admin.username==='neondb_owner','NEON_ADMIN_IDENTITY_MISMATCH');
  let mediaReady=false;
  await withDB(admin,async db=>{
   const tables=['ff_campaign_media_assets','ff_campaign_media_slots','ff_campaign_media_audit','ff_campaign_media_objects'];
   const existing=await db.query('SELECT t, to_regclass(\'ff_organizer_dispatch.\'||t) IS NOT NULL AS present FROM unnest($1::text[]) t',[tables]);
   const missing=existing.rows.filter(r=>!r.present).map(r=>r.t);
   if(missing.length===1&&missing[0]==='ff_campaign_media_objects'){
    const sql=fs.readFileSync('db/migrations/organizer-campaign-media-objects-v1.sql','utf8');
    need(crypto.createHash('sha256').update(sql).digest('hex')==='fe75eec96e1d417bb619495d7bd93a1bf786daeec61d1da98bbac0baf94d3afa','MEDIA_MIGRATION_CHANGED');
    await db.query(sql);
    console.log('Existing private media object migration applied.');
   }else if(missing.length){console.log('Media objects incomplete; existing media configuration preserved.');return;}
   const grants=await db.query(`SELECT has_table_privilege('ff_org_dispatch_runtime','ff_organizer_dispatch.ff_campaign_media_assets','SELECT') AND has_table_privilege('ff_org_dispatch_runtime','ff_organizer_dispatch.ff_campaign_media_assets','INSERT') AND has_table_privilege('ff_org_dispatch_runtime','ff_organizer_dispatch.ff_campaign_media_slots','SELECT') AND has_table_privilege('ff_org_dispatch_runtime','ff_organizer_dispatch.ff_campaign_media_slots','INSERT') AND has_table_privilege('ff_org_dispatch_runtime','ff_organizer_dispatch.ff_campaign_media_objects','SELECT') AND has_table_privilege('ff_org_dispatch_runtime','ff_organizer_dispatch.ff_campaign_media_objects','INSERT') AND has_table_privilege('ff_org_dispatch_runtime','ff_organizer_dispatch.ff_campaign_media_objects','DELETE') AND has_table_privilege('ff_org_dispatch_runtime','ff_organizer_dispatch.ff_campaign_media_audit','INSERT') AND has_column_privilege('ff_org_dispatch_runtime','ff_organizer_dispatch.ff_campaign_media_slots','asset_id','UPDATE') AND has_column_privilege('ff_org_dispatch_runtime','ff_organizer_dispatch.ff_campaign_media_assets','state','UPDATE') AND has_table_privilege('ff_campaign_public_reader','ff_organizer_dispatch.ff_public_campaign_media','SELECT') AS ok`);
   mediaReady=grants.rows[0]?.ok===true;
  });
  stage='dedicated connected webhook';
  if(!state.webhookId){
   // Existing endpoint must not be silently replaced. Scan all pages; keep retry nonce private.
   let after='',seen=0;while(true){const list=await stripe('/v1/webhook_endpoints?limit=100'+(after?'&starting_after='+encodeURIComponent(after):''));need(Array.isArray(list.data),'WEBHOOK_LIST_INCOMPLETE');for(const ep of list.data){need(ep.url!==origin+'/api/donations/connect-webhook','EXISTING_CONNECT_ENDPOINT_REVIEW_REQUIRED');}if(!list.has_more)break;after=list.data.at(-1)?.id;need(after&&++seen<20,'WEBHOOK_LIST_INCOMPLETE');}
   const form=new URLSearchParams({url:origin+'/api/donations/connect-webhook',api_version:version,connect:'true',description:'FutureFunded independent sandbox lifecycle V4','metadata[ff_commercial_v4]':state.nonce});for(const e of events)form.append('enabled_events[]',e);
   const ep=await stripe('/v1/webhook_endpoints',{form,idempotency:'ff-commercial-v4-'+state.nonce});need(/^we_[A-Za-z0-9]+$/.test(ep.id||'')&&/^whsec_[A-Za-z0-9]+$/.test(ep.secret||'')&&ep.livemode===false,'CONNECT_WEBHOOK_CREATION_MISMATCH');state.webhookId=ep.id;state.webhookSecret=ep.secret;save();
  }
  checkEndpoint(await stripe('/v1/webhook_endpoints/'+state.webhookId),hosted.webhookId);need(/^whsec_[A-Za-z0-9]+$/.test(state.webhookSecret||''),'CONNECT_WEBHOOK_SECRET_MISSING');
  console.log('Dedicated Stripe Connect test endpoint: VERIFIED');
  stage='production environment';
  const envList=spawnSync('vercel',['env','ls','production','--scope',scope],{encoding:'utf8',timeout:60000});need(envList.status===0,'VERCEL_ENV_LIST_FAILED');const listed=String(envList.stdout)+'\n'+String(envList.stderr);
  const entries=[['FF_COMMERCIAL_V4_WEBHOOK_ID',state.webhookId,false],['FF_COMMERCIAL_V4_WEBHOOK_SECRET',state.webhookSecret,true],['FF_COMMERCIAL_V4_RUNTIME','1',false],['FF_COMMERCIAL_V4_CHECKOUT','1',false]];
  if(mediaReady){if(!/\bFF_PRIVATE_MEDIA_BACKEND\b/.test(listed))entries.push(['FF_PRIVATE_MEDIA_BACKEND','postgres',false]);else console.log('Existing media backend variable retained; verify uploads in Studio.');}
  for(const [n,v,secret] of entries){const present=new RegExp('\\b'+n+'\\b').test(listed);if(present){need(state.synced.includes(n),'EXISTING_V4_VARIABLE_REVIEW_'+n);continue;}const argv=['env','add',n,'production','--scope',scope,'--yes',...(secret?['--type','secret']:[])];run('vercel',argv,{input:v});state.synced.push(n);save();console.log(n+': ADDED');}
  console.log('V4 PREPARATION: PASS. Deploy using existing ff:release. Checkout still requires approved mapping.');
  return;
 }
 }
 stage='connected account verification';
 if(action==='--approve')need(customer.visibility==='published','CUSTOMER_PUBLICATION_REQUIRED');
 need(validAccount(customer.connected_account)&&customer.connected_account!==platform&&customer.platform_account===platform&&/^[0-9a-f-]{36}$/i.test(customer.reservation_id||''),'CONNECTED_ACCOUNT_ONBOARDING_REQUIRED');
 const a=customer.connected_account;
 // Same Accounts V2 identity/metadata and capability contract as retained V3 service.
 const q=new URLSearchParams();['configuration.merchant','defaults','identity','requirements'].forEach((v,i)=>q.set(`include[${i}]`,v));
 const provider=await stripe('/v2/core/accounts/'+encodeURIComponent(a)+'?'+q,{apiVersion:'2026-10-28.endive'});
 const entries=provider.requirements?.entries;
 need(provider.object==='v2.core.account'&&provider.id===a&&provider.livemode===false&&provider.closed!==true&&provider.identity?.country?.toUpperCase()==='US'&&provider.applied_configurations?.includes('merchant')&&provider.metadata?.ff_mode==='sandbox'&&provider.metadata?.ff_organization===customer.organization_id&&provider.metadata?.ff_platform===platform&&provider.metadata?.ff_reservation===customer.reservation_id&&provider.dashboard==='full'&&provider.defaults?.responsibilities?.fees_collector==='stripe'&&provider.defaults?.responsibilities?.losses_collector==='stripe'&&provider.defaults?.responsibilities?.requirements_collector==='stripe'&&Array.isArray(entries)&&entries.every(e=>e.minimum_deadline?.status==='eventually_due'&&e.awaiting_action_from==='user')&&!['currently_due','past_due'].includes(provider.requirements?.summary?.minimum_deadline?.status)&&provider.configuration?.merchant?.capabilities?.card_payments?.status==='active'&&provider.configuration?.merchant?.capabilities?.stripe_balance?.payouts?.status==='active','CONNECTED_PROVIDER_NOT_READY');
 const scoped=await stripe('/v1/account',{account:a});need(scoped.id===a&&scoped.object==='account'&&scoped.charges_enabled===true&&scoped.payouts_enabled===true,'CONNECTED_CHARGES_NOT_READY');
 if(action==='--verify'){console.log('CONNECTED SANDBOX ACCOUNT: VERIFIED. Publication and activation unchanged.');return;}
 checkEndpoint(await stripe('/v1/webhook_endpoints/'+state.webhookId),hosted.webhookId);
 need(['FF_COMMERCIAL_V4_RUNTIME','FF_COMMERCIAL_V4_CHECKOUT','FF_COMMERCIAL_V4_WEBHOOK_ID','FF_COMMERCIAL_V4_WEBHOOK_SECRET'].every(n=>state.synced.includes(n)),'V4_CONFIG_NOT_PREPARED');
 const support=cfg.FF_LIVE_SUPPORT_EMAIL;need(typeof support==='string'&&/^[^\s@<>]+@getfuturefunded\.com$/i.test(support),'PLATFORM_SUPPORT_EMAIL_REQUIRED');
 stage='hosted V4 runtime and public campaign';
 const publicPage=await fetch(origin+'/c/'+slug,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});need(publicPage.status===200,'PUBLIC_CAMPAIGN_NOT_AVAILABLE');await publicPage.body?.cancel();
 const unsigned=await fetch(origin+'/api/donations/connect-webhook',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});const denial=await unsigned.json().catch(()=>null);need(unsigned.status===400&&denial?.error?.code==='invalid_signature','HOSTED_CONNECT_RUNTIME_NOT_VERIFIED');
 console.log('Public campaign and hosted unsigned Connect rejection: PASS');
 stage='explicit test-only mapping approval';
 await withDB(payment,async db=>{await db.query('BEGIN');try{
   const conflict=await db.query(`SELECT 1 FROM ${ledger}.campaigns WHERE (campaign_slug=$1 OR tenant_id=$2 OR stripe_account=$3) AND NOT (campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3 AND recipient_label=$4)`,[slug,customer.organization_id,a,customer.display_name]);need(!conflict.rowCount,'PAYMENT_MAPPING_CONFLICT');
   await db.query(`INSERT INTO ${ledger}.campaigns(tenant_id,campaign_slug,stripe_account,launch_approved,recipient_label) VALUES($1,$2,$3,true,$4) ON CONFLICT DO NOTHING`,[customer.organization_id,slug,a,customer.display_name]);
   await db.query(`INSERT INTO ${ledger}.commercial_connections(tenant_id,campaign_slug,stripe_account,platform_account,reservation_id,support_email) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`,[customer.organization_id,slug,a,platform,customer.reservation_id,support]);
   const r=await db.query(`SELECT 1 FROM ${ledger}.connected_checkout_scope WHERE tenant_id=$1 AND campaign_slug=$2 AND stripe_account=$3 AND platform_account=$4 AND reservation_id=$5 AND support_email=$6 AND recipient_label=$7`,[customer.organization_id,slug,a,platform,customer.reservation_id,support,customer.display_name]);need(r.rowCount===1,'CONNECTED_LEDGER_MAPPING_CONFLICT');await db.query('COMMIT');
  }catch(e){await db.query('ROLLBACK');throw e;}});
 console.log('CONNECTED SANDBOX MAPPING: APPROVED');console.log('Independent checkout eligibility now requires runtime readiness. No donation, refund or live activation performed.');
}
main().catch(e=>{console.error('BLOCKED:',stage,/^[A-Z0-9_]{3,100}$/.test(e.message||'')?e.message:/^[A-Z0-9_]{3,20}$/.test(e.code||'')?e.code:'CONFIGURATION_OR_PROVIDER_FAILURE');console.error('Completed preparation may remain. Existing flagship configuration and live switches were not changed.');process.exitCode=1;});

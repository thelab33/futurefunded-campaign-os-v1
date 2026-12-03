const fs=require('node:fs');
const {Pool}=require('pg');
const ts=require('typescript'),vm=require('node:vm');
function pure(name){const m={exports:{}};const code=ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInThisContext('(function(exports,module){'+code+'})')(m.exports,m);return m.exports;}
const policy=pure('src/server/connect-sandbox/policy.ts'),v2=pure('src/server/connect-sandbox/v2.ts');
(async()=>{
 const env=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
 const pool=new Pool({connectionString:env.FF_QUALIFICATION_DATABASE_URL,max:1,connectionTimeoutMillis:8000,statement_timeout:15000});
 const db=await pool.connect();
 try{
  await db.query('BEGIN READ ONLY');
  const schema=await db.query('SELECT version FROM ff_donations_connect_test.schema_version WHERE version=1');if(schema.rows.length!==1)throw Error('schema');
  const r=await db.query("SELECT o.id AS organization_id,c.campaign_slug,x.platform_account,x.connected_account,x.reservation_id FROM ff_organizer_dispatch.ff_organization_campaigns c JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id JOIN ff_connect_sandbox.connections x ON x.organization_id=o.id WHERE c.status='active' AND o.status='active' AND x.connected_account IS NOT NULL ORDER BY c.campaign_slug");
  const map=JSON.parse(env.FF_QUALIFICATION_CAMPAIGN_MAP),fixtures=Object.values(map);
  const selected=fixtures.map(slug=>{const rows=r.rows.filter(r=>r.campaign_slug===slug);if(rows.length!==1)throw Error('mapping');return rows[0];});
  for(const row of selected){if(row.platform_account!==env.FF_QUALIFICATION_PLATFORM||row.connected_account===row.platform_account||!/^acct_[A-Za-z0-9]+$/.test(row.connected_account))throw Error('account');}
  if(new Set(selected.map(r=>r.organization_id)).size!==selected.length||new Set(selected.map(r=>r.connected_account)).size!==selected.length||new Set(selected.map(r=>r.reservation_id)).size!==selected.length)throw Error('isolation');
  const request=async(path,account)=>{const response=await fetch('https://api.stripe.com'+path,{headers:{Authorization:'Bearer '+env.FF_QUALIFICATION_STRIPE_KEY,...(account?{'Stripe-Account':account}:{}),'Stripe-Version':path.startsWith('/v2/')?v2.CONNECT_API_VERSION:'2025-09-30.clover'},signal:AbortSignal.timeout(15000),redirect:'error'});if(!response.ok)throw Error('provider');return response.json();};
  const platform=await request('/v1/account');if(platform.id!==env.FF_QUALIFICATION_PLATFORM)throw Error('platform');
  for(const row of selected){const account=await request(v2.accountRetrievePath(row.connected_account));if(!policy.verifyConnectedAccount(account,{id:row.connected_account,organization:row.organization_id,platform:row.platform_account,reservation:row.reservation_id}).ready)throw Error('connected readiness');}
  const endpoints=await request('/v1/webhook_endpoints?limit=100');
  if(endpoints.has_more||!Array.isArray(endpoints.data))throw Error('endpoint list');
  const required=['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','checkout.session.expired','payment_intent.succeeded','charge.refunded','refund.created','refund.updated','refund.failed','charge.dispute.created','charge.dispute.updated','charge.dispute.closed'];
  const hooks=endpoints.data.filter(h=>h.url==='https://getfuturefunded.com/api/qualification/stripe-webhook'&&h.livemode===false&&h.status==='enabled'&&required.every(e=>h.enabled_events.includes('*')||h.enabled_events.includes(e)));
  if(hooks.length!==1)throw Error('existing test Connect webhook must target https://getfuturefunded.com/api/qualification/stripe-webhook and include all supported events');
  await db.query('ROLLBACK');
  console.log(JSON.stringify({ok:true,testOnly:true,fixtures:selected.map(r=>r.campaign_slug),distinctOrganizations:selected.length,webhookConfigurationChecked:true,connectedDeliveryVerified:false}));
 }finally{await db.query('ROLLBACK').catch(()=>{});db.release();await pool.end();}
})().catch(e=>{console.error('Preflight failed: '+(e.message.startsWith('existing test Connect webhook')?e.message:'existing ledger/account mapping or provider access did not pass; no migrations or accounts were created.'));process.exitCode=1;});

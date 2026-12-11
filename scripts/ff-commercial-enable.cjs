const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process'),{Pool}=require('pg');
const home=os.homedir(),base=path.join(home,'.config/futurefunded');
let stage='configuration';
function need(v,m){if(!v)throw Error(m);}
function privateRead(file){const st=fs.lstatSync(file);need(st.isFile()&&!st.isSymbolicLink()&&(st.mode&0o077)===0,'PRIVATE_CONFIG_PERMISSIONS');return fs.readFileSync(file,'utf8');}
async function main(){
 const slug=process.argv[2];
 need(typeof slug==='string'&&/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug)&&slug!=='connect-atx-elite'&&!/^(ff(?:[a-z0-9]{1,12})?-qa-|qa-|synthetic-|test-)/.test(slug),'INVALID_CAMPAIGN');
 const apply=process.argv.includes('--apply');
 const registry=JSON.parse(privateRead(path.join(base,'infrastructure.json'))),p=registry.neon?.provisioning;
 need(p?.project==='odd-frog-28224713'&&p.branch==='main'&&p.database==='neondb'&&p.role==='ff_campaign_provisioner','REGISTRY_MISMATCH');
 const raw=privateRead(path.join(base,'credentials/provisioning.env')),url=new URL(JSON.parse(raw.slice(raw.indexOf('=')+1).trim()));
 need(url.protocol==='postgresql:'&&url.username===p.role&&url.pathname==='/'+p.database&&url.hostname.endsWith('.neon.tech')&&url.searchParams.get('sslmode')==='verify-full'&&!url.searchParams.has('options'),'PROVISIONING_CONFIG_MISMATCH');
 const cfg=JSON.parse(privateRead(path.join(home,'.futurefunded-canonical-test.json')));
 const key=cfg.FF_PRODUCTION_TEST_STRIPE_KEY,account=cfg.FF_PRODUCTION_TEST_STRIPE_ACCOUNT;
 need(cfg.FF_PAYMENT_MODE==='test'&&cfg.FF_LIVE_CHECKOUT_ENABLED==='0'&&/^sk_test_[A-Za-z0-9]+$/.test(key||'')&&/^acct_[A-Za-z0-9]+$/.test(account||''),'UNSAFE_PAYMENT_CONFIGURATION');
 const tenants=JSON.parse(cfg.FF_PRODUCTION_TEST_TENANTS);need(!Object.hasOwn(tenants,slug)&&Object.hasOwn(tenants,'connect-atx-elite'),'DIRECT_PAYMENT_MAPPING_CONFLICT');
 const project=JSON.parse(fs.readFileSync('.vercel/project.json','utf8'));need(project.projectName==='futurefunded','VERCEL_PROJECT_MISMATCH');
 stage='existing customer';
 const pool=new Pool({connectionString:url.href,max:1,connectionTimeoutMillis:10000,statement_timeout:10000});
 try {
  const r=await pool.query(`SELECT EXISTS(SELECT 1 FROM ff_organizer_dispatch.ff_customer_enrollment e JOIN ff_organizer_dispatch.ff_organization_campaigns c ON c.campaign_slug=e.campaign_slug JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id JOIN ff_organizer_dispatch.ff_campaign_configuration v ON v.campaign_slug=c.campaign_slug WHERE c.campaign_slug=$1 AND e.status='active' AND c.status='active' AND o.status='active' AND v.visibility IN ('private','published') AND EXISTS(SELECT 1 FROM ff_organizer_dispatch.ff_campaign_organizer_members m WHERE m.campaign_slug=c.campaign_slug AND m.role='owner') AND NOT EXISTS(SELECT 1 FROM ff_organizer_dispatch.ff_organization_campaigns f WHERE f.organization_id=c.organization_id AND f.campaign_slug<>c.campaign_slug)) AS approved`,[slug]);
  need(r.rows[0]?.approved,'ACTIVE_INDEPENDENT_ENROLLMENT_REQUIRED');
  await pool.query('SELECT organization_id FROM ff_commercial_connect.connections LIMIT 0');
 }finally{await pool.end();}
 console.log('Existing independent customer and isolated schema: VERIFIED');
 stage='Stripe read-only platform verification';
 async function stripe(route,version){const r=await fetch('https://api.stripe.com'+route,{headers:{Authorization:'Bearer '+key,'Stripe-Version':version},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok){console.log('Stripe read-only HTTP:',r.status);throw Error('STRIPE_CONNECT_ACCESS_UNVERIFIED');}return await r.json();}
 const identity=await stripe('/v1/account','2025-09-30.clover');need(identity.id===account&&identity.object==='account'&&identity.country==='US','STRIPE_PLATFORM_MISMATCH');
 const inventory=await stripe('/v2/core/accounts?limit=1&closed=false','2026-10-28.endive');need(Array.isArray(inventory.data),'STRIPE_CONNECT_INVENTORY_UNAVAILABLE');
 console.log('Existing Stripe test key and Connect inventory access: VERIFIED');
 console.log('Campaign:',slug);console.log('No connected account created; no payment or routing changes.');
 if(!apply){console.log('Use --apply to authorize initial V3 production configuration.');return;}
 stage='production configuration';
 const entries=[['FF_COMMERCIAL_CONNECT_PLATFORM_ACCOUNT',account],['FF_COMMERCIAL_CONNECT_SANDBOX_ENABLED','1'],['FF_COMMERCIAL_V3_SANDBOX_SLUGS',slug]];
 const listing=spawnSync('vercel',['env','ls','production','--scope','thelab33s-projects'],{encoding:'utf8',timeout:30000});need(listing.status===0,'VERCEL_ENV_LIST_FAILED');
 const listed=String(listing.stdout||'')+'\n'+String(listing.stderr||'');need(entries.every(([k])=>!new RegExp('\\b'+k+'\\b').test(listed)),'V3_ENV_ALREADY_PRESENT_REVIEW_WITHOUT_OVERWRITING');
 for(const [name,value] of entries){const r=spawnSync('vercel',['env','add',name,'production','--scope','thelab33s-projects','--yes'],{input:value,encoding:'utf8',timeout:45000});need(r.status===0,'VERCEL_ENV_ADD_FAILED_'+name);console.log(name+': ADDED');}
 console.log('V3 CONFIGURATION: PASS');console.log('Deployment required. Existing payment mode and all secrets unchanged.');
}
main().catch(e=>{console.error('BLOCKED:',stage, /^[A-Z0-9_]{3,100}$/.test(e.message||'')?e.message:'CONFIGURATION_OR_PROVIDER_FAILURE');process.exitCode=1;});

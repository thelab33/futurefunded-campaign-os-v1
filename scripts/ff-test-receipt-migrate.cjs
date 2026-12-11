const fs=require('node:fs'); const os=require('node:os'); const {Pool}=require('pg');
(async()=>{const file=os.homedir()+'/.futurefunded-canonical-test.json'; if(fs.statSync(file).mode&0o077)throw Error('Private config permissions required'); const c=JSON.parse(fs.readFileSync(file));
if(c.FF_PAYMENT_MODE!=='test'||c.FF_LIVE_CHECKOUT_ENABLED!=='0'||!c.FF_PRODUCTION_TEST_STRIPE_KEY?.startsWith('sk_test_'))throw Error('Test configuration required');
const savedURL =
  c.FF_PRODUCTION_TEST_DATABASE_URL ||
  c.FF_LOCAL_TEST_DATABASE_URL;

if (typeof savedURL !== 'string' || !savedURL.trim())
  throw Error('Saved test database URL missing');

const u = new URL(savedURL.trim());

if (
  !['postgres:', 'postgresql:'].includes(u.protocol) ||
  !u.hostname.endsWith('.neon.tech') ||
  !u.username || !u.password || u.hash ||
  [...u.searchParams.keys()].some(
    k => !['sslmode', 'channel_binding'].includes(k)
  ) ||
  u.searchParams.get('sslmode') !== 'verify-full' ||
  ![
    '/futurefunded_primary_test',
    '/futurefunded_hosted_test'
  ].includes(u.pathname)
) throw Error('Saved database identity mismatch');

const hosted = JSON.parse(fs.readFileSync(
  os.homedir() + '/.futurefunded-hosted-sandbox/state.json'
));

const project = JSON.parse(fs.readFileSync(
  '.vercel/project.json'
));

if (
  hosted.database !== 'futurefunded_hosted_test' ||
  hosted.account !== c.FF_PRODUCTION_TEST_STRIPE_ACCOUNT ||
  hosted.projectId !== project.projectId ||
  project.projectName !== 'futurefunded'
) throw Error('Hosted sandbox identity mismatch');

u.hostname = u.hostname.replace('-pooler.', '.');
u.pathname = '/futurefunded_hosted_test';

console.log('PASS: Existing hosted test configuration resolved');
 if(u.pathname!=='/futurefunded_hosted_test'||!u.hostname.endsWith('.neon.tech')||u.searchParams.get('sslmode')!=='verify-full')throw Error('Hosted test database identity mismatch');
const p=new Pool({connectionString:u.href,max:1,connectionTimeoutMillis:10000,statement_timeout:15000}); let db;
try{db=await p.connect(); await db.query('BEGIN'); const r=await db.query("SELECT current_database() AS name, to_regnamespace('ff_donations_live') IS NULL AS isolated"); if(r.rows[0].name!=='futurefunded_hosted_test'||!r.rows[0].isolated)throw Error('Database isolation mismatch');
const t=JSON.parse(c.FF_PRODUCTION_TEST_TENANTS); const m=await db.query('SELECT 1 FROM ff_donations_production_test.campaigns WHERE campaign_slug=$1 AND tenant_id=$2 AND stripe_account=$3',['connect-atx-elite',t['connect-atx-elite'],c.FF_PRODUCTION_TEST_STRIPE_ACCOUNT]); if(m.rowCount!==1)throw Error('Campaign mapping mismatch');
await db.query(fs.readFileSync('db/migrations/canonical-test-receipts-v1.sql','utf8')); await db.query('SELECT attempt_id,payload,state,tries,provider_id FROM ff_donations_production_test.receipt_dispatch LIMIT 0'); await db.query('COMMIT'); console.log('PASS: additive test receipt migration');
}catch(e){if(db)await db.query('ROLLBACK').catch(()=>{}); throw e;}finally{if(db)db.release();await p.end();}})().catch(e=>{console.error('Migration blocked:',e.code||'identity, configuration or permissions check failed');process.exitCode=1;});

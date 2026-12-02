const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {Client}=require('pg');
const {withDisposablePostgres}=require('./disposable-postgres.cjs');
const root=path.resolve(__dirname,'../..');
const S='ff_organizer_dispatch', L='ff_donations_live';
const attempt='12345678-1234-4234-8234-123456789abc', request='12345678-1234-4234-8234-123456789abd';
const sponsor='12345678-1234-4234-8234-123456789abe', publicKey='12345678-1234-4234-8234-123456789abf';
function serverBin(){
  const candidates=[process.env.FF_TEST_PG_BIN];
  try{candidates.push(execFileSync('pg_config',['--bindir'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim());}catch{}
  try{for(const v of fs.readdirSync('/usr/lib/postgresql').sort((a,b)=>Number(b)-Number(a))) candidates.push(`/usr/lib/postgresql/${v}/bin`);}catch{}
  const selected=candidates.find(dir=>dir&&path.isAbsolute(dir)&&['initdb','pg_ctl','postgres'].every(f=>fs.existsSync(path.join(dir,f))));
  if(!selected)throw Error('Local PostgreSQL server binaries required; set FF_TEST_PG_BIN to an existing server installation. No remote database is permitted.');
  return selected;
}
test('actual pending live migrations: isolated socket-only PostgreSQL; valid legacy rows, ownership, scoped views and sponsor approval',{timeout:120000},async()=>{
  if(process.getuid?.()===0)throw Error('Run disposable PostgreSQL as an unprivileged local user.');
  const previous=process.env.FF_TEST_PG_BIN;process.env.FF_TEST_PG_BIN=serverBin();
  // The inherited helper runs initdb and pg_ctl in a fresh temporary directory,
  // with TCP disabled. No connection strings or application environment files are used.
  try {await withDisposablePostgres(async config=>{
    assert.ok(path.isAbsolute(config.host));assert.equal(config.user,'fixture_admin');
    const db=new Client(config);await db.connect();
    const q=(sql,args)=>db.query(sql,args);
    const migration=async name=>{await q(fs.readFileSync(path.join(root,'db/migrations',name),'utf8'));};
    const reject=async(sql,code,args)=>{await assert.rejects(q(sql,args),{code});};
    try{
      await q('CREATE ROLE ff_org_auth_runtime NOLOGIN NOINHERIT; CREATE ROLE ff_org_dispatch_runtime NOLOGIN NOINHERIT; CREATE ROLE ff_live_financial_reader NOLOGIN NOINHERIT; CREATE ROLE fixture_payment NOLOGIN NOINHERIT');
      await migration('organizer-authority-v1.sql');
      await q(`SET search_path TO ${S},public; CREATE TABLE ff_organizer_auth."user"(email text PRIMARY KEY,"emailVerified" boolean NOT NULL);`);
      for(const name of ['organizer-dispatch.sql','organizer-permissions.sql','organizer-authority-lock-v1.sql','organizer-authority-invariants-v1.sql','organizer-provisioning-c071.sql','organizer-configuration-audit-c071.sql','organizer-campaign-copy-draft-v1.sql','organizer-campaign-copy-audit-v2.sql','organizer-campaign-brand-v1.sql','organizer-campaign-media-v1.sql','organizer-campaign-media-objects-v1.sql','organizer-campaign-publication-v1.sql','organizer-campaign-trust-local-v1.sql','organizer-partnership-local-v1.sql','organizer-sponsor-recognition-local-v1.sql','organizer-sponsor-logo-local-v1.sql','donations-live.sql'])await migration(name);
      await q(`GRANT USAGE ON SCHEMA ${S} TO ff_org_dispatch_runtime; GRANT SELECT ON ${S}.ff_organizations,${S}.ff_organization_campaigns TO ff_org_dispatch_runtime; INSERT INTO ${S}.ff_organizations(id,slug,display_name) VALUES ('org-fixture','org-fixture','Fixture organization'),('org-other','org-other','Other organization'); INSERT INTO ${S}.ff_organization_campaigns(campaign_slug,organization_id) VALUES ('fixture-campaign','org-fixture'),('other-campaign','org-other');`);
      await q('BEGIN');
      await q(`SELECT ${S}.lock_campaign_authority_for_operation('fixture-campaign')`);
      await q(`INSERT INTO ${S}.ff_campaign_configuration(campaign_slug,organization_id,display_name,headline,summary,goal_cents,visibility) VALUES ('fixture-campaign','org-fixture','Fixture campaign','Help our fixture','Synthetic fixture content',200000,'published'); INSERT INTO ${S}.ff_campaign_trust_settings(campaign_slug,approved,approved_email) VALUES ('fixture-campaign',true,'fixture@example.invalid');`);
      await q(`INSERT INTO ${S}.ff_campaign_partnerships(campaign_slug,id,business,email,tier,status) VALUES ('fixture-campaign',$1,'Fixture sponsor','private@example.invalid','custom','confirmed')`,[sponsor]);
      await q(`INSERT INTO ${S}.ff_campaign_sponsor_recognition(campaign_slug,partnership_id,public_key,draft_name,approved_name) VALUES ('fixture-campaign',$1,$2,'Fixture sponsor','Fixture sponsor')`,[sponsor,publicKey]);
      await q('COMMIT');
      await q(`INSERT INTO ${L}.campaigns(tenant_id,campaign_slug,stripe_account,launch_approved,recipient_label) VALUES ('org-fixture','fixture-campaign','acct_Fixture',true,'Fixture recipient'),('org-other','other-campaign','acct_Other',true,'Other recipient')`);
      const insertAttempt=`INSERT INTO ${L}.attempts(id,tenant_id,campaign_slug,stripe_account,request_token,details_hash,amount_cents,donor_name,donor_email,anonymous,origin,stripe_form,expires_at) VALUES ($1,'org-fixture','fixture-campaign',$2,$3,$4,7500,'Synthetic donor','private@example.invalid',true,'https://example.invalid','synthetic',now()+interval '1 hour')`;
      await q(insertAttempt,[attempt,'acct_Fixture',request,'a'.repeat(64)]);
      await q(`INSERT INTO ${L}.events(stripe_account,event_id,event_type,object_id,attempt_id) VALUES ('acct_Fixture','evt_fixture','checkout.session.completed','cs_live_Fixture',$1)`,[attempt]);
      for(const name of ['live-financial-reader-v1.sql','live-charge-accounting-reader-v1.sql','live-connected-ownership-v1.sql','live-connected-lifecycle-v1.sql','organizer-sponsor-recognition-production-v1.sql'])await migration(name);
      assert.equal((await q(`SELECT count(*)::int n FROM ${L}.attempts`)).rows[0].n,1);
      assert.equal((await q(`SELECT count(*)::int n FROM ${L}.events`)).rows[0].n,1);
      // New foreign keys must reject wrong account on attempts and on events.
      await reject(insertAttempt,'23503',['12345678-1234-4234-8234-123456789ac0','acct_Other','12345678-1234-4234-8234-123456789ac1','b'.repeat(64)]);
      await reject(`INSERT INTO ${L}.events(stripe_account,event_id,event_type,object_id,attempt_id) VALUES ('acct_Other','evt_other','checkout.session.completed','cs_live_Other',$1)`,'23503',[attempt]);
      await q(`INSERT INTO ${L}.connected_ownership(tenant_id,platform_account,connected_account,reservation_id,approved_by) VALUES ('org-fixture','acct_Platform','acct_Fixture','12345678-1234-4234-8234-123456789ac2','fixture-approver')`);
      await reject(`UPDATE ${L}.connected_ownership SET connected_account='acct_Reassigned' WHERE tenant_id='org-fixture'`,'23514');
      await reject(`DELETE FROM ${L}.connected_ownership WHERE tenant_id='org-fixture'`,'23514');
      assert.equal((await q(`SELECT tenant_id,stripe_account FROM ${L}.connected_history_scope WHERE campaign_slug='fixture-campaign'`)).rows[0].stripe_account,'acct_Fixture');
      assert.equal((await q(`SELECT support_email FROM ${L}.connected_checkout_scope WHERE campaign_slug='fixture-campaign'`)).rows[0].support_email,'fixture@example.invalid');
      await q(`BEGIN; SELECT ${S}.lock_campaign_authority_for_operation('fixture-campaign'); UPDATE ${S}.ff_campaign_configuration SET visibility='private' WHERE campaign_slug='fixture-campaign'; COMMIT;`);
      assert.equal((await q(`SELECT * FROM ${L}.connected_checkout_scope WHERE campaign_slug='fixture-campaign'`)).rows.length,0);
      assert.equal((await q(`SELECT * FROM ${L}.connected_history_scope WHERE campaign_slug='fixture-campaign'`)).rows.length,1);
      // Reader may see allowed ledger columns, not donor PII or any writes or checkout contact view.
      await q('SET ROLE ff_live_financial_reader');
      assert.equal((await q(`SELECT id,gross_cents,charge_id FROM ${L}.attempts`)).rows.length,1);
      assert.equal((await q(`SELECT * FROM ${L}.connected_history_scope`)).rows.length,1);
      await reject(`SELECT donor_email FROM ${L}.attempts`,'42501');
      await reject(`UPDATE ${L}.attempts SET gross_cents=0`,'42501');
      await reject(`SELECT * FROM ${L}.connected_checkout_scope`,'42501');
      await reject(`SELECT * FROM ${L}.connected_ownership`,'42501');
      await q('RESET ROLE');
      // Production marker defaults false for legacy approval. A privileged runtime
      // still requires the existing campaign authority lock before writing it.
      assert.equal((await q(`SELECT approved_for_production FROM ${S}.ff_campaign_sponsor_recognition`)).rows[0].approved_for_production,false);
      await q('SET ROLE ff_org_dispatch_runtime');
      await reject(`UPDATE ${S}.ff_campaign_sponsor_recognition SET approved_for_production=true WHERE campaign_slug='fixture-campaign'`,'42501');
      await q(`BEGIN; SELECT ${S}.lock_campaign_authority_for_operation('fixture-campaign'); UPDATE ${S}.ff_campaign_sponsor_recognition SET revision=revision+1,approved_for_production=true WHERE campaign_slug='fixture-campaign';`);
      await q(`INSERT INTO ${S}.ff_campaign_sponsor_recognition_audit(campaign_slug,partnership_id,revision,actor_subject,action) VALUES ('fixture-campaign',$1,2,'fixture-owner','approve_production')`,[sponsor]);
      await q('COMMIT');
      assert.equal((await q(`SELECT approved_for_production FROM ${S}.ff_campaign_sponsor_recognition`)).rows[0].approved_for_production,true);
      await q('RESET ROLE');
      console.log('Five pending migrations applied in disposable database; legacy rows retained, account foreign keys and immutable mapping enforced, reader ACLs and sponsor approval verified.');
    }finally{await db.end();}
  });}finally{if(previous===undefined)delete process.env.FF_TEST_PG_BIN;else process.env.FF_TEST_PG_BIN=previous;}
});

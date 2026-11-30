const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { Client } = require('pg');
const root = path.resolve(__dirname, '../..');
const load = require('../../scripts/ff-payment-loader.cjs')(root);
const { provisionPrivateCampaign, provisionIndependentAcceptanceCampaign } = load('src/server/organizer/provisioning.ts');
const service = load('src/server/organizer/campaign-configuration.ts');
const { organizerSubject } = load('src/lib/organizer-identity.ts');
function postgresBin() {
  const candidates = [];
  if (process.env.FF_TEST_PG_BIN) candidates.push(process.env.FF_TEST_PG_BIN);
  try { candidates.push(execFileSync('pg_config',['--bindir'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()); } catch {}
  try { for (const v of fs.readdirSync('/usr/lib/postgresql').sort().reverse()) candidates.push(`/usr/lib/postgresql/${v}/bin`); } catch {}
  for (const p of candidates) if (['initdb','pg_ctl'].every(f=>fs.existsSync(path.join(p,f)))) return p;
  throw new Error('PostgreSQL server binaries required. Set FF_TEST_PG_BIN to the existing test installation.');
}
function runner(client) {
  return {executor:client, transaction:async work=>{
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    try { const value=await work(client); await client.query('COMMIT');return value; }
    catch(error){await client.query('ROLLBACK');throw error;}
  }};
}
const make = (suffix='two') => ({organizationSlug:`organization-${suffix}`, organizationName:`Organization ${suffix}`,
  campaignSlug:`campaign-${suffix}`,campaignName:`Campaign ${suffix}`,headline:'Support our community',summary:'Help our community program thrive.',goalCents:200000});

test('C07.1 real PostgreSQL provisioning and lifecycle; fresh socket-only cluster', {timeout:60000}, async t=>{
  if (process.getuid?.()===0) throw new Error('Run disposable PostgreSQL as an unprivileged user');
  const bin=postgresBin();
  const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'ff-c071-pg-'));fs.chmodSync(temporary,0o700);
  const data=path.join(temporary,'data'), socket=path.join(temporary,'socket');fs.mkdirSync(socket,{mode:0o700});
  const cleanEnv={...process.env};
  for(const name of Object.keys(cleanEnv)) if(name.startsWith('PG') || /DATABASE_URL|RESEND|STRIPE|BETTER_AUTH_SECRET/.test(name)) delete cleanEnv[name];
  const run=(name,args)=>execFileSync(path.join(bin,name),args,{env:cleanEnv,encoding:'utf8',timeout:20000,stdio:['ignore','pipe','pipe']});
  const clients=[];let started=false;
  try {
    run('initdb',['-D',data,'-U','c071_admin','-A','trust','--no-locale','-E','UTF8']);
    fs.appendFileSync(path.join(data,'postgresql.conf'),`\nlisten_addresses = ''\nunix_socket_directories = '${socket}'\nunix_socket_permissions = 0700\nport = 55479\n`);
    try {run('pg_ctl',['-D',data,'-l',path.join(temporary,'server.log'),'-w','start']);started=true;} catch(error) { if(fs.existsSync(path.join(temporary,'server.log'))) console.error(fs.readFileSync(path.join(temporary,'server.log'),'utf8')); throw error; }
    const connect=async role=>{const c=new Client({host:socket,port:55479,database:'postgres',user:'c071_admin',connectionTimeoutMillis:5000,statement_timeout:7000});clients.push(c);await c.connect();await c.query('SET search_path TO ff_organizer_dispatch, public');if(role)await c.query(`SET ROLE ${role}`);return c;};
    const admin=await connect();
    await admin.query('CREATE ROLE ff_org_dispatch_runtime NOLOGIN; CREATE ROLE c071_provisioner NOLOGIN');
    const migration=async file=>admin.query(fs.readFileSync(path.join(root,'db/migrations',file),'utf8'));
    await migration('organizer-authority-v1.sql');
    await migration('organizer-dispatch.sql');
    await migration('organizer-permissions.sql');
    await admin.query('CREATE TABLE ff_organizer_auth."user"(email text PRIMARY KEY,"emailVerified" boolean NOT NULL)');
    await migration('organizer-authority-lock-v1.sql');
    await migration('organizer-authority-invariants-v1.sql');
    await migration('organizer-provisioning-c071.sql');
    await migration('organizer-configuration-audit-c071.sql');
    await admin.query(`GRANT USAGE ON SCHEMA ff_organizer_dispatch,ff_organizer_auth TO ff_org_dispatch_runtime,c071_provisioner;
      GRANT SELECT ON ALL TABLES IN SCHEMA ff_organizer_dispatch TO ff_org_dispatch_runtime,c071_provisioner;
      GRANT SELECT ON ff_organizer_auth."user" TO c071_provisioner;
      GRANT INSERT ON ff_organizations,ff_organization_campaigns,ff_campaign_configuration,ff_campaign_organizer_members,ff_campaign_membership_audit,ff_campaign_configuration_audit TO c071_provisioner;
      GRANT USAGE ON ALL SEQUENCES IN SCHEMA ff_organizer_dispatch TO c071_provisioner,ff_org_dispatch_runtime;
      GRANT EXECUTE ON FUNCTION ff_organizer_dispatch.lock_campaign_authority_for_operation(text),ff_organizer_dispatch.lock_active_campaign_authority(text) TO c071_provisioner;
      GRANT UPDATE(display_name,headline,summary,goal_cents,visibility,revision,updated_at) ON ff_campaign_configuration TO ff_org_dispatch_runtime;
      GRANT INSERT ON ff_campaign_configuration_audit TO ff_org_dispatch_runtime;
      INSERT INTO ff_organizer_auth."user" VALUES('owner-two@fixture.invalid',true),('owner-three@fixture.invalid',true),('editor@fixture.invalid',true),('unverified@fixture.invalid',false);`);
    const provisioning=runner(await connect('c071_provisioner')), runtime=runner(await connect('ff_org_dispatch_runtime'));
    const owner={subject:organizerSubject('owner-two@fixture.invalid')}, outsider={subject:organizerSubject('owner-three@fixture.invalid')}, editor={subject:organizerSubject('editor@fixture.invalid')};
    await t.test('second organization persists with owner and private defaults',async()=>{
      const result=await provisionPrivateCampaign(provisioning,make(),'owner-two@fixture.invalid');assert.equal(result.visibility,'private');
      const saved=await service.readPrivateConfiguration(runtime,'campaign-two',owner);assert.equal(saved.goal_cents,'200000');assert.equal(saved.revision,1);
      assert.equal(await service.readPublishedConfiguration(runtime,'campaign-two'),null);
    });
    await t.test('identical creation retry recovers without duplicate owner or audit',async()=>{
      await provisionPrivateCampaign(provisioning,make(),'owner-two@fixture.invalid');
      assert.equal((await admin.query("SELECT count(*)::int n FROM ff_campaign_configuration_audit WHERE campaign_slug='campaign-two'")).rows[0].n,1);
      assert.equal((await admin.query("SELECT count(*)::int n FROM ff_campaign_organizer_members WHERE campaign_slug='campaign-two'")).rows[0].n,1);
      await assert.rejects(provisionPrivateCampaign(provisioning,{...make(),headline:'Different request'},'owner-two@fixture.invalid'));
    });
    await t.test('unverified owner leaves no registry or configuration rows',async()=>{
      await assert.rejects(provisionPrivateCampaign(provisioning,make('unverified'),'unverified@fixture.invalid'));
      assert.equal((await admin.query("SELECT count(*)::int n FROM ff_organizations WHERE id='organization-unverified'")).rows[0].n,0);
    });
    await t.test('duplicate slug cannot adopt another tenant or create orphan organization',async()=>{
      await assert.rejects(provisionPrivateCampaign(provisioning,{...make('three'),campaignSlug:'campaign-two'},'owner-three@fixture.invalid'));
      assert.equal((await admin.query("SELECT count(*)::int n FROM ff_organizations WHERE id='organization-three'")).rows[0].n,0);
    });
    await t.test('independent third owner cannot read edit or publish second tenant',async()=>{
      await provisionPrivateCampaign(provisioning,make('three'),'owner-three@fixture.invalid');
      assert.equal(await service.readPrivateConfiguration(runtime,'campaign-two',outsider),null);
      await assert.rejects(service.saveConfiguration(runtime,'campaign-two',outsider,1,make()),{code:'forbidden'});
      await assert.rejects(service.setConfigurationVisibility(runtime,'campaign-two',outsider,1,'published'),{code:'forbidden'});
    });
    await t.test('SC02 independent QA owner: both-direction isolation and protected references',async()=>{
      // The original parser reserves the flagship slug; seed the reference via the existing test admin.
      await admin.query("INSERT INTO ff_organizations(id,slug,display_name,status) VALUES('sc02-reference','sc02-reference','Reference','active'); INSERT INTO ff_organization_campaigns(campaign_slug,organization_id,status) VALUES('connect-atx-elite','sc02-reference','active')");
      await runner(admin).transaction(async tx=>{await tx.query("SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation('connect-atx-elite')");await tx.query("INSERT INTO ff_campaign_organizer_members(campaign_slug,actor_subject,role,granted_by) VALUES('connect-atx-elite',$1,'owner',$1)",[owner.subject]);});
      const ref={...make('ref'),organizationSlug:'ffsc02-qa-reference',campaignSlug:'ffsc02-qa-reference'};
      await provisionPrivateCampaign(provisioning,ref,'owner-two@fixture.invalid');
      const independent={...make('independent'),organizationSlug:'ffsc02-qa-independent',campaignSlug:'ffsc02-qa-independent'};
      const references=['connect-atx-elite',ref.campaignSlug];
      await assert.rejects(provisionIndependentAcceptanceCampaign(provisioning,independent,'owner-two@fixture.invalid',owner.subject,references),/Independent owner required/);
      await assert.rejects(provisionIndependentAcceptanceCampaign(provisioning,independent,'unverified@fixture.invalid',owner.subject,references),/Owner account unavailable/);
      assert.equal((await admin.query('SELECT count(*)::int n FROM ff_organizations WHERE id=$1',[independent.organizationSlug])).rows[0].n,0);
      await provisionIndependentAcceptanceCampaign(provisioning,independent,'owner-three@fixture.invalid',owner.subject,references);
      await provisionIndependentAcceptanceCampaign(provisioning,independent,'owner-three@fixture.invalid',owner.subject,references);
      assert.equal((await service.readPrivateConfiguration(runtime,independent.campaignSlug,outsider)).visibility,'private');
      assert.equal(await service.readPrivateConfiguration(runtime,independent.campaignSlug,owner),null);
      assert.equal(await service.readPrivateConfiguration(runtime,ref.campaignSlug,outsider),null);
      await assert.rejects(service.saveConfiguration(runtime,independent.campaignSlug,owner,1,independent),{code:'forbidden'});
      await assert.rejects(service.setConfigurationVisibility(runtime,independent.campaignSlug,owner,1,'published'),{code:'forbidden'});
      await assert.rejects(service.saveConfiguration(runtime,ref.campaignSlug,outsider,1,ref),{code:'forbidden'});
      await assert.rejects(service.setConfigurationVisibility(runtime,ref.campaignSlug,outsider,1,'published'),{code:'forbidden'});
      await service.setConfigurationVisibility(runtime,independent.campaignSlug,outsider,1,'published');
      assert.equal((await service.readPublishedConfiguration(runtime,independent.campaignSlug)).revision,2);
      assert.equal(await service.readPublishedConfiguration(runtime,ref.campaignSlug),null);
      await service.setConfigurationVisibility(runtime,independent.campaignSlug,outsider,2,'private');
      assert.equal(await service.readPublishedConfiguration(runtime,independent.campaignSlug),null);
    });
    await t.test('owner publication is public and audited',async()=>{
      await service.setConfigurationVisibility(runtime,'campaign-two',owner,1,'published');
      assert.equal((await service.readPublishedConfiguration(runtime,'campaign-two')).revision,2);
      assert.equal((await admin.query("SELECT action FROM ff_campaign_configuration_audit WHERE campaign_slug='campaign-two' ORDER BY revision")).rows.map(x=>x.action).join(','),'create,publish');
    });
    await t.test('editor cannot publish; content save withdraws and stale version conflicts',async()=>{
      await runner(admin).transaction(async tx=>{await tx.query("SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation('campaign-two')");await tx.query("INSERT INTO ff_campaign_organizer_members(campaign_slug,actor_subject,role,granted_by) VALUES('campaign-two',$1,'editor',$2)",[editor.subject,owner.subject]);});
      await assert.rejects(service.setConfigurationVisibility(runtime,'campaign-two',editor,2,'private'),{code:'forbidden'});
      await service.saveConfiguration(runtime,'campaign-two',editor,2,make());
      assert.equal(await service.readPublishedConfiguration(runtime,'campaign-two'),null);
      await assert.rejects(service.saveConfiguration(runtime,'campaign-two',owner,2,make()),{code:'conflict'});
    });
    await t.test('audit failure rolls back publication and revision',async()=>{
      await admin.query('REVOKE INSERT ON ff_campaign_configuration_audit FROM ff_org_dispatch_runtime');
      try {await assert.rejects(service.setConfigurationVisibility(runtime,'campaign-two',owner,3,'published'));}
      finally {await admin.query('GRANT INSERT ON ff_campaign_configuration_audit TO ff_org_dispatch_runtime');}
      const saved=await service.readPrivateConfiguration(runtime,'campaign-two',owner);assert.equal(saved.revision,3);assert.equal(saved.visibility,'private');
    });
    await t.test('ordinary runtime cannot create organization or bypass authority lock',async()=>{
      await assert.rejects(runtime.executor.query("INSERT INTO ff_organizations(id,slug,display_name) VALUES('rogue-org','rogue-org','Rogue')"),{code:'42501'});
      await assert.rejects(runtime.executor.query("UPDATE ff_campaign_configuration SET visibility='published' WHERE campaign_slug='campaign-two'"),{code:'42501'});
    });
    await t.test('withdrawal and organization suspension remove public visibility',async()=>{
      await service.setConfigurationVisibility(runtime,'campaign-two',owner,3,'published');
      await service.setConfigurationVisibility(runtime,'campaign-two',owner,4,'private');
      assert.equal(await service.readPublishedConfiguration(runtime,'campaign-two'),null);
      await service.setConfigurationVisibility(runtime,'campaign-two',owner,5,'published');
      await admin.query("UPDATE ff_organizations SET status='suspended' WHERE id='organization-two'");
      assert.equal(await service.readPublishedConfiguration(runtime,'campaign-two'),null);
      assert.equal(await service.readPrivateConfiguration(runtime,'campaign-two',owner),null);
    });
    await t.test('concurrent identical creates recover one owner and one audit',async()=>{
      const otherProvisioning=runner(await connect('c071_provisioner'));
      const results=await Promise.all([
        provisionPrivateCampaign(provisioning,make('concurrent'),'owner-two@fixture.invalid'),
        provisionPrivateCampaign(otherProvisioning,make('concurrent'),'owner-two@fixture.invalid')]);
      assert.equal(results.length,2);
      assert.equal((await admin.query("SELECT count(*)::int n FROM ff_campaign_configuration_audit WHERE campaign_slug='campaign-concurrent'")).rows[0].n,1);
    });
    await t.test('concurrent stale publication allows exactly one revision commit',async()=>{
      const otherRuntime=runner(await connect('ff_org_dispatch_runtime'));
      const results=await Promise.allSettled([
        service.setConfigurationVisibility(runtime,'campaign-concurrent',owner,1,'published'),
        service.setConfigurationVisibility(otherRuntime,'campaign-concurrent',owner,1,'published')]);
      assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
      assert.equal(results.find(r=>r.status==='rejected').reason.code,'conflict');
      assert.equal((await service.readPublishedConfiguration(runtime,'campaign-concurrent')).revision,2);
    });
    await t.test('configuration and campaign tenant reassignment rejected by database',async()=>{
      await assert.rejects(admin.query("UPDATE ff_organization_campaigns SET organization_id='organization-three' WHERE campaign_slug='campaign-two'"),{code:'23514'});
      await admin.query("UPDATE ff_organizations SET status='active' WHERE id='organization-two'");
      await assert.rejects(runner(admin).transaction(async tx=>{
        await tx.query("SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation('campaign-two')");
        await tx.query("UPDATE ff_campaign_configuration SET organization_id='organization-three' WHERE campaign_slug='campaign-two'");
      }),{code:'23514'});
    });
  } finally {
    for(const client of clients)await client.end().catch(()=>{});
    if(started)run('pg_ctl',['-D',data,'-m','immediate','-w','stop']);
    fs.rmSync(temporary,{recursive:true,force:true});
  }
});

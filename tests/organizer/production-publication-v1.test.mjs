import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../cli/campaign-loader.mjs';

const host = 'ep-fixture.region.aws.neon.tech';
const db = role => `postgresql://${role}:${role}-fixture@${host}/futurefunded?sslmode=verify-full`;
const env = {
 NODE_ENV:'production', VERCEL:'1', VERCEL_ENV:'production', FF_ORGANIZER_ENABLED:'1', FF_ORGANIZER_RELEASE:'organizer-authority-v1',
 FF_PRODUCTION_ORGANIZER_DB_VERIFIED:'1', VERCEL_PROJECT_ID:'prj_fixture', FF_PRODUCTION_ORGANIZER_PROJECT_ID:'prj_fixture',
 FF_ORGANIZER_ORIGIN:'https://getfuturefunded.com', BETTER_AUTH_URL:'https://getfuturefunded.com',
 FF_PRODUCTION_ORGANIZER_DB_HOST:host, FF_PRODUCTION_ORGANIZER_DB_NAME:'futurefunded', BETTER_AUTH_SECRET:'a'.repeat(64),
 FF_M3_AUTH_DATABASE_URL:db('ff_org_auth_runtime'), FF_M3_DISPATCH_DATABASE_URL:db('ff_org_dispatch_runtime'), FF_CAMPAIGN_PUBLIC_DATABASE_URL:db('ff_campaign_public_reader'),
 FF_PRODUCTION_ORGANIZER_SESSION_ENABLED:'1', FF_PRODUCTION_CAMPAIGN_SLUGS:'connect-atx-elite,community-fund',
 FF_PRODUCTION_CAMPAIGN_PUBLICATION_ENABLED:'1', FF_PRODUCTION_CAMPAIGN_CONTACT_ENABLED:'1', FF_PRODUCTION_CAMPAIGN_UPDATES_ENABLED:'1'
};
const { productionCampaignOperationEnabled: allowed } = loadSource('src/server/organizer/production-publication-policy.ts');
const slug='connect-atx-elite';
test('approved production runtime enables only explicitly selected campaigns and capabilities', () => {
 for (const action of ['publication','contact','updates']) {
  assert.equal(allowed(slug, action, env), true);
  assert.equal(allowed('community-fund', action, env), true);
  assert.equal(allowed('foreign-fund', action, env), false);
 }
});
test('production policy rejects preview, disabled session, invalid database and test mode', () => {
 for (const bad of [{VERCEL_ENV:'preview'}, {FF_PRODUCTION_ORGANIZER_SESSION_ENABLED:'0'}, {FF_PRODUCTION_ORGANIZER_DB_VERIFIED:'0'}, {FF_HOSTED_COMBINED_TEST:'1'}, {FF_M3_AUTH_DATABASE_URL:env.FF_M3_DISPATCH_DATABASE_URL}]) {
  assert.equal(allowed(slug,'publication',{...env,...bad}),false);
 }
});
test('malformed, duplicated and synthetic allowlists fail closed', () => {
 for(const list of ['', '*', slug+',', slug+','+slug, slug+',ff09c-qa-example', slug+',ffsc02-qa-example', slug+',ff-qa-example', slug+',../foreign']) {
  assert.equal(allowed(slug,'publication',{...env,FF_PRODUCTION_CAMPAIGN_SLUGS:list}),false);
 }
});
test('operation toggles are independent', () => {
 const scoped={...env,FF_PRODUCTION_CAMPAIGN_CONTACT_ENABLED:'0',FF_PRODUCTION_CAMPAIGN_UPDATES_ENABLED:'0'};
 assert.equal(allowed(slug,'publication',scoped),true);
 assert.equal(allowed(slug,'contact',scoped),false);
 assert.equal(allowed(slug,'updates',scoped),false);
});

test('production configuration service rejects disabled publication and missing reviewed revisions before opening a transaction', async () => {
 const old=process.env.VERCEL_ENV; process.env.VERCEL_ENV='production';
 try {
  let enabled=false, opened=0;
  const svc=loadSource('src/server/organizer/campaign-configuration.ts',{
   '@/server/organizer/production-publication-policy':{productionCampaignOperationEnabled:()=>enabled},
   '@/server/organizer/campaign-authority':{VALID_CAMPAIGN_SLUG:/^[a-z0-9-]+$/,readCampaignAuthority:async()=>null},
   '@/server/organizer/dispatch-store':{OrganizerAccessError:class extends Error{constructor(code){super(code);this.code=code;}}}
  });
  const db={transaction:async fn=>{opened++;return fn({});}};
  const actor={subject:'actor'};
  await assert.rejects(svc.setConfigurationVisibility(db,slug,actor,1,'published',{copy:0,brand:0}),{code:'forbidden'});
  enabled=true;
  await assert.rejects(svc.setConfigurationVisibility(db,slug,actor,1,'published'),{code:'forbidden'});
  assert.equal(opened,0);
  await assert.rejects(svc.setConfigurationVisibility(db,slug,actor,1,'published',{copy:0,brand:0}),{code:'forbidden'});
  assert.equal(opened,1); // deployment approval never bypasses tenant membership
 } finally { if(old===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=old; }
});

test('production update requires explicit review and public reads require matching approval audit', async () => {
 const old=process.env.VERCEL_ENV; process.env.VERCEL_ENV='production';
 try {
  let opened=0; const calls=[];
  const store=loadSource('src/server/organizer/dispatch-store.ts',{
   '@/server/organizer/production-publication-policy':{productionCampaignOperationEnabled:()=>true},
   '@/server/organizer/hosted-public-policy':{hostedPublicOperationsEnabled:()=>false},
   '@/server/organizer/publication-policy':{localDispatchPublishingEnabled:()=>false,publicDispatchPublishingEnabled:()=>true},
   '@/server/organizer/campaign-authority':{VALID_CAMPAIGN_SLUG:/^[a-z0-9-]+$/,readCampaignAuthority:async()=> 'owner',lockActiveCampaignAuthority:async()=>true},
  });
  const tx={query:async(sql,params)=>{calls.push({sql,params}); if(sql.includes('visibility'))return {rows:[{visibility:'published'}]};return {rows:[]};}};
  const database={transaction:async fn=>{opened++;return fn(tx);}};
  await assert.rejects(new store.OrganizerDispatchStore(database).setPublication(slug,'entry-one',{subject:'actor'},1,true),{code:'forbidden'});
  assert.equal(opened,0);
  await store.readApprovedLocalDispatch(database,slug,new Date());
  assert.ok(calls[0].sql.includes('visibility'));
  assert.ok(calls[1].sql.includes("productionPublicApproved"));
  assert.ok(calls[1].sql.includes('a.resulting_version=ff_campaign_dispatch_updates.version'));
 } finally { if(old===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=old; }
});

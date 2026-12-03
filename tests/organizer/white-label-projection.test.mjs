import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
function load(file,mocks={}){
 const m={exports:{}};
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInThisContext('(function(require,module,exports){'+code+'})')(name=>{
  if(name in mocks)return mocks[name];
  if(name==='server-only')return {};
  throw Error('Unmocked dependency: '+name);
 },m,m.exports);return m.exports;
}
function resolver(){
 const brand=load('src/domain/organizer/campaign-brand.ts',{'@/components/campaign/campaign-branding':{campaignContrast:()=>7}});
 return load('src/server/campaigns/public-resolution.ts',{
  react:{cache:fn=>fn},pg:{Pool:class{}},'@/data/campaigns':{getCampaign:()=>undefined},
  '@/domain/organizer/campaign-copy':{campaignWithDraftCopy:(c,copy)=>({...c,headline:copy.headline})},
  '@/domain/organizer/campaign-brand':brand,
  '@/server/database/postgres':{PostgresTransactionRunner:class{}},
  '@/server/organizer/campaign-authority':{VALID_CAMPAIGN_SLUG:/^[a-z0-9][a-z0-9-]{1,79}$/},
  '@/server/organizer/campaign-configuration':{},'./persistent-local':{localPersistentPreviewEnabled:()=>false},
  '@/server/organizer/dispatch-database':{},'@/server/organizer/production-config':{},'@/server/organizer/hosted-preview-config':{},
 });
}
const base={organization_name:'Independent customer',display_name:'Season',headline:'Independent headline',summary:'Independent story',goal_cents:200000,active:true,configured:true,visibility:'published',revision:9,approved_brand:{primary:'#123456',accent:'#f0c75e',mark:'none'},approved_media:{logo:{alt:'Approved logo',focalX:50,focalY:50},hero:{alt:'Independent hero',focalX:40,focalY:60}}};
const database=row=>({query:async(sql,params)=>{assert.match(sql,/WHERE campaign_slug=\$1/);assert.deepEqual(params,['independent-customer']);return {rows:row?[structuredClone(row)]:[]};}});
test('approved Text only branding cannot regain a logo through approved media',async()=>{
 const r=await resolver().resolveCampaignRecord(database(base),'independent-customer',{VERCEL_ENV:'production'});
 assert.equal(r.state,'published');assert.equal(r.campaign.media.logo,undefined);assert.equal(r.campaign.media.hero.src,'/c/independent-customer/media/hero?revision=9');assert.equal(r.campaign.organization,'Independent customer');assert.equal(r.campaign.branding.actionColor,'#123456');
});
test('approved campaign mark and identity remain tenant-specific',async()=>{
 const row={...base,approved_brand:{...base.approved_brand,mark:'campaign'}};
 const r=await resolver().resolveCampaignRecord(database(row),'independent-customer',{VERCEL_ENV:'production'});
 assert.equal(r.campaign.media.logo.src,'/c/independent-customer/media/logo?revision=9');assert.equal(r.campaign.media.logo.alt,'Approved logo');assert.equal(r.campaign.headline,'Independent headline');
});
test('private, inactive, absent and unavailable tenants cannot acquire a production public page',async()=>{
 const fn=resolver().resolveCampaignRecord;
 for(const row of [{...base,visibility:'private'},{...base,active:false},null])assert.notEqual((await fn(database(row),'independent-customer',{VERCEL_ENV:'production'})).state,'published');
 assert.equal((await fn(null,'independent-customer',{VERCEL_ENV:'production'})).state,'unavailable');
});
function trustHarness({role='owner',publication='published',active=true}={}){
 const calls=[];
 const tx={query:async(sql,params)=>{calls.push({sql,params});if(sql.includes('ff_public_campaign_resolution'))return {rows:[{visibility:publication}]};if(sql.includes('approved_email AS'))return {rows:[{supportEmail:'customer@example.org',inquiryUrl:null}]};return {rows:[]};}};
 const m=load('src/server/organizer/campaign-trust.ts',{
  '@/server/organizer/production-publication-policy':{productionCampaignOperationEnabled:()=>true},
  './hosted-public-policy':{hostedPublicOperationsEnabled:()=>false},'./commercial-preview-policy':{hostedPrivateOperationsEnabled:()=>false},
  '@/config/site':{getCampaignCanonicalUrl:s=>'https://getfuturefunded.com/c/'+s},
  '@/server/campaigns/public-information':{publicCampaignInformation:c=>({supportEmail:c.publicInformation.supportEmail??null,sponsorInquiryUrl:c.sponsorship.inquiryUrl??null})},
  './dispatch-database':{getOrganizerDispatchDatabase:()=>({transaction:work=>work(tx)})},
  './campaign-authority':{lockActiveCampaignAuthority:async()=>active,readCampaignAuthority:async()=>role},
  './dispatch-store':{OrganizerAccessError:class extends Error{}},
  '@/domain/organizer/campaign-trust':{emptyTrust:()=>({revision:0,draft:{supportEmail:null,inquiryUrl:null},approved:null})},
 });return {m,calls};
}
test('public contact reads select approved fields within active tenant membership',async()=>{
 const h=trustHarness();const r=await h.m.readApprovedTrust('independent-customer');assert.equal(r.supportEmail,'customer@example.org');
 const q=h.calls.find(c=>c.sql.includes('approved_email AS'));assert.match(q.sql,/t\.approved AND c\.status = 'active' AND o\.status = 'active'/);assert.deepEqual(q.params,['independent-customer']);assert.doesNotMatch(q.sql,/draft_email|draft_url/);
});
test('private or inactive campaigns cannot disclose approved contacts',async()=>{
 for(const args of [{publication:'private'},{active:false}]){const h=trustHarness(args);assert.equal(await h.m.readApprovedTrust('independent-customer'),null);assert.equal(h.calls.some(c=>c.sql.includes('approved_email AS')),false);}
});
test('editors cannot mutate another organizations contact settings',async()=>{
 const h=trustHarness({role:'editor'});await assert.rejects(h.m.mutateTrustSettings('independent-customer',{subject:'actor'},{action:'withdraw',revision:1}));assert.equal(h.calls.length,0);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../cli/campaign-loader.mjs';

function fixture() {
  const state = { publication:true, giving:true, inquiry:true, contact:true, reporting:true, fail:false };
  const load = (name, extra={}) => loadSource(name, {
    '@/server/organizer/production-config': {productionOrganizerRuntimeConfig:()=>({origin:'https://getfuturefunded.com'})},
    '@/server/organizer/production-mail-config': {productionOrganizerMail:()=>({apiKey:'PRIVATE_VALUE',from:'private@example.invalid'})},
    '@/server/organizer/production-publication-policy': {productionCampaignOperationEnabled:()=>true},
    '@/server/organizer/production-sponsorship-policy': {productionSponsorshipEnabled:()=>state.inquiry},
    '@/server/organizer/public-partnership-inquiry': {localInquiryReady:async()=>true},
    '@/server/organizer/campaign-trust': {readApprovedTrust:async()=>({supportEmail:state.contact?'private@example.invalid':null})},
    '@/server/organizer/live-financial-report': {liveFinancialReportSettings:()=>state.reporting?{url:'PRIVATE_VALUE'}:null},
    '@/server/campaigns/public-resolution': {resolvePublicCampaign:async slug=>({state:state.publication?'published':'private',persisted:true,campaign:{slug}})},
    '@/server/donations/context': {campaignCheckoutContext:async()=>{if(state.fail)throw Error('PRIVATE_VALUE');return {ready:state.giving,mode:'live',details:{recipientName:'Private Recipient'},funding:{source:'live_payment_ledger'},blocker:state.giving?undefined:'recipient_approval'};}},
    '@/server/organizer/campaign-authority': {VALID_CAMPAIGN_SLUG:/^[a-z0-9][a-z0-9-]{1,79}$/},
    ...extra,
  });
  return {state,load};
}

async function production(work) {
  const before={...process.env};
  process.env.VERCEL_ENV='production';process.env.FF_PRODUCTION_ORGANIZER_SESSION_ENABLED='1';
  try {await work();} finally {process.env=before;}
}

test('launch checks never attest payment, receipts, payouts or release acceptance and contain no private configuration',async()=>production(async()=>{
  const f=fixture(),report=await f.load('src/server/organizer/production-launch-status.ts').readProductionLaunchStatus('connect-atx-elite');
  assert.equal(report.operationalChecksPassed,true);assert.equal(report.releaseAccepted,false);
  assert.equal(report.verificationStillRequired.length,5);
  assert.doesNotMatch(JSON.stringify(report),/PRIVATE_VALUE|private@example|Private Recipient/);
}));
test('disabled giving, missing contact, sponsorship and reporting remain blocked',async()=>production(async()=>{
  const f=fixture();Object.assign(f.state,{giving:false,inquiry:false,contact:false,reporting:false});
  const r=await f.load('src/server/organizer/production-launch-status.ts').readProductionLaunchStatus('connect-atx-elite');
  assert.equal(r.operationalChecksPassed,false);
  for(const id of ['giving','contact','sponsorship','reporting'])assert.equal(r.checks.find(c=>c.id===id).status,'BLOCKED');
}));
test('provider errors are withheld and private publication cannot pass',async()=>production(async()=>{
  const f=fixture();f.state.fail=true;f.state.publication=false;
  const r=await f.load('src/server/organizer/production-launch-status.ts').readProductionLaunchStatus('connect-atx-elite');
  assert.equal(r.checks.find(c=>c.id==='giving').status,'UNAVAILABLE');
  assert.equal(r.checks.find(c=>c.id==='publication').status,'BLOCKED');assert.doesNotMatch(JSON.stringify(r),/PRIVATE_VALUE/);
}));
test('nonproduction and malformed slugs are rejected',async()=>production(async()=>{
  const {readProductionLaunchStatus:read}=fixture().load('src/server/organizer/production-launch-status.ts');
  assert.equal(await read('../foreign'),null);process.env.VERCEL_ENV='preview';assert.equal(await read('connect-atx-elite'),null);
}));
test('launch endpoint denies absent principal, editor and wrong host before reading operational data',async()=>{
  let role=null,host=true,reads=0;
  const {GET}=loadSource('src/app/api/organizer/[slug]/launch-status/route.ts',{
    '@/server/organizer/production-config':{productionOrganizerRuntimeConfig:()=>({origin:'https://getfuturefunded.com'})},
    '@/server/organizer/hosted-preview-config':{hostedOrganizerRequestAllowed:()=>host},
    '@/server/organizer/studio-http':{authorizeStudio:async slug=>{assert.equal(slug,'connect-atx-elite');return {principal:role?{role}:null,error:null};},studioResponse:(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store'}})},
    '@/server/organizer/production-launch-status':{readProductionLaunchStatus:async()=>{reads++;return {releaseAccepted:false};}},
  });
  const request=new Request('https://getfuturefunded.com/api/organizer/connect-atx-elite/launch-status');
  const call=()=>GET(request,{params:Promise.resolve({slug:'connect-atx-elite'})});
  assert.equal((await call()).status,403);role='editor';assert.equal((await call()).status,403);
  role='owner';host=false;assert.equal((await call()).status,404);assert.equal(reads,0);
  host=true;const response=await call();assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);assert.equal(reads,1);
});

test('blocked recipients are explained and service errors retain both giving and progress checks',async()=>production(async()=>{const f=fixture();f.state.giving=false;const read=f.load('src/server/organizer/production-launch-status.ts').readProductionLaunchStatus;let r=await read('connect-atx-elite');assert.match(r.checks.find(c=>c.id==='giving').detail,/recipient.*approved/);f.state.fail=true;r=await read('connect-atx-elite');assert.equal(r.checks.find(c=>c.id==='progress').status,'UNAVAILABLE');assert.equal(r.checks.length,9);}));

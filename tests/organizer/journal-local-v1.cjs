const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const load=require('../../scripts/ff-payment-loader.cjs')(path.resolve(__dirname,'../..'));
const {localDispatchPublishingEnabled,localDispatchRequestAllowed,publicDispatchPublishingEnabled}=load('src/server/organizer/publication-policy.ts');
const {readPublishedDispatch}=load('src/server/organizer/dispatch-store.ts');
const env={NODE_ENV:'development',FF_V743_LOCAL_STUDIO:'1',FF_DEVELOPMENT_STUDIO:'1',BETTER_AUTH_URL:'http://127.0.0.1:3386',FF_LIVE_CHECKOUT_ENABLED:'0',FF_TEST_CHECKOUT_ENABLED:'0'};
test('local approval requires exact isolated preview configuration and campaign',()=>{
 assert.equal(localDispatchPublishingEnabled('connect-atx-elite',env),true);
 for(const change of [{NODE_ENV:'production'},{VERCEL:'1'},{FF_LIVE_CHECKOUT_ENABLED:'1'},{FF_TEST_CHECKOUT_ENABLED:'1'},{BETTER_AUTH_URL:'https://example.invalid'},{FF_V743_LOCAL_STUDIO:''}])assert.equal(localDispatchPublishingEnabled('connect-atx-elite',{...env,...change}),false);
 assert.equal(localDispatchPublishingEnabled('other-campaign',env),false);assert.equal(publicDispatchPublishingEnabled('connect-atx-elite'),false);
 assert.equal(localDispatchRequestAllowed('other-campaign',new Headers({host:'127.0.0.1:3386'})),false);
});
test('approved projection filters SQL and strips private row fields',async()=>{
 const db={query:async(sql,params)=>{assert.match(sql,/local_public_approved IS TRUE/);assert.equal(params[0],'connect-atx-elite');return {rows:[{id:'test-update',title:'Test',summary:'Synthetic',category:'community',published_at:'2025-12-31T00:00:00Z',actor_subject:'PRIVATE_ACTOR',local_public_approved:true}]};}};
 const rows=await readPublishedDispatch(db,'connect-atx-elite',new Date('2026-01-01T00:00:00Z'),true);
 assert.equal(rows.length,1);assert.doesNotMatch(JSON.stringify(rows),/PRIVATE_ACTOR|local_public_approved/);
});

test('local request rejects alternate hosts and forwarded protocols',()=>{
 const h=(extra={})=>new Headers({host:'127.0.0.1:3386',...extra});
 assert.equal(localDispatchRequestAllowed('connect-atx-elite',h(),env),true);
 for(const extra of [{host:'example.invalid'},{'x-forwarded-host':'example.invalid'},{'x-forwarded-proto':'https'}])assert.equal(localDispatchRequestAllowed('connect-atx-elite',h(extra),env),false);
});
const {OrganizerDispatchStore}=load('src/server/organizer/dispatch-store.ts');
async function withLocalEnv(fn){
 const keys=[...Object.keys(env),'VERCEL','VERCEL_ENV'];const old=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 try{Object.assign(process.env,env);delete process.env.VERCEL;delete process.env.VERCEL_ENV;await fn();}
 finally{for(const k of keys){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}}
}
test('editor cannot approve and no update query runs without campaign authority',async()=>withLocalEnv(async()=>{
 let writes=0;
 const db={transaction:async fn=>fn({query:async sql=>{
  if(sql.includes('lock_campaign_authority_for_operation'))return {rows:[{active:true}]};
  if(sql.includes('SELECT role'))return {rows:[{role:'editor'}]};
  writes++;throw Error('unexpected write');
 }})};
 await assert.rejects(new OrganizerDispatchStore(db).setLocalPublication('connect-atx-elite','test-update',{subject:'test-owner'},1,true),e=>e.code==='forbidden');assert.equal(writes,0);
}));
test('publisher approval updates the marker and appends explicit audit snapshot',async()=>withLocalEnv(async()=>{
 let audit;
 const db={transaction:async fn=>fn({query:async(sql,params)=>{
  if(sql.includes('lock_campaign_authority_for_operation'))return {rows:[{active:true}]};
  if(sql.includes('SELECT role'))return {rows:[{role:'publisher'}]};
  if(sql.includes('UPDATE ff_campaign_dispatch_updates')){assert.match(sql,/local_public_approved=\$5/);assert.equal(params[4],true);return {rows:[{title:'Test',summary:'Synthetic',category:'community',status:'published',published_at:'2025-12-31T00:00:00Z',version:2}]};}
  if(sql.includes('INSERT INTO ff_campaign_dispatch_audit')){audit=JSON.parse(params[6]);return {rows:[]};}throw Error('unexpected query');
 }})};
 const result=await new OrganizerDispatchStore(db).setLocalPublication('connect-atx-elite','test-update',{subject:'test-publisher'},1,true);assert.equal(result,2);assert.equal(audit.localPublicApproved,true);
}));

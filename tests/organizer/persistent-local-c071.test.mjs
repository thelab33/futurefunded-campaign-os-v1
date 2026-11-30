import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../cli/campaign-loader.mjs';
let calls=0, row=null;
const service=loadSource('src/server/campaigns/persistent-local.ts',{
 '@/server/organizer/dispatch-database':{getOrganizerDispatchDatabase:()=>({})},
 '@/server/organizer/campaign-configuration':{readPublishedConfiguration:async()=>{calls++;return row;}},
});
const env={NODE_ENV:'development',FF_DEVELOPMENT_STUDIO:'1',FF_V743_LOCAL_STUDIO:'1',FF_PERSISTENT_CAMPAIGN_LOCAL_PREVIEW:'1',BETTER_AUTH_URL:'http://127.0.0.1:3386',FF_LIVE_CHECKOUT_ENABLED:'0',FF_TEST_CHECKOUT_ENABLED:'0',FF_CONNECT_PAYMENTS_SANDBOX_ENABLED:'0',FF_CONNECT_SANDBOX_ENABLED:'0'};
test('persistent campaign preview is confined to isolated local settings',()=>{
 assert.equal(service.localPersistentPreviewEnabled(env),true);
 for(const update of [{NODE_ENV:'production'},{VERCEL:'1'},{FF_LIVE_CHECKOUT_ENABLED:'1'},{FF_PERSISTENT_CAMPAIGN_LOCAL_PREVIEW:'0'},{BETTER_AUTH_URL:'https://example.com'}]) assert.equal(service.localPersistentPreviewEnabled({...env,...update}),false);
});
test('resolver returns only projected published fields and preserves flagship',async()=>{
 const previous={...process.env};Object.assign(process.env,env);
 try { calls=0;assert.equal(await service.readLocalPublishedCampaign('connect-atx-elite'),null);assert.equal(calls,0);
 row={display_name:'Other campaign',headline:'Support our work',summary:'Help our community',goal_cents:'10000',organization_id:'private'};
 assert.deepEqual(await service.readLocalPublishedCampaign('other'),{name:'Other campaign',headline:'Support our work',summary:'Help our community',goalCents:10000});
 row={...row,goal_cents:'broken'};assert.equal(await service.readLocalPublishedCampaign('other'),null);
 row=null;assert.equal(await service.readLocalPublishedCampaign('other'),null);
 } finally {process.env=previous;}
});

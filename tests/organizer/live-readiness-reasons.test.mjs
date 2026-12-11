import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../cli/campaign-loader.mjs';
test('live context identifies the failing stage and retains verified totals when only new checkout is closed',async()=>{
 for(const [over,reason,funds]of [[{base:false},'live_configuration',false],[{account:false},'account_verification',false],[{mapping:false},'ledger_mapping',false],[{cents:'bad'},'ledger_projection',false],[{approved:false},'recipient_approval',true],[{recipient:'Wrong'},'recipient_details',true],[{enabled:false},'checkout_configuration',true],[{provider:false},'provider_readiness',true]]){
 const state={base:true,account:true,mapping:true,cents:'7500',approved:true,recipient:'Approved',enabled:true,provider:true,...over};
 const s={databaseUrl:'PRIVATE_CONNECTION',key:'sk_live_Fixture',account:'acct_Flagship',tenants:{'connect-atx-elite':'org-one'}};
 class Pool{on(){}async query(){return {rowCount:state.mapping?1:0,rows:state.mapping?[{net_cents:state.cents,gifts:'1',launch_approved:state.approved,recipient_label:'Approved'}]:[]};}}
 delete globalThis.ffLiveGiftPool;
 try{const {liveCheckoutContext:read}=loadSource('src/server/donations/live/store.ts',{pg:{Pool},'@/server/donations/live/config':{productionPaymentMode:()=> 'live',liveCheckoutSettings:e=>state.base&&(!e||state.enabled)?s:null},'@/server/donations/live/public':{publicGivingDetails:()=>({recipientName:state.recipient})},'@/server/donations/live/stripe':{stripePaymentMode:()=> 'live',verifyAccount:async()=>{if(!state.account)throw Error('PRIVATE_ERROR');},verifyLiveReadiness:async()=>{if(!state.provider)throw Error('PRIVATE_ERROR');}}});const r=await read('connect-atx-elite');assert.equal(r.ready,false);assert.equal(r.blocker,reason);assert.equal(Boolean(r.funding),funds);assert.doesNotMatch(JSON.stringify(r),/PRIVATE_ERROR|PRIVATE_CONNECTION/);}finally{delete globalThis.ffLiveGiftPool;}
 }
});

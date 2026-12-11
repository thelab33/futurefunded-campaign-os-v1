const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const Module = require('node:module');
const root = path.resolve(__dirname, '../..');
const previous = Module._extensions['.ts'];
Module._extensions['.ts'] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText, filename);
const originalLoad = Module._load;
Module._load = function(id, parent, isMain) {
  if (id === 'server-only' && parent?.filename.startsWith(root + path.sep + 'src' + path.sep)) return {};
  return originalLoad.call(this, id, parent, isMain);
};
let policy, ownership;
try {
  policy = require(path.join(root,'src/server/connect-sandbox/policy.ts'));
  ownership = require(path.join(root,'src/server/donations/live/connected-ownership.ts'));
} finally {
  Module._load = originalLoad;
  if (previous) Module._extensions['.ts'] = previous; else delete Module._extensions['.ts'];
}
const expected = {slug:'school-a',organization:'org-a',platform:'acct_Platform',flagshipAccount:'acct_Flagship'};
const row = {tenant_id:'org-a',campaign_slug:'school-a',stripe_account:'acct_School',platform_account:'acct_Platform',reservation_id:'11111111-1111-4111-8111-111111111111',launch_approved:true,recipient_label:'School A'};
const provider = {id:row.stripe_account,object:'v2.core.account',livemode:true,closed:false,identity:{country:'us'},applied_configurations:['merchant'],metadata:{ff_mode:'live',ff_organization:row.tenant_id,ff_platform:row.platform_account,ff_reservation:row.reservation_id},dashboard:'full',defaults:{responsibilities:{fees_collector:'stripe',losses_collector:'stripe',requirements_collector:'stripe'}},configuration:{merchant:{capabilities:{card_payments:{status:'active'},stripe_balance:{payouts:{status:'active'}}}}},requirements:{entries:[]}};
const mapping = ownership.validateLiveConnectedMapping([row],expected);
test('valid independent mapping and scoped header',()=>{assert.deepEqual(mapping,row);assert.deepEqual(ownership.connectedAccountHeader(mapping),{'Stripe-Account':'acct_School'});});
for (const [label,change] of Object.entries({tenant:{tenant_id:'org-b'},slug:{campaign_slug:'school-b'},platform:{platform_account:'acct_Other'},platformAccount:{stripe_account:'acct_Platform'},flagshipAccount:{stripe_account:'acct_Flagship'},approval:{launch_approved:false},reservation:{reservation_id:'invalid'},recipient:{recipient_label:''}})) test('reject '+label,()=>assert.equal(ownership.validateLiveConnectedMapping([{...row,...change}],expected),null));
test('reject missing and duplicate mappings',()=>{assert.equal(ownership.validateLiveConnectedMapping([],expected),null);assert.equal(ownership.validateLiveConnectedMapping([row,row],expected),null);});
test('flagship remains separate',()=>assert.equal(ownership.validateLiveConnectedMapping([{...row,campaign_slug:'connect-atx-elite',stripe_account:expected.flagshipAccount}],{...expected,slug:'connect-atx-elite'}),null));
test('live provider readiness',()=>assert.equal(ownership.verifyLiveConnectedReadiness(mapping,provider),true));
test('test account rejected by live verifier',()=>assert.equal(ownership.verifyLiveConnectedReadiness(mapping,{...provider,livemode:false}),false));
test('wrong account and metadata rejected',()=>{assert.equal(ownership.verifyLiveConnectedReadiness(mapping,{...provider,id:'acct_Other'}),false);assert.equal(ownership.verifyLiveConnectedReadiness(mapping,{...provider,metadata:{...provider.metadata,ff_organization:'org-b'}}),false);});
test('closed or incomplete account rejected',()=>{assert.equal(ownership.verifyLiveConnectedReadiness(mapping,{...provider,closed:true}),false);assert.equal(ownership.verifyLiveConnectedReadiness(mapping,{...provider,requirements:{entries:[{awaiting_action_from:'user',minimum_deadline:{status:'currently_due'}}]}}),false);});
test('legacy sandbox verifier still rejects live accounts',()=>{const e={id:row.stripe_account,organization:row.tenant_id,platform:row.platform_account,reservation:row.reservation_id};assert.throws(()=>policy.verifyConnectedAccount(provider,e));assert.equal(policy.verifyConnectedAccount({...provider,livemode:false,metadata:{...provider.metadata,ff_mode:'sandbox'}},e).ready,true);});

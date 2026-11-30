const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const mod={exports:{}};new Function('module','exports',ts.transpileModule(fs.readFileSync('src/domain/organizer/partnerships.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(mod,mod.exports);
const {validatePartnershipMutation:v,canTransition:c,nextPartnershipStatuses:n}=mod.exports;
const tiers=[{slug:'community',name:'Community',price:750}];const valid={action:'create',business:'Example Business',email:'contact@example.invalid',tier:'community',note:''};
test('valid inquiry normalizes and retains campaign tier',()=>assert.deepEqual(v({...valid,business:' Example Business '},tiers),valid));
test('unrecognized tier, malformed email, control characters rejected',()=>{for(const fields of [{tier:'other'},{email:'bad'},{note:'\u0000'}])assert.equal(v({...valid,...fields},tiers),null)});
test('custom and in-kind available; no payment or public fields accepted',()=>{assert(v({...valid,tier:'custom'},tiers));for(const key of ['amount','paid','approved','campaign_slug','actor_subject'])assert.equal(v({...valid,[key]:true},tiers),null)});
test('pipeline transitions cannot skip contact or reopen closed',()=>{assert(c('new','contacted'));assert(c('contacted','confirmed'));assert(!c('new','confirmed'));assert(!c('closed','new'));assert.deepEqual(n('closed'),[])});
test('revision and record identity validated',()=>{const m={action:'transition',id:'11111111-1111-1111-1111-111111111111',revision:1,status:'contacted'};assert(v(m,tiers));assert.equal(v({...m,revision:0},tiers),null);assert.equal(v({...m,id:'x'},tiers),null);assert.equal(v({...m,status:'paid'},tiers),null)});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const compiled=ts.transpileModule(fs.readFileSync(path.join(__dirname,'../../src/server/donations/live/charge-accounting.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
assert.equal((compiled.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
const row={charge_id:'ch_fixture',gross_cents:7500,refunded_cents:0};
function fixture(change={},btChange={},accountFails=false){
 const calls=[]; const exports={};
 const bt={id:'txn_fixture',object:'balance_transaction',source:'ch_fixture',currency:'usd',type:'charge',amount:7500,fee:248,net:7252,status:'available',exchange_rate:null,...btChange};
 const charge={id:'ch_fixture',object:'charge',livemode:true,paid:true,captured:true,currency:'usd',amount:7500,amount_refunded:0,balance_transaction:bt,...change};
 vm.runInNewContext(compiled.outputText,{exports,require(name){if(name==='server-only')return {};if(name==='./stripe')return {verifyAccount:async()=>{calls.push('account');if(accountFails)throw Error('account mismatch');},stripeRequest:async(...args)=>{calls.push(args);return charge;}};throw Error('unexpected import');}});
 return {run:(rows=[row])=>exports.readOriginalChargeAccounting({account:'acct_fixture'},rows),calls};
}
test('original gross, fees and net; GET only',async()=>{const f=fixture();const r=await f.run();assert.equal(r.grossCents,7500);assert.equal(r.feeCents,248);assert.equal(r.netCents,7252);assert.equal(r.count,1);assert.equal(f.calls[1].length,2);assert.match(f.calls[1][1],/^\/v1\/charges\//);assert.equal('payout' in r,false);});
test('wrong account prevents provider charge read',async()=>{const f=fixture({}, {},true);await assert.rejects(f.run());assert.equal(f.calls.length,1);});
test('wrong charge rejected',async()=>assert.rejects(fixture({id:'ch_other'}).run()));
test('sandbox charge rejected',async()=>assert.rejects(fixture({livemode:false}).run()));
test('refund drift rejected',async()=>assert.rejects(fixture({amount_refunded:100}).run()));
test('amount drift rejected',async()=>assert.rejects(fixture({amount:100}).run()));
test('missing expanded balance transaction rejected',async()=>assert.rejects(fixture({balance_transaction:null}).run()));
test('unrelated balance transaction rejected',async()=>assert.rejects(fixture({}, {source:'ch_other'}).run()));
test('invalid net arithmetic rejected',async()=>assert.rejects(fixture({}, {net:7500}).run()));
test('non-USD balance rejected',async()=>assert.rejects(fixture({}, {currency:'eur'}).run()));
test('duplicate charge rejected before provider call',async()=>{const f=fixture();await assert.rejects(f.run([row,row]));assert.equal(f.calls.length,0);});
test('oversized sample rejected',async()=>assert.rejects(fixture().run(Array(11).fill(row))));

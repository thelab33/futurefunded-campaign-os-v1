/* eslint-disable @typescript-eslint/no-require-imports -- Existing Node payment test convention. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const load=require('../../scripts/ff-payment-loader.cjs')(require('node:path').resolve(__dirname,'../..'));
const {publicFundingSnapshot:project}=load('src/domain/campaigns/payment-presentation.ts');
const base={source:'live_payment_ledger',goal:20000,raised:0,supporters:0};
test('verified zero differs from unavailable or test funding',()=>{
 assert.equal(project(base).remaining,20000);
 assert.equal(project(base).gifts,0);
 for(const source of [undefined,'campaign_record_unreconciled','test_payment_ledger'])assert.equal(project({...base,source}),null);
});
test('positive funding is cent-accurate and uses recorded gifts',()=>{
 const p=project({...base,raised:75.25,supporters:1});
 assert.equal(p.raised,75.25);assert.equal(p.remaining,19924.75);assert.equal(p.gifts,1);
});
test('goal and over-goal values preserve actual totals',()=>{
 assert.equal(project({...base,raised:20000,supporters:2}).remaining,0);
 const p=project({...base,raised:22500,supporters:3});
 assert.equal(p.exceeded,2500);assert.equal(p.progressValue,20000);assert.equal(p.percentLabel,'112.5');
});
test('invalid monetary or count projections fail closed',()=>{
 for(const invalid of [{raised:NaN},{raised:Infinity},{raised:-1},{raised:1},{supporters:1},{supporters:-1},{raised:1.001,supporters:1},{goal:0},{goal:NaN},{raised:1,supporters:1.5},{raised:1e15,supporters:1}])assert.equal(project({...base,...invalid}),null);
});
test('small contributions and near-goal values do not falsely claim zero or completion',()=>{
 assert.equal(project({...base,raised:0.01,supporters:1}).percentLabel,'<0.1');
 assert.equal(project({...base,raised:19999.99,supporters:1}).percentLabel,'99.9');
});

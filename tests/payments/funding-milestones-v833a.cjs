const {test}=require('node:test');
const assert=require('node:assert/strict');
const load=require('../../scripts/ff-payment-loader.cjs')(require('node:path').resolve(__dirname,'../..'));
const {verifiedFundingMilestones:milestones,fundingMilestoneLabel:label}=load('src/domain/campaigns/funding-milestones.ts');
const base={source:'live_payment_ledger',raised:0,goal:20000,supporters:0};
const live=(raised,goal=20000)=>({...base,raised,goal,supporters:raised>0?1:0});
test('milestones fail closed for test, unverified or malformed projections',()=>{
 for(const bad of [{source:undefined},{source:'test_payment_ledger'},{source:'campaign_record_unreconciled'},{raised:NaN},{raised:1},{goal:0},{supporters:1},{raised:0.001,supporters:1}]){
  assert.equal(milestones({...base,...bad}),null);assert.equal(label({...base,...bad}),null);
 }
});
test('verified zero starts at the first milestone without claiming achievement',()=>{
 assert.deepEqual(milestones(base),{reached:0,next:{percent:25,reached:false,remainingCents:500000}});
 assert.equal(label(base),'Next milestone: 25% · $5,000 to reach it');
});
test('each threshold advances only when actually reached',()=>{
 for(const [raised,count,next] of [[4999.99,0,25],[5000,1,50],[10000,2,75],[15000,3,100]]){
  const m=milestones(live(raised));assert.equal(m.reached,count);assert.equal(m.next.percent,next);
 }
 assert.equal(milestones(live(19999.99)).next.remainingCents,1);
});
test('fractional-cent thresholds round upward and completion uses actual cents',()=>{
 assert.equal(milestones(live(0.25,1.01)).reached,0);
 assert.equal(milestones(live(0.26,1.01)).reached,1);
 assert.equal(milestones(live(1,1.01)).reached,3);
 assert.equal(milestones(live(1.01,1.01)).reached,4);
});
test('over-goal and refund-adjusted snapshots reflect current progress',()=>{
 assert.deepEqual(milestones(live(22500)),{reached:4,next:null});
 assert.equal(label(live(20000)),'Funding milestones: 4 of 4 reached');
 assert.equal(label(live(11850)),'Next milestone: 75% · $3,150 to reach it');
 assert.equal(milestones(live(9999)).reached,1);
});

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const load = require("../../scripts/ff-payment-loader.cjs")(path.resolve(__dirname,"../.."));
const { publicCampaignSnapshot } = load("src/domain/campaigns/season-dispatch.ts");
const asOf="2026-01-01T00:00:00Z";
test("private plan removed even with missing community",()=>{
 const source={slug:"fixture",goal:20000,seasonPlan:{status:"proposed",allocations:[{label:"PRIVATE_CANARY",percent:100}]}};
 const result=publicCampaignSnapshot(source,asOf);
 assert.equal(Object.hasOwn(result,"seasonPlan"),false);
 assert.equal(result.goal,20000);
 assert.doesNotMatch(JSON.stringify(result),/PRIVATE_CANARY/);
 assert.equal(source.seasonPlan.allocations[0].label,"PRIVATE_CANARY");
});
test("even an unreviewed opt-in does not expose detailed plan until contract is wired",()=>{
 const source={slug:"fixture",seasonPlan:{status:"approved",publiclyApproved:true,allocations:[{label:"PRIVATE_CANARY",percent:100}]},community:{updates:[],support:[]}};
 assert.equal(Object.hasOwn(publicCampaignSnapshot(source,asOf),"seasonPlan"),false);
});
test("existing funding priorities retained",()=>{
 const source={slug:"fixture",seasonMission:{priorities:[{id:"access"}]},community:{updates:[],support:[]}};
 assert.deepEqual(publicCampaignSnapshot(source,asOf).seasonMission,source.seasonMission);
});

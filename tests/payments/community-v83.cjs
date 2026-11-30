const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const load = require("../../scripts/ff-payment-loader.cjs")(path.resolve(__dirname,"../.."));
const { publishedSeasonUpdates, publicCampaignSnapshot, fundingCheckpoints } = load("src/domain/campaigns/season-dispatch.ts");
const { publicDispatchPublishingEnabled } = load("src/server/organizer/publication-policy.ts");
const { readPublishedDispatch } = load("src/server/organizer/dispatch-store.ts");
const asOf="2026-01-01T00:00:00.000Z";
const valid={id:"valid-update",title:"Practice",summary:"A synthetic test update.",category:"practice",status:"published",publishedAt:"2025-12-31T12:00:00Z",actor_subject:"PRIVATE_ACTOR",audit:{private:true}};
test("only dated valid published records; explicit public fields",()=>{
 const entries=[valid,{...valid,id:"draft-update",status:"draft"},{...valid,id:"future-update",publishedAt:"2026-02-01T00:00:00Z"},{...valid,id:"invalid-date",publishedAt:"2025-02-30T00:00:00Z"},{...valid,id:"invalid-text",title:"<script>"},{...valid,id:"invalid-category",category:"unknown"},{...valid,id:"no-date",publishedAt:undefined}];
 const projected=publishedSeasonUpdates(entries,asOf);
 assert.deepEqual(projected,[{id:valid.id,title:valid.title,summary:valid.summary,category:valid.category,status:valid.status,publishedAt:valid.publishedAt}]);
});
test("empty and invalid cutoff are closed",()=>{
 assert.deepEqual(publishedSeasonUpdates([],asOf),[]);
 assert.deepEqual(publishedSeasonUpdates([valid],"bad-date"),[]);
});
test("public supporter fixture cannot leak and detailed plan stays private",()=>{
 const snapshot=publicCampaignSnapshot({slug:"fixture",seasonPlan:{status:"proposed"},community:{updates:[valid],support:[{name:"PRIVATE_DONOR"}]}},asOf);
 assert.deepEqual(snapshot.community.support,[]);
 assert.doesNotMatch(JSON.stringify(snapshot),/PRIVATE_DONOR|PRIVATE_ACTOR|seasonPlan/);
});
test("publication remains disabled for all campaigns",()=>{
 assert.equal(publicDispatchPublishingEnabled("connect-atx-elite"),false);
 assert.equal(publicDispatchPublishingEnabled("another-organization"),false);
});
test("milestones are calculated from passed numeric funding only",()=>{
 assert.deepEqual(fundingCheckpoints(NaN,20000),[]);
 assert.equal(fundingCheckpoints(10000,20000).find(x=>x.id==="halfway").reached,true);
});
test("DB read filters invalid rows and projects only public fields",async()=>{
 const db={query:async(sql,params)=>{assert.match(sql,/campaign_slug=\$1 AND status='published'/);assert.equal(params[0],"connect-atx-elite");return {rows:[{id:valid.id,title:valid.title,summary:valid.summary,category:valid.category,published_at:valid.publishedAt,actor_subject:"PRIVATE_ACTOR"},{id:"bad-date",title:"Bad",summary:"Bad",category:"practice",published_at:"invalid"}]};}};
 const rows=await readPublishedDispatch(db,"connect-atx-elite",new Date(asOf));
 assert.equal(rows.length,1);assert.doesNotMatch(JSON.stringify(rows),/PRIVATE_ACTOR/);
});

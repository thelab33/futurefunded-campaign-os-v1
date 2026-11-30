const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const load = require("../../scripts/ff-payment-loader.cjs")(path.resolve(__dirname,"../.."));
const { publicCampaignInformation, withPublicContactRecord } = load("src/server/campaigns/public-information.ts");
const source = {organization:"Fixture",publicInformation:{supportEmail:"a?bcc=x@fixture.org",privacyUrl:"https://unapproved.invalid/privacy"},sponsorship:{tiers:[{slug:"tier"}],recognizedSponsors:[{slug:"private",name:"PRIVATE_SPONSOR_CANARY"}],inquiryUrl:"https://unapproved.invalid/inquiry"}};
test("server rejects unsafe contact and unapproved origins",()=>{
  const info=publicCampaignInformation(source,null);
  assert.deepEqual(info,{supportEmail:null,privacyUrl:null,termsUrl:null,sponsorInquiryUrl:null});
  const record=withPublicContactRecord(source,info);
  assert.deepEqual(record.publicInformation,{});
  assert.equal(record.sponsorship.inquiryUrl,undefined);
  assert.deepEqual(record.sponsorship.recognizedSponsors,[]);
  assert.equal(JSON.stringify(record).includes("PRIVATE_SPONSOR_CANARY"),false);
  assert.equal(source.sponsorship.recognizedSponsors.length,1);
});
test("validated contact and allowlisted sponsor destinations reach both surfaces",()=>{
  const campaign={...source,publicInformation:{supportEmail:"team+help@fixture.org"},sponsorship:{...source.sponsorship,inquiryUrl:"https://forms.fixture.org/inquire"}};
  const info=publicCampaignInformation(campaign,null,"https://forms.fixture.org");
  const record=withPublicContactRecord(campaign,info);
  assert.equal(record.publicInformation.supportEmail,info.supportEmail);
  assert.equal(record.sponsorship.inquiryUrl,info.sponsorInquiryUrl);
  assert.equal(info.sponsorInquiryUrl,"https://forms.fixture.org/inquire");
  assert.deepEqual(record.sponsorship.tiers,source.sponsorship.tiers);
});
test("legacy support fallback still requires valid email",()=>{
  const info=publicCampaignInformation({},null,undefined,{supportEmail:"bad?x=y@fixture.org"});
  assert.equal(info.supportEmail,null);
});

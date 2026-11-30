const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const load = require("../../scripts/ff-payment-loader.cjs")(path.resolve(__dirname, "../.."));
const { approvedHttpsOrigin, approvedCampaignOrigins, campaignPublicLink } = load("src/server/campaigns/approved-public-links.ts");
const { GET } = load("src/app/api/health/route.ts");
const { relayLinkPresentation } = load("src/components/campaign/relay/relay-link-presentation.ts");
const platformOrigin = "https://getfuturefunded.com";
const approvedOrigins = JSON.stringify([{slug:"community-one",origin:"https://giving.community-one.org"},{slug:"community-two",origin:"https://giving.community-two.org"}]);
const config = { platformOrigin, approvedOrigins };

test("only strict HTTPS DNS origins are accepted", () => {
  assert.equal(approvedHttpsOrigin("https://giving.community-one.org/"), "https://giving.community-one.org");
  for (const value of ["http://public.org", "https://localhost", "https://127.0.0.1", "https://[::1]", "https://public.org:8080", "https://user@public.org", "https://public.org/path", "https://public.org?x=1", "https://public.org/#fragment", "https://bad.local", "https://bad.test", "https://PUBLIC.org", "https://public.org\\", null]) assert.equal(approvedHttpsOrigin(value), null, String(value));
});
test("exact tenant mapping, no custom origin for static fallback or private preview", () => {
  assert.equal(campaignPublicLink("community-one", true, false, config), "https://giving.community-one.org/c/community-one");
  assert.equal(campaignPublicLink("community-two", true, false, config), "https://giving.community-two.org/c/community-two");
  assert.equal(campaignPublicLink("community-three", true, false, config), platformOrigin+"/c/community-three");
  assert.equal(campaignPublicLink("community-one", false, false, config), platformOrigin+"/c/community-one");
  assert.equal(campaignPublicLink("community-one", true, true, config), null);
  assert.equal(campaignPublicLink("../community-one", true, false, config), null);
  assert.equal(campaignPublicLink("community-one", true, false, {platformOrigin:null}), null);
});
test("duplicate domains or slugs and malformed registry fail closed to the platform", () => {
  const first = {slug:"community-one",origin:"https://giving.community-one.org"};
  for (const raw of ["{", "{}", JSON.stringify([first,first]), JSON.stringify([first,{...first,slug:"community-two"}]), JSON.stringify([first,{...first,origin:"https://different.org"}]), JSON.stringify([{...first,origin:platformOrigin}]), JSON.stringify([{...first,verified:true}])]) {
    assert.equal(approvedCampaignOrigins(raw,platformOrigin),null);
    assert.equal(campaignPublicLink("community-one",true,false,{platformOrigin,approvedOrigins:raw}),platformOrigin+"/c/community-one");
  }
});
test("preview and current page links cannot claim verified public status", () => {
  assert.equal(relayLinkPresentation("http://127.0.0.1:3386/c/community-one",null).kind,"local");
  assert.equal(relayLinkPresentation("https://unconfigured.org/c/community-one",null).kind,"current");
  const url = campaignPublicLink("community-one",true,false,config);
  assert.equal(relayLinkPresentation(url,url).kind,"published");
});
test("health response is liveness only, no cache or provider claims", async () => {
  const response = GET();
  assert.equal(response.status,200);
  assert.equal(response.headers.get("cache-control"),"no-store");
  assert.deepEqual(await response.json(),{status:"ok",scope:"liveness"});
});

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const load = require("../../scripts/ff-payment-loader.cjs")(path.resolve(__dirname,"../.."));
const { publicContactEmail, publicSponsorInquiryUrl, sponsorshipMailto } = load("src/domain/campaigns/public-trust-links.ts");
test("valid published email only", () => {
  assert.equal(publicContactEmail("support+team@example.org"), "support+team@example.org");
  for (const v of [null, "", "a@b", "a@b.org?bcc=x", "a@b.org\r\n", "a%0a@b.org", "a..b@c.org", "a@-b.org"]) assert.equal(publicContactEmail(v),null);
});
test("safe HTTPS inquiry links only", () => {
  assert.equal(publicSponsorInquiryUrl("https://example.org/inquire"),"https://example.org/inquire");
  for (const v of [null,"javascript:alert(1)","data:text/html,test","//example.org","http://example.org","https://a:b@example.org","https://example.org/\n", "https://example.org\\x"]) assert.equal(publicSponsorInquiryUrl(v),null);
});
test("campaign email subject encoded; unsafe inputs rejected", () => {
  const link=sponsorshipMailto("team@example.org","A & B");
  assert.equal(link,"mailto:team@example.org?subject="+encodeURIComponent("Sponsorship inquiry — A & B"));
  assert.equal(sponsorshipMailto("bad@example.org?bcc=x","A"),null);
  assert.equal(sponsorshipMailto("team@example.org","A\nB"),null);
});

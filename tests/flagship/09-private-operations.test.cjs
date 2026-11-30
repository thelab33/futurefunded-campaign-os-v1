const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const load = require("../../scripts/ff-payment-loader.cjs")(path.resolve(__dirname, "../.."));
const { hostedPrivateOperationsEnabled: enabled } = load("src/server/organizer/commercial-preview-policy.ts");
const host = "ep-staging-fixture.c-9.us-east-1.aws.neon.tech";
const origin = "https://futurefunded-staging-fixture.vercel.app";
const url = (role, pw) => `postgresql://${role}:${pw}@${host}/futurefunded_staging?sslmode=verify-full`;
function valid() {
  return { NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview", VERCEL_PROJECT_ID: "prj_VaCcpRhkoyjlCEd6J3iSShK2kou7", VERCEL_URL: new URL(origin).hostname,
    FF_HOSTED_ORGANIZER_PREVIEW: "1", FF_HOSTED_ORGANIZER_DB_VERIFIED: "1", FF_HOSTED_ORGANIZER_ORIGIN: origin, FF_HOSTED_ORGANIZER_DB_HOST: host,
    FF_PAYMENT_RUNTIME: "preview", FF_ORGANIZER_ENABLED: "0", BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: "a".repeat(64),
    FF_LIVE_CHECKOUT_ENABLED: "0", FF_TEST_CHECKOUT_ENABLED: "0", FF_HOSTED_CONNECT_ENABLED: "0", FF_CONNECT_PAYMENTS_SANDBOX_ENABLED: "0", FF_CONNECT_SANDBOX_ENABLED: "0", FF_DEVELOPMENT_STUDIO: "0", FF_V743_LOCAL_STUDIO: "0", FF_PLATFORM_OPERATORS_ENABLED: "0", FF_NEWSLETTER_ENABLED: "0", FF_PLATFORM_INQUIRIES_ENABLED: "0", FF_PLATFORM_NOTIFICATIONS_ENABLED: "0",
    FF_M3_AUTH_DATABASE_URL: url("ff_org_auth_runtime", "fixture-a"), FF_M3_DISPATCH_DATABASE_URL: url("ff_org_dispatch_runtime", "fixture-b"), FF_CAMPAIGN_PUBLIC_DATABASE_URL: url("ff_campaign_public_reader", "fixture-c") };
}
test("private operations require explicit opt-in", () => {
  assert.equal(enabled(valid()),false);
  assert.equal(enabled({...valid(), FF_HOSTED_COMMERCIAL_PREVIEW:"1"}),true);
});
test("production, other projects, unsafe origins, payments and dev bypasses stay closed", () => {
  for (const changes of [{VERCEL_ENV:"production"},{VERCEL_PROJECT_ID:"other"},{FF_LIVE_CHECKOUT_ENABLED:"1"},{FF_TEST_CHECKOUT_ENABLED:"1"},{FF_DEVELOPMENT_STUDIO:"1"},{FF_DEV_INVITATION_ISSUANCE:"1"},{FF_NEWSLETTER_ENABLED:"1"},{FF_HOSTED_ORGANIZER_DB_VERIFIED:"0"},{BETTER_AUTH_URL:"https://wrong.invalid"},{FF_M3_AUTH_DATABASE_URL:url("admin","fixture-a")}]) {
    assert.equal(enabled({...valid(),FF_HOSTED_COMMERCIAL_PREVIEW:"1",...changes}),false);
  }
});
test("private operations preserve public publishing and local trust gates", () => {
  const {readFileSync}=require("node:fs");
  const read = p => readFileSync(path.resolve(__dirname,"../..",p),"utf8");
  assert.match(read("src/server/organizer/publication-policy.ts"),/publicDispatchPublishingEnabled[\s\S]*?return false/);
  const trust=read("src/server/organizer/campaign-trust.ts");
  assert.match(trust,/action === "save" && hostedPrivateOperationsEnabled/);
  assert.match(trust,/readApprovedTrust[\s\S]*?if \(!localTrustEnabled\(\)\) return null/);
  assert.match(read("src/app/api/organizer/[slug]/invitations/route.ts"),/if \(!developmentOnly\(\) \|\| !issuanceEnabled\(\)\)/);
});

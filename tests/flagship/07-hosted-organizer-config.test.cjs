const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const load = require("../../scripts/ff-payment-loader.cjs")(path.resolve(__dirname, "../.."));
const { hostedOrganizerPreviewConfig: config, hostedOrganizerRequestAllowed } = load("src/server/organizer/hosted-preview-config.ts");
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
test("isolated hosted config without mail cannot enable login", () => { assert.equal(config(valid())?.deliveryReady, false); });
test("approved delivery is explicitly opt-in", () => { assert.equal(config({...valid(), RESEND_API_KEY:"fixture-only", FF_M3_FROM_EMAIL:"owner@example.invalid", FF_HOSTED_ORGANIZER_MAIL_APPROVED:"1"})?.deliveryReady, true); });
test("production, wrong project, wrong origin, missing flags and fixture settings deny", () => {
  for (const changes of [{VERCEL_ENV:"production"},{VERCEL_PROJECT_ID:"other"},{VERCEL_URL:"other.vercel.app"},{FF_HOSTED_ORGANIZER_PREVIEW:"0"},{FF_LIVE_CHECKOUT_ENABLED:"1"},{FF_DEVELOPMENT_STUDIO:"1"},{FF_BROWSER_FIXTURE:"1"},{FF_DEV_INVITED_SIGNIN:"1"},{FF_PLATFORM_OPERATORS_ENABLED:"1"},{BETTER_AUTH_URL:"http://localhost:3355"}]) assert.equal(config({...valid(),...changes}),null);
});
test("wrong role, wrong database, wrong host, weak TLS and connection options deny", () => {
  for (const changes of [{FF_M3_AUTH_DATABASE_URL:url("admin","fixture-a")},{FF_M3_AUTH_DATABASE_URL:url("ff_org_auth_runtime","fixture-a").replace("futurefunded_staging","neondb")},{FF_M3_AUTH_DATABASE_URL:url("ff_org_auth_runtime","fixture-a").replace(host,"ep-other.neon.tech")},{FF_M3_AUTH_DATABASE_URL:url("ff_org_auth_runtime","fixture-a").replace("verify-full","require")},{FF_M3_AUTH_DATABASE_URL:url("ff_org_auth_runtime","fixture-a")+"&options=unsafe"},{FF_M3_DISPATCH_DATABASE_URL:url("ff_org_dispatch_runtime","fixture-a")},{DATABASE_URL:url("admin","fixture-d")}]) assert.equal(config({...valid(),...changes}),null);
});

test("exact approved host and origin are required; email navigation can omit origin", () => {
  const good = {host: new URL(origin).host, "x-forwarded-proto":"https"};
  assert.equal(hostedOrganizerRequestAllowed(new Headers(good),origin),true);
  for (const bad of [{host:"other.vercel.app"},{origin:"https://other.vercel.app"},{"x-forwarded-host":"other.vercel.app"},{"x-forwarded-proto":"http"}]) assert.equal(hostedOrganizerRequestAllowed(new Headers({...good,...bad}),origin),false);
  assert.equal(config({...valid(),FF_HOSTED_ORGANIZER_DB_VERIFIED:"0"}),null);
});

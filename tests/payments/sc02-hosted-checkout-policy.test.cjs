const assert=require('node:assert/strict');
const {test}=require('node:test');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const load=require('../../scripts/ff-payment-loader.cjs')(root);
const {hostedConnectSettings,hostedSandboxCheckoutAllowed,donationRuntime}=load('src/server/donations/runtime-policy.ts');
const a='ffsc02-qa-alpha',b='ffsc02-qa-bravo';
const host='ep-fixture-test.c-1.us-east-1.aws.neon.tech', url='futurefunded-staging-fixture.vercel.app';
const db=(role,pw)=>`postgresql://${role}:${pw}@${host}/futurefunded_staging?sslmode=verify-full`;
const base={NODE_ENV:'production',VERCEL:'1',VERCEL_ENV:'preview',VERCEL_PROJECT_ID:'prj_VaCcpRhkoyjlCEd6J3iSShK2kou7',FF_PAYMENT_RUNTIME:'hosted-connect',FF_HOSTED_CONNECT_ENABLED:'1',FF_LIVE_CHECKOUT_ENABLED:'0',FF_TEST_CHECKOUT_ENABLED:'0',FF_CONNECT_PAYMENTS_SANDBOX_ENABLED:'0',VERCEL_URL:url,FF_HOSTED_CONNECT_ORIGIN:'https://'+url,FF_HOSTED_CONNECT_STRIPE_KEY:('sk_'+'test_fixtureOnly'),FF_HOSTED_CONNECT_PLATFORM:'acct_fixture',FF_HOSTED_CONNECT_SECRET:'a'.repeat(64),FF_HOSTED_CONNECT_WEBHOOK_SECRET:'whsec_fixtureOnly',FF_HOSTED_CONNECT_DATABASE_URL:db('ff_connect_payment_runtime','fixture1'),FF_HOSTED_CONNECT_DB_HOST:host};
const combined={...base,FF_HOSTED_COMBINED_TEST:'1',FF_HOSTED_TENANT_ACTIVATION:'1',FF_HOSTED_COMBINED_TEST_CAMPAIGNS:a+','+b,FF_HOSTED_ORGANIZER_PREVIEW:'1',FF_HOSTED_COMMERCIAL_PREVIEW:'1',FF_HOSTED_ORGANIZER_DB_VERIFIED:'1',FF_HOSTED_CONNECT_DB_VERIFIED:'1',FF_HOSTED_PUBLIC_OPERATIONS:'0',FF_HOSTED_ORGANIZER_MAIL_APPROVED:'0',FF_HOSTED_ORGANIZER_DB_HOST:host,FF_HOSTED_ORGANIZER_ORIGIN_MODE:'deployment',BETTER_AUTH_SECRET:'b'.repeat(64),FF_ORGANIZER_ENABLED:'0',FF_CONNECT_SANDBOX_ENABLED:'0',FF_DEVELOPMENT_STUDIO:'0',FF_V743_LOCAL_STUDIO:'0',FF_PLATFORM_OPERATORS_ENABLED:'0',FF_NEWSLETTER_ENABLED:'0',FF_PLATFORM_INQUIRIES_ENABLED:'0',FF_PLATFORM_NOTIFICATIONS_ENABLED:'0',FF_M3_AUTH_DATABASE_URL:db('ff_org_auth_runtime','fixture2'),FF_M3_DISPATCH_DATABASE_URL:db('ff_org_dispatch_runtime','fixture3'),FF_CAMPAIGN_PUBLIC_DATABASE_URL:db('ff_campaign_public_reader','fixture4')};
test('guarded financial preview retains read runtime but cannot initiate sandbox checkout',()=>{assert.ok(hostedConnectSettings(base));assert.equal(donationRuntime(base),'hosted-connect');for(const slug of [a,b,'connect-atx-elite'])assert.equal(hostedSandboxCheckoutAllowed(slug,base),false);});
test('explicit isolated pair permits only its two synthetic campaigns',()=>{assert.ok(hostedConnectSettings(combined));for(const slug of [a,b])assert.equal(hostedSandboxCheckoutAllowed(slug,combined),true);for(const slug of ['connect-atx-elite','ffsc02-qa-other'])assert.equal(hostedSandboxCheckoutAllowed(slug,combined),false);});
test('malformed pair, production, live flags, wrong project and credentials fail closed',()=>{for(const overrides of [{FF_HOSTED_COMBINED_TEST_CAMPAIGNS:a+','+a},{FF_HOSTED_COMBINED_TEST_CAMPAIGNS:a},{FF_HOSTED_COMBINED_TEST_CAMPAIGNS:a+',connect-atx-elite'},{VERCEL_ENV:'production'},{FF_LIVE_CHECKOUT_ENABLED:'1'},{FF_HOSTED_CONNECT_STRIPE_KEY:('sk_'+'live_fixtureOnly')},{VERCEL_PROJECT_ID:'wrong'},{FF_HOSTED_ORGANIZER_MAIL_APPROVED:'1'},{FF_M3_AUTH_DATABASE_URL:db('ff_org_auth_runtime','fixture1')}])assert.equal(hostedSandboxCheckoutAllowed(a,{...combined,...overrides}),false);});
test('one-fixture combined mode remains available without independent-pair activation',()=>{assert.equal(hostedSandboxCheckoutAllowed(a,{...combined,FF_HOSTED_TENANT_ACTIVATION:'0',FF_HOSTED_COMBINED_TEST_CAMPAIGNS:a}),true);});


test('closure: approved combined authentication requires explicit isolated opt-in', () => {
  const approved = {
    ...combined,
    FF_HOSTED_COMBINED_AUTH_ENABLED: '1',
    FF_HOSTED_ORGANIZER_MAIL_APPROVED: '1',
    RESEND_API_KEY: 're_fixture_only',
    FF_M3_FROM_EMAIL: 'owner@example.invalid',
  };
  assert.ok(hostedConnectSettings(approved));
  for (const slug of [a,b]) {
    assert.equal(hostedSandboxCheckoutAllowed(slug, approved), true);
  }
  assert.equal(hostedSandboxCheckoutAllowed('connect-atx-elite', approved), false);
  for (const override of [
    {FF_HOSTED_COMBINED_AUTH_ENABLED:'0'},
    {FF_HOSTED_ORGANIZER_MAIL_APPROVED:'0'},
    {FF_HOSTED_TENANT_ACTIVATION:'0'},
    {RESEND_API_KEY:''},
    {FF_M3_FROM_EMAIL:'invalid'},
    {VERCEL_ENV:'production'},
    {FF_LIVE_CHECKOUT_ENABLED:'1'},
    {FF_HOSTED_COMBINED_TEST_CAMPAIGNS:a+',connect-atx-elite'},
  ]) {
    assert.equal(hostedConnectSettings({...approved,...override}), null);
  }
});

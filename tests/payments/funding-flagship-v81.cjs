/* Render-level regression checks; these do not replace browser interaction QA. */
process.env.NODE_ENV = "production";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const Module = require("node:module");
const root = path.resolve(__dirname, "../..");
const load = require("../../scripts/ff-payment-loader.cjs")(root);
const ts = require("typescript");
require.extensions[".tsx"] = (module, filename) =>
  module._compile(
    ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      fileName: filename,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }).outputText,
    filename,
  );
require.extensions[".css"] = (module) => {
  module.exports = {
    __esModule: true,
    default: new Proxy({}, { get: (_, key) => String(key) }),
  };
};
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const previousLoad = Module._load;
Module._load = function (name, ...rest) {
  if (name === "next/font/local")
    return { __esModule: true, default: () => ({ variable: "font-fixture" }) };
  if (name === "next/image")
    return {
      __esModule: true,
      default: (props) => {
        const safe = { ...props };
        for (const key of [
          "unoptimized",
          "priority",
          "fill",
          "onLoad",
          "onError",
        ])
          delete safe[key];
        return React.createElement("img", safe);
      },
    };
  if (name === "next/link")
    return {
      __esModule: true,
      default: ({ children, ...props }) =>
        React.createElement("a", props, children),
    };
  return previousLoad.call(this, name, ...rest);
};
const { CampaignFlagship, FlagshipGiving } = load(
  "src/components/campaign/CampaignFlagship.tsx",
);
const { connectAtxElite: source } = load(
  "src/data/campaigns/connect-atx-elite.ts",
);
const { toCampaignPresentationV1: adapt } = load(
  "src/server/campaigns/presentation-adapter.ts",
);
function render({
  mode = "preview",
  ready = false,
  funding,
  details,
  custom = "",
  amount = 150,
  campaign = source,
  newsletterConfigured = false,
} = {}) {
  const presentation = adapt(campaign, {
    checkoutReady: ready,
    checkoutMode: mode,
    purposes: [],
    canonicalUrl: null,
    funding,
    details,
  });
  const props = {
      campaign,
      presentation,
      hydrated: true,
      newsletterConfigured,
      checkoutReady: ready,
      checkoutMode: mode,
      amount,
      custom,
      error: "",
      customInput: { current: null },
      onPreset() {},
      onCustom() {},
      onGive() {},
      onChapter() {},
      onNewsletter() {},
      children: null,
    };
  return renderToStaticMarkup(React.createElement(React.Fragment, null, React.createElement(CampaignFlagship, props), React.createElement(FlagshipGiving, props)));
}
test("opening and review use the authoritative projection even when source record differs",()=>{
 const html=render({funding:{source:"live_payment_ledger",raised:75.25,gifts:1}});
 assert.match(html,/\$75\.25/);assert.match(html,/\$19,924\.75 remaining/);assert.match(html,/1 recorded gift/);
 assert.doesNotMatch(html,/11,850|143 recorded gifts/);
});
test("verified zero renders actual zero; test and unavailable hide funding",()=>{
 const zero=render({funding:{source:"live_payment_ledger",raised:0,gifts:0}});
 assert.match(zero,/No recorded gifts currently/);assert.match(zero,/\$20,000 remaining/);
 for(const funding of [undefined,{source:"test_payment_ledger",raised:75.25,gifts:1}]){
  const html=render({funding});assert.doesNotMatch(html,/No recorded gifts currently|\$75\.25|\$20,000 remaining/);
 }
});
test("over-goal projection remains accurate and preview does not authorize checkout",()=>{
 const html=render({funding:{source:"live_payment_ledger",raised:22500,gifts:3}});
 assert.match(html,/\$22,500/);assert.match(html,/\$2,500 above goal/);assert.match(html,/112\.5% funded/);
 assert.match(html,/Preview only/);assert.doesNotMatch(html,/name="donorEmail"|name="donorName"/);
});


test("V8.2 public plan requires both approval and explicit public opt-in", () => {
  const originalPlan = source.seasonPlan;
  assert.ok(originalPlan);
  const planLabels = /View funding plan|Explore the funding plan|>Funding plan</;
  const hidden = [undefined, originalPlan, { ...originalPlan, status: "approved" },
    { ...originalPlan, status: "proposed", publiclyApproved: true },
    { ...originalPlan, status: "approved", publiclyApproved: false },
    { ...originalPlan, status: "approved", publiclyApproved: "true" }];
  for (const seasonPlan of hidden) {
    const html = render({ campaign: { ...source, seasonPlan } });
    assert.doesNotMatch(html, planLabels);
    assert.doesNotMatch(html, /data-public-funding-plan/);
    assert.match(html, /More about this need/);
    assert.match(html, /Preview only/);
  }
  const publicPlan = render({ campaign: { ...source, seasonPlan: {
    ...originalPlan, status: "approved", publiclyApproved: true,
  } } });
  for (const label of [/View funding plan/, /Explore the funding plan/, />Funding plan</])
    assert.match(publicPlan, label);
  assert.match(publicPlan, /data-public-funding-plan/);
});


test("V8.3.3A milestone is rendered only from verified ledger funding", () => {
  const html = render({ funding: { source: "live_payment_ledger", raised: 11850, gifts: 3 } });
  assert.match(html, /data-funding-milestone/);
  assert.match(html, /Next milestone: 75% · \$3,150 to reach it/);
  assert.match(html, /Preview only/);
  for (const funding of [undefined, { source: "test_payment_ledger", raised: 11850, gifts: 3 }]) {
    assert.doesNotMatch(render({ funding }), /data-funding-milestone/);
  }
});
test("V8.3.3A verified zero, near goal and over goal render truthfully", () => {
  const html = (raised, gifts) => render({ funding: { source: "live_payment_ledger", raised, gifts } });
  assert.match(html(0, 0), /Next milestone: 25% · \$5,000 to reach it/);
  assert.match(html(19999.99, 1), /Next milestone: 100% · \$0.01 to reach it/);
  assert.match(html(22500, 3), /Funding milestones: 4 of 4 reached/);
});


function communityCampaign(enabled, updates = []) {
  return { ...source, engagement: { ...source.engagement, newsletter: {
    enabled, eyebrow: "Campaign updates", heading: "Follow the campaign", description: "Occasional updates"
  } }, community: { ...source.community, updates, support: [] } };
}
const journalFixture = { id: "ff-follow-fixture", title: "Approved example update", summary: "Synthetic journal content", status: "published", publishedAt: "2026-01-01T00:00:00.000Z" };
test("V8.3.4C.1 disabled signup never creates an empty journal or follow action", () => {
  const html = render({ campaign: communityCampaign(true) });
  assert.doesNotMatch(html, /id="campaign-updates-title"|data-campaign-follow|>Follow updates/);
});
test("V8.3.4C.1 ready signup renders before the first approved journal update", () => {
  const html = render({ campaign: communityCampaign(true), newsletterConfigured: true });
  assert.match(html, /id="campaign-updates-title"/);
  assert.match(html, /data-campaign-follow="true"/);
  assert.match(html, /No public campaign updates have been published yet/);
  assert.match(html, /Follow updates/);
});
test("V8.3.4C.1 campaign opt-out overrides service readiness", () => {
  const html = render({ campaign: communityCampaign(false), newsletterConfigured: true });
  assert.doesNotMatch(html, /id="campaign-updates-title"|data-campaign-follow|>Follow updates/);
});
test("V8.3.4C.1 published journal remains independent of subscription readiness", () => {
  for (const ready of [false,true]) {
    const html = render({ campaign: communityCampaign(true,[journalFixture]), newsletterConfigured: ready });
    assert.match(html, /Approved example update/);
    assert.doesNotMatch(html, /No public campaign updates have been published yet/);
    assert.equal(/data-campaign-follow="true"/.test(html),ready);
  }
});

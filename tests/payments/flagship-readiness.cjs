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
const { campaignImpactPreview } = load("src/components/campaign/campaign-gift-review-copy.ts");
const { CampaignPartnersDetail } = load("src/components/campaign/CampaignPartnersDetail.tsx");
const publicDetails = {
  recipientName: "Configured recipient",
  supportEmail: "support@example.invalid",
  privacyUrl: "https://example.invalid/privacy",
  termsUrl: "https://example.invalid/terms",
};
function render({
  mode = "preview",
  ready = false,
  funding,
  details,
  custom = "",
  amount = 150,
  campaign = source,
  surface = "page",
} = {}) {
  const presentation = adapt(campaign, {
    checkoutReady: ready,
    checkoutMode: mode,
    purposes: [],
    canonicalUrl: null,
    funding,
    details,
  });
  return renderToStaticMarkup(
    React.createElement(surface === "drawer" ? FlagshipGiving : CampaignFlagship, {
      campaign,
      presentation,
      hydrated: true,
      newsletterConfigured: false,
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
    }),
  );
}
test("flagship includes all six exact impact descriptions and six needs tabs", () => {
  const page = render();
  const drawer = render({ surface: "drawer" });
  const preview = campaignImpactPreview(source.slug, "preview");
  assert.equal(source.impact.length, 6);
  assert.equal((drawer.match(/data-contribution-preset=/g) || []).length, 6);
  for (const item of source.impact) {
    assert.ok(preview[item.amount], `Missing preview impact ${item.amount}`);
    assert.ok(drawer.includes(preview[item.amount].example), `Missing ${item.label} purpose`);
  }
  const testDrawer = render({ surface: "drawer", mode: "test", ready: true });
  for (const item of source.impact) assert.ok(testDrawer.includes(campaignImpactPreview(source.slug, "test")?.[item.amount]?.example ?? item.description), `Missing test-mode ${item.label} purpose`);
  assert.equal((page.match(/role="tab"/g) || []).length, 6);
  assert.ok(page.includes("More about this need"));
});
test("production preview hides unreconciled funding and does not collect donor PII", () => {
  for (const surface of ["page", "drawer"]) {
    const html = render({ surface });
    assert.match(html, surface === "page" ? /Campaign goal/ : /Season goal/);
    assert.match(html, /\$20,000/);
    assert.doesNotMatch(html, /11,850|Illustrative figures/);
    assert.doesNotMatch(html, />143(?:<| recorded)/);
    assert.match(html, /Online giving is currently unavailable/);
    assert.doesNotMatch(html, /name="donorEmail"|name="donorName"/);
  }
});
test("only positive live ledger funds show recorded gifts, including when new gifts are closed", () => {
  const campaign = { ...source, raised: 150.25, supporters: 2 };
  for (const ready of [true, false]) {
    for (const surface of ["page", "drawer"]) {
      const html = render({
        surface, campaign, mode: "live", ready, details: publicDetails,
        funding: { source: "live_payment_ledger", raised: 150.25, gifts: 2 },
      });
      assert.match(html, /\$150\.25/);
      assert.match(html, /recorded gifts · before fees/i);
      assert.match(html, /recorded gifts/);
      assert.doesNotMatch(html, /Illustrative figures|11,850|>143(?:<| recorded)/);
    }
  }
});
test("verified zero is distinguishable from unavailable and test funding", () => {
  const base = { mode: "live", ready: true, details: publicDetails };
  const zero = render({ ...base, funding: { source: "live_payment_ledger", raised: 0, gifts: 0 } });
  assert.match(zero, /data-funding-state="verified-zero"/);
  assert.match(zero, /No recorded gifts currently/);
  for (const funding of [undefined, { source: "test_payment_ledger", raised: 75, gifts: 1 }]) {
    const page = render({ ...base, funding });
    assert.match(page, /data-funding-state="unavailable"/);
    assert.doesNotMatch(page, /data-funding-state="verified-progress"|No recorded gifts currently/);
  }
});
test("test mode stays explicit and monthly payments are not offered", () => {
  const html = render({ surface: "drawer", mode: "test", ready: true });
  assert.match(html, /data-giving-state="test"/);
  assert.match(html, /Review \$150 test gift/);
  assert.match(html, /No real money collected/);
  assert.match(html, /Monthly giving is unavailable/);
  assert.doesNotMatch(
    html,
    /name="frequency".*monthly|aria-pressed="true">Monthly/,
  );
});
test("custom draft clears preset selection and retains exact input", () => {
  const html = render({ surface: "drawer", custom: "75.50" });
  const choices = html
    .split('class="impactChoices"')[1]
    .split("</fieldset>")[0];
  assert.doesNotMatch(choices, /aria-pressed="true"/);
  assert.match(html, /value="75.50"/);
});
test("unconfigured roster, journal, inquiry and updates do not become fabricated live capabilities", () => {
  const html = render();
  assert.match(
    html,
    /Photos from past seasons/,
  );
  assert.equal(source.teams.length, 0);
  assert.doesNotMatch(html, /data-program-count="[1-9]/);
  assert.doesNotMatch(html, /id="season-journal"/);
  assert.match(html, /Inquiries are currently unavailable. Partnership levels are for information only/);
  assert.doesNotMatch(html, /Inquire about a partnership|Email about a partnership/);
  assert.doesNotMatch(html, /Get season updates/);
  assert.doesNotMatch(
    html,
    /Building consistency in the off days|Nov 5, 2026|Sample benefits/,
  );
});
test("tenant identity and content remain configurable", () => {
  const campaign = {
    ...source,
    slug: "community-arts",
    organization: "Community Arts Network",
    location: "Denver, CO",
    headline: "Keep creativity within reach.",
    publicPage: undefined,
    story: undefined,
    media: undefined,
    athleteGallery: [],
    seasonMission: undefined,
    supporterDesk: [],
    teams: [],
    sponsorship: undefined,
    engagement: undefined,
  };
  const html = render({ campaign });
  assert.match(html, /Community Arts Network/);
  assert.match(html, /Keep creativity within reach/);
  assert.doesNotMatch(html, /Connect ATX Elite|Basketball is the bridge/);
});

test("generated need imagery is disclosed and never substituted for program portraits", () => {
  const html = render();
  const generated = source.seasonMission.priorities.filter(
    (item) => item.image?.illustrative,
  );
  assert.equal(generated.length, 5);
  for (const item of generated) {
    assert.match(item.image.alt, /^Illustrative /);
    assert.ok(fs.existsSync(path.join(root, "public", item.image.src)));
  }
  assert.match(html, /Needs imagery is illustrative/);
  assert.equal(
    source.media.hero.src,
    "/media/connect-atx-elite/7th-black.webp",
  );
  assert.equal(
    source.media.story.src,
    "/media/connect-atx-elite/program-network.avif",
  );
});
test("program group photographs are explicitly archival and do not populate current rosters", () => {
  const html = render();
  assert.equal(source.teams.length, 0);
  assert.equal(source.publicPage.programGroupImages.length, 8);
  assert.equal(new Set(source.publicPage.programGroupImages.map(image => image.src)).size, 8);
  for (const image of source.publicPage.programGroupImages) {
    assert.equal(image.credit, "Program archive");
    assert.ok(image.alt.trim().length > 10);
    assert.ok(fs.existsSync(path.join(root, "public", image.src)));
  }
  assert.match(
    html,
    /Photos from past seasons/,
  );
  assert.match(html, /data-program-spread="true"/);
  assert.match(html, /data-preview-count="4"/);
  assert.doesNotMatch(html, /data-program-count="[1-9]/);
});

test("each preset exposes its own impact description to assistive technology", () => {
  for (const [mode, ready] of [["preview", false], ["test", true]]) {
    const html = render({ surface: "drawer", mode, ready });
    const preview = campaignImpactPreview(source.slug, mode);
    for (const item of source.impact) {
      const id = `flagship-impact-${item.amount}`;
      assert.ok(html.includes(`aria-describedby="${id}"`));
      assert.ok(html.includes(`aria-labelledby="flagship-impact-label-${item.amount}"`));
      assert.equal(html.split(`id="${id}"`).length - 1, 1);
      assert.equal(html.split(`id="flagship-impact-label-${item.amount}"`).length - 1, 1);
      assert.ok(html.includes(`id="${id}">${preview?.[item.amount]?.example ?? item.description}</span>`));
    }
  }
});

test("header and opening panel open the same giving drawer; drawer preserves exact review amount", () => {
  for (const [mode, ready, label] of [
    ["preview", false, "Review $75.50 gift"],
    ["test", true, "Review $75.50 test gift"],
    ["live", true, "Review $75.50 gift"],
  ]) {
    const options = { mode, ready, custom: "75.50", details: mode === "live" ? publicDetails : undefined };
    const html = render(options);
    const header = html.match(/<button[^>]*data-header-donate[^>]*>[\s\S]*?<\/button>/)?.[0];
    const entry = html.match(/<button[^>]*data-donate-entry[^>]*>[\s\S]*?<\/button>/)?.[0];
    for (const button of [header, entry]) {
      assert.ok(button, "Missing giving entry");
      assert.ok(button.includes(mode === "test" ? "Make a test gift" : "Donate now"));
      assert.ok(button.includes('aria-haspopup="dialog"'));
      assert.ok(button.includes('aria-controls="campaign-detail-dialog"'));
    }
    const drawer = render({ ...options, surface: "drawer" });
    assert.match(drawer, /id="giving"/);
    assert.ok(drawer.includes(label));
    assert.match(drawer, /value="75.50"/);
  }
});

test("hero focal points are tenant-configurable independently for desktop and mobile", () => {
  const campaign = {
    ...source,
    media: {
      ...source.media,
      hero: {
        ...source.media.hero,
        objectPosition: "25% 30%",
        mobileObjectPosition: "60% 45%",
      },
    },
  };
  const html = render({ campaign });
  assert.match(html, /--hero-position:25% 30%;--hero-mobile-position:60% 45%/);
  assert.match(html, /Choose a program photograph/);
});

test("sponsor dialog renders all configured tenant tier summaries and highlights the configured tier without invented benefits", () => {
  const campaign = {
    ...source,
    sponsorship: {
      ...source.sponsorship,
      tiers: source.sponsorship.tiers.map((tier, index) => ({
        ...tier,
        featured: index === 1,
        summary: `Configured inquiry scope ${index}`,
      })),
    },
  };
  const html = renderToStaticMarkup(React.createElement(CampaignPartnersDetail, { campaign }));
  for (const tier of campaign.sponsorship.tiers) assert.ok(html.includes(tier.summary));
  assert.equal((html.match(/data-featured="true"/g) || []).length, 1);
  const featured = html.match(/<li[^>]*data-featured="true"[^>]*>[\s\S]*?<\/li>/)?.[0];
  assert.ok(featured?.includes("Configured inquiry scope 1"));
  assert.doesNotMatch(html, /Guaranteed exposure|Logo placement/);
  assert.match(html, /no sponsorship is reserved or confirmed/i);
});

test("journal keeps published content and only compresses the actual empty state", () => {
  assert.doesNotMatch(render(), /id="season-journal"/);
  const campaign = {
    ...source,
    community: {
      ...source.community,
      updates: [
        {
          id: "public-note",
          slug: "public-note",
          title: "Published program note",
          summary: "Configured public update.",
          body: ["Published detail."],
          status: "published",
          publishedAt: "2026-01-01T00:00:00Z",
          category: "program",
        },
      ],
    },
  };
  const html = render({ campaign });
  assert.match(html, /Published program note|Configured public update/);
  assert.doesNotMatch(
    html,
    /journalEmpty|No public season updates have been published/,
  );
});

test("gift summary keeps amount and impact visible with native shared-fund disclosure", () => {
  const { DonationForm } = load("src/components/campaign/checkout/DonationForm.tsx");
  const html = renderToStaticMarkup(React.createElement(DonationForm, {
    giftCopy: load("src/components/campaign/campaign-gift-review-copy.ts").campaignGiftReviewCopy(source),
    campaignSlug: source.slug, amountCents: 15000, purposeId: "shared-season-fund",
    configured: false, frequency: "one_time", impactLabel: "Gym time",
    impactDescription: "Help cover practice and facility costs.", onBack() {},
  }));
  const summary = html.split("</aside>")[0];
  assert.match(summary, /\$150/);
  assert.match(summary, /Gym time/);
  assert.match(summary, /Help cover practice and facility costs/);
  assert.match(summary, /<details class="summaryContext"><summary>About this gift<span class="summaryIndicator" aria-hidden="true"><\/span><\/summary>/);
  assert.match(summary, /All gifts support the shared season fund/);
  assert.match(summary, /type="button" class="back">Change amount/);
  assert.doesNotMatch(html, /name="donorEmail"|name="donorName"/);
});

test("custom gift review preserves cents and the shared-fund explanation", () => {
  const { DonationForm } = load("src/components/campaign/checkout/DonationForm.tsx");
  const html = renderToStaticMarkup(React.createElement(DonationForm, {
    giftCopy: load("src/components/campaign/campaign-gift-review-copy.ts").campaignGiftReviewCopy(source),
    campaignSlug: source.slug, amountCents: 7550, purposeId: "shared-season-fund",
    configured: true, mode: "test", frequency: "one_time", impactLabel: "Shared season fund", onBack() {},
  }));
  assert.match(html, /\$75\.50/);
  assert.match(html, /Contributions are pooled across the program/);
  assert.match(html, /No real money is collected/);
  assert.match(html, /Checking for an earlier test checkout/);
  assert.match(html, /type="submit" disabled=""/);
});

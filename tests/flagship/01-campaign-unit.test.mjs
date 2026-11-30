import assert from "node:assert/strict";
import { test } from "node:test";
import installSourceLoader from "../../scripts/ff-payment-loader.cjs";
import { fileURLToPath } from "node:url";
import { loadSource } from "../cli/campaign-loader.mjs";

const { parseMutation } = loadSource("src/server/organizer/studio-http.ts", {
  "@/server/organizer/studio-session": {},
});
const origin = "https://getfuturefunded.com";

test("Studio mutation parser rejects foreign origins and streamed oversized payloads", async () => {
  const make = (body, requestOrigin = origin) => new Request(origin, {
    method: "PATCH", body, headers: { "content-type": "application/json", origin: requestOrigin },
  });
  assert.deepEqual(await parseMutation(make('{"action":"publish"}'), origin), { action: "publish" });
  assert.equal(await parseMutation(make("{}", "https://unrelated.invalid"), origin), null);
  assert.equal(await parseMutation(make(JSON.stringify({ text: "é".repeat(4096) })), origin), null);
  assert.equal(await parseMutation(make("[]"), origin), null);
});

const route = loadSource("src/app/api/platform/campaigns/route.ts", {
  "@/server/platform/operator-auth": { currentOperator: async () => operator },
  "@/server/organizer/provisioning-database": { getProvisioningDatabase: () => ({}) },
  "@/server/organizer/provisioning": {
    ProvisioningInputError: class extends Error {},
    provisionPrivateCampaign: async (_db, input, email, actor) => {
      calls.push({ input, email, actor });
      return { campaignSlug: input.campaignSlug, visibility: "private" };
    },
  },
  "@/server/organizer/studio-http": {
    parseMutation, studioResponse: (body, status) => Response.json(body, { status }),
  },
});
let operator = null;
const calls = [];
test("provisioning route derives operator audit identity from authenticated authority", async () => {
  const payload = { campaignSlug: "tenant-fund", organizationSlug: "tenant-org", campaignName: "Tenant Fund",
    organizationName: "Tenant Org", headline: "Support our program", summary: "Help our program grow.",
    goalCents: 1050, ownerEmail: "owner@fixture.invalid" };
  const submit = (value, requestOrigin = origin) => route.POST(new Request(origin, {
    method: "POST", body: JSON.stringify(value), headers: { "content-type": "application/json", origin: requestOrigin },
  }));
  assert.equal((await submit(payload)).status, 403);
  operator = { email: "operator@fixture.invalid" };
  assert.equal((await submit(payload, "https://unrelated.invalid")).status, 400);
  assert.equal((await submit({ ...payload, actor: "forged" })).status, 422);
  assert.equal((await submit({ ...payload, campaignSlug: "connect-atx-elite" })).status, 422);
  assert.deepEqual(calls, []);
  assert.equal((await submit(payload)).status, 201);
  assert.match(calls[0].actor, /^emailsha256:[0-9a-f]{64}$/);
  assert.notEqual(calls[0].actor, calls[0].email);
  assert.equal(calls[0].email, payload.ownerEmail);
});


test("public resolver distinguishes unavailable, private and unknown without exposing a flagship fallback", async () => {
  const load = installSourceLoader(fileURLToPath(new URL("../..", import.meta.url)));
  const { resolveCampaignRecord } = load("src/server/campaigns/public-resolution.ts");
  let calls = 0;
  const unavailable = { query: async () => { calls++; throw new Error("database unavailable"); } };
  assert.deepEqual(await resolveCampaignRecord(unavailable, "../../invalid"), { state: "unknown" });
  assert.equal(calls, 0);
  assert.deepEqual(await resolveCampaignRecord(unavailable, "connect-atx-elite"), { state: "unavailable" });
  const privateRecord = { query: async () => ({ rows: [{ active: true, configured: true }] }) };
  assert.deepEqual(await resolveCampaignRecord(privateRecord, "connect-atx-elite"), { state: "private" });
  assert.equal((await resolveCampaignRecord(null, "connect-atx-elite")).state, "published");
});

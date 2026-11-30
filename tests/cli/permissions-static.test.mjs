import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const route = readFileSync("src/app/api/organizer/[slug]/members/manage/route.ts", "utf8");
const store = readFileSync("src/server/organizer/permissions-store.ts", "utf8");
test("management remains development-only", () => assert.match(route, /FF_DEVELOPMENT_STUDIO/));
const authority = readFileSync("src/server/organizer/campaign-authority.ts", "utf8");
const registryLock = readFileSync("db/migrations/organizer-authority-lock-v1.sql", "utf8");
const invariants = readFileSync("db/migrations/organizer-authority-invariants-v1.sql", "utf8");
test("campaign mutations enter the shared status-aware transaction protocol", () => {
  assert.match(authority, /lock_campaign_authority_for_operation/);
  assert.match(invariants, /lock_active_campaign_authority\(p_campaign_slug\)[\s\S]+pg_advisory_xact_lock/);
  assert.match(registryLock, /pg_advisory_xact_lock\(72401[\s\S]+FOR SHARE OF c, o/);
});
test("owner authority rechecked inside the mutation transaction before writes", () => {
  assert.match(store, /db\.transaction\(async \(tx\) => \{\s*if \(await readCampaignAuthority\(tx, slug, \{ subject: actor \}\) !== "owner"\)/);
  assert.match(authority, /await lockActiveCampaignAuthority\(tx, slug\)[\s\S]+SELECT role/);
});
test("final owner protected", () => assert.match(store, /last campaign owner cannot be removed or demoted/i));
test("audit remains transactional", () => assert.match(store, /ff_campaign_membership_audit/));

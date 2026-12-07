const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const load = require('../../scripts/ff-payment-loader.cjs')(path.resolve(__dirname, '../..'));
const { resolveCampaignView } = load('src/domain/campaigns/public-view.ts');
const { publicCampaignUpdates } = load('src/domain/campaigns/public-updates.ts');

test('direct public view inputs are bounded; malformed and repeated query values use overview', () => {
  for (const view of ['overview', 'impact', 'program', 'partners', 'updates']) assert.equal(resolveCampaignView(view), view);
  for (const invalid of [undefined, null, '', 'organizer', 'give', '../admin', 'https://example.invalid', ['partners'], {}, 1]) {
    assert.equal(resolveCampaignView(invalid), 'overview');
  }
});
test('all public update surfaces reject unpublished, incomplete and undated records', () => {
  const complete = { id: 'approved', title: 'Season preparation', summary: 'An approved program update.', status: 'published', publishedAt: '2026-12-01T12:00:00Z' };
  const campaign = { community: { updates: [complete,
    { ...complete, id: 'private', status: 'draft' },
    { ...complete, id: 'undated', publishedAt: undefined },
    { ...complete, id: 'invalid', publishedAt: 'not-a-date' },
    { ...complete, id: 'blank-title', title: ' ' },
    { ...complete, id: 'blank-body', summary: '\n' },
  ] } };
  assert.deepEqual(publicCampaignUpdates(campaign).map(update => update.id), ['approved']);
});
test('public updates sort newest first with deterministic ordering and do not mutate the record', () => {
  const update = (id, publishedAt) => ({ id, title: id, summary: 'Approved content', status: 'published', publishedAt });
  const records = [update('b', '2026-11-01T00:00:00Z'), update('a', '2026-11-01T00:00:00Z'), update('new', '2026-12-01T00:00:00Z')];
  const result = publicCampaignUpdates({ community: { updates: records } });
  assert.deepEqual(result.map(update => update.id), ['new', 'a', 'b']);
  assert.deepEqual(records.map(update => update.id), ['b', 'a', 'new']);
  assert.deepEqual(publicCampaignUpdates({}), []);
});

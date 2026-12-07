/** Read-only local rendering checks. No credentials, payments, inquiries or database writes. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const base = new URL(process.env.FF_TEST_BASE_URL || 'http://127.0.0.1:3400');
if (base.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) {
  throw Error('Use a loopback HTTP test runtime.');
}
const path = '/c/connect-atx-elite';
const cases = [
  ['overview', 'Fuel the season. Back every athlete.'],
  ['impact', 'What your support makes possible.'],
  ['program', 'The program behind the season.'],
  ['partners', 'Stand behind their season.'],
  ['updates', 'From the program.'],
];
for (const [view, heading] of cases) {
  test(`${view} renders directly with its heading, funding summary and accessible view links`, async () => {
    const response = await fetch(new URL(`${path}?view=${view}`, base), { signal: AbortSignal.timeout(60000) });
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, new RegExp(`data-public-view="${view}"`));
    assert.ok(html.includes(heading));
    assert.match(html, /aria-label="Campaign views"/);
    assert.match(html, /aria-current="page"/);
    const summary = html.match(/<aside\b[^>]*data-campaign-summary[\s\S]*?<\/aside>/)?.[0];
    assert.ok(summary, 'Funding summary is server rendered');
    assert.match(summary, /data-funding-state="(unavailable|verified-zero|verified-progress)"/);
    if (summary.includes('data-funding-state="unavailable"')) assert.match(summary, /Campaign goal/);
    assert.match(summary, /data-quick-gift/);
    assert.doesNotMatch(summary, /data-contribution-preset|<input/);
    assert.match(summary, /View giving options|Choose a gift|Choose a test gift|Preview \$|Review \$/);
    if (view === 'overview') {
      assert.match(html, /data-hero-panorama/);
      for (const marker of ["data-signature-impact", "data-story-sponsors-row", "data-story-poster", "data-v2-tiers", "data-signature-archive", "data-signature-distribution"]) assert.ok(html.includes(marker), marker);
      assert.doesNotMatch(html, /data-program-spread/);
    } else assert.doesNotMatch(html, /data-hero-panorama/);
  });
}
test('unrecognized and repeated view query values render the overview', async () => {
  for (const search of ['?view=organizer', '?view=program&view=partners']) {
    const response = await fetch(new URL(path + search, base), { signal: AbortSignal.timeout(60000) });
    assert.equal(response.status, 200);
    assert.match(await response.text(), /data-public-view="overview"/);
  }
});

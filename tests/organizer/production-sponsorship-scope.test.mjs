import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = fs.readFileSync('src/server/organizer/production-sponsorship-policy.ts', 'utf8');
const code = ts.transpileModule(source, { compilerOptions: {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
} }).outputText;
const testModule = { exports: {} };
let publicationAllowed = true;
const publicationCalls = [];
vm.runInThisContext(`(function(require,module,exports){${code}\n})`)(name => {
  if (name === 'server-only') return {};
  if (name === './production-publication-policy') return {
    productionCampaignOperationEnabled: (slug, operation, env) => {
      publicationCalls.push({ slug, operation, env });
      return publicationAllowed;
    },
  };
  throw Error(`Unexpected import: ${name}`);
}, testModule, testModule.exports);
const { productionSponsorshipEnabled: sponsor, productionRecognitionEnabled: recognition } = testModule.exports;
const env = {
  VERCEL_ENV: 'production',
  FF_PRODUCTION_SPONSORSHIP_ENABLED: '1',
  FF_PRODUCTION_SPONSOR_RECOGNITION_ENABLED: '1',
};

test('existing flagship sponsorship and recognition retain their enabled behavior', () => {
  assert.equal(sponsor('connect-atx-elite', env), true);
  assert.equal(recognition('connect-atx-elite', env), true);
  assert.deepEqual(publicationCalls.at(-1), { slug: 'connect-atx-elite', operation: 'publication', env });
});
test('independent tenant requires separate sponsorship and recognition approvals', () => {
  assert.equal(sponsor('austin-school', env), false);
  const sponsorship = { ...env, FF_PRODUCTION_SPONSORSHIP_SLUGS: 'austin-school' };
  assert.equal(sponsor('austin-school', sponsorship), true);
  assert.equal(recognition('austin-school', sponsorship), false);
  assert.equal(recognition('austin-school', {
    ...sponsorship, FF_PRODUCTION_SPONSOR_RECOGNITION_SLUGS: 'austin-school',
  }), true);
  assert.equal(sponsor('unlisted-school', sponsorship), false);
});
test('publication and global gates still fail closed', () => {
  const configured = { ...env, FF_PRODUCTION_SPONSORSHIP_SLUGS: 'austin-school' };
  publicationAllowed = false;
  assert.equal(sponsor('austin-school', configured), false);
  assert.equal(sponsor('connect-atx-elite', configured), false);
  publicationAllowed = true;
  assert.equal(sponsor('austin-school', { ...configured, FF_PRODUCTION_SPONSORSHIP_ENABLED: '0' }), false);
});
test('malformed, duplicate, fixture and oversized allowlists never approve tenants', () => {
  for (const raw of ['austin-school,austin-school', 'austin-school,',
    'austin-school,qa-fixture', 'austin-school,synthetic-tenant',
    `austin-school,${'x'.repeat(8192)}`]) {
    assert.equal(sponsor('austin-school', { ...env, FF_PRODUCTION_SPONSORSHIP_SLUGS: raw }), false);
  }
  assert.equal(sponsor('qa-fixture', { ...env, FF_PRODUCTION_SPONSORSHIP_SLUGS: 'qa-fixture' }), false);
});

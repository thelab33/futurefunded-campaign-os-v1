const assert = require('node:assert/strict');
const { test } = require('node:test');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const load = require(
  '../../scripts/ff-payment-loader.cjs'
)(root);

const policy = load(
  'src/server/donations/runtime-policy.ts'
);

const production = {
  NODE_ENV: 'production',
  VERCEL: '1',
  VERCEL_ENV: 'production',
  FF_PAYMENT_MODE: 'test',
  FF_LIVE_CHECKOUT_ENABLED: '0',
  FF_PRODUCTION_TEST_CHECKOUT_ENABLED: '1',
  FF_LIVE_CHECKOUT_ORIGIN:
    'https://getfuturefunded.com',
};

const local = {
  NODE_ENV: 'production',
  FF_PAYMENT_MODE: 'test',
  FF_LIVE_CHECKOUT_ENABLED: '0',
  FF_TEST_CHECKOUT_ENABLED: '1',
  FF_TEST_CHECKOUT_ORIGIN:
    'http://127.0.0.1:3400',
};

test('payment mode must be explicit', () => {
  assert.equal(
    policy.configuredPaymentMode({}), null
  );
  for (const mode of ['preview', 'sandbox', 'invalid']) {
    assert.equal(
      policy.configuredPaymentMode({
        FF_PAYMENT_MODE: mode
      }), null
    );
  }
  for (const mode of ['test', 'live']) {
    assert.equal(
      policy.configuredPaymentMode({
        FF_PAYMENT_MODE: mode
      }), mode
    );
  }
});

test('production application supports test mode', () => {
  assert.equal(
    policy.isHostedProduction(production), true
  );
  assert.equal(
    policy.testPaymentsEnabled(production), true
  );
  assert.equal(
    policy.livePaymentsEnabled(production), false
  );
});

test('production test activation must be explicit', () => {
  for (const value of ['', '0', undefined]) {
    assert.equal(
      policy.testPaymentsEnabled({
        ...production,
        FF_PRODUCTION_TEST_CHECKOUT_ENABLED: value
      }), false
    );
  }
});

test('conflicting live flag rejects test checkout', () => {
  assert.equal(
    policy.testPaymentsEnabled({
      ...production,
      FF_LIVE_CHECKOUT_ENABLED: '1'
    }), false
  );
});

test('preview deployments cannot activate test checkout', () => {
  assert.equal(
    policy.testPaymentsEnabled({
      ...production,
      VERCEL_ENV: 'preview'
    }), false
  );
});

test('local production build supports test mode', () => {
  assert.equal(
    policy.isLocalApplication(local), true
  );
  assert.equal(
    policy.testPaymentsEnabled(local), true
  );
  assert.equal(
    policy.livePaymentsEnabled(local), false
  );
});

test('canonical production origin is enforced', () => {
  assert.equal(
    policy.canonicalApplicationOrigin(production),
    'https://getfuturefunded.com'
  );

  for (const origin of [
    '',
    'https://foreign.invalid',
    'http://getfuturefunded.com',
    'https://getfuturefunded.com/foreign',
  ]) {
    assert.equal(
      policy.canonicalApplicationOrigin({
        ...production,
        FF_LIVE_CHECKOUT_ORIGIN: origin
      }), null
    );
  }
});

test('local origin is explicitly constrained', () => {
  assert.equal(
    policy.canonicalApplicationOrigin(local),
    'http://127.0.0.1:3400'
  );

  for (const origin of [
    'https://foreign.invalid',
    'http://0.0.0.0:3400',
    'http://127.0.0.1:3400/foreign',
    'http://127.0.0.1:3400?foreign=1',
    'http://127.0.0.1:3400#foreign',
  ]) {
    assert.equal(
      policy.canonicalApplicationOrigin({
        ...local,
        FF_TEST_CHECKOUT_ORIGIN: origin
      }), null
    );
  }
});

test('missing configuration fails closed', () => {
  assert.equal(
    policy.testPaymentsEnabled({}), false
  );
  assert.equal(
    policy.livePaymentsEnabled({}), false
  );
  assert.equal(
    policy.canonicalApplicationOrigin({}), null
  );
});

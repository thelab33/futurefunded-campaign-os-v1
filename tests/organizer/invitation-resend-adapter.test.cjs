'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const file = 'src/server/organizer/invitation-resend-transport.ts';
const source = fs.readFileSync(file, 'utf8');
const compiled = ts.transpileModule(source, {
  fileName: file,
  reportDiagnostics: true,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const errors = (compiled.diagnostics || [])
  .filter(d => d.category === ts.DiagnosticCategory.Error);
assert.equal(errors.length, 0, 'Adapter TypeScript transpile failure');

const safeToken = 'a'.repeat(43);
const email = 'recipient@example.invalid';
const messages = [];
let mode = 'ok';
let constructorCalls = 0;
class MockResend {
  constructor(key) {
    assert.equal(key, 'synthetic-api-key');
    constructorCalls++;
    this.emails = { send: async (...args) => {
      messages.push(args);
      if (mode === 'throw') throw new Error('Provider returned private details');
      if (mode === 'error') return { data: null, error: { message: 'Private provider response' } };
      if (mode === 'invalid') return { data: { id: 'bad/provider-id' }, error: null };
      return { data: { id: 'synthetic_provider_id_1' }, error: null };
    }};
  }
}

const env = {
  NODE_ENV: 'development',
  FF_DEVELOPMENT_STUDIO: '1',
  FF_DEV_INVITED_SIGNIN: '0',
  FF_DEV_INVITATION_ISSUANCE: '0',
  FF_DEV_INVITATION_DELIVERY: '0',
  FF_DEV_INVITE_RECIPIENT_EMAIL: email,
  BETTER_AUTH_URL: 'http://127.0.0.1:3355',
  RESEND_API_KEY: 'synthetic-api-key',
  FF_M3_FROM_EMAIL: 'FutureFunded <no-reply@example.invalid>',
};
const requires = {
  'server-only': {},
  'resend': { Resend: MockResend },
  './invitation-token': {
    normalizeInvitationEmail: value => typeof value === 'string' &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
      ? value.trim().toLowerCase() : null,
  },
};
const mod = { exports: {} };
const exec = vm.runInNewContext(
  '(function(require,module,exports,process){\n' + compiled.outputText + '\n})',
  {}, { filename: file, timeout: 1000 },
);
exec(name => {
  assert(Object.hasOwn(requires, name), `Unexpected import ${name}`);
  return requires[name];
}, mod, mod.exports, { env });
const { createDevelopmentInvitationResendTransport: create } = mod.exports;
const mail = {
  to: email,
  subject: 'Invitation to FutureFunded Organizer Studio',
  text: 'Invited to FutureFunded. http://127.0.0.1:3355/organizer/invitations/accept#token=' + safeToken,
  idempotencyKey: 'ff-organizer-invite/v1/00000000-0000-4000-8000-000000000101',
};
let passed = 0;
async function test(label, fn) {
  messages.length = 0; mode = 'ok';
  env.NODE_ENV = 'development';
  env.FF_DEVELOPMENT_STUDIO = '1';
  env.FF_DEV_INVITED_SIGNIN = '0';
  env.FF_DEV_INVITATION_ISSUANCE = '0';
  env.FF_DEV_INVITATION_DELIVERY = '0';
  env.FF_DEV_INVITE_RECIPIENT_EMAIL = email;
  env.BETTER_AUTH_URL = 'http://127.0.0.1:3355';
  env.RESEND_API_KEY = 'synthetic-api-key';
  env.FF_M3_FROM_EMAIL = 'FutureFunded <no-reply@example.invalid>';
  await fn(); passed++; console.log('PASS:', label);
}
function enable() {
  env.FF_DEV_INVITED_SIGNIN = '1';
  env.FF_DEV_INVITATION_ISSUANCE = '1';
  env.FF_DEV_INVITATION_DELIVERY = '1';
}
(async () => {
  console.log('');
  await test('Default-closed gate blocks transport construction', () => {
    assert.throws(() => create(), /unavailable/);
    assert.equal(messages.length, 0);
  });
  await test('Production mode blocks transport', () => {
    enable(); env.NODE_ENV = 'production';
    assert.throws(() => create(), /unavailable/);
  });
  await test('Every feature gate is required', () => {
    env.FF_DEV_INVITED_SIGNIN = '1';
    assert.throws(() => create(), /unavailable/);
    env.FF_DEV_INVITATION_ISSUANCE = '1';
    assert.throws(() => create(), /unavailable/);
  });
  await test('Creating a transport never sends email', () => {
    enable(); create(); assert.equal(messages.length, 0);
  });
  await test('Synthetic acknowledgement and stable idempotency key', async () => {
    enable();
    const result = await create().send(mail);
    assert.equal(result.id, 'synthetic_provider_id_1');
    assert.equal(messages.length, 1);
    assert.equal(messages[0][0].to[0], email);
    assert.equal(messages[0][0].text, mail.text);
    assert.equal(messages[0][1].idempotencyKey, mail.idempotencyKey);
  });
  await test('Recipient must match development allowlist', async () => {
    enable();
    await assert.rejects(() => create().send({ ...mail, to: 'wrong@example.invalid' }), /rejected/);
    assert.equal(messages.length, 0);
  });
  await test('Malformed idempotency key or missing invite URL denied', async () => {
    enable();
    const t = create();
    await assert.rejects(() => t.send({ ...mail, idempotencyKey: 'reused-key' }), /rejected/);
    await assert.rejects(() => t.send({ ...mail, text: 'Hello there' }), /rejected/);
    assert.equal(messages.length, 0);
  });
  await test('Gate rechecked immediately before sending', async () => {
    enable(); const t = create(); env.FF_DEV_INVITATION_DELIVERY = '0';
    await assert.rejects(() => t.send(mail), /unavailable/);
    assert.equal(messages.length, 0);
  });
  await test('Provider throws: no secret response details leaked', async () => {
    enable(); mode = 'throw';
    await assert.rejects(() => create().send(mail), error =>
      !error.message.includes('private') && /uncertain/.test(error.message));
  });
  await test('Provider error object: fail closed', async () => {
    enable(); mode = 'error';
    await assert.rejects(() => create().send(mail), /uncertain/);
  });
  await test('Malformed provider ID: fail closed', async () => {
    enable(); mode = 'invalid';
    await assert.rejects(() => create().send(mail), /uncertain/);
  });
  await test('Missing provider credentials: fail closed', () => {
    enable(); delete env.RESEND_API_KEY;
    assert.throws(() => create(), /unavailable/);
  });
  console.log(`\nRESULT: ${passed}/12 passed`);
  console.log('Synthetic Resend client only. No external requests.');
})().catch(error => { console.error('TEST FAILURE:', error.message); process.exitCode = 1; });

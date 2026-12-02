const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// Exercise the real reporting module with injected, entirely in-memory dependencies.
// No real PostgreSQL connection, credentials, network requests or provider operations.
const source = readFileSync(path.join(__dirname, '../../src/server/organizer/live-financial-report.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  reportDiagnostics: true,
});
assert.equal((compiled.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);

function fixture(options = {}) {
  const calls = [];
  const releases = [];
  let connections = 0;
  const slug = 'connect-atx-elite';
  const tenant = 'fixture-tenant';
  const account = 'acct_fixture';
  const origin = 'https://production.example.invalid';
  const url = (role, password) => `postgresql://${role}:${password}@db.example.invalid/futurefunded_prod?sslmode=verify-full`;
  const runtime = { origin, authUrl: url('auth','a'), dispatchUrl: url('dispatch','d'), publicUrl: url('public','p') };
  const db = {
    async query(sql) {
      calls.push(sql);
      if (sql === 'ROLLBACK') {
        if (options.rollbackFails) throw new Error('fixture rollback error');
        return {rows: []};
      }
      if (sql.startsWith('BEGIN')) {
        if (options.beginFails) throw new Error('fixture begin error');
        return {rows: []};
      }
      if (sql.includes('FROM ff_donations_live.campaigns')) return {rows: options.noMapping ? [] : [{}]};
      if (sql.includes('IS DISTINCT FROM')) return {rows: options.routingMismatch ? [{}] : []};
      if (sql.includes('FROM ff_donations_live.attempts')) {
        if (options.queryFails) throw new Error('fixture ledger read error');
        return {rows: []};
      }
      throw new Error('unexpected fixture query');
    },
    release(destroy) { releases.push(destroy); },
  };
  class Pool {
    on() { return this; }
    async connect() { connections++; return db; }
  }
  const modules = {
    'server-only': {},
    'node:crypto': require('node:crypto'),
    pg: { Pool },
    './production-publication-policy': { productionCampaignOperationEnabled: () => true },
    './authorized-runtime': { authorizedOrganizerRuntime: () => runtime },
    '@/server/donations/live/config': { liveCheckoutSettings: () => ({origin, databaseUrl: url('payments','x'), tenants: {[slug]: tenant}, account}) },
    './dispatch-database': { getOrganizerDispatchDatabase: () => ({transaction: async f => f({query: async () => ({rows: [{id: options.wrongTenant ? 'other' : tenant, display_name: 'Fixture Organization'}]})})}) },
    './studio-session': { readVerifiedOrganizerIdentity: async () => ({actor: {subject: 'fixture-owner'}}) },
    './campaign-authority': { readCampaignAuthority: async () => options.role || 'owner' },
    './financial-report-model': { projectLedger: () => ({fixtureLedger: true}) },
  };
  const env = {
    FF_PRODUCTION_FINANCIAL_REPORTING_ENABLED: '1',
    FF_PRODUCTION_FINANCIAL_READER_VERIFIED: '1',
    FF_PRODUCTION_FINANCIAL_READER_URL: url('ff_live_financial_reader','r'),
  };
  const mod = {exports: {}};
  vm.runInNewContext(compiled.outputText, {
    module: mod, exports: mod.exports, URL, console,
    process: {env},
    require(id) {
      if (!Object.hasOwn(modules, id)) throw new Error(`Unexpected import: ${id}`);
      return modules[id];
    },
  }, {filename: 'live-financial-report.fixture.js'});
  return {
    read: () => mod.exports.readLiveFinancialReport(slug), calls, releases,
    connections: () => connections,
  };
}
function assertClosed(f, discard) {
  assert.equal(f.connections(), 1);
  assert.equal(f.calls.filter(sql => sql === 'ROLLBACK').length, 1);
  assert.deepEqual(f.releases, [discard]);
}
test('successful live read returns only after rollback and release', async () => {
  const f=fixture();
  const result=await f.read();
  assert.equal(result.environment, 'live');
  assert.equal(result.fixtureLedger, true);
  assertClosed(f, false);
});
test('missing campaign mapping returns null and closes the client', async () => {
  const f=fixture({noMapping:true});
  assert.equal(await f.read(), null);
  assertClosed(f, false);
});
test('rollback failure after successful read rejects and discards client', async () => {
  const f=fixture({rollbackFails:true});
  await assert.rejects(f.read(), /Live reporting cleanup failed/);
  assertClosed(f, true);
});
test('rollback failure after null result also rejects', async () => {
  const f=fixture({noMapping:true,rollbackFails:true});
  await assert.rejects(f.read(), /Live reporting cleanup failed/);
  assertClosed(f, true);
});
test('ledger read error is preserved when cleanup succeeds', async () => {
  const f=fixture({queryFails:true});
  await assert.rejects(f.read(), /fixture ledger read error/);
  assertClosed(f, false);
});
test('ledger read error is preserved even if rollback fails', async () => {
  const f=fixture({queryFails:true,rollbackFails:true});
  await assert.rejects(f.read(), /fixture ledger read error/);
  assertClosed(f, true);
});
test('begin failure still performs cleanup', async () => {
  const f=fixture({beginFails:true});
  await assert.rejects(f.read(), /fixture begin error/);
  assertClosed(f, false);
});
test('cross-account ledger mismatch fails closed and cleans up', async () => {
  const f=fixture({routingMismatch:true});
  await assert.rejects(f.read(), /Live ledger routing mismatch/);
  assertClosed(f, false);
});
test('non-owner never acquires the financial reader', async () => {
  const f=fixture({role:'editor'});
  assert.equal(await f.read(), null);
  assert.equal(f.connections(), 0);
  assert.deepEqual(f.releases, []);
});
test('mismatched tenant never acquires the financial reader', async () => {
  const f=fixture({wrongTenant:true});
  assert.equal(await f.read(), null);
  assert.equal(f.connections(), 0);
  assert.deepEqual(f.releases, []);
});

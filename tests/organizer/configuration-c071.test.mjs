import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../cli/campaign-loader.mjs';
class AccessError extends Error { constructor(code) { super(code); this.code = code; } }
let role = 'owner';
const service = loadSource('src/server/organizer/campaign-configuration.ts', {
  '@/server/organizer/campaign-authority': {
    VALID_CAMPAIGN_SLUG: /^[a-z0-9][a-z0-9-]{1,79}$/,
    readCampaignAuthority: async () => role,
  },
  '@/server/organizer/dispatch-store': { OrganizerAccessError: AccessError },
});
const actor = {subject: 'emailsha256:' + 'a'.repeat(64)};
function database({conflict = false, auditFails = false} = {}) {
  const calls = [];
  let committed = false, rolledBack = false;
  const tx = {query: async (sql, params) => {
    calls.push({sql, params});
    if (sql.includes('INSERT') && auditFails) throw new Error('audit unavailable');
    return {rows: sql.includes('UPDATE') ? (conflict ? [] : [{revision: 2}]) : [], rowCount: 0};
  }};
  return {calls, executor: tx, transaction: async work => {
    try { const result = await work(tx); committed = true; return result; }
    catch(error) { rolledBack = true; throw error; }
  }, state: () => ({committed, rolledBack})};
}
const draft = {campaignName: 'Community fund', headline: 'Support our mission', summary: 'Help our community thrive.', goalCents: 100000};
test('C07.1 configuration service contracts (transaction boundary mocked)', async t => {
  await t.test('public reader never queries invalid slugs', async () => {
    const db = database(); assert.equal(await service.readPublishedConfiguration(db, '../private'), null); assert.equal(db.calls.length, 0);
  });
  await t.test('public query requires publication and active tenant mapping', async () => {
    const db = database(); await service.readPublishedConfiguration(db, 'community-fund');
    const sql = db.calls[0].sql;
    for (const clause of ["v.visibility='published'", "c.status='active'", "o.status='active'", 'c.organization_id=v.organization_id']) assert.ok(sql.includes(clause));
  });
  await t.test('foreign tenant or revoked identity cannot read private configuration', async () => {
    role = null; const db = database(); assert.equal(await service.readPrivateConfiguration(db, 'community-fund', actor), null); assert.equal(db.calls.length, 0);
  });
  await t.test('editor cannot publish', async () => {
    role = 'editor'; const db = database(); await assert.rejects(service.setConfigurationVisibility(db,'community-fund',actor,1,'published'), {code:'forbidden'}); assert.equal(db.calls.length,0);
  });
  await t.test('owner and publisher produce publication audit', async () => {
    for (role of ['owner','publisher']) {
      const db = database(); assert.deepEqual(await service.setConfigurationVisibility(db,'community-fund',actor,1,'published'),{revision:2,visibility:'published'});
      assert.equal(db.calls[1].params[2],'publish'); assert.ok(db.state().committed);
    }
  });
  await t.test('withdraw is versioned and audited', async () => {
    role = 'owner'; const db=database(); await service.setConfigurationVisibility(db,'community-fund',actor,1,'private'); assert.equal(db.calls[1].params[2],'withdraw');
  });
  await t.test('stale revision rolls back without audit', async () => {
    const db=database({conflict:true}); await assert.rejects(service.setConfigurationVisibility(db,'community-fund',actor,1,'published'),{code:'conflict'}); assert.equal(db.calls.length,1); assert.ok(db.state().rolledBack);
  });
  await t.test('audit failure prevents transaction commit', async () => {
    const db=database({auditFails:true}); await assert.rejects(service.setConfigurationVisibility(db,'community-fund',actor,1,'published')); assert.deepEqual(db.state(),{committed:false,rolledBack:true});
  });
  await t.test('saving content returns to private and audits', async () => {
    role='editor'; const db=database(); assert.deepEqual(await service.saveConfiguration(db,'community-fund',actor,1,draft),{revision:2,visibility:'private'}); assert.ok(db.calls[0].sql.includes("visibility='private'")); assert.ok(db.calls[1].sql.includes("'save'"));
  });
  await t.test('reserved flagship slug can be edited after authorization', async () => {
    role = 'owner'; const db = database();
    assert.deepEqual(await service.saveConfiguration(db, 'connect-atx-elite', actor, 1, draft), {revision: 2, visibility: 'private'});
  });
  await t.test('reserved flagship slug cannot be provisioned as a new campaign', async () => {
    const { parseNewOrganizationCampaign } = loadSource('src/domain/organizer/provisioning.ts');
    assert.equal(parseNewOrganizationCampaign({...draft, organizationSlug: 'community', organizationName: 'Community', campaignSlug: 'connect-atx-elite'}), null);
  });
  await t.test('invalid amount or revision never opens a transaction', async () => {
    const db=database(); await assert.rejects(service.saveConfiguration(db,'community-fund',actor,1,{...draft,goalCents:1.5})); await assert.rejects(service.setConfigurationVisibility(db,'community-fund',actor,0,'published')); assert.equal(db.calls.length,0);
  });
});

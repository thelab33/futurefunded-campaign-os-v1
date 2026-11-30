'use strict';
// FutureFunded V1.5D10 Stage A — read-only browser integration.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.FF_E2E_BASE_URL || 'http://127.0.0.1:3355';
const slug = process.env.FF_E2E_CAMPAIGN_SLUG || 'connect-atx-elite';
const url = new URL(base);
if (!['127.0.0.1','localhost','[::1]'].includes(url.hostname) || !['http:','https:'].includes(url.protocol) || url.username || url.password) {
  throw new Error('STOP: Stage A supports loopback servers only.');
}
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('STOP: Unsafe campaign slug.');
let chromium;
try { ({chromium} = require('playwright')); }
catch { try { ({chromium} = require('@playwright/test')); }
catch { throw new Error('STOP: Playwright is not installed in this repository.'); } }
let pass=0, skip=0;
function ok(message){console.log('PASS:',message);++pass}
function skipped(message){console.log('SKIP:',message);++skip}
async function main(){
  const browser = await chromium.launch({headless:true});
  try {
    const anon=await browser.newContext({acceptDownloads:false});
    const page=await anon.newPage();
    const invite=await page.goto(`${base}/organizer/invitations/accept`,{waitUntil:'domcontentloaded',timeout:20000});
    assert.equal(invite?.status(),200,'Invitation acceptance page must return HTTP 200');
    ok('Invitation acceptance route renders in Chromium');
    const organizer=await page.goto(`${base}/organizer/${slug}`,{waitUntil:'domcontentloaded',timeout:20000});
    assert.ok(organizer && organizer.status()<500,'Organizer route must not return server failure');
    ok('Anonymous organizer navigation does not fail at server');
    const directory=await anon.request.get(`${base}/api/organizer/${slug}/invitations`,{failOnStatusCode:false});
    assert.ok([401,403].includes(directory.status()),`Anonymous invitation directory must deny with 401/403; received ${directory.status()}`);
    ok('Anonymous invitation directory denied by server');
    // Optional role-isolated read-only checks: never persist or print auth state.
    for(const role of ['OWNER','EDITOR','PUBLISHER']){
      const filename=process.env[`FF_E2E_${role}_STATE`];
      if(!filename){skipped(`${role.toLowerCase()} browser session — no isolated auth-state fixture`);continue}
      const full=path.resolve(filename);
      assert.ok(fs.existsSync(full),`Missing ${role} auth-state fixture`);
      const context=await browser.newContext({storageState:full,acceptDownloads:false});
      try {
        const p=await context.newPage();
        const resp=await p.goto(`${base}/organizer/${slug}`,{waitUntil:'domcontentloaded',timeout:20000});
        assert.ok(resp && resp.status()<400,`${role} organizer page must load without HTTP error`);
        const members=await context.request.get(`${base}/api/organizer/${slug}/members`,{failOnStatusCode:false});
        assert.ok(members.status() < 500,`${role} members endpoint server failure`);
        ok(`${role.toLowerCase()} authenticated browser page loads; membership endpoint status ${members.status()}`);
      } finally {await context.close()}
    }
    await anon.close();
    skipped('Invite → email → acceptance → role enforcement → revoke: requires synthetic user/database fixtures; not executed by read-only Stage A');
  } finally { await browser.close() }
  console.log(`\nSTAGE A: ${pass} passed, ${skip} not executed.`);
  console.log('Full V1.5D10 lifecycle: NOT CERTIFIED. No emails, invitations, mutations, or production DB access requested.');
}
main().catch(err=>{console.error('FAIL:',err.message);process.exitCode=1});

/* Run only against an already-running, payment-disabled or authorized test local fixture. */
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const origin=new URL(process.argv[2]||'http://127.0.0.1:3386');
if(!['127.0.0.1','localhost','[::1]'].includes(origin.hostname)||origin.protocol!=='http:'||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash) throw Error('Loopback HTTP origin only');
const evidence=process.argv[3];if(!evidence)throw Error('Supply evidence directory');fs.mkdirSync(evidence,{recursive:true,mode:0o700});
(async()=>{const browser=await chromium.launch({headless:true});const results=[];
try{for(const width of [320,390,768,1024,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  let page;
  try{
    await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin.origin||!['GET','HEAD'].includes(r.request().method())||u.pathname.startsWith('/api/donations/'))return r.abort();return r.continue();});
    page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin.origin+'/c/connect-atx-elite',{waitUntil:'domcontentloaded'});
    const {expect}=require('@playwright/test');const shell=page.locator('[data-campaign-shell="flagship"]');await expect(shell).toHaveAttribute('data-campaign-ready','true');
    const availability=page.locator('#campaign-giving-availability');await expect(availability).toContainText(/not open yet|test mode/i);
    const hero=page.locator('#flagship-hero-media img[aria-hidden="false"]');
    await expect(hero).toHaveCount(1);await expect.poll(()=>hero.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
    await page.evaluate(async()=>{await document.fonts.ready;});
    // Geometry catches clipped text and overlapping controls even when document scrollWidth passes.
    const visual = await page.evaluate(() => {
      const logo = document.querySelector('[data-platform-logo]');
      const donate = document.querySelector('[data-header-donate]');
      if (!logo || !donate) return { error: 'Header controls absent' };
      const r = document.createRange(); r.selectNodeContents(logo);
      const brand = r.getBoundingClientRect(); const action = donate.getBoundingClientRect();
      const controls = [...document.querySelectorAll('[aria-label="Choose a program photograph"] > button')];
      const labelIssues = controls.flatMap(button => {
        const node = [...button.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
        if (!node) return ['Missing label text'];
        const issues = [];
        for (const match of node.textContent.matchAll(/\S+/g)) {
          const word = document.createRange(); word.setStart(node, match.index); word.setEnd(node, match.index + match[0].length);
          if (word.getClientRects().length > 1) issues.push(match[0]);
        }
        return issues;
      });
      return { brandRight:brand.right, actionLeft:action.left, labelIssues, labels:controls.length };
    });
    assert.ok(!visual.error, visual.error);
    assert.ok(visual.brandRight <= visual.actionLeft + 1, `Header brand overlaps Donate now: ${JSON.stringify(visual)}`);
    assert.ok(visual.labels > 0, 'Photograph selectors missing');
    assert.deepEqual(visual.labelIssues, [], 'Photograph words split across lines');
    await page.screenshot({path:path.join(evidence,`opening-${width}.png`)});
    await page.screenshot({path:path.join(evidence,`initial-full-${width}.png`),fullPage:true});
    const drawer=page.locator('#campaign-detail-dialog');await expect(drawer).not.toBeVisible();
    const header=page.locator('[data-header-donate]');const entry=page.locator('[data-donate-entry]');await expect(header).toBeEnabled();await expect(entry).toBeEnabled();
    assert.equal((await header.innerText()).trim(),(await entry.innerText()).trim());
    assert.match((await entry.innerText()).trim(),/^(Donate now|Make a test gift)$/);
    if ((await entry.innerText()).trim() === "Donate now") await expect(page.locator("#campaign-giving-availability")).not.toBeEmpty();
    const preset=page.locator('[data-signature-preset-row] > button').filter({hasText:'$75'}).first();await preset.click();await expect(drawer).toHaveAttribute('data-giving-stage','choose');
    assert.equal(await page.evaluate(()=>document.body.style.overflow),"hidden");
    for(let i=0;i<14;i++){await page.keyboard.press("Tab");assert.ok(await drawer.evaluate(d=>d.contains(document.activeElement)),"Modal focus escaped");}
    await expect(drawer.locator('[data-contribution-preset="75"]')).toHaveAttribute('aria-pressed','true');
    const custom=drawer.locator('#campaign-custom-amount');await custom.fill('0.99');await drawer.locator('[data-inline-gift-review]').click();await expect(drawer.locator('#amount-error')).toBeVisible();await expect(custom).toHaveValue('0.99');
    await custom.fill('75.50');await drawer.locator('[data-inline-gift-review]').click();await expect(drawer).toHaveAttribute('data-giving-stage','review');await expect(drawer.locator('#chapter-title')).toContainText('$75.50');
    await expect(drawer.locator('[data-campaign-gift-review]')).toContainText('Payment mode');
    await page.screenshot({path:path.join(evidence,`drawer-${width}.png`)});
    await page.keyboard.press('Escape');await expect(drawer).not.toBeVisible();await expect(preset).toBeFocused();
    await header.click();await expect(drawer).toBeVisible();await drawer.getByRole("button",{name:"Close campaign detail"}).click();await expect(drawer).not.toBeVisible();await expect(header).toBeFocused();
    const share=page.locator('#community-relay');await expect(share).toHaveAttribute('data-share-state','local');await expect(share.getByRole('button',{name:'Share',exact:true})).toBeDisabled();await expect(share.locator('[data-signature="shareActions"] a[href]')).toHaveCount(0);
    await share.locator('details summary').click();await expect(share.getByRole('button',{name:'Download QR'})).toBeDisabled();
    const tabs=page.locator('#season-needs [role=tab]');await tabs.first().focus();await page.keyboard.press('ArrowRight');await expect(tabs.nth(1)).toHaveAttribute('aria-selected','true');
    const gallery=page.getByRole('button',{name:/View all \d+ photos/});await expect(gallery).toHaveCount(1);{await gallery.click();await expect(page.locator('#flagship-gallery-dialog')).toBeVisible();await page.keyboard.press('Escape');await expect(gallery).toBeFocused();}
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow');assert.deepEqual(errors,[]);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
    await page.screenshot({path:path.join(evidence,`campaign-${width}.png`),fullPage:true});results.push({width,status:'PASS',scope:'local no-write browser interactions'});
  }catch(e){results.push({width,status:'FAIL',reason:String(e).slice(0,1200)});if(page)await page.screenshot({path:path.join(evidence,`failure-${width}.png`),fullPage:true,timeout:10000}).catch(()=>{});}finally{await context.close();}
}}finally{await browser.close();fs.writeFileSync(path.join(evidence,'browser-results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));}
if(results.length!==5||results.some(r=>r.status!=='PASS'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});

import {test,expect} from '@playwright/test';
const origin=new URL(process.env.FF_TEST_BASE_URL || 'http://127.0.0.1:3400');
if(origin.protocol!=='http:' || !['127.0.0.1','localhost','[::1]'].includes(origin.hostname)) throw new Error('Loopback review only.');
async function open(page:import('@playwright/test').Page,width=390){
 await page.setViewportSize({width,height:900});
 await page.route('**/*',route=>new URL(route.request().url()).origin!==origin.origin || !['GET','HEAD'].includes(route.request().method()) ? route.abort():route.continue());
 await page.goto(new URL('/c/connect-atx-elite',origin).href);
 await expect(page.locator('#campaign-app')).toHaveAttribute('data-campaign-ready','true');
}
for(const width of [320,390,1440]) test(`readability and card feedback at ${width}px`,async({page})=>{
 await open(page,width);
 for(const locator of [page.locator('[data-partnership-note]'),page.locator('#campaign-relay-link-note'),page.locator('[data-courtside-footer] nav button').first()]){
  await expect(locator).toBeVisible();expect(await locator.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)), await locator.evaluate(el=>el.outerHTML.slice(0,120))).toBeGreaterThanOrEqual(13);
 }
 const sponsor=page.locator('[data-v2-tiers] button').first();
 await sponsor.focus();expect(await sponsor.evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('solid');
 await sponsor.hover();expect(await sponsor.evaluate(el=>getComputedStyle(el).boxShadow)).not.toBe('none');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
 await page.screenshot({path:test.info().outputPath(`readability-${width}.png`),fullPage:true});
});
test('copy pending, success and denied clipboard retain usable feedback',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>new Promise<void>(resolve=>{(window as unknown as {finishCopy:()=>void}).finishCopy=resolve;})}});});
 await open(page);
 const rail=page.locator('[data-community-relay]');const copy=rail.getByRole('button',{name:'Copy preview link',exact:true});
 await copy.click();await expect(rail.getByRole('button',{name:'Copying…',exact:true})).toBeDisabled();
 await expect(rail.getByRole('status')).toHaveText('Copying link…');
 await page.evaluate(()=>(window as unknown as {finishCopy:()=>void}).finishCopy());
 await expect(copy).toBeEnabled();await expect(rail.getByRole('status')).toContainText(/copied/i);
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('denied'))}}));
 await copy.click();await expect(rail.getByRole('status')).toHaveText('Link selected. Copy it manually.');
 await expect(rail.locator('input')).toBeFocused();
 expect(await rail.locator('input').evaluate(el=>(el as HTMLInputElement).selectionEnd)).toBeGreaterThan(0);
});
test('rendered campaign SEO stays consistent and local/private pages stay unindexed',async({page})=>{
 await open(page,1440);
 for(const query of ['', '?view=impact','?view=program','?view=updates','?view=partners','?studio=review','?checkout=returned']){
  await page.goto(new URL('/c/connect-atx-elite'+query,origin).href);
  await expect(page).toHaveTitle(/Connect ATX Elite/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content',/Help Austin families/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content',/Connect ATX Elite/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content',/\/c\/connect-atx-elite\/social-image/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content','summary_large_image');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
 }
});

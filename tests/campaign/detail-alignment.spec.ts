import {test,expect} from '@playwright/test';
const origin=new URL(process.env.FF_TEST_BASE_URL || 'http://127.0.0.1:3400');
if(origin.protocol!=='http:' || !['127.0.0.1','localhost','[::1]'].includes(origin.hostname))throw new Error('Loopback only.');
for(const width of [320,390,768,1440])test(`gallery story and sponsor alignment at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.route('**/*',route=>new URL(route.request().url()).origin!==origin.origin || !['GET','HEAD'].includes(route.request().method())?route.abort():route.continue());
 await page.goto(new URL('/c/connect-atx-elite',origin).href);await expect(page.locator('#campaign-app')).toHaveAttribute('data-campaign-ready','true');
 const opener=page.locator('[data-gallery-opener]');await expect(opener).toHaveCSS('white-space','nowrap');
 const openBox=await opener.boundingBox();expect(openBox!.height).toBeGreaterThanOrEqual(44);expect(openBox!.height).toBeLessThanOrEqual(48);
 await opener.click();await expect(page.locator('#flagship-gallery-dialog')).toBeVisible();await page.keyboard.press('Escape');await expect(opener).toBeFocused();
 const poster=page.locator('[data-story-poster]');await poster.scrollIntoViewIfNeeded();
 await expect.poll(()=>poster.locator('img').first().evaluate(el=>(el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth>0)).toBe(true);
 await poster.locator('img').first().evaluate(el=>(el as HTMLImageElement).decode());
 await expect(poster.locator('img').first()).toHaveCSS('object-position','50% 0%');
 const attribution=page.locator('[data-v2-video-meta]');const publisher=attribution.locator('a');expect((await publisher.boundingBox())!.height).toBeGreaterThanOrEqual(44);
 await page.locator('[data-courtside-story]').screenshot({path:test.info().outputPath(`story-${width}.png`)});
 for(const action of await page.locator('[data-tier-action]').all())expect(await action.evaluate(el=>{const range=document.createRange();range.selectNodeContents(el.firstChild!);const text=range.getBoundingClientRect(),icon=el.querySelector('img')!.getBoundingClientRect();return Math.abs((text.y+text.height/2)-(icon.y+icon.height/2));})).toBeLessThan(2);
 const tiers=page.locator('[data-v2-tiers] button');await expect(tiers).toHaveCount(3);
 if(width>=640){for(const child of ['strong',':scope > span','[data-tier-action]']){const ys=await tiers.evaluateAll((els,selector)=>els.map(el=>el.querySelector(selector)!.getBoundingClientRect().y),child);expect(Math.max(...ys)-Math.min(...ys)).toBeLessThan(2);}}
 for(const tier of await tiers.all()){await expect(tier.locator('[data-tier-action] [data-campaign-icon="arrow-right"]')).toHaveAttribute('alt','');await tier.click();await expect(page.locator('#campaign-detail-dialog')).toHaveAttribute('data-chapter','partners');await page.keyboard.press('Escape');await expect(tier).toBeFocused();}
 await page.locator('[data-signature="partners"]').screenshot({path:test.info().outputPath(`sponsors-${width}.png`)});
 await page.locator('#flagship-hero-media').evaluate(el=>window.scrollTo({top:Math.max(0,el.getBoundingClientRect().top+scrollY-200),behavior:'instant'}));
 const hero=page.locator('[data-hero-panorama]');await hero.screenshot({path:test.info().outputPath(`gallery-${width}.png`)});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

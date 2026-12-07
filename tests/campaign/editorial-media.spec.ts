import {test,expect} from '@playwright/test';
const origin=new URL(process.env.FF_TEST_BASE_URL || 'http://127.0.0.1:3400');
if(origin.protocol!=='http:' || !['127.0.0.1','localhost','[::1]'].includes(origin.hostname))throw new Error('Loopback review only.');
for(const width of [320,390,900,1440])test(`editorial media focus and description grouping at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.route('**/*',route=>new URL(route.request().url()).origin!==origin.origin || !['GET','HEAD'].includes(route.request().method())?route.abort():route.continue());
 await page.goto(new URL('/c/connect-atx-elite',origin).href);await expect(page.locator('#campaign-app')).toHaveAttribute('data-campaign-ready','true');
 const poster=page.locator('[data-story-poster]');await poster.scrollIntoViewIfNeeded();await poster.locator('img').first().evaluate(el=>(el as HTMLImageElement).decode());
 const frame=await poster.boundingBox(),badge=await poster.locator(':scope > span').boundingBox();
 expect(badge!.x-frame!.x).toBeGreaterThanOrEqual(10);expect(badge!.x-frame!.x).toBeLessThan(18);expect(frame!.y+frame!.height-badge!.y-badge!.height).toBeLessThan(18);expect(badge!.height).toBeGreaterThanOrEqual(44);
 await poster.focus();await expect(poster).toBeFocused();expect(await poster.evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('solid');
 const gold=await page.locator('#campaign-app').evaluate(el=>getComputedStyle(el).getPropertyValue('--campaign-detail-accent').trim());
 expect(gold).toBe('#775b30');
 for(const link of [page.locator('[data-v2-video-meta] > a'),page.locator('[data-signature-archive] > div').first().locator(':scope > button')])await expect(link).toHaveCSS('text-decoration-color','rgb(119, 91, 48)');
 await expect(page.locator('#supporter-desk')).toHaveCSS('border-top-width','0px');await expect(page.locator('[data-premium-relay]')).toHaveCSS('border-bottom-width','1px');
 const detail=page.locator('[data-courtside-need-detail]');
 for(const name of ['Practice','Player access']){
  await page.getByRole('tab',{name,exact:true}).click();await expect(detail).toBeVisible();
  if(width>=1100){const panel=await detail.boundingBox(),copy=await detail.locator(':scope > p').first().boundingBox();expect(copy!.x-panel!.x).toBeLessThan(310);}
  await detail.getByRole('button',{name:'View funding plan',exact:true}).click();await expect(page.locator('#campaign-detail-dialog')).toHaveAttribute('data-chapter','plan');await page.getByRole('button',{name:'Close campaign detail',exact:true}).click();await expect(page.locator('#campaign-detail-dialog')).not.toBeVisible();
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.locator('[data-courtside-story]').screenshot({path:test.info().outputPath(`story-${width}.png`)});
 await detail.screenshot({path:test.info().outputPath(`need-${width}.png`)});
 for(const photo of await page.locator('[data-signature-archive] [data-archive-image-state] img').all()){await photo.scrollIntoViewIfNeeded();await expect.poll(()=>photo.evaluate(el=>(el as HTMLImageElement).complete&&(el as HTMLImageElement).naturalWidth>0)).toBe(true);await photo.evaluate(el=>(el as HTMLImageElement).decode());}
 await page.evaluate(()=>{(document.activeElement as HTMLElement)?.blur();window.scrollTo({top:0,behavior:'instant'});});
 if(width===390||width===1440)await page.screenshot({path:test.info().outputPath(`page-${width}.png`),fullPage:true});
});

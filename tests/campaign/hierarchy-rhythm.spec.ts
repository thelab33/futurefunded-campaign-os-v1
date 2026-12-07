import {test,expect} from '@playwright/test';
const origin=new URL(process.env.FF_TEST_BASE_URL || 'http://127.0.0.1:3400');
if(origin.protocol!=='http:' || !['127.0.0.1','localhost','[::1]'].includes(origin.hostname))throw new Error('Loopback review only.');
for(const width of [320,390,640,768,1024,1100,1150,1440])test(`campaign hierarchy and responsive rhythm at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.route('**/*',route=>new URL(route.request().url()).origin!==origin.origin || !['GET','HEAD'].includes(route.request().method())?route.abort():route.continue());
 await page.goto(new URL('/c/connect-atx-elite',origin).href);await expect(page.locator('#campaign-app')).toHaveAttribute('data-campaign-ready','true');
 const mission=await page.locator('[data-courtside-mission-heading] h2').evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
 for(const id of ['signature-archive-title','campaign-share-title','support-title']){
  const title=page.locator('#'+id);await expect(title).toBeVisible();expect(await title.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeLessThan(mission);
  const box=await title.boundingBox();const parent=await page.locator(id==='signature-archive-title'?'[data-signature-archive]':id==='campaign-share-title'?'[data-premium-relay]':'#supporter-desk').boundingBox();expect(Math.abs((box!.x+box!.width/2)-(parent!.x+parent!.width/2))).toBeLessThan(2);
 }
 const label=page.locator('[data-contribution-ribbon] fieldset > div').first();const help=page.locator('#ribbon-impact-note');
 const group=await label.boundingBox();const note=await help.boundingBox();expect(note!.x-group!.x).toBeLessThan(width>=640&&width<=1099?2:230);
 const review=page.locator('[data-summary-give]');expect((await review.boundingBox())!.height).toBeGreaterThanOrEqual(44);
 await page.locator('[data-quick-gift]').filter({hasText:'$75'}).click();await expect(review).toContainText('Review $75 gift');await review.click();await expect(page.locator('#campaign-detail-dialog')).toBeVisible();await page.keyboard.press('Escape');
 const share=page.locator('[data-premium-relay]');await expect(share).toHaveCSS('border-left-width','0px');await expect(share).toHaveCSS('border-right-width','0px');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 for(const photo of await page.locator('[data-signature-archive] [data-archive-image-state] img').all()){await photo.scrollIntoViewIfNeeded();await expect.poll(()=>photo.evaluate(el=>(el as HTMLImageElement).complete&&(el as HTMLImageElement).naturalWidth>0)).toBe(true);await photo.evaluate(el=>(el as HTMLImageElement).decode());}
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:test.info().outputPath(`page-${width}.png`),fullPage:true});
 if(width>=1150){const active=page.getByRole('navigation',{name:'Campaign navigation',exact:true}).locator('a[aria-current="page"]');await expect(active).toHaveCSS('background-color','rgba(0, 0, 0, 0)');await expect(active).toHaveCSS('border-radius','0px');}
});
test('single navigation emphasis follows the selected campaign view',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto(new URL('/c/connect-atx-elite',origin).href);
 const nav=page.getByRole('navigation',{name:'Campaign navigation',exact:true});
 for(const label of ['Impact','Program','Updates','Partners','Overview']){await nav.getByRole('link',{name:label,exact:true}).click();const active=nav.locator('a[aria-current="page"]');await expect(active).toHaveText(label);await expect(active).toHaveCSS('background-color','rgba(0, 0, 0, 0)');await expect(active).toHaveCSS('border-radius','0px');}
});

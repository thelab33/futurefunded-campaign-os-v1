import {test,expect} from '@playwright/test';
import {writeFileSync} from 'node:fs';
const origin=new URL(process.env.FF_TEST_BASE_URL || 'http://127.0.0.1:3400');
if(origin.protocol!=='http:' || !['127.0.0.1','localhost','[::1]'].includes(origin.hostname))throw new Error('Loopback review only.');
for(const width of [390,1024,1440])test(`archive photos decode before visual capture at ${width}px`,async({page,request})=>{
 await page.setViewportSize({width,height:900});
 await page.route('**/*',route=>new URL(route.request().url()).origin!==origin.origin || !['GET','HEAD'].includes(route.request().method())?route.abort():route.continue());
 await page.goto(new URL('/c/connect-atx-elite',origin).href);
 await expect(page.locator('#campaign-app')).toHaveAttribute('data-campaign-ready','true');
 const photos=page.locator('[data-signature-archive] button:has([data-photo-caption]) [data-archive-image-state] img');
 await expect(photos).toHaveCount(4);
 const before=await photos.evaluateAll(images=>images.map(e=>{const i=e as HTMLImageElement;return {src:i.getAttribute('src'),complete:i.complete,naturalWidth:i.naturalWidth};}));
 for(const img of await photos.all()){
  const src=await img.getAttribute('src');const response=await request.get(new URL(src!,origin).href);expect(response.status()).toBe(200);expect(response.headers()['content-type']).toMatch(/^image\//);
  await img.scrollIntoViewIfNeeded();
  await expect.poll(()=>img.evaluate(e=>(e as HTMLImageElement).complete && (e as HTMLImageElement).naturalWidth>0)).toBe(true);
  await img.evaluate(e=>(e as HTMLImageElement).decode());
 }
 const after=await photos.evaluateAll(images=>images.map(e=>{const i=e as HTMLImageElement;return {src:i.getAttribute('src'),complete:i.complete,naturalWidth:i.naturalWidth,naturalHeight:i.naturalHeight,opacity:getComputedStyle(i).opacity};}));
 writeFileSync(test.info().outputPath('image-readiness.json'),JSON.stringify({before,after},null,2));
 await page.locator('[data-signature-archive]').screenshot({path:test.info().outputPath(`archive-${width}.png`)});
});

test('delayed archive photo has a loading state, then decodes without changing tile size',async({page})=>{
 let release!:()=>void;const pending=new Promise<void>(resolve=>{release=resolve;});
 await page.route('**/media/connect-atx-elite/7th-gold.webp',async route=>{await pending;await route.continue();});
 await page.goto(new URL('/c/connect-atx-elite',origin).href,{waitUntil:'domcontentloaded'});
 const frame=page.locator('[data-signature-archive] [data-archive-image-state]').nth(1);
 await frame.scrollIntoViewIfNeeded();await expect(frame).toHaveAttribute('data-archive-image-state','loading');
 await expect(frame.getByText('Loading photo…')).toBeVisible();const height=await frame.evaluate(el=>el.getBoundingClientRect().height);
 release();await expect(frame).toHaveAttribute('data-archive-image-state','ready');await frame.locator('img').evaluate(el=>(el as HTMLImageElement).decode());
 expect(Math.abs(await frame.evaluate(el=>el.getBoundingClientRect().height)-height)).toBeLessThan(1);
});
for(const failure of ['missing','corrupt'])test(`archive ${failure} image shows useful feedback and preserves gallery navigation`,async({page})=>{
 await page.route('**/media/connect-atx-elite/7th-gold.webp',route=>route.fulfill(failure==='missing'?{status:404,body:'missing'}:{status:200,contentType:'image/webp',body:'invalid-image-bytes'}));
 await page.goto(new URL('/c/connect-atx-elite',origin).href);
 await expect(page.locator('#campaign-app')).toHaveAttribute('data-campaign-ready','true');
 const frame=page.locator('[data-signature-archive] [data-archive-image-state]').nth(1);await frame.scrollIntoViewIfNeeded();
 await expect(frame).toHaveAttribute('data-archive-image-state','error');await expect(frame.getByRole('status')).toContainText('Photo unavailable');
 const tile=page.locator('[data-signature-archive] button:has([data-photo-caption])').nth(1);await tile.click();
 const gallery=page.locator('#flagship-gallery-dialog');await expect(gallery).toBeVisible();await expect(gallery.getByRole('status')).toContainText('couldn’t load');
 await gallery.getByRole('button',{name:/Next photo/}).click();
 await expect.poll(()=>gallery.locator('figure img').evaluate(el=>(el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth>0)).toBe(true);
});

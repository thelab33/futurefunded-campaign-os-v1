import {test,expect} from '@playwright/test';
import {writeFileSync} from 'node:fs';
const origin=new URL(process.env.FF_TEST_BASE_URL || 'http://127.0.0.1:3400');
if(origin.protocol!=='http:' || !['127.0.0.1','localhost','[::1]'].includes(origin.hostname))throw new Error('Loopback review only.');
for(const width of [320,390,768,1440])test(`opening composition at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:width===1440?900:844});
 await page.route('**/*',route=>new URL(route.request().url()).origin!==origin.origin || !['GET','HEAD'].includes(route.request().method())?route.abort():route.continue());
 await page.goto(new URL('/c/connect-atx-elite',origin).href);
 await expect(page.locator('#campaign-app')).toHaveAttribute('data-campaign-ready','true');
 await page.evaluate(()=>document.fonts.ready);
 const metrics=await page.evaluate(()=>{
  const box=(selector:string)=>{const e=document.querySelector(selector)!;const b=e.getBoundingClientRect();return {top:b.top+scrollY,height:b.height,width:b.width};};
  return {width:innerWidth,header:box('#campaign-app > header'),nameplate:box('[data-approved-introduction] > div:first-child'),introduction:box('[data-approved-introduction] > div:last-child'),giving:box('[data-contribution-ribbon]'),hero:box('#flagship-hero-media'),pageHeight:document.documentElement.scrollHeight};
 });
 writeFileSync(test.info().outputPath('measurements.json'),JSON.stringify(metrics,null,2));
 if(process.env.FF_DENSITY_CAPTURE!=='before'){
  expect(metrics.hero.top).toBeLessThan(width===1440?360:width===768?425:width===390?560:600);
  expect(metrics.hero.height / metrics.hero.width).toBeGreaterThan(0.3);
  for(const selector of ['[data-summary-give]','[data-more-gifts]','[data-header-donate]','[data-quick-gift]'])for(const e of await page.locator(selector).all())expect(await e.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  if(width===1440)expect(await page.locator('[data-summary-give]').evaluate(el=>{const range=document.createRange();range.selectNodeContents(el);return Array.from(range.getClientRects()).filter(r=>r.width>40).length;})).toBeLessThanOrEqual(1);
 }
 await page.screenshot({path:test.info().outputPath(`opening-${width}.png`)});
 if(width===1440||width===390)await page.screenshot({path:test.info().outputPath(`page-${width}.png`),fullPage:true});
});

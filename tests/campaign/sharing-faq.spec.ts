import {test,expect} from '@playwright/test';
const origin=new URL(process.env.FF_TEST_BASE_URL || 'http://127.0.0.1:3400');
if(origin.protocol!=='http:' || !['127.0.0.1','localhost','[::1]'].includes(origin.hostname))throw new Error('Loopback review only.');
for(const width of [320,390,768,1440])test(`sharing and expanded FAQ at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.route('**/*',route=>new URL(route.request().url()).origin!==origin.origin || !['GET','HEAD'].includes(route.request().method())?route.abort():route.continue());
 await page.goto(new URL('/c/connect-atx-elite',origin).href);await expect(page.locator('#campaign-app')).toHaveAttribute('data-campaign-ready','true');
 const rail=page.locator('[data-premium-relay]'),input=rail.locator('input');
 await input.focus();await expect(input).toBeFocused();expect(await input.evaluate(el=>(el as HTMLInputElement).selectionEnd)).toBeGreaterThan(0);
 if(width<640)await expect(input).toHaveCSS('font-size','16px');
 await expect(rail.locator('svg image')).toHaveCount(1);
 await input.evaluate(el=>{const field=el as HTMLInputElement;field.setSelectionRange(0,0);field.blur();});
 const copyBox=await rail.locator('[data-relay-link] button').boundingBox(),railBox=await rail.boundingBox();
 expect(copyBox!.x).toBeGreaterThanOrEqual(railBox!.x);expect(copyBox!.x+copyBox!.width).toBeLessThanOrEqual(railBox!.x+railBox!.width);
 if(width<640){const addressBox=await input.boundingBox();expect(copyBox!.y).toBeGreaterThanOrEqual(addressBox!.y+addressBox!.height);}
 await rail.screenshot({path:test.info().outputPath(`sharing-${width}.png`)});
 const desk=page.locator('#supporter-desk');
 for(const id of ['funding','giving','contact','faq']){
  const trigger=page.locator(`#support-topic-${id}`),panel=page.locator(`#support-panel-${id}`);
  await trigger.focus();await page.keyboard.press('Enter');await expect(trigger).toHaveAttribute('aria-expanded','true');await expect(panel).toBeVisible();
  expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  if(id==='faq'){
   for(const detail of await panel.locator('details').all()){
    const summary=detail.locator('summary');await summary.focus();await page.keyboard.press('Space');await expect(detail).toHaveAttribute('open','');
    const answer=detail.locator('p');await expect(answer).toBeVisible();await expect(answer).toHaveCSS('font-size','16px');
    expect(await answer.evaluate(el=>parseFloat(getComputedStyle(el).lineHeight))).toBeGreaterThanOrEqual(25);
    await page.keyboard.press('Space');await expect(detail).not.toHaveAttribute('open','');
   }
   await panel.locator('summary').first().click();await desk.screenshot({path:test.info().outputPath(`faq-${width}.png`)});
  }
  await trigger.focus();await page.keyboard.press('Space');await expect(trigger).toHaveAttribute('aria-expanded','false');await expect(panel).not.toBeVisible();
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

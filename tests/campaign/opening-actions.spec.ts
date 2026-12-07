import {test,expect} from '@playwright/test';
const origin=new URL(process.env.FF_TEST_BASE_URL || 'http://127.0.0.1:3400');
if(origin.protocol!=='http:' || !['127.0.0.1','localhost','[::1]'].includes(origin.hostname))throw new Error('Loopback review only.');
for(const width of [320,390,768,1024,1100,1440])test(`opening action clarity and custom gift at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.route('**/*',route=>new URL(route.request().url()).origin!==origin.origin || !['GET','HEAD'].includes(route.request().method())?route.abort():route.continue());
 await page.goto(new URL('/c/connect-atx-elite',origin).href);await expect(page.locator('#campaign-app')).toHaveAttribute('data-campaign-ready','true');
 const ribbon=page.locator('[data-contribution-ribbon]'),other=ribbon.getByRole('button',{name:'Other amounts',exact:true}),primary=ribbon.locator('[data-summary-give]');
 await expect(other).toHaveAccessibleDescription('Choose another suggested amount or enter a custom gift.');
 await expect(primary).toHaveText(/Review \$150 gift/);expect(await other.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
 expect(await other.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 await other.focus();await expect(other).toBeFocused();expect(await other.evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('solid');
 await page.keyboard.press('Enter');const dialog=page.locator('#campaign-detail-dialog');await expect(dialog).toBeVisible();
 await expect(dialog.getByRole('textbox',{name:'Custom gift amount in dollars',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Close campaign detail',exact:true}).click();await expect(dialog).not.toBeVisible();await expect(other).toBeFocused();
 const box=await ribbon.boundingBox();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width);
 if(width>=1100){const a=await primary.boundingBox(),b=await other.boundingBox();expect(Math.abs(a!.y-b!.y)).toBeLessThan(2);expect(b!.x-a!.x-a!.width).toBeGreaterThanOrEqual(12);}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.evaluate(()=>{(document.activeElement as HTMLElement)?.blur();window.scrollTo({top:0,behavior:'instant'});});
 await ribbon.screenshot({path:test.info().outputPath(`ribbon-${width}.png`)});
 if(width===390||width===1440)await page.screenshot({path:test.info().outputPath(`opening-${width}.png`)});
});

import {test,expect} from "@playwright/test";
const origin=new URL(process.env.FF_TEST_BASE_URL || "http://127.0.0.1:3400");
if(origin.protocol!=="http:" || !["localhost","127.0.0.1","[::1]"].includes(origin.hostname)) throw new Error("Use loopback HTTP only.");
for(const width of [320,390,768]) test(`mobile giving stays coordinated and clears closing controls at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:width===768?500:800});
 await page.route("**/*",route=>new URL(route.request().url()).origin!==origin.origin || !["GET","HEAD"].includes(route.request().method()) ? route.abort():route.continue());
 await page.goto(new URL("/c/connect-atx-elite",origin).href);
 await expect(page.locator("#campaign-app")).toHaveAttribute("data-campaign-ready","true");
 await page.locator('[data-quick-gift]').filter({hasText:'$75'}).click();
 const dock=page.locator('[data-mobile-gift-dock]');
 const hero=page.locator('#flagship-hero-media');
 await hero.evaluate(el=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY));
 await expect(dock).toBeVisible();
 const action=dock.getByRole('button',{name:'Review $75 gift',exact:true});
 await expect(action).toBeVisible();
 const colors=await action.evaluate(el=>({background:getComputedStyle(el).backgroundColor,color:getComputedStyle(el).color,height:el.getBoundingClientRect().height}));
 expect(colors.background).toBe('rgb(32, 37, 31)');expect(colors.color).toBe('rgb(250, 248, 241)');expect(colors.height).toBeGreaterThanOrEqual(44);
 await action.click();
 await expect(page.locator('#campaign-detail-dialog')).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.locator('#campaign-detail-dialog')).not.toBeVisible();
 for(const selector of ['[data-community-relay]','#supporter-desk','#campaign-app > footer']){
  await page.locator(selector).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await expect(dock).toHaveCount(0);
  const target=page.locator(selector).locator('button,a,summary').filter({visible:true}).first();
  await target.focus();await expect(target).toBeFocused();
  await expect.poll(()=>target.evaluate(el=>{const box=el.getBoundingClientRect();return box.top>=0 && box.bottom<=innerHeight;})).toBe(true);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.screenshot({path:test.info().outputPath(`mobile-close-${width}.png`),fullPage:true});
});

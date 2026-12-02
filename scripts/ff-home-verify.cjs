/* Local verification. Inquiry writes are mocked; all other non-GET requests blocked. */
const {chromium,expect}=require('@playwright/test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{QRCodeSVG}=require('qrcode.react');
const base=process.argv[2]||'http://127.0.0.1:3355';
const out=path.resolve(process.argv[3]||'home-verification-results');fs.mkdirSync(out,{recursive:true});
const report={checks:[],limitations:['Mocked inquiry responses do not certify server/database delivery.','Clipboard API mocked: manual permissions check remains.','Screen reader and native browser zoom require manual testing.','Production build must run separately.']};
async function check(name,fn){try{await fn();report.checks.push({name,status:'pass'});console.log('PASS '+name)}catch(e){report.checks.push({name,status:'fail',reason:e.message});console.log('FAIL '+name+': '+e.message)}}
(async()=>{const browser=await chromium.launch();try{
const context = await browser.newContext();
const submissions = [];
let mode = 'failure';
await context.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.__copiedText=text}},configurable:true}));
await context.route('**/*',async route=>{const req=route.request();
 if(req.method()==='POST'&&new URL(req.url()).pathname==='/api/platform/inquiries'){
  submissions.push(req.postDataJSON());await new Promise(r=>setTimeout(r,250));
  return route.fulfill({status:mode==='failure'?503:202,contentType:'application/json',body:JSON.stringify(mode==='failure'?{ok:false,message:'Mock service unavailable. Please retry.'}:{ok:true})});
 }
 if(!['GET','HEAD','OPTIONS'].includes(req.method()))return route.abort();return route.continue();
});
const page=await context.newPage();page.setDefaultTimeout(10000);await page.goto(base);await page.locator('#support').waitFor();
const share=page.locator('#support');let url;
await check('Sharing link / Copy / Email / QR encode one destination',async()=>{
 await expect(share.getByLabel('Featured campaign link',{exact:true})).toHaveValue(/^https?:/);
 url=await share.getByLabel('Featured campaign link',{exact:true}).inputValue();const u=new URL(url);assert.equal(u.pathname,'/c/connect-atx-elite');assert.ok(['https:','http:'].includes(u.protocol));
 await share.getByRole('button',{name:'Copy',exact:true}).click();assert.equal(await page.evaluate(()=>window.__copiedText),url);
 const email=new URL(await share.getByRole('link',{name:'Email',exact:true}).getAttribute('href'));assert.equal(email.searchParams.get('body'),url);
 const expected=renderToStaticMarkup(React.createElement(QRCodeSVG,{value:url,size:88,marginSize:4,level:'M'}));
 const d=[...expected.matchAll(/<path[^>]*\sd="([^"]*)"/g)].map(m=>m[1]);
 assert.deepEqual(await share.locator('svg[role="img"] path').evaluateAll(es=>es.map(e=>e.getAttribute('d'))),d);
 report.sharing={destination:url,publicHttps:u.protocol==='https:'&&!['localhost','127.0.0.1','[::1]'].includes(u.hostname)};
});
await check('Inquiry failure, pending, retained data, retry IDs and success',async()=>{
 await page.getByRole('button',{name:'Request a walkthrough',exact:true}).first().click();const dialog=page.getByRole('dialog');
 const submit=dialog.getByRole('button',{name:'Discuss your campaign',exact:true});
 assert.ok(await submit.isEnabled(),'Inquiry unavailable in this configuration; enable local-preview for mocked UI checks');
 await submit.click();assert.equal(submissions.length,0,'Native validation must block empty form');
 await dialog.getByLabel('Your name',{exact:true}).fill('Verification Example');await dialog.getByLabel('Email',{exact:true}).fill('example@example.invalid');await dialog.getByLabel('Organization',{exact:true}).fill('Verification Organization');await dialog.getByLabel('Organization type',{exact:true}).selectOption('School or PTA');await dialog.getByRole('checkbox').check();
 await submit.click();await dialog.getByRole('button',{name:'Saving…',exact:true}).waitFor();assert.equal(await dialog.getByRole('button',{name:'Saving…',exact:true}).isEnabled(),false);await dialog.getByRole('alert').waitFor();
 assert.equal(await dialog.getByLabel('Your name',{exact:true}).inputValue(),'Verification Example');
 await submit.click();await expect(submit).toBeEnabled();assert.equal(submissions[0].requestId,submissions[1]?.requestId);
 await dialog.getByLabel('What are you planning?',{exact:true}).fill('Revised demonstration request');mode='success';await submit.click();await dialog.getByRole('status').filter({hasText:'Your request was saved.'}).waitFor();assert.notEqual(submissions[0].requestId,submissions.at(-1).requestId);
 await page.keyboard.press('Escape');
});
await check('Organizer sign-in route is reachable without submitting credentials',async()=>{
 const p=await context.newPage();const response=await p.goto(new URL('/organizer/connect-atx-elite',base).href);assert.equal(response.status(),200);const text=await p.locator('main').innerText();report.organizer={configured:!text.includes('sign-in is not configured'),destination:await p.url()};assert.ok(text.includes('Organizer')||text.includes('organizer'));await p.close();
});
await check('Visible text contrast, ordinary desktop homepage',async()=>{
 await page.reload();await page.evaluate(()=>document.fonts.ready);
 const measured=await page.evaluate(()=>{
 const rgb=s=>{const m=s.match(/^rgba?\(([^)]+)\)/);return m?m[1].split(',').map(Number):null};
 const lum=c=>{const v=c.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
 const results=[],skips=[];
 for(const el of document.querySelectorAll('main *,header *,footer *')){
  if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||el.closest('svg,[disabled]'))continue;
  const s=getComputedStyle(el),r=el.getBoundingClientRect();if(!r.width||!r.height||s.visibility==='hidden')continue;
  let bg=[255,255,255],ok=true;const chain=[];for(let n=el;n;n=n.parentElement)chain.unshift(n);
  for(const n of chain){const st=getComputedStyle(n);if(st.backgroundImage!=='none'||Number(st.opacity)<1){ok=false;break}const c=rgb(st.backgroundColor);if(!c){ok=false;break}const a=c.length>3?c[3]:1;bg=bg.map((v,i)=>v*(1-a)+c[i]*a)}
  const fg=rgb(s.color);if(!ok||!fg||fg.length>3&&fg[3]<1){skips.push(el.tagName);continue}
  const ratio=(Math.max(lum(fg),lum(bg))+.05)/(Math.min(lum(fg),lum(bg))+.05);const px=parseFloat(s.fontSize),bold=parseInt(s.fontWeight)>=700;const threshold=px>=24||bold&&px>=18.6667?3:4.5;
  results.push({text:el.textContent.trim().slice(0,70),ratio,threshold});
 }return {results,skips};
 });report.contrast=measured;assert.deepEqual(measured.results.filter(x=>x.ratio<x.threshold).map(x=>({text:x.text,ratio:x.ratio})),[]);
});
await context.close();
}finally{await browser.close();report.status=report.checks.some(c=>c.status==='fail')?'needs-review':'checks-passed';fs.writeFileSync(path.join(out,'verification-report.json'),JSON.stringify(report,null,2));console.log('Report: '+out);if(report.status!=='checks-passed')process.exitCode=1}})().catch(e=>{console.error(e);process.exitCode=1});

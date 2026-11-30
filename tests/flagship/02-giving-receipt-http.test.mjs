import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID, createHmac } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, writeFile, copyFile, realpath, rm, symlink } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, expect } from "@playwright/test";
import { Pool } from "pg";
import disposable from "../organizer/disposable-postgres.cjs";

const root = process.cwd();
const { withDisposablePostgres } = disposable;
const copied = [
  "src/app/receipt/page.tsx", "src/app/c/[slug]/gift/page.tsx", "src/app/api/donations/receipt/route.ts",
  "src/components/campaign/checkout/ReceiptRecoveryForm.tsx", "src/components/campaign/checkout/GiftReturn.tsx", "src/components/campaign/checkout/GiftReturn.module.css",
  "src/domain/campaigns/receipt-url.ts", "src/server/donations/receipt-policy.ts", "src/server/donations/receipt-recovery.ts", "src/server/donations/protocol.ts",
  "src/server/donations/live/protocol.ts", "src/server/connect-payments-sandbox/protocol.ts", "src/server/connect-payments-sandbox/store.ts",
  "src/server/connect-payments-sandbox/test-fixture.ts", "src/server/connect-payments-sandbox/handlers.ts", "src/server/connect-payments-sandbox/recovery.ts",
];
async function port() {
  const server = createServer(); server.listen(0,"127.0.0.1"); await once(server,"listening");
  const value=server.address().port; await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve())); return value;
}
async function deadline(work,ms,label) {
  const signal=AbortSignal.timeout(ms);
  return Promise.race([work,once(signal,"abort").then(()=>{throw new Error(`${label} timed out`);})]);
}

test("Receipt HTTP and browser: real Next routes and isolated PostgreSQL; synthetic provider and publication boundary",{timeout:240000},async t=>{
 await withDisposablePostgres(async config=>{
  const admin=new Pool(config); let browser, child, temporary, exited; let output="";
  const slug="community-one", attempt=randomUUID(), reservation=randomUUID(), secret=randomBytes(32).toString("hex");
  try {
   const p=await port(), origin=`http://127.0.0.1:${p}`;
   await admin.query(await readFile(path.join(root,"db/migrations/donations-connect-test.sql"),"utf8"));
   await admin.query(`CREATE ROLE fixture_receipt_runtime LOGIN;
    GRANT USAGE ON SCHEMA ff_donations_connect_test TO fixture_receipt_runtime;
    GRANT SELECT ON ff_donations_connect_test.attempts TO fixture_receipt_runtime;
    GRANT SELECT,INSERT,UPDATE ON ff_donations_connect_test.rate_limits TO fixture_receipt_runtime;
    INSERT INTO ff_donations_connect_test.campaigns VALUES ('org-one','community-one','acct_One');`);
   await admin.query(`INSERT INTO ff_donations_connect_test.attempts(id,tenant_id,campaign_slug,stripe_account,platform_account,reservation_id,request_token,details_hash,amount_cents,donor_name,donor_email,anonymous,origin,stripe_form,expires_at,payment_intent_id,charge_id,state,gross_cents,verified_at)
     VALUES($1,'org-one',$2,'acct_One','acct_Platform',$3,$4,$5,7500,'','',true,$6,'',now()+interval '1 hour','pi_Fixture','ch_Fixture','paid',7500,now())`,[attempt,slug,reservation,randomUUID(),"a".repeat(64),origin]);
   assert.match(config.host,/^\/tmp\/ff-authority-[A-Za-z0-9]+$/);
   const db=new URL("postgresql://fixture_receipt_runtime@localhost/postgres");db.searchParams.set("host",config.host);db.searchParams.set("port",String(config.port));
   await mkdir(path.join(root,".next"),{recursive:true}); temporary=await mkdtemp(path.join(root,".next/ff-receipt-http-"));
   async function write(name,content){const file=path.join(temporary,name);await mkdir(path.dirname(file),{recursive:true});await writeFile(file,content);}
   for(const name of copied){const dest=path.join(temporary,name);await mkdir(path.dirname(dest),{recursive:true});await copyFile(path.join(root,name),dest);}
   await symlink(path.join(root,"node_modules"),path.join(temporary,"node_modules"));
   await copyFile(path.join(root,"package.json"),path.join(temporary,"package.json"));
   await copyFile(path.join(root,"tsconfig.json"),path.join(temporary,"tsconfig.json"));
   const modules=await realpath(path.join(root,"node_modules"));let bundlerRoot=temporary;while(!modules.startsWith(bundlerRoot+path.sep))bundlerRoot=path.dirname(bundlerRoot);
   await write("next.config.ts",`export default { devIndicators:false, turbopack:{root:${JSON.stringify(bundlerRoot)}} };`);
   // Minimal layout avoids Google-font downloads. Actual receipt components/routes above are unmodified.
   await write("src/app/layout.tsx",'import type {ReactNode} from "react"; export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body style={{margin:0}}>{children}</body></html>;}');
   await write("src/app/page.tsx",'export default function Home(){return <main>Fixture home</main>;}');
   await write("src/server/donations/runtime-policy.ts",'export function donationRuntime(){return "hosted-connect";}');
   await write("src/server/connect-payments-sandbox/config.ts",`export function baseSettings(){return {origin:process.env.FF_RECEIPT_FIXTURE_ORIGIN!,secret:process.env.FF_RECEIPT_FIXTURE_SECRET!,databaseUrl:process.env.FF_RECEIPT_FIXTURE_DB!,platform:"acct_Platform",key:"fixture-only",webhookSecret:"fixture-only"};}`);
   // No actual provider calls: the fixture refuses all operations except the exact charge read.
   await write("src/server/connect-payments-sandbox/stripe.ts",`export async function stripeRequest(s:{account:string},route:string){if(s.account!=="acct_One"||route!=="/v1/charges/ch_Fixture")throw Error("Unexpected provider access");return {object:"charge",id:"ch_Fixture",payment_intent:"pi_Fixture",livemode:false,paid:true,captured:true,currency:"usd",amount:7500,amount_captured:7500,receipt_url:"https://pay.stripe.com/receipts/payment/Fixture123"};}
    export function checkoutURL(v:unknown){return typeof v==="string"&&v.startsWith("https://checkout.stripe.com/");}
    export function verifyAccount(){throw Error("Unexpected provider operation");} export function assertSession(){throw Error("Unexpected session operation");} export function paymentProjection(){throw Error("Unexpected projection operation");} export function sessionForm(){throw Error("Unexpected session form");}`);
   await write("src/server/donations/live/config.ts",'export function liveCheckoutSettings(){return null;}');
   await write("src/server/donations/live/store.ts",'export function receiptRecord(){throw Error("Live access forbidden in fixture");}');
   await write("src/server/donations/live/stripe.ts",'export function stripeRequest(){throw Error("Live access forbidden in fixture");} export function verifyAccount(){throw Error("Live access forbidden in fixture");}');
   await write("src/server/donations/live/public.ts",'export function publicGivingDetails(){return null;}');
   // Model publication unavailable in the fixture, not a fresh test of the real publication resolver.
   await write("src/server/campaigns/public-resolution.ts",'import {existsSync} from "node:fs"; export async function resolvePublicCampaign(slug:string){return slug==="community-one"&&!existsSync(process.env.FF_RECEIPT_FIXTURE_WITHDRAWN!)?{state:"published",persisted:true,campaign:{organization:"Community One",slug,capabilities:{donations:true}}}:{state:"withdrawn"};}');
   await write("src/app/api/donations/status/route.ts",'export {statusGET as GET} from "@/server/connect-payments-sandbox/handlers";');
   const marker=path.join(temporary,"withdrawn");
   child=spawn(process.execPath,[path.join(root,"node_modules/next/dist/bin/next"),"dev","--turbopack","--hostname","127.0.0.1","--port",String(p)],{cwd:temporary,detached:true,env:{PATH:process.env.PATH,HOME:temporary,NODE_ENV:"development",NEXT_TELEMETRY_DISABLED:"1",RAYON_NUM_THREADS:"2",FF_RECEIPT_FIXTURE_ORIGIN:origin,FF_RECEIPT_FIXTURE_DB:db.href,FF_RECEIPT_FIXTURE_SECRET:secret,FF_RECEIPT_FIXTURE_WITHDRAWN:marker,FF_LIVE_CHECKOUT_ENABLED:"0"},stdio:["ignore","pipe","pipe"]});
   exited=once(child,"exit");
   for(const stream of [child.stdout,child.stderr])stream.on("data",chunk=>{output=(output+chunk).slice(-6000);});
   for(let i=0;i<150&&!output.includes("Ready in");i++){assert.equal(child.exitCode,null);assert.equal(child.signalCode,null);await delay(200);}
   assert.match(output,/Ready in/);
   browser=await chromium.launch({headless:true,timeout:15000});
   const owner=await browser.newContext();owner.setDefaultTimeout(15000);owner.setDefaultNavigationTimeout(25000);
   const visitor=await browser.newContext();visitor.setDefaultTimeout(15000);visitor.setDefaultNavigationTimeout(25000);
   const cookie=attempt+"."+createHmac("sha256",secret).update("connect-gift-return:"+attempt).digest("hex");
   await owner.addCookies([{name:"ff_connect_test_gift",value:cookie,url:origin,httpOnly:true,sameSite:"Lax"}]);
   const giftPath=`/c/${slug}/gift?attempt=${attempt}`;
   const page=await owner.newPage();await page.goto(origin+giftPath);
   await expect(page.getByRole("heading",{name:"Your test gift is confirmed."})).toBeVisible({timeout:25000});
   await page.getByRole("button",{name:"Find test receipt"}).click();
   const codeField=page.getByLabel("Private receipt recovery code");await expect(codeField).toBeVisible({timeout:20000});
   const code=await codeField.inputValue();assert.ok(code.startsWith("ffr1.test."));
   await expect(page.getByRole("link",{name:"Open Stripe test receipt"})).toHaveAttribute("href","https://pay.stripe.com/receipts/payment/Fixture123");
   const receiptRequest=(context,data,requestOrigin=origin)=>context.request.post(origin+"/api/donations/receipt",{data,headers:{origin:requestOrigin},timeout:15000});
   assert.equal((await receiptRequest(visitor,{campaign:slug,attempt})).status(),404);
   assert.equal((await receiptRequest(owner,{campaign:"community-two",attempt})).status(),404);
   assert.equal((await receiptRequest(visitor,{recoveryCode:code},"https://foreign.invalid")).status(),403);
   assert.equal((await receiptRequest(visitor,{recoveryCode:code.slice(0,-1)+(code.endsWith("0")?"1":"0")})).status(),404);
   await writeFile(marker,"withdrawn");
   await page.goto(origin+giftPath);await expect(page.getByRole("heading",{name:"Your test gift is confirmed."})).toBeVisible({timeout:25000});
   await expect(page.getByRole("link",{name:"Back to FutureFunded"})).toBeVisible();
   assert.equal((await visitor.request.get(origin+giftPath,{timeout:20000})).status(),404);
   await page.getByRole("button",{name:"Find test receipt"}).click();await expect(page.getByLabel("Private receipt recovery code")).toBeVisible({timeout:20000});
   const recovery=await visitor.newPage();await recovery.goto(origin+"/receipt");
   for(const width of [320,390,768,1440]){
    await recovery.setViewportSize({width,height:900});
    await expect(recovery.getByRole("heading",{name:"Recover a payment receipt."})).toBeVisible();
    assert.equal(await recovery.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`overflow at ${width}`);
    const box=await recovery.getByRole("button",{name:"Find receipt"}).boundingBox();assert.ok(box&&box.height>=44&&box.width>=44);
   }
   await recovery.getByLabel("Private recovery code").fill(code);
   const responsePromise=recovery.waitForResponse(r=>r.url()===origin+"/api/donations/receipt"&&r.request().method()==="POST",{timeout:20000});
   await recovery.getByRole("button",{name:"Find receipt"}).click();const response=await responsePromise;
   assert.equal(response.status(),200);assert.match(response.headers()["cache-control"],/no-store/);
   const body=await response.json();assert.equal(body.mode,"test");assert.equal(Object.hasOwn(body,"recoveryCode"),false);
   await expect(recovery.getByRole("link",{name:"Open Stripe receipt"})).toBeVisible();
   await expect(recovery.getByLabel("Private recovery code")).toHaveValue("");
   assert.equal((await visitor.cookies()).some(c=>c.name==="ff_connect_test_gift"),false);
   const count=await admin.query("SELECT hits FROM ff_donations_connect_test.rate_limits WHERE key=$1",["receipt:"+attempt]);assert.equal(count.rows[0].hits,3);
   t.diagnostic("Actual Next gift/receipt routes and restricted PostgreSQL receipt reads passed; provider and publication state were synthetic. Four recovery viewports checked.");
  }finally{
   if(browser)await deadline(browser.close(),8000,"Browser shutdown").catch(()=>{});
   if(child&&child.exitCode===null&&child.signalCode===null){try{process.kill(-child.pid,"SIGTERM");}catch{}try{await deadline(exited,8000,"Next shutdown");}catch{try{process.kill(-child.pid,"SIGKILL");}catch{}await deadline(exited,4000,"Next forced shutdown").catch(()=>{});}}
   await admin.end();if(temporary)await rm(temporary,{recursive:true,force:true});
  }
 });
});

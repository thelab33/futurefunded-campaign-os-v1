"use client";
import { useState, useRef } from "react";
const slug="futurefunded-sandbox", path="/sandbox-payment-test", key="ff-sandbox-payment-token-v1";
const isUUID=(v:string)=>/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
function redirectCheckout(value:unknown){
  if(typeof value!=="string")throw Error("Missing checkout destination.");
  const u=new URL(value,location.origin);
  if(u.origin===location.origin&&u.pathname===path&&isUUID(u.searchParams.get("attempt")??"")){location.assign(u.href);return;}
  if(u.protocol==="https:"&&u.hostname==="checkout.stripe.com"&&!u.port&&!u.username&&!u.password){location.assign(u.href);return;}
  throw Error("Checkout destination rejected.");
}
export function SandboxPaymentTest({ready}:{ready:boolean}){
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[status,setStatus]=useState<{state:string;amountCents:number;refundedCents:number;verified:boolean}|null>(null);
  const lock=useRef(false);
  async function run(action:"start"|"refresh"|"recover"){
    if(lock.current)return;lock.current=true;setBusy(true);setMessage("");
    try{
      if(action==="refresh"){
        const attempt=new URLSearchParams(location.search).get("attempt");
        const url=attempt&&isUUID(attempt)?`/api/donations/status?campaign=${slug}&attempt=${encodeURIComponent(attempt)}`:`/api/donations/recovery?campaign=${slug}`;
        const r=await fetch(url,{cache:"no-store"});const body=await r.json();
        if(!r.ok||!body.ok)throw Error("Status unavailable. Use the browser that started the test.");
        const g=body.gift;
        if(!g){setStatus(null);setMessage("No owned test attempt found.");return;}
        if(g.campaign!==slug||g.amountCents!==100||typeof g.verified!=="boolean"||!Number.isSafeInteger(g.refundedCents)||!['pending','paid','refunded','expired','failed','disputed'].includes(g.state))throw Error("Unexpected test ledger response.");
        setStatus({state:g.state,amountCents:g.amountCents,refundedCents:g.refundedCents,verified:g.verified});return;
      }
      if(!ready)throw Error("Test account assignment and readiness are required.");
      let token=sessionStorage.getItem(key);if(!token||!isUUID(token)){token=crypto.randomUUID();sessionStorage.setItem(key,token);}
      const payload=action==="start"?{campaignSlug:slug,amountCents:100,purposeId:"shared-season-fund",frequency:"one_time",donorName:"",donorEmail:"",anonymous:true,sourceRef:"sandbox-fixture",sourceChannel:"local-test",requestToken:token}:{campaignSlug:slug};
      const r=await fetch(action==="start"?"/api/donations/checkout":"/api/donations/recovery",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const body=await r.json();if(!r.ok||body.ok!==true||body.mode!=="test")throw Error("Checkout unavailable. Preserve this tab and retry the same test request.");
      redirectCheckout(body.checkout?.url??body.checkout?.returnUrl);
    }catch(e){setMessage(e instanceof Error?e.message:"Test request failed.");}finally{lock.current=false;setBusy(false);}
  }
  return <main style={{maxWidth:640,margin:"64px auto",padding:24,fontFamily:"system-ui",lineHeight:1.6}}>
    <p>FUTUREFUNDED · DEVELOPMENT ONLY</p><h1>Sandbox payment test</h1><p>Existing Candidate A. No real money. Connect ATX Elite is excluded from local checkout.</p>
    <h2>$1.00 test gift</h2><p>{ready?"Test recipient ready.":"Test recipient not ready. Checkout remains blocked."}</p>
    <div style={{display:"flex",gap:12,flexWrap:"wrap"}}><button style={{minHeight:44}} disabled={!ready||busy} onClick={()=>void run("start")}>Start or retry test gift</button><button style={{minHeight:44}} disabled={!ready||busy} onClick={()=>void run("recover")}>Recover existing checkout</button><button style={{minHeight:44}} disabled={busy} onClick={()=>void run("refresh")}>Refresh ledger status</button></div>
    <p role="status" aria-live="polite">{busy?"Checking…":message}</p>{status&&<section aria-label="Test donation status"><h2>{status.state}</h2><p>Amount: $1.00 · Refunded: ${(status.refundedCents/100).toFixed(2)}</p><p>{status.verified?"Verified ledger projection":"Awaiting verified provider event"}</p></section>}
    <p>Keep this tab for retries. Returning from Stripe does not confirm payment. The ledger is authoritative.</p>
  </main>;
}

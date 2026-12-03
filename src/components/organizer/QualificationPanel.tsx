"use client";
import {useState} from "react";
export function QualificationPanel({slug,initialAttempt}:{slug:string;initialAttempt:string}){
 const [attempt,setAttempt]=useState(initialAttempt),[output,setOutput]=useState("Refresh readiness to validate the existing account mapping."),[busy,setBusy]=useState(false),[amount,setAmount]=useState(500),[refund,setRefund]=useState(200),[receipt,setReceipt]=useState<string|null>(null);
 const endpoint=`/api/organizer/${encodeURIComponent(slug)}/qualification`;
 async function request(action:string){if(busy)return;setBusy(true);try{
  const key=`ff-q:${slug}:${action}:${action==="checkout"?amount:attempt+":"+refund}`;
  let token=sessionStorage.getItem(key);if(!token){token=crypto.randomUUID();sessionStorage.setItem(key,token);}
  const body=action==="checkout"?{action,amountCents:amount,requestToken:token}:action==="refund"?{action,attempt,amountCents:refund,requestToken:token}:{action,attempt};
  const path=action==="readiness"?endpoint:action==="status"?endpoint+"?attempt="+encodeURIComponent(attempt):endpoint;
  const response=await fetch(path,{method:["readiness","status"].includes(action)?"GET":"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},body:["readiness","status"].includes(action)?undefined:JSON.stringify(body),signal:AbortSignal.timeout(55000)});
  const data=await response.json();setOutput(JSON.stringify(data,null,2));
  if(!response.ok||data.ok!==true)return;
  if(data.attemptId)setAttempt(data.attemptId);
  if(typeof data.receiptURL==="string"&&data.receiptURL.startsWith("https://pay.stripe.com/"))setReceipt(data.receiptURL);
  if(typeof data.url==="string"&&/^https:\/\/checkout\.stripe\.com\//.test(data.url))location.assign(data.url);
 }catch{setOutput("Request could not be confirmed. Retain the same amount and request token when retrying; inspect Stripe if uncertain.");}finally{setBusy(false);}}
 return <section><p><strong>Test payments only. No real funds, donations or payouts.</strong> This workspace uses your retained test organization. Its totals never enter public live progress.</p>
 <p>1. Refresh readiness. 2. Start a $5 test checkout. 3. Return here and refresh the attempt until a genuine webhook verifies it. 4. Retrieve and email the test receipt. 5. Refund $2, then the remaining $3, checking webhook results each time.</p>
 <fieldset disabled={busy}><legend>Financial qualification</legend>
 <button onClick={()=>void request("readiness")}>Refresh readiness and test report</button>
 <p><label>Test checkout amount in cents (100–1000) <input type="number" min={100} max={1000} value={amount} onChange={e=>setAmount(Number(e.target.value))}/></label> <button onClick={()=>void request("checkout")}>Open Stripe test checkout</button></p>
 <p><label>Attempt reference <input value={attempt} onChange={e=>setAttempt(e.target.value)} size={40}/></label> <button onClick={()=>void request("status")}>Refresh attempt and webhook events</button></p>
 <p><button disabled={!attempt} onClick={()=>void request("receipt")}>Retrieve test receipt</button> <button disabled={!attempt} onClick={()=>void request("email")}>Email test receipt to Angel</button></p>
 <p><label>Refund amount in cents <input type="number" min={1} max={1000} value={refund} onChange={e=>setRefund(Number(e.target.value))}/></label> <button disabled={!attempt} onClick={()=>{if(confirm("Refund this amount on the existing TEST payment?"))void request("refund");}}>Issue test refund</button></p>
 </fieldset>{receipt&&<p><a href={receipt} target="_blank" rel="noreferrer">Open Stripe test receipt</a></p>}<pre role="status" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{output}</pre><p>Email API acceptance is not mailbox delivery. Test funds are not a payout. Retain the owner-side results and received email for acceptance.</p></section>;
}

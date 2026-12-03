"use client";
import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import styles from "./finances.module.css";
type Transaction={reference:string;state:string;grossCents:number;remainingPrincipalCents:number};
export function FinancialActions({slug,transactions}:{slug:string;transactions:Transaction[]}) {
 const router=useRouter(),rows=transactions.filter(t=>t.grossCents>0);
 const [reference,setReference]=useState(rows[0]?.reference??""),[amount,setAmount]=useState(""),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[receipt,setReceipt]=useState("");
 const flight=useRef(false),intent=useRef<{details:string;token:string}|null>(null);const [locked,setLocked]=useState(false);
 const row=rows.find(t=>t.reference===reference);
 const storageKey=`ff-financial-request:${slug}`;
 useEffect(()=>{let cancelled=false;queueMicrotask(()=>{if(cancelled)return;try{const saved=sessionStorage.getItem(storageKey);if(!saved)return;const retained=JSON.parse(saved),details=JSON.parse(retained.details);if(!["refund","receipt-email"].includes(details.action)||!transactions.some(t=>t.reference===details.reference)||! /^[a-f0-9-]{36}$/i.test(retained.token))return;intent.current=retained;setReference(details.reference);if(details.action==="refund"){setAmount((details.amountCents/100).toFixed(2));setConfirmed(true);}setLocked(true);setMessage("An earlier financial request is retained. Retry its original action to inspect or finish it.");}catch{setMessage("A retained financial request needs review before another mutation.");setLocked(true);}});return()=>{cancelled=true;};},[storageKey,transactions]);

 async function run(action:"receipt"|"refund"|"reconcile"|"receipt-email") {
  if(flight.current||!row)return;
  const match=/^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(amount.trim()),cents=match?Number(match[1])*100+Number((match[2]??"").padEnd(2,"0")):0;
  if(action==="refund"&&(!confirmed||cents<1||cents>row.remainingPrincipalCents)){setMessage("Confirm an amount within the remaining principal.");return;}
  const details=JSON.stringify({action,reference,...(action==="refund"?{amountCents:cents}:{})});
  const mutation=action==="refund"||action==="receipt-email";
  if(mutation&&locked&&intent.current?.details!==details){setMessage("Resolve the previous request using its original details before starting another mutation.");return;}
  if(mutation&&(!intent.current||intent.current.details!==details)){intent.current={details,token:crypto.randomUUID()};try{sessionStorage.setItem(storageKey,JSON.stringify(intent.current));}catch{setMessage("Financial request storage is unavailable. Restore browser storage before starting a mutation.");return;}}
  flight.current=true;setBusy(true);setMessage("");setReceipt("");if(action==="refund"||action==="receipt-email")setLocked(true);
  try{
   const response=await fetch(`/api/organizer/${encodeURIComponent(slug)}/finances`,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({...JSON.parse(details),...(["refund","receipt-email"].includes(action)?{requestToken:intent.current!.token}:{})}),signal:AbortSignal.timeout(55000)});
   const body=await response.json();if(!response.ok||!body.ok){if([400,403,404,415].includes(response.status)){setLocked(false);intent.current=null;sessionStorage.removeItem(storageKey);}throw new Error(body.error?.message??"Operation unavailable. Retry with the same details.");}
   if(body.mode!=="test")throw new Error("The financial environment could not be verified.");
   if(action==="receipt"){const u=new URL(body.receiptURL);if(u.protocol!=="https:"||u.hostname!=="pay.stripe.com"||u.port||u.username||u.password)throw new Error("Receipt destination could not be verified.");setReceipt(u.href);setMessage("Provider receipt verified. Email delivery is separate.");}
   else if(action==="refund")setMessage("Refund request recorded by the provider. Refresh the ledger after the verified webhook arrives.");
   else if(action==="reconcile")setMessage(body.reconciled?"Provider and ledger principal amounts match. Fees and payouts are separate.":"Provider and ledger differ. Wait for webhook processing and reconcile again.");
   else setMessage(body.emailDelivered?"Receipt email delivery confirmed.":"Receipt accepted; delivery is not yet confirmed. Repeat the same action to check.");
   if(mutation&&(action!=="receipt-email"||body.emailDelivered)){setLocked(false);intent.current=null;sessionStorage.removeItem(storageKey);setConfirmed(false);}router.refresh();
  }catch(error){setMessage(error instanceof Error?error.message:"Inspect the existing transaction before retrying.");}finally{flight.current=false;setBusy(false);}
 }
 if(!rows.length)return null;
 return <section className={styles.actions} aria-labelledby="financial-actions-title"><h2 id="financial-actions-title">Manage a transaction</h2><p>Test mode — no real money. Financial ownership is checked for every action.</p><label>Transaction<select value={reference} disabled={busy||locked} onChange={e=>{setReference(e.target.value);setConfirmed(false);setAmount("");setReceipt("");setMessage("");}}>{rows.map(t=><option key={t.reference} value={t.reference}>{t.reference} · {t.state} · ${(t.remainingPrincipalCents/100).toFixed(2)} remaining</option>)}</select></label><div className={styles.actionButtons}><button type="button" disabled={busy} onClick={()=>void run("receipt")}>Open verified receipt</button><button type="button" disabled={busy} onClick={()=>void run("reconcile")}>Reconcile with Stripe</button><button type="button" disabled={busy} onClick={()=>void run("receipt-email")}>Send or check test receipt email</button></div><fieldset disabled={busy}><legend>Partial or full refund</legend><label>Refund amount (USD)<input inputMode="decimal" value={amount} disabled={locked} onChange={e=>setAmount(e.target.value)} placeholder="0.50"/></label><button type="button" disabled={locked||!row?.remainingPrincipalCents} onClick={()=>setAmount(((row?.remainingPrincipalCents??0)/100).toFixed(2))}>Use remaining principal</button><label><input type="checkbox" checked={confirmed} disabled={locked} onChange={e=>setConfirmed(e.target.checked)}/>I confirm this refund to the original payment method.</label><button type="button" disabled={busy||!confirmed} onClick={()=>void run("refund")}>{busy?"Processing…":locked?"Retry the same refund":"Request refund"}</button></fieldset><button type="button" disabled={busy} onClick={()=>router.refresh()}>Refresh ledger</button><p role="status" aria-live="polite">{message}</p>{receipt&&<a href={receipt} target="_blank" rel="noopener noreferrer">Open Stripe receipt (new tab)</a>}</section>;
}

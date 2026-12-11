"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { safeReceiptURL } from "@/domain/campaigns/receipt-url";
import styles from "./GiftReturn.module.css";
export function ReceiptRecoveryForm({mode}:{mode:"live"|"test"|"unavailable"}) {
  const [code,setCode]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [receipt,setReceipt]=useState<string|null>(null);
  const lock=useRef(false);
  const successHeading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{if(receipt)successHeading.current?.focus();},[receipt]);
  async function recover(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(lock.current||!code.trim()||mode==="unavailable")return;
    lock.current=true;
    setBusy(true);setReceipt(null);setMessage("");
    try {
      const response=await fetch("/api/donations/receipt",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recoveryCode:code.trim()}),cache:"no-store",signal:AbortSignal.timeout(20000)});
      const result=await response.json();
      const url=safeReceiptURL(result.receiptURL);
      if(!response.ok||result.ok!==true||result.mode!==mode||!url)throw new Error("Receipt recovery unavailable");
      setReceipt(url);setCode("");setMessage("");
    } catch (error) { setMessage(error instanceof DOMException && (error.name==="TimeoutError"||error.name==="AbortError") ? "Receipt lookup timed out. Please try again." : "Receipt recovery is unavailable. Check your saved code or contact the organization that received your gift."); }
    finally { lock.current=false;setBusy(false); }
  }
  return (
    <main className={styles.page}>
      <Link prefetch={false} className={styles.brand} href="/">FutureFunded<span>Donor support</span></Link>
      <section className={styles.card} aria-labelledby="recovery-title">
        <p className={styles.eyebrow}>{mode==="test"?"Test mode · No real money":"Private receipt access"}</p>
        <h1 id="recovery-title" ref={successHeading} tabIndex={-1}>{receipt?"Your receipt is ready.":"Recover a payment receipt."}</h1>
        {receipt ? <div className={styles.actions}>
          <p role="status" className={styles.message}>Your receipt link has been verified. You can now view your payment receipt securely. This does not verify email delivery.</p>
          <a className={styles.primary} href={receipt} rel="noreferrer" referrerPolicy="no-referrer">Open Stripe receipt <span aria-hidden="true">→</span></a>
          <button type="button" onClick={()=>{setReceipt(null);setMessage("");}}>Recover another receipt</button>
        </div> : <>
          <p className={styles.message}>Enter the private recovery code you saved from your gift confirmation. A checkout reference alone cannot unlock a receipt.</p>
          {mode==="unavailable"?<p role="status">Receipt recovery is unavailable in this environment.</p>:<form onSubmit={recover} className={styles.actions} autoComplete="off" aria-busy={busy}>
            <div className={styles.recovery}><label htmlFor="receipt-code">Private recovery code</label><textarea id="receipt-code" value={code} onChange={event=>setCode(event.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={220} rows={3} required disabled={busy}/></div>
            <button type="submit" className={styles.primary} disabled={busy||!code.trim()}>{busy?"Checking receipt…":"Find receipt"}</button>
            {busy&&<p role="status" className={styles.note}>Verifying your receipt securely…</p>}
            {message&&<p role="alert" className={styles.note}>{message}</p>}
          </form>}
        </>}
        <p className={styles.note}>If you no longer have a valid code or access to the original checkout browser, contact the organization directly. This page does not send emails or establish tax deductibility.</p>
      </section>
    </main>
  );
}

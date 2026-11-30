"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { safeReceiptURL } from "@/domain/campaigns/receipt-url";
import styles from "./GiftReturn.module.css";
export function ReceiptRecoveryForm({mode}:{mode:"live"|"test"|"unavailable"}) {
  const [code,setCode]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [receipt,setReceipt]=useState<string|null>(null);
  async function recover(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy||mode==="unavailable")return;
    setBusy(true);setReceipt(null);setMessage("");
    try {
      const response=await fetch("/api/donations/receipt",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recoveryCode:code.trim()}),cache:"no-store",signal:AbortSignal.timeout(20000)});
      const result=await response.json();
      const url=safeReceiptURL(result.receiptURL);
      if(!response.ok||result.ok!==true||result.mode!==mode||!url)throw new Error("Receipt recovery unavailable");
      setReceipt(url);setCode("");setMessage("Receipt link available. Email delivery is not verified.");
    } catch { setMessage("Receipt recovery is unavailable. Check your saved code or contact the organization that received your gift."); }
    finally { setBusy(false); }
  }
  return <main className={styles.page}><Link prefetch={false} className={styles.brand} href="/">FutureFunded<span>Donor support</span></Link><section className={styles.card} aria-labelledby="recovery-title"><p className={styles.eyebrow}>{mode==="test"?"Test mode · No real money":"Private receipt access"}</p><h1 id="recovery-title">Recover a payment receipt.</h1><p className={styles.message}>Enter the private recovery code you saved from your gift confirmation. A checkout reference alone cannot unlock a receipt.</p>{mode==="unavailable"?<p role="status">Receipt recovery is unavailable in this environment.</p>:<form onSubmit={recover} className={styles.actions} autoComplete="off"><div className={styles.recovery}><label htmlFor="receipt-code">Private recovery code</label><textarea id="receipt-code" value={code} onChange={event=>setCode(event.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={220} rows={3} required/></div><button type="submit" className={styles.primary} disabled={busy||!code.trim()}>{busy?"Checking…":"Find receipt"}</button><p role="status" aria-live="polite" className={styles.note}>{message}</p>{receipt&&<a href={receipt} rel="noreferrer" referrerPolicy="no-referrer">Open Stripe receipt <span aria-hidden="true">→</span></a>}</form>}<p className={styles.note}>If you no longer have a valid code or access to the original checkout browser, contact the organization directly. This page does not send emails or establish tax deductibility.</p></section></main>;
}

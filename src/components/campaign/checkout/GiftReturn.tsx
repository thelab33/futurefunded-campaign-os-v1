"use client";
import {validGiftReturnPath} from "./return-path";
import Link from "next/link";
import { useEffect,useState } from "react";
import { safeReceiptURL } from "@/domain/campaigns/receipt-url";
import styles from "./GiftReturn.module.css";
type Gift={id:string;campaign:string;state:string;amountCents:number;refundedCents:number;disputedCents:number;verified:boolean;resumeURL:string|null};
const money=(cents:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
function safeResume(value:string|null){try{if(!value)return null;const u=new URL(value);return u.protocol==='https:'&&u.hostname==='checkout.stripe.com'&&!u.port&&!u.username&&!u.password?value:null;}catch{return null;}}
export function GiftReturn({slug,organization,attempt,cancelled,supportEmail,receiptEnabled=false,campaignAvailable=true,mode="test",fundLabel,campaignPath}:{campaignPath?:string;mode?:"test"|"live";fundLabel?:string;slug:string;organization:string;supportEmail?:string|null;receiptEnabled?:boolean;campaignAvailable?:boolean;attempt:string|null;cancelled:boolean}){
  const live=mode==="live";
  const campaignHref=campaignPath&&validGiftReturnPath(campaignPath,slug,mode)?campaignPath:`/c/${slug}`;
  const [gift,setGift]=useState<Gift|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[refresh,setRefresh]=useState(0);
  const [receipt,setReceipt]=useState<{url:string|null;code:string|null;error:string;busy:boolean}>({url:null,code:null,error:"",busy:false});
  async function requestReceipt(){
    if(!attempt||receipt.busy||!receiptEnabled)return;
    setReceipt({url:null,code:null,error:"",busy:true});
    try{
      const response=await fetch("/api/donations/receipt",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({campaign:slug,attempt}),cache:"no-store",signal:AbortSignal.timeout(20000)});
      const result=await response.json();
      const url=safeReceiptURL(result.receiptURL);
      if(!response.ok||result.ok!==true||result.mode!==mode||!url)throw new Error("Receipt access is unavailable. Try again or contact the organizer.");
      setReceipt({url,code:typeof result.recoveryCode==="string"?result.recoveryCode:null,error:"",busy:false});
    }catch{setReceipt({url:null,code:null,error:"Receipt access is unavailable. Try again or contact the organizer.",busy:false});}
  }
  useEffect(()=>{
    let stopped=false,timer:ReturnType<typeof setTimeout>|undefined,count=0;const controller=new AbortController();
    async function read(){
      if(!attempt){setError('No checkout reference was provided. Return to the campaign to review your gift.');setLoading(false);return;}
      try{
        const response=await fetch(`/api/donations/status?campaign=${encodeURIComponent(slug)}&attempt=${encodeURIComponent(attempt)}`,{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(8000)])});
        const body=await response.json();if(stopped)return;
        if(!response.ok||!body.ok)throw new Error(body.error?.message??'Confirmation is temporarily unavailable.');
        if(body.mode!==mode)throw new Error("The payment environment could not be verified.");
        const next=body.gift as Gift;
        if(!next||next.id!==attempt||next.campaign!==slug||!Number.isSafeInteger(next.amountCents)||next.amountCents<100||next.amountCents>1000000||
          !Number.isSafeInteger(next.refundedCents)||!Number.isSafeInteger(next.disputedCents)||next.refundedCents<0||next.disputedCents<0||next.refundedCents+next.disputedCents>next.amountCents||
          typeof next.verified!=="boolean"||!['pending','paid','expired','failed','refunded','disputed'].includes(next.state)||
          (['paid','refunded','disputed'].includes(next.state)&&!next.verified))throw new Error('Confirmation could not be verified.');
        setGift(next);setError('');setLoading(false);
        if(next.state==='pending'&&++count<8)timer=setTimeout(read,2000);
      }catch(e){if(!stopped){setError(e instanceof Error?e.message:'Confirmation is temporarily unavailable.');setLoading(false);}}
    }
    queueMicrotask(()=>{if(!stopped)void read();});return()=>{stopped=true;controller.abort();if(timer)clearTimeout(timer);};
  },[slug,attempt,refresh,mode]);
  const confirmed=gift?.verified&&gift.state==='paid';
  const title=error?'Confirmation unavailable.':loading?(live?'Checking your gift.':'Checking your test gift.'):confirmed?(live?'Your gift is confirmed.':'Your test gift is confirmed.'):gift?.state==='refunded'?(live?'Your gift was refunded.':'Your test gift was refunded.'):gift?.state==='disputed'?'Payment under review.':gift?.state==='expired'?'This checkout expired.':gift?.state==='failed'?'The payment was not completed.':cancelled?'You left checkout.':'Confirmation is still pending.';
  const message=error||(confirmed?(live?'Your payment has been verified and recorded.':'A verified Stripe webhook recorded this test payment. No real money was collected.'):gift?.state==='refunded'?(live?'The recorded payment has been fully refunded.':'The test ledger reflects the recorded refund. No real money was collected.'):gift?.state==='disputed'?'This payment is under review. Disputed amounts are excluded from the campaign funding projection.':gift?.state==='expired'||gift?.state==='failed'?'No completed gift has been recorded for this attempt. If you believe you were charged, contact the organizer with your checkout reference before starting another gift.':'Returning from Stripe does not confirm payment. We are checking the verified payment record. If confirmation remains pending, refresh this page before starting another gift.');
  const resume=campaignAvailable?safeResume(gift?.resumeURL??null):null;
  return <main className={styles.page}>
    <Link prefetch={false} className={styles.brand} href={campaignAvailable?campaignHref:"/"}>{organization}<span>FutureFunded · {live?"Gift confirmation":"Test checkout"}</span></Link>
    <section className={styles.card} aria-labelledby="gift-result-title">
      <p className={styles.eyebrow}>{live?"Gift confirmation · USD":"Test mode · No real money"}</p>
      <h1 id="gift-result-title">{title}</h1>
      <p className={styles.message} role="status" aria-live="polite">{message}</p>
      {gift&&<dl className={styles.summary}>
        <div><dt>{live?"Gift":"Test gift"}</dt><dd>{money(gift.amountCents)}</dd></div>
        {fundLabel&&<div><dt>Campaign fund</dt><dd>{fundLabel}</dd></div>}
        {gift.refundedCents>0&&<div><dt>Refunded</dt><dd>{money(gift.refundedCents)}</dd></div>}
        {gift.disputedCents>0&&<div><dt>Excluded as disputed</dt><dd>{money(gift.disputedCents)}</dd></div>}
      </dl>}
      {attempt&&<p className={styles.note} style={{overflowWrap:"anywhere"}}>Checkout reference: {attempt}</p>}
      <div className={styles.actions}>
        {receiptEnabled&&!error&&!loading&&gift?.verified&&["paid","refunded","disputed"].includes(gift.state)&&<>
          <button type="button" disabled={receipt.busy} onClick={()=>void requestReceipt()}>{receipt.busy?"Checking receipt…":receipt.url?"Refresh receipt link":live?"Find payment receipt":"Find test receipt"}</button>
          {receipt.url&&<a href={receipt.url} rel="noreferrer" referrerPolicy="no-referrer">{live?"Open Stripe receipt":"Open Stripe test receipt"} <span aria-hidden="true">→</span></a>}
          {receipt.code&&<div className={styles.recovery}><label htmlFor="receipt-recovery-code">Private receipt recovery code</label><textarea id="receipt-recovery-code" value={receipt.code} readOnly rows={3} spellCheck={false} onFocus={event=>event.currentTarget.select()}/><p className={styles.note}>Save this code privately to retrieve your receipt from another browser for up to 90 days. Anyone with the code can view the receipt. Do not share it publicly.</p></div>}
          <p role="status" aria-live="polite" className={styles.note}>{receipt.error||(receipt.url?"Receipt link available. Email delivery is not verified.":"")}</p>
        </>}
        {resume&&<a className={styles.primary} href={resume}>{live?"Resume this checkout":"Resume this test checkout"} <span aria-hidden="true">→</span></a>}
        {(!gift||gift.state==='pending'||error)&&<button type="button" disabled={loading} onClick={()=>{setLoading(true);setError('');setRefresh(v=>v+1);}}>{loading?'Checking…':(live?'Refresh confirmation':'Refresh test confirmation')}</button>}
        {receiptEnabled&&<Link prefetch={false} href="/receipt">Recover a receipt with a saved code <span aria-hidden="true">→</span></Link>}
        <Link prefetch={false} className={!resume?styles.primary:styles.secondary} href={campaignAvailable?campaignHref+"#giving":"/"}>{campaignAvailable?"Back to campaign":"Back to FutureFunded"} <span aria-hidden="true">→</span></Link>
      </div>
      {supportEmail&&<p className={styles.note}><a href={`mailto:${supportEmail}`}>Contact the organizer for receipt or refund support</a>. Receipt delivery is not verified by this page.</p>}
      <p className={styles.note}>{live?"This page confirms the payment record, not tax deductibility. Contact the organizer for receipt or refund questions.":"Test records stay separate from live fundraising. This page is not a tax receipt or a statement of real funds received."}</p>
    </section>
  </main>;
}

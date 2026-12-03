"use client";
import { useEffect, useState } from "react";
import { checkingLivePayment, readLivePaymentCard, unavailableLivePayment, type LivePaymentCardState } from "./live-payment-card-model";
import styles from "./OrganizerStudio.module.css";

/** Read-only production status. Never creates accounts or activates payments. */
export function LivePaymentConnectionSummary({slug,role,onBeforeNavigate}:{
  slug:string;role:"owner"|"publisher"|"editor";onBeforeNavigate:()=>boolean;
}) {
  const [result,setResult]=useState<{slug:string;value:LivePaymentCardState}>({slug,value:checkingLivePayment});
  const [refresh,setRefresh]=useState(0);
  const isOwner=role==="owner";
  useEffect(()=>{
    if(!isOwner)return;
    const controller=new AbortController();
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(15000)]);
    void readLivePaymentCard(slug,signal)
      .then(value=>{if(!controller.signal.aborted)setResult({slug,value});})
      .catch(()=>{if(!controller.signal.aborted)setResult({slug,value:unavailableLivePayment});});
    return()=>controller.abort();
  },[slug,isOwner,refresh]);
  const state=result.slug===slug?result.value:checkingLivePayment;
  const label=!isOwner?"Owner access required":{
    loading:"Checking live payment status",ready:"Live checkout available",handoff:"Live financial handoff pending",
    blocked:"Live checkout needs attention",unavailable:"Live status unavailable",denied:"Owner access required",
  }[state.kind];
  return <section className={styles.operationsSetupItem} aria-label="Live payment administration">
    <div><p className={styles.eyebrow}>Payment administration</p><h4>Live payments</h4>
      <p>{!isOwner?"Only a verified organization owner can review the recipient and live payment readiness.":state.detail}</p>
      <p className={styles.connectState} role="status">{label}</p>
      {isOwner&&<>
        <p>{state.kind==="ready"?"Recipient checks passed for live checkout.":"Recipient readiness has not been confirmed for new live contributions."}</p>
        <a className={styles.connectAction} href={`/organizer/${encodeURIComponent(slug)}/launch`} onClick={event=>{if(!onBeforeNavigate())event.preventDefault();}}>Review live readiness <span aria-hidden="true">→</span></a>
        <button type="button" className={styles.outline} disabled={state.kind==="loading"} onClick={()=>{setResult({slug,value:checkingLivePayment});setRefresh(value=>value+1);}}>Refresh status</button>
      </>}
    </div>
  </section>;
}

"use client";
import { useEffect, useState } from "react";
import styles from "./OrganizerStudio.module.css";

type State = "unconnected" | "setup_required" | "ready";
type Result = { state: State; ready: boolean; mode: "sandbox" };

/** Informational only. Never creates an account or changes payment readiness. */
export function PaymentConnectionSummary({slug,role,previewMode,onBeforeNavigate}:{
  slug:string;role:"owner"|"publisher"|"editor";previewMode:boolean;onBeforeNavigate:()=>boolean;
}) {
  const [result,setResult]=useState<Result|null>(null);
  const [issue,setIssue]=useState<"unavailable" | "disabled" | null>(null);
  const isOwner=role==="owner";
  useEffect(()=>{
    if (!isOwner || previewMode) return;
    const controller=new AbortController();
    const endpoint=`/api/organizer/${encodeURIComponent(slug)}/stripe`;
    const timeout=AbortSignal.timeout(15000);
    void fetch(endpoint,{method:"GET",cache:"no-store",credentials:"same-origin",signal:AbortSignal.any([controller.signal,timeout])})
      .then(async response=>{
        const data:unknown=await response.json();
        if (!controller.signal.aborted && response.status === 503 && data && typeof data === "object" &&
          "error" in data && data.error && typeof data.error === "object" &&
          "code" in data.error && data.error.code === "sandbox_disabled") {
          setResult(null);
          setIssue("disabled");
          return;
        }
        if(!response.ok || !data || typeof data!=="object" || !("ok" in data) || data.ok!==true){
          throw new Error("The Stripe sandbox status is unavailable.");
        }
        const b=data as Record<string,unknown>;
        if(b.mode!=="sandbox" || typeof b.ready!=="boolean" || !["unconnected","setup_required","ready"].includes(String(b.state)) || (b.state==="ready")!==b.ready){
          throw new Error("The Stripe sandbox status could not be verified.");
        }
        if(!controller.signal.aborted){setResult({mode:"sandbox",state:b.state as State,ready:b.ready});setIssue(null);}
      })
      .catch(()=>{if(!controller.signal.aborted){setResult(null);setIssue("unavailable");}});
    return()=>controller.abort();
  },[slug,isOwner,previewMode]);
  const label=!isOwner?"Owner access required":previewMode?"Preview only":issue==="disabled"?"Sandbox setup unavailable":issue?"Status unavailable":!result?"Checking status":result.ready?"TEST setup ready":result.state==="setup_required"?"Setup incomplete":"Not connected";
  return <section className={styles.operationsSetupItem} aria-label="Stripe payment administration">
    <div><p className={styles.eyebrow}>Payment administration</p>
      <h4>Stripe Connect</h4>
      <p>{!isOwner?"Only a verified organization owner can manage the Stripe connection.":previewMode?"Payment setup is disabled in this workspace preview.":"Stripe TEST connection status. Live checkout and payouts remain closed until separately certified."}</p>
      <p className={styles.connectState} role="status">{label}</p>
      {isOwner&&!previewMode&&issue!=="disabled"?<a className={styles.connectAction} href={`/organizer/${encodeURIComponent(slug)}/stripe`} onClick={event=>{if(!onBeforeNavigate())event.preventDefault();}}>
        {result?.ready?"Review Stripe setup":"Manage Stripe setup"} <span aria-hidden="true">→</span>
      </a>:null}
    </div>
  </section>;
}

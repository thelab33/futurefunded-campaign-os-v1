"use client";
import {useEffect,useState} from "react";
import styles from "./CanonicalPayment.module.css";
type Status={ready:boolean;organization:string;account:string};
export function CanonicalSandboxPanel({slug}:{slug:string}) {
 const [result,setResult]=useState<Status|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState(false),[refresh,setRefresh]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  void fetch(`/api/organizer/${encodeURIComponent(slug)}/stripe`,{cache:"no-store",credentials:"same-origin",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(20000)])}).then(async r=>{
   const b=await r.json();
   if(!r.ok||b.ok!==true||b.integration!=="canonical-direct"||b.mode!=="sandbox"||b.liveEnabled!==false||typeof b.ready!=="boolean"||typeof b.organization!=="string"||!/^acct_[A-Za-z0-9]+$/.test(b.account))throw Error("Unavailable");
   if(!controller.signal.aborted)setResult({ready:b.ready,organization:b.organization,account:b.account});
  }).catch(()=>{if(!controller.signal.aborted)setError(true);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});
  return()=>controller.abort();
 },[slug,refresh]);
 return <section className={styles.panel} aria-label="Sandbox payment administration" aria-busy={busy}>
 <div className={styles.heading}><div><p className={styles.eyebrow}>PAYMENT CONNECTION</p><h2>Stripe sandbox</h2></div><button type="button" disabled={busy} onClick={()=>{setResult(null);setError(false);setBusy(true);setRefresh(n=>n+1);}}>{busy?"Checking…":"Refresh status"}</button></div>
 <p className={styles.status} role="status">{busy?"Checking checkout…":error||!result?"Payment status unavailable":result.ready?"Sandbox checkout available":"Sandbox checkout unavailable"}</p>
 <dl className={styles.facts}><div><dt>Organization</dt><dd>{result?.organization??"Not verified"}</dd></div><div><dt>Stripe account reference</dt><dd>{result?.account??"Not verified"}</dd></div><div><dt>Environment</dt><dd>Test only</dd></div><div><dt>Live fundraising</dt><dd>Not activated in this environment</dd></div></dl>
 <div className={styles.readiness}><h3>Before accepting real contributions</h3><p>Live recipient verification, payment capabilities and payout readiness must be checked separately. Sandbox checkout availability does not establish live readiness.</p></div>
 </section>;
}

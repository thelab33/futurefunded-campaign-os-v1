"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import Link from "next/link";
import {createAuthClient} from "better-auth/react";
import {magicLinkClient} from "better-auth/client/plugins";
import {requestSignIn} from "@/domain/organizer/sign-in-feedback";
import styles from "./ConnectSandboxPanel.module.css";
const auth=createAuthClient({plugins:[magicLinkClient()]});
type Status={integration?:"canonical-direct";organization:string;state:string;ready:boolean;mode:string;requirementsDue?:number|null;pendingVerification?:number|null};
function verifiedStatus(value: unknown): Status {
  if (!value || typeof value !== "object") throw Error("Stripe sandbox status could not be verified.");
  const b=value as Record<string,unknown>;
  if (b.mode!=="sandbox" || typeof b.organization!=="string" || !b.organization.trim() ||
      typeof b.state!=="string" || !["unconnected","setup_required","ready"].includes(b.state) ||
      typeof b.ready!=="boolean" || (b.state==="ready")!==b.ready) throw Error("Stripe sandbox status could not be verified.");
  const count=(v:unknown):number|null=>typeof v==="number" && Number.isSafeInteger(v) && v>=0?v:null;
  return {integration:b.integration==="canonical-direct"?"canonical-direct":undefined,organization:b.organization,state:b.state,ready:b.ready,mode:"sandbox",requirementsDue:count(b.requirementsDue),pendingVerification:count(b.pendingVerification)};
}
function countLabel(value: number|null|undefined) { return value == null ? "Not available" : String(value); }
export function ConnectSandboxPanel({slug,signedIn,owner}:{slug:string;signedIn:boolean;owner:boolean}) {
  const [status,setStatus]=useState<Status|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[email,setEmail]=useState("");
  const locked=useRef(false);
  const [checking,setChecking]=useState(owner);
  const endpoint=`/api/organizer/${encodeURIComponent(slug)}/stripe`;
  async function read(signal?:AbortSignal){
    const r=await fetch(endpoint,{cache:"no-store",signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});
    const b=await r.json();if(!r.ok||!b.ok)throw Error(b.error?.message??"Stripe status is unavailable.");
    setStatus(verifiedStatus(b));setMessage("");
  }
  useEffect(()=>{
    if(!owner)return;
    const controller=new AbortController();
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(15000)]);
    void fetch(endpoint,{cache:"no-store",signal}).then(async response=>{
      const body=await response.json();
      if(!response.ok||!body.ok)throw Error(body.error?.message??"Stripe status is unavailable.");
      const next=verifiedStatus(body);
      if(!controller.signal.aborted){setStatus(next);setMessage("");}
    }).catch(error=>{if(!controller.signal.aborted){setStatus(null);setMessage(error instanceof Error?error.message:"Status unavailable.");}}).finally(()=>{if(!controller.signal.aborted)setChecking(false);});
    return()=>controller.abort();
  },[owner,endpoint]);
  async function onboard(){
    if(locked.current||checking||!status||status.integration==="canonical-direct")return;locked.current=true;setBusy(true);setMessage("");
    try{const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"onboard"}),signal:AbortSignal.timeout(30000)});const b=await r.json();if(!r.ok||!b.ok||b.mode!=="sandbox")throw Error((b.error?.message??"Stripe setup is unavailable.")+(b.error?.providerHTTP?` Stripe reference: ${b.error.providerHTTP}/${b.error.providerCode}${b.error.providerRequestId?` (${b.error.providerRequestId})`:""}.`:""));
      const u=new URL(b.url);if(u.protocol!=="https:"||!["accounts.stripe.com","connect.stripe.com"].includes(u.hostname)||u.port||u.username||u.password)throw Error("Stripe setup destination could not be verified.");verifiedStatus(b);window.location.assign(u.href);
    }catch(e){setStatus(null);setMessage(e instanceof Error?e.message:"Stripe setup is unavailable. Refresh status before retrying.");}finally{locked.current=false;setBusy(false);}
  }
  async function signIn(event:FormEvent){event.preventDefault();if(locked.current)return;locked.current=true;setBusy(true);setMessage("");try{
    const result=await requestSignIn(()=>auth.signIn.magicLink({email:email.trim().toLowerCase(),callbackURL:`/organizer/${encodeURIComponent(slug)}/stripe`,errorCallbackURL:`/organizer/${encodeURIComponent(slug)}/stripe`,fetchOptions:{signal:AbortSignal.timeout(10000)}}));setMessage(result.message);
  }finally{locked.current=false;setBusy(false);}}
  async function refresh(){
    if(locked.current||checking)return;
    locked.current=true;setBusy(true);setStatus(null);setMessage("");
    try{await read();}catch(e){setStatus(null);setMessage(e instanceof Error?e.message:"Status unavailable.");}
    finally{locked.current=false;setBusy(false);}
  }
  const title=!signedIn?"Your organization. Your Stripe account.":!owner?"Owner access required.":status?.ready?"Stripe setup is complete.":status?.state==="setup_required"?"Complete your Stripe setup.":"Connect your organization.";
  return <main className={styles.page}><div className={styles.shell}>
    <header className={styles.header}><Link href="/">FutureFunded</Link><span>Organizer · Sandbox</span></header>
    <section className={styles.card} aria-labelledby="connect-title">
      <p className={styles.eyebrow}>Payment Studio · Stripe connection</p><h1 id="connect-title">{title}</h1>
      <p className={styles.lede}>Stripe securely collects the organization and payout details. Your team keeps its own Stripe Dashboard.</p>
      <div className={styles.notice}><strong>Sandbox only</strong><span>Use Stripe’s test setup options. Live giving and payouts are not enabled by this step.</span></div>
      {!signedIn?<form onSubmit={signIn} className={styles.actions}>
        <label htmlFor="connect-owner-email">Approved organizer email</label><input id="connect-owner-email" type="email" required autoComplete="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} disabled={busy}/>
        <button disabled={busy} type="submit">{busy?"Sending…":"Email a secure sign-in link"}</button>
      </form>:!owner?<p>Only an approved organization owner can set up Stripe. Ask your platform administrator if your access needs updating.</p>:<>
        <dl className={styles.facts}><div><dt>Organization</dt><dd>{status?.organization??(checking||busy?"Checking access…":"Unavailable")}</dd></div><div><dt>Status</dt><dd>{status?.ready?"Sandbox ready":status?.state==="setup_required"?(status.requirementsDue===0 && (status.pendingVerification??0)>0?"Verification pending":"Setup required"):status?.state==="unconnected"?"Not connected":checking||busy?"Checking…":"Unavailable"}</dd></div>{status && status.state!=="unconnected" && <><div><dt>Requirements due</dt><dd>{countLabel(status.requirementsDue)}</dd></div><div><dt>Pending verification</dt><dd>{countLabel(status.pendingVerification)}</dd></div></>}
          <div><dt>Fundraising</dt><dd>Live checkout remains closed</dd></div></dl>
        {status?.integration==="canonical-direct"?<p className={styles.success}>This campaign uses the existing direct sandbox account. No connected-account setup is required. Live giving remains disabled.</p>:status?.ready?<p className={styles.success}>Stripe reports the sandbox account is ready. This does not activate checkout; connected-account payments, ledger routing and organization isolation still require acceptance.</p>:<p>Continue on Stripe, then return here to check the result. If a link expires, use Continue Stripe setup to request a new one. Returning from Stripe alone does not confirm readiness.</p>}
        <div className={styles.actions}>{status?.integration!=="canonical-direct"&&<button type="button" onClick={()=>void onboard()} disabled={checking||busy||!status}>{busy?"Opening Stripe…":status?.state==="unconnected"?"Start Stripe setup":"Continue Stripe setup"}</button>}<button className={styles.secondary} type="button" disabled={checking||busy} onClick={()=>void refresh()}>Refresh status</button></div>
      </>}
      <p className={styles.feedback} role="status" aria-live="polite">{message}</p>
    </section><footer><Link href={`/organizer/${encodeURIComponent(slug)}#workspace-operations`}>← Back to campaign operations</Link><span>Payment details stay with Stripe.</span></footer>
  </div></main>;
}

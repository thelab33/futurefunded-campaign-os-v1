"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./OrganizerStudio.module.css";
type Status = {previewAvailable:boolean;newsletterConfigured:boolean;updatesEnabled:boolean;publicationEnabled:boolean;sponsorshipEnabled:boolean;recognitionEnabled:boolean;bulkDeliveryEnabled:false};
export function CommunicationsPanel({slug}:{slug:string}) {
  const [status,setStatus]=useState<Status|null>(null), [error,setError]=useState(false), [subject,setSubject]=useState(""), [body,setBody]=useState(""), [confirm,setConfirm]=useState(false), [busy,setBusy]=useState(false), [notice,setNotice]=useState(""), [uncertain,setUncertain]=useState(false), [revision,setRevision]=useState(0);
  const lock=useRef(false);
  const url=`/api/organizer/${encodeURIComponent(slug)}/communications`;
  const [requestIdentity,setRequestIdentity]=useState(()=>({url,revision}));
  if(requestIdentity.url!==url||requestIdentity.revision!==revision){
    setRequestIdentity({url,revision});setStatus(null);setError(false);
  }
  useEffect(()=>{const c=new AbortController();void fetch(url,{cache:"no-store",signal:c.signal}).then(async r=>{if(!r.ok)throw Error();const s=await r.json();if(![s.previewAvailable,s.newsletterConfigured,s.updatesEnabled,s.publicationEnabled,s.sponsorshipEnabled,s.recognitionEnabled].every(v=>typeof v==="boolean")||s.bulkDeliveryEnabled!==false)throw Error();if(!c.signal.aborted)setStatus(s);}).catch(()=>{if(!c.signal.aborted)setError(true);});return()=>c.abort();},[url,revision]);
  async function send(){
    if(lock.current||busy||uncertain||!confirm||!status?.previewAvailable||!subject.trim()||!body.trim())return;
    lock.current=true;setBusy(true);setNotice("");setConfirm(false);
    try{const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({subject,body,confirm:true,requestId:crypto.randomUUID()}),signal:AbortSignal.timeout(20000)});const data=await r.json();if(r.status!==202||data.status!=="provider_accepted")throw Error();setNotice("Email provider accepted your private preview. Check your verified owner inbox; delivery is not yet confirmed.");setSubject("");setBody("");}catch{setUncertain(true);setNotice("Preview delivery could not be confirmed. Check your inbox and provider history before attempting another send. No automatic retry.");}finally{lock.current=false;setBusy(false);}
  }
  return <section className={styles.operationsSetupItem} aria-labelledby="studio-comms-title">
    <div><p className={styles.eyebrow}>Campaign communications</p><h3 id="studio-comms-title">Private email preview</h3><p>Compose a message and send it only to your verified owner email. This does not publish an update or contact subscribers.</p></div>
    {error?<p role="alert">Communication status unavailable.</p>:!status?<p role="status">Checking campaign operations…</p>:<>
      <dl><dt>Update publication</dt><dd>{status.updatesEnabled?"Configured":"Unavailable"}</dd><dt>Campaign publication</dt><dd>{status.publicationEnabled?"Configured":"Unavailable"}</dd><dt>Newsletter</dt><dd>{status.newsletterConfigured?"Configured":"Unavailable"}</dd><dt>Sponsorship inquiries</dt><dd>{status.sponsorshipEnabled?"Configured":"Unavailable"}</dd><dt>Sponsor recognition</dt><dd>{status.recognitionEnabled?"Configured":"Unavailable"}</dd></dl>
      <p>Subscriber-wide sending is not enabled. Use Drafts &amp; updates for public updates and Partnerships for sponsor management.</p>
      {status.previewAvailable?<form onSubmit={e=>{e.preventDefault();void send();}}>
        <label htmlFor="ff-preview-subject">Subject</label><input id="ff-preview-subject" required maxLength={120} value={subject} disabled={busy||uncertain} onChange={e=>{setSubject(e.target.value);setConfirm(false);}} style={{display:"block",width:"100%",marginBlock:"8px"}}/>
        <label htmlFor="ff-preview-body">Message</label><textarea id="ff-preview-body" required maxLength={3000} rows={6} value={body} disabled={busy||uncertain} onChange={e=>{setBody(e.target.value);setConfirm(false);}} style={{display:"block",width:"100%",marginBlock:"8px"}}/>
        <p><strong>Preview subject:</strong> [Private preview] {subject}</p><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{body}</p>
        <label><input type="checkbox" checked={confirm} disabled={busy||uncertain} onChange={e=>setConfirm(e.target.checked)}/> Send this exact message to my verified owner email only.</label>
        <p><button type="submit" className={styles.outline} disabled={busy||uncertain||!confirm||!subject.trim()||!body.trim()}>{busy?"Sending preview…":"Send private preview"}</button></p>
      </form>:<p>Approved production organizer mail or update policy is unavailable.</p>}
    </>}
    {notice&&<p role="status">{notice}</p>}
    <button type="button" className={styles.outline} disabled={busy} onClick={()=>setRevision(n=>n+1)}>Refresh operations status</button>
  </section>;
}

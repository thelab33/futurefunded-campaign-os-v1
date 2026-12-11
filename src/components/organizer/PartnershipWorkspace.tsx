"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { nextPartnershipStatuses, type Partnership, type PartnershipMutation, type PartnershipWorkspace as Workspace } from "@/domain/organizer/partnerships";
import styles from "./CampaignTrustSettings.module.css";
import { SponsorRecognitionSettings } from "./SponsorRecognitionSettings";
const blank={business:"",email:"",tier:"custom",note:""};

export function PartnershipWorkspace(
  props: Parameters<typeof PartnershipWorkspaceInner>[0]
) {
  return <PartnershipWorkspaceInner key={props.slug} {...props} />;
}

function PartnershipWorkspaceInner({slug,privateOnly=false,publicPreview=false,production=false,recognitionEnabled=false}:{slug:string;privateOnly?:boolean;publicPreview?:boolean;production?:boolean;recognitionEnabled?:boolean}) {
  const endpoint=`/api/organizer/${encodeURIComponent(slug)}/partnerships`;
  const [tab,setTab]=useState("Overview");
  const [compose,setCompose]=useState(false);
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState("all");
  const [current,setCurrent]=useState(false);
  const [workspace,setWorkspace]=useState<Workspace|null>(null);
  const [form,setForm]=useState(blank);
  const [busy,setBusy]=useState(true);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [version,setVersion]=useState(0);
  const lock=useRef(false);
  useEffect(()=>{
    const controller=new AbortController();
    void fetch(endpoint,{cache:"no-store",signal:controller.signal}).then(async r=>{
      if (!r.ok) throw Error("unavailable");
      return await r.json() as Workspace;
    }).then(data=>{if (!controller.signal.aborted) {setWorkspace(data);setCurrent(true);}})
      .catch(()=>{if (!controller.signal.aborted) {setCurrent(false);setError("Partnerships unavailable. Reload saved records.");}})
      .finally(()=>{if (!controller.signal.aborted) setBusy(false);});
    return ()=>controller.abort();
  },[endpoint,version]);
  function reload(){if (busy || lock.current) return;setCurrent(false);setBusy(true);setError("");setMessage("");setVersion(n=>n+1);}
  async function mutate(input:PartnershipMutation){
    if (busy || lock.current || !current || !workspace) return;
    lock.current=true;setBusy(true);setMessage("");setError("");
    try {
      const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input)});
      if (!r.ok) {setCurrent(false);setError(r.status===409?"Record changed or workspace limit reached. Reload before retrying.":"Partnership action rejected. Reload and check the details.");return;}
      const saved=await r.json() as Partnership;
      setWorkspace(old=>old?{...old,entries:input.action==="create"?[saved,...old.entries]:old.entries.map(e=>e.id===saved.id?saved:e)}:old);
      if (input.action==="create") {setForm(blank);setCompose(false);setTab("Inquiries");}
      setMessage("Private partnership record saved.");
    } catch {setCurrent(false);setError("Result uncertain. Reload records before retrying; do not submit again until checked.");}
    finally {lock.current=false;setBusy(false);}
  }
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();void mutate({action:"create",...form});}
  return <section className={`${styles.root} ${styles.partnershipStudio}`} aria-label="Private partnership register" aria-busy={busy}>
    <div className={styles.heading}><div><p className={styles.eyebrow}>Owner · {production ? "Production" : privateOnly ? "Protected Preview" : "Local development"}</p></div></div>
    <p>Manage sponsor inquiries and follow-up privately. No emails or payments are recorded here. {production ? (recognitionEnabled ? "Confirmed relationships require a separate approval for public recognition." : "Public recognition is not enabled yet.") : privateOnly ? "Public recognition is not enabled in this Preview." : publicPreview ? "Confirmed relationships can separately be approved for staging recognition." : "Confirmed relationships can separately be approved for local recognition."}</p>
    <div className={`${styles.actions} ${styles.partnerToolbar}`}><button type="button" onClick={reload} disabled={busy}>Refresh</button><button type="button" onClick={()=>{setTab("Inquiries");setCompose(true);}} disabled={!current || busy}>New inquiry</button></div>
    <nav aria-label="Partnership sections" className={styles.partnerNav}>{["Overview","Inquiries","Packages","Recognition"].map(t=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
    {error && <p role="alert" className={styles.error}>{error}</p>}{message && <p role="status">{message}</p>}
    {!workspace?<p>{busy?"Loading…":"No records loaded."}</p>:<>
      <div hidden={tab!=="Overview"}><div className={styles.identity}><div><span>Recorded inquiries</span><strong>{current && !busy ? workspace.entries.length : "—"}</strong></div><div><span>Confirmed relationships</span><strong>{current && !busy ? workspace.entries.filter(e=>e.status==="confirmed").length : "—"}</strong></div></div>
      <h4>Relationship pipeline</h4><div className={styles.partnerGrid}>{["new","contacted","confirmed","declined","closed"].map(status=><button type="button" key={status} onClick={()=>{setFilter(status);setTab("Inquiries");}}><span>{status}</span><strong>{current&&!busy?workspace.entries.filter(e=>e.status===status).length:"—"}</strong></button>)}</div>
      <div className={styles.partnerGrid}>{["Inquiries","Packages","Recognition"].map(t=><button key={t} type="button" onClick={()=>{setFilter("all");setTab(t);}}>{t} →</button>)}</div></div>
      {tab==="Packages" && <div className={styles.partnerGrid}>{workspace.tiers.map(t=><article key={t.slug} className={styles.published}><h4>{t.name}</h4><strong>${t.price.toLocaleString("en-US")}</strong><p>Inquiry only · No payment recorded</p><button type="button" disabled={!current||busy} onClick={()=>{setForm(f=>({...f,tier:t.slug}));setCompose(true);setTab("Inquiries");}}>Record interest</button></article>)}</div>}
      {!current && <p role="status">Saved records are not verified. Reload before submitting or changing a relationship. Your unsent form entries are retained.</p>}
      <div hidden={tab!=="Inquiries" || !compose}><form onSubmit={submit}><h4>Record an inquiry</h4>
        <label>Business name<input required maxLength={120} value={form.business} onChange={e=>setForm({...form,business:e.target.value})} disabled={busy}/></label>
        <label>Contact email (private)<input required type="email" maxLength={254} value={form.email} onChange={e=>setForm({...form,email:e.target.value})} disabled={busy}/></label>
        <label>Interested in<select value={form.tier} onChange={e=>setForm({...form,tier:e.target.value})} disabled={busy}><option value="custom">Custom or in-kind</option>{workspace.tiers.map(t=><option key={t.slug} value={t.slug}>{t.name} · ${t.price.toLocaleString("en-US")}</option>)}</select></label>
        <label>Private note<input maxLength={500} value={form.note} onChange={e=>setForm({...form,note:e.target.value})} disabled={busy}/></label>
        <div className={styles.actions}><button type="submit" disabled={busy || !current}>Record private inquiry</button></div>
      <button type="button" onClick={()=>setCompose(false)}>Close form (retain entries)</button></form></div>
      <div hidden={tab!=="Inquiries" && tab!=="Recognition"}>
      <h4>{tab==="Recognition"?"Sponsor recognition":"Inquiry inbox"}</h4>
      {tab==="Inquiries" && <div className={styles.partnerFilters}><label>Search inquiries<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Business, email or notes"/></label><label>Status<select value={filter} onChange={e=>setFilter(e.target.value)}>{["all","new","contacted","confirmed","declined","closed"].map(t=><option key={t} value={t}>{t}</option>)}</select></label></div>}
      {current&&!busy&&!workspace.entries.some(e=>tab==="Recognition"?(!privateOnly&&(e.status==="confirmed"||e.status==="closed")):(filter==="all"||e.status===filter)&&[e.business,e.email,e.note??""].some(v=>v.toLowerCase().includes(query.toLowerCase())))&&<p>No matching relationships.</p>}
      {!current || busy ? <p role="status">{busy ? "Checking saved relationships…" : "Follow-up pipeline unavailable. Reload to continue."}</p> : workspace.entries.length===0?<p>No recorded inquiries yet.</p>:workspace.entries.filter(e=>tab==="Recognition"?(!privateOnly&&(e.status==="confirmed"||e.status==="closed")):(filter==="all"||e.status===filter)&&[e.business,e.email,e.note??""].some(v=>v.toLowerCase().includes(query.toLowerCase()))).map(e=><article key={e.id} className={styles.published}><h4>{e.business}</h4><p>{e.email}</p><p>{workspace.tiers.find(t=>t.slug===e.tier)?.name??"Custom or in-kind"} · {e.status}</p>{e.note&&<p>{e.note}</p>}<div className={styles.actions}>{nextPartnershipStatuses(e.status).map(status=><button key={status} type="button" disabled={busy} onClick={()=>void mutate({action:"transition",id:e.id,revision:e.revision,status})}>Mark {status}</button>)}</div>{!privateOnly&&(e.status==="confirmed"||e.status==="closed")&&<SponsorRecognitionSettings key={`${e.id}:${e.status}`} slug={slug} id={e.id} business={e.business} status={e.status} publicPreview={publicPreview} production={production && recognitionEnabled}/>}</article>)}
      </div><small>Register limit: 100 records per campaign. Confirmation is a relationship status, not a payment or pledge.</small>
    </>}
  </section>;
}

"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { RecognitionMutation, RecognitionSettings } from "@/domain/organizer/sponsor-recognition";
import styles from "./CampaignTrustSettings.module.css";
type Props={slug:string;id:string;business:string;status:string;publicPreview?:boolean;production?:boolean};
export function SponsorRecognitionSettings(props:Props) {
  const [open,setOpen]=useState(false);
  return <div>
    <button type="button" onClick={()=>setOpen(value=>!value)} aria-expanded={open}>{open?"Hide recognition settings":"Manage sponsor recognition"}</button>
    {open&&<RecognitionForm {...props}/>}
  </div>;
}
function RecognitionForm({slug,id,business,status,publicPreview=false,production=false}:Props) {
  const endpoint=`/api/organizer/${encodeURIComponent(slug)}/partnerships/${encodeURIComponent(id)}/recognition`;
  const fileInput=useRef<HTMLInputElement>(null);
  const [record,setRecord]=useState<RecognitionSettings|null>(null);
  const [name,setName]=useState(business);
  const [url,setUrl]=useState("");
  const [busy,setBusy]=useState(true);
  const [version,setVersion]=useState(0);
  const [permission,setPermission]=useState(false);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const lock=useRef(false);
  useEffect(()=>{
    const controller=new AbortController();
    void fetch(endpoint,{cache:"no-store",signal:controller.signal}).then(async r=>{
      if(!r.ok) throw Error("unavailable");
      return await r.json() as RecognitionSettings;
    }).then(data=>{
      if(controller.signal.aborted)return;
      setRecord(data);setName(data.draft?.name??business);setUrl(data.draft?.url??"");setPermission(false);
    }).catch(()=>{if(!controller.signal.aborted)setError("Recognition unavailable. Reload before retrying.");})
      .finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return ()=>controller.abort();
  },[endpoint,business,version]);
  function reload(){
    if(busy||lock.current)return;
    setBusy(true);setRecord(null);setError("");setNotice("");setVersion(v=>v+1);
  }
  async function mutate(input:RecognitionMutation){
    if(busy||lock.current||!record)return;
    lock.current=true;setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input)});
      if(!response.ok){setRecord(null);setPermission(false);setError(response.status===409?"Saved state or relationship changed. Reload before retrying.":"Recognition request rejected.");return;}
      const data=await response.json() as RecognitionSettings;
      setRecord(data);setName(data.draft?.name??business);setUrl(data.draft?.url??"");setPermission(false);
      setNotice(input.action==="save"?"Private recognition draft saved.":input.action==="approve"?(production?"Public recognition approval saved. Verify the published campaign.":publicPreview?"Recognition approved for staging display.":"Recognition approved for local display."):"Recognition withdrawn.");
    }catch{setRecord(null);setPermission(false);setError("Result uncertain. Reload before retrying.");}
    finally{lock.current=false;setBusy(false);}
  }
  const eligible=record?.eligible===true&&status==="confirmed";
  const dirty=record?.draft?.name!==name|| (record?.draft?.url??"")!==url;
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(record&&eligible)void mutate({action:"save",revision:record.revision,draft:{name,url:url||null}});
  }
  async function mutateLogo(remove:boolean){
    if(busy||lock.current||!record?.draft||!eligible||dirty)return;
    const file=fileInput.current?.files?.[0];
    if(!remove&&(!file||file.size>5*1024*1024)){setError("Choose a PNG, JPEG or WebP image no larger than 5 MiB.");return;}
    lock.current=true;setBusy(true);setNotice("");setError("");
    try{
      const response=await fetch(endpoint+"/logo",{method:remove?"DELETE":"POST",headers:{"x-recognition-revision":String(record.revision),...(file&&!remove?{"Content-Type":file.type||"application/octet-stream"}:{})},...(!remove?{body:file}:{})});
      if(!response.ok){setRecord(null);setPermission(false);setError("Logo request rejected. Check the image or reload saved settings.");return;}
      const data=await response.json() as RecognitionSettings;
      setRecord(data);setPermission(false);
      if(fileInput.current)fileInput.current.value="";
      setNotice(remove?"Draft logo removed.":"Private draft logo saved.");
    }catch{setRecord(null);setPermission(false);setError("Result uncertain. Reload before retrying.");}
    finally{lock.current=false;setBusy(false);}
  }
  if(status==="closed"&&record?.revision===0)return <p>No recognition record exists for this closed relationship.</p>;
  return <section aria-label="Sponsor recognition" className={styles.published}>
    <h4>Sponsor recognition</h4>
    <p>{production?"Production recognition requires explicit permission. Previously approved content must be approved again for production.":publicPreview?"Staging display only.":"Local display only."} Confirmed relationships are eligible; recognition does not establish payment or a pledge.</p>
    {error&&<p role="alert" className={styles.error}>{error}</p>}
    {notice&&<p role="status">{notice}</p>}
    {!record?<button type="button" onClick={reload} disabled={busy}>{busy?"Loading recognition…":"Reload recognition"}</button>:<>
      {eligible&&<form onSubmit={save}>
        <label>Public sponsor name<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)} disabled={busy}/></label>
        <label>Public website (optional)<input type="url" maxLength={1024} value={url} onChange={e=>setUrl(e.target.value)} disabled={busy}/></label>
        <div className={styles.actions}><button type="submit" disabled={busy||!dirty}>Save recognition draft</button></div>
      </form>}
      {eligible&&record.draft&&<div>
        <h5>Draft sponsor logo</h5>
        {record.draftLogo&&<Image unoptimized src={endpoint+"/logo?asset="+record.draftLogo} alt="Saved draft sponsor logo" width={160} height={80} style={{objectFit:"contain"}}/>}
        <label>Choose sponsor logo<input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy||dirty}/></label>
        <small>PNG, JPEG or WebP · up to 5 MiB. Save the name and website first. Logo changes are private until approved.</small>
        <div className={styles.actions}><button type="button" disabled={busy||dirty} onClick={()=>void mutateLogo(false)}>Upload draft logo</button>
        {record.draftLogo&&<button type="button" disabled={busy||dirty} onClick={()=>void mutateLogo(true)}>Remove draft logo</button>}</div>
      </div>}
      {record.approvedLogo&&<div><h5>Approved logo</h5><Image unoptimized src={endpoint+"/logo?asset="+record.approvedLogo} alt="Approved sponsor logo" width={160} height={80} style={{objectFit:"contain"}}/></div>}
      <p>Approved: {record.approved?.name??"None"}{!eligible&&record.approved?" (not displayed: relationship closed)":""}</p>
      <small>Revision {record.revision}. Business permission is required; payment and email delivery remain disabled.</small>
      {eligible&&<label><input type="checkbox" checked={permission} disabled={busy||dirty||!record.draft} onChange={e=>setPermission(e.target.checked)}/> I have permission to publicly recognize this business using these saved details.</label>}
      <div className={styles.actions}>
        {eligible&&<button type="button" disabled={busy||dirty||!permission||!record.draft} onClick={()=>void mutate({action:"approve",revision:record.revision,permission:true})}>{production?"Approve public recognition":publicPreview?"Approve staging recognition":"Approve recognition locally"}</button>}
        {record.approved&&<button type="button" disabled={busy} onClick={()=>void mutate({action:"withdraw",revision:record.revision})}>Withdraw recognition</button>}
        <button type="button" disabled={busy} onClick={reload}>Reload recognition</button>
      </div>
    </>}
  </section>;
}

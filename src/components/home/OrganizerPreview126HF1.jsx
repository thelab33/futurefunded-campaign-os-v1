"use client";
import {useState} from "react";
import {profiles} from "./Examples";
import "./OrganizerPreview126HF1.css";

// The homepage uses the same local sample ledger and supporter workflow as Desk118.
// The complete Tour remains available through the unchanged Organizer Studio dialog.
const money=n=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n);
const ledger=refund=>[
 ["DEMO-103",150,refund],["DEMO-102",75,0],["DEMO-101",25,0]
];
const stateOf=([,g,r])=>r===g?"Refunded":r?"Partial":"Paid";
function download(filename,data,type){
 const url=URL.createObjectURL(new Blob([data],{type}));
 const link=document.createElement("a");link.download=filename;link.href=url;link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1500);
}
const views=[[7,"Overview"],[2,"Contributions"],[1,"Supporters"],[0,"Campaign"]];

export default function OrganizerPreview({draft,example,idPrefix="ess-"}){
 const scoped=value=>idPrefix+value;
 const [view,setView]=useState(7),[query,search]=useState("");
 const [opt,setOpt]=useState(true),[inquiry,setInquiry]=useState(null);
 const [message,write]=useState(profiles[example.id][3]),[sent,send]=useState(false);
 const [access,permit]=useState("Editor");
 const name=draft.name.trim()||example.name;
 const rows=ledger(0);
 const gross=rows.reduce((sum,r)=>sum+r[1],0);
 const refunds=rows.reduce((sum,r)=>sum+r[2],0);
 const results=rows.filter(r=>(r[0]+" "+stateOf(r)).toLowerCase().includes(query.toLowerCase().trim()));
 const pack=draft.packages[0];
 function csv(){
  const lines=rows.map(r=>[r[0],stateOf(r),r[1],r[2],r[1]-r[2]].join(","));
  download("futurefunded-sample-ledger.csv",["Reference,Status,Gross USD,Refund USD,Retained USD",...lines].join("\r\n")+"\r\n","text/csv;charset=utf-8");
 }
 return <section id={scoped("organizer-demo")} className="ff-distinction" aria-label="Organizer Studio interactive sample" data-distinction-preview="">
  <div className="ff-distinction-identity">
   <strong>{name}</strong>
   <small>Local interactive sample · No live data</small>
  </div>
  <div className="ff-distinction-body">
   <nav className="ff-distinction-nav" aria-label="Organizer preview views">
    {views.map(([i,label])=><button key={i} id={scoped("ff-desk-"+i)} type="button" aria-pressed={view===i} aria-controls={scoped("ff-work")} onClick={()=>setView(i)}>{label}</button>)}
   </nav>
   <div id={scoped("ff-work")} className="ff-distinction-work" role="region" aria-labelledby={scoped("ff-view-title")}>
    <header className="ff-distinction-head">
     <h3 id={scoped("ff-view-title")}>{({7:"Overview",2:"Contribution ledger",1:"Supporter activity",0:"Campaign management"})[view]}</h3>
     {view===7&&<small>Sample principal · Before fees</small>}
    </header>
    {view===7&&<>
     <dl className="ff-distinction-metrics" aria-label="Sample financial summary">
      {[[ "Gross gifts",gross],["Refunds",refunds],["Retained",gross-refunds]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}
     </dl>
     <div className="ff-distinction-overview">
      <span>{rows.length} sample transactions</span>
      <span>{opt?"1 subscribed supporter":"0 subscribed supporters"}</span>
      <span>{inquiry?inquiry.approved?"1 approved sample sponsor":"1 sample sponsor inquiry":"No sponsor inquiry yet"}</span>
     </div>
    </>}
    {view===2&&<>
     <div className="ff-distinction-controls">
      <input type="search" placeholder="Reference or status" aria-label="Search sample transactions" value={query} onChange={e=>search(e.target.value)}/>
      <button type="button" onClick={csv}>Export sample CSV ↓</button>
     </div>
     <div className="ff-distinction-ledger" role="region" aria-label="Sample transaction table" tabIndex={0}>
      <table><thead><tr>{["Reference","Status","Gross","Refund","Retained"].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>
       {results.map(r=><tr key={r[0]}><td>{r[0]}</td><td>{stateOf(r)}</td><td>{money(r[1])}</td><td>{money(r[2])}</td><td>{money(r[1]-r[2])}</td></tr>)}
      </tbody></table>
     </div>
     <p className="ff-distinction-note" role="status">{results.length?results.length+" of "+rows.length+" sample transactions":"No matching transactions."}</p>
    </>}
    {view===1&&<>
     <div className="ff-distinction-row"><span>Subscriber 01 · {opt?"Subscribed":"Unsubscribed"}</span><button type="button" onClick={()=>{setOpt(!opt);send(false)}}>{opt?"Simulate unsubscribe":"Simulate opt-in"}</button></div>
     <div className="ff-distinction-row"><span>Sample sponsor · {inquiry?inquiry.name:"No inquiry yet"}</span>{inquiry?inquiry.approved?<strong role="status">Approved in demo</strong>:<button type="button" onClick={()=>setInquiry({...inquiry,approved:true})}>Approve sample</button>:<button type="button" onClick={()=>setInquiry({name:pack.name,approved:false})}>Add sample inquiry</button>}</div>
     <div className="ff-distinction-message"><label htmlFor={scoped("ff-private-update")}>Private supporter update</label><textarea id={scoped("ff-private-update")} value={message} onChange={e=>{write(e.target.value);send(false)}} rows={2}/></div>
     <div className="ff-distinction-row"><span role="status">{!opt?"No opted-in recipients":sent?"1 simulated delivery · No email sent":"Newsletter · 1 sample recipient"}</span><button type="button" disabled={!opt||!message.trim()||sent} onClick={()=>send(true)}>Simulate delivery</button></div>
    </>}
    {view===0&&<>
     <div className="ff-distinction-row"><span>Publication</span><strong>Private draft</strong></div>
     <div className="ff-distinction-row"><label htmlFor={scoped("ff-permission")}>Sample teammate access</label><select id={scoped("ff-permission")} value={access} onChange={e=>permit(e.target.value)}><option>Editor</option><option>Publisher</option></select></div>
     <p className="ff-distinction-note" role="status">{access==="Editor"?"Can edit drafts":"Can review and publish"} · Sample permission only</p>
    </>}
   </div>
  </div>
 </section>;
}

"use client";
import {useState,useRef,useEffect} from "react";
import {QRCodeSVG} from "qrcode.react";
import Link from "next/link";
import Image from "next/image";
import t from "./PlatformTour.module.css";

import {EXAMPLES,profiles} from "./Examples";
import { containHomeDialogFocus } from "./HomeInquiry";
const paths={
 school:"M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1z M12 6v14",
 nonprofit:"M12 20 4 12C-2 5 7 0 12 7c5-7 14-2 8 5z M7 11h3l2-2 2 4 2-2h2",
 community:"M3 21v-9l9-7 9 7v9z M9 21v-5a3 3 0 0 1 6 0v5 M12 2v3 M8 4 6 2 M16 4l2-2",
 teams:"M3 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M1 21v-3q0-5 6-5t6 5v3 M15 3a4 4 0 1 1 0 8 M16 13q6 0 6 5v3",
 civic:"M2 9l10-6 10 6z M3 21h18 M5 18v-6 M10 18v-6 M14 18v-6 M19 18v-6",
 arts:"M12 3a9 9 0 1 0 0 18c3 0-1-6 3-6 9 0 7-12-3-12z M6 12h1 M8 8h1 M13 7h1 M17 10h1"
};
export function Sectors({audience,change}){
 return <section id="flagship" data-ff-community="porcelain-03r1" tabIndex={-1} className={t.sectors} aria-labelledby="campaign-examples-title">
 <div><h2 id="campaign-examples-title">Built for your community.</h2>
 <p data-caption16="" data-community17="" aria-live="polite" aria-atomic="true">
 <b>{EXAMPLES.find(x=>x.id===audience)?.label}</b>
 <span aria-hidden="true"> · </span>
 {profiles[audience]?.[0]}
 </p></div>
 <div data-r043-sectors="" role="group" aria-label="Organization type" className={t.types}>
 {EXAMPLES.map(item=><button type="button" key={item.id} data-sector={item.id} aria-pressed={audience===item.id} onClick={()=>change(item.id)}>
 <Image data-r04-sector-photo="" className={t.sectorPhoto} loading="lazy" fetchPriority="low" src={item.image.src} alt="" width={560} height={340} sizes="(max-width:560px) calc(50vw - 26px), (max-width:900px) calc(50vw - 32px), (max-width:1440px) 30vw, 425px" style={{objectPosition:item.image.objectPosition || "50% 50%"}}/><svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[item.id]}/></svg>
 <span aria-hidden="true" className={t.cardCue}>{audience===item.id?"✓":""}</span><span data-r04-nameplate="" className={t.porcelainNameplate}><strong>{item.label}</strong><small>{profiles[item.id][0]}</small></span></button>)}
 </div>
 </section>
}
const impact=Object.fromEntries(EXAMPLES.map(x=>[x.id,profiles[x.id][1]]));
const amounts=[25,75,150];
export function CampaignWindow({example,draft,selected,select}){

 return <section id="gift-example" tabIndex={-1} className={t.window} data-ff-workspace-hero="" aria-label="Sample giving experience" style={{"--sample":draft.color}}>
  <div className={t.photo}>
   <Image data-home-image="hero" src={example.image.src} alt={example.image.alt} width={960} height={620} sizes="(max-width: 900px) 95vw, (max-width: 1400px) 55vw, 960px" loading="eager" fetchPriority="high" style={{objectPosition:example.image.objectPosition||"50% 42%"}}/>
   <a className={t.tag} href="#flagship" aria-label={"Change example, currently "+example.label}>{example.label} · Sample ↓</a>
   <div><strong>{draft.name.trim()||"Your organization"}</strong><p>{draft.title.trim()||"Your campaign headline"}</p></div>
  </div>
  <div className={t.giving}>
   <div><b>Choose a gift</b><small>Example only · No payment</small></div>
   <div className={t.gifts} role="group" aria-label="Sample gift amount">
   {amounts.map((v,i)=><button type="button" key={v} aria-pressed={i===selected} onClick={()=>select(i)}>${v}{i===selected&&<span aria-hidden="true">✓</span>}</button>)}
   </div>
   <p aria-live="polite" data-gift-summary=""><span aria-hidden="true">↳</span> <b>${amounts[selected]}</b> could help cover {(impact[example.id]||impact.teams)[selected].toLowerCase()}.</p>
  </div>
 </section>
}
const tools=[
 ["Giving","Give each amount a purpose.","Choose a gift and see how the campaign explains its impact. The same choice appears in the supporter preview."],
 ["Sponsors","Show local partners where they fit.","Compare sample recognition levels. Add an inquiry to the organizer demo to see what happens next."],
 ["Sharing","Take your campaign into the community.","Copy the sample link or save a QR code. Shared examples open with their original content and never include your edits."],
 ["Updates","Keep supporters in the loop.","Write a short update and preview it as a subscriber. Only you can see this draft."],
 ["Finances","See how refunds affect a gift.","Try a partial or full refund on a sample gift. The ledger below updates instantly. No money moves."]
];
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
function Share({id}){
 const [url,setUrl]=useState(""),[note,setNote]=useState("");
 const qr=useRef(null),field=useRef(null);
 useEffect(()=>{
  if(["http:","https:"].includes(location.protocol))setUrl(location.origin+"/?example="+id+"#platform");
 },[id]);
 async function copy(){
  try{await navigator.clipboard.writeText(url);setNote("Example link copied.")}
  catch{field.current.focus();field.current.select();setNote("Link selected. Use your device’s copy command.")}
 }
 if(!url)return <p>Copy and QR tools become available when you open this example on the installed website.</p>;
 const local=["localhost","127.0.0.1","[::1]"].includes(location.hostname);
 return <div className={t.shareBox}><div ref={qr}><QRCodeSVG size={94} marginSize={4} value={url} title="Sample campaign QR"/></div>
 <div><input aria-label="Sample link" ref={field} readOnly value={url}/>
 <div className={t.controls}><button type="button" onClick={copy}>Copy link</button>
 <button type="button" onClick={()=>{download("futurefunded-"+id+".svg",new XMLSerializer().serializeToString(qr.current.querySelector("svg")),"image/svg+xml");setNote("QR download requested.")}}>Save QR</button></div></div>
 <small role="status">{note} {local?"Local preview link. Opens on this computer only.":"Opens a public example."}</small></div>
}
const symbols=[
 "M3 4h18v16H3z M3 9h18 M10 9v11",
 "M4 21v-2a6 6 0 0 1 12 0v2 M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q6 3 0 7 M18 14q4 1 4 6",
 "M3 3v18h18 M8 16v-5 M13 16V5 M18 16V8",
 "M2 5h20v14H2z M2 10h20 M6 15h4",
 "M5 3h11l3 3v4 M5 3v18h14v-4 M9 8h4 M9 14l3 3 9-9",
 "M12 2l9 4v6q-1 6-9 10-8-4-9-10V6z M8 12l3 3 5-6",
 "M5 2h14v20l-4-2-3 2-3-2-4 2z M9 8h6 M9 12h6 M9 16h3"
];
function Glyph({index}){return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7"><path d={symbols[index]}/></svg>}
const tabs=["Campaign","Supporters","Contributions","Sponsors","Updates","Reports","Access","Overview"];
const trust=[
 ["Payments & receipts","When payments are enabled, supporters check out with Stripe. A successful gift can trigger an email receipt. Tax treatment depends on the recipient."],
 ["Publishing & access","The organizer controls who can work on the campaign. Changes can be reviewed in a private draft before publication."],
 ["Supporter privacy","Email updates are opt-in. Supporters can unsubscribe. The public examples use sample records and never load your private directory."],
 ["Financial reporting","The ledger shows gross gifts, refunds, disputes and retained principal. Fees and payout timing are separate. Authorized organizers can export a CSV."]
];
export function Tour({team,lead,ok,approve,draft,example,selected,select,edit,idPrefix="",showTrust=true,onSupporterView,compact=false}){
 const scoped=value=>idPrefix+value;
 const id=example.id,name=draft.name.trim()||"Your organization";
 const [,needs,story,copy]=profiles[id];
 const [tool,setTool]=useState(0),[view,setView]=useState(0),[level,choose]=useState(0);
 const [inquiry,setInquiry]=useState(null),[refund,setRefund]=useState(0);
 const [message,write]=useState(copy),[sent,send]=useState(false),[opt,setOpt]=useState(true);
 const [query,search]=useState(""),[access,permit]=useState("Editor"),[published,publish]=useState(false);
 const [experience,setExperience]=useState(compact?"create":"engage");
 const [expanded,setExpanded]=useState(false);
 useEffect(()=>{
  if(!compact)return;
  const sync=event=>{
   if(window.innerWidth>1000&&!expanded&&["create","engage","manage"].includes(event.detail)){
    setExperience(event.detail);setExpanded(false);
   }
  };
  document.addEventListener("ff:product-scene",sync);
  return()=>document.removeEventListener("ff:product-scene",sync);
 },[compact,expanded]);
 function chooseExperience(kind){setExperience(kind);setExpanded(false);}
 function navigateExperience(kind){setExperience(kind);setExpanded(true);requestAnimationFrame(()=>{const el=document.getElementById(scoped(kind==="manage"?"organizer-demo":"workflow"));el?.scrollIntoView({block:"start"});});}
 useEffect(()=>{
  if(!compact)return;
  const fromHash=hash=>hash===("#"+idPrefix+"organizer-demo")?"manage":hash===("#"+idPrefix+"workflow")?"engage":null;
  const sync=()=>{const kind=fromHash(location.hash);if(kind)navigateExperience(kind);};
  const click=event=>{const href=event.target.closest?.("a[href]")?.getAttribute("href");const kind=fromHash(href);if(kind){event.preventDefault();if(location.hash!==href)history.pushState(null,"",href);navigateExperience(kind);}};
  sync();window.addEventListener("hashchange",sync);document.addEventListener("click",click);
  return()=>{window.removeEventListener("hashchange",sync);document.removeEventListener("click",click);};
 },[compact,idPrefix]);
 const journal=useRef(null),journalTrigger=useRef(null);
 const [a,title,body]=tools[tool];
 const rows=ledger(refund);
 const results=rows.filter(r=>(r[0]+" "+stateOf(r)).toLowerCase().includes(query.toLowerCase().trim()));
 const pack=draft.packages[level];
 function open(i){
  if(compact){setExperience("manage");setExpanded(true);}setView(i);requestAnimationFrame(()=>{const el=document.getElementById(scoped("ff-desk-"+i));el?.focus({preventScroll:true});document.getElementById(scoped("organizer-demo"))?.scrollIntoView({block:"start"})})
 }
 function csv(){
  const lines=rows.map(r=>[r[0],stateOf(r),r[1],r[2],r[1]-r[2]].join(","));
  download("futurefunded-sample-ledger.csv",["Reference,Status,Gross USD,Refund USD,Retained USD",...lines].join("\r\n")+"\r\n","text/csv;charset=utf-8");
 }
 return <><section hidden={compact&&(!expanded||experience!=="manage")} tabIndex={-1} id={scoped("organizer-demo")} className={t.manage} aria-labelledby={scoped("ff-management")}>
  <div data-r04-tour-heading="" className={t.heading}><div><p className={t.kicker}>Organizer Studio</p><h2 id={scoped("ff-management")}>Behind every campaign.</h2></div><Link target="_blank" rel="noreferrer" href="https://getfuturefunded.com/organizer/connect-atx-elite">Organizer sign in ↗</Link></div>
  <div data-r04-desk="" className={t.desk}>
   <div className={t.sidebar}><strong>{name}</strong><small className={t.badge}>Interactive sample</small>
    <div role="group" aria-label="Organizer views">{tabs.map((x,i)=><button id={scoped("ff-desk-"+i)} type="button" key={x} aria-pressed={i===view} onClick={()=>setView(i)} aria-controls={scoped("ff-work")}><Glyph index={i%3}/>{x}<span aria-hidden="true">›</span></button>)}</div>
   </div>
   <div data-r04-work="" className={t.work} id={scoped("ff-work")} key={view}><div data-r043-metrics="" className={t.metrics} aria-label="Sample financial summary">{[["Gross gifts",250],["Refunds",refund],["Retained",250-refund]].map(([label,value])=><div key={label}><small>{label} · sample</small><strong>{money(value)}</strong><span className={t.metricTrack}><i style={{width:`${value/250*100}%`}}/></span></div>)}</div>
    <div data-r043-breakdown="" className={t.executiveBreakdown} aria-label="Illustrative contribution breakdown"><div><strong>Contribution breakdown</strong><small>Sample principal · before fees</small></div>{[["Gross gifts",250],["Refunds",refund],["Retained",250-refund]].map(([label,value])=><div key={label} className={t.executiveBar}><span>{label}</span><span aria-hidden="true"><i style={{width:`${value/250*100}%`}}/></span><strong>{money(value)}</strong></div>)}</div><div className={t.workHead}><h3>{["Campaign settings","Supporter activity","Contribution ledger","Recognition","Journal","Reporting","Publishing","Overview"][view]}</h3><small className={t.status}>{view===0?(published?"Published in demo":"Private draft"):view===1?(opt?"Sample subscriber active":"Sample unsubscribed"):"Sample ledger"}</small></div>
    {view===0&&<>
     <div className={t.line}><div><b className={t.dot} style={{background:draft.color}}/>{draft.title.trim()||"Your headline"}</div>{!team&&<button type="button" onClick={()=>edit("identity")}>Edit brand ↑</button>}</div>
     <div className={t.line}><span>Funding priority · {draft.priority||"Add a priority"}</span>{!team&&<button type="button" onClick={()=>edit("story")}>Edit story ↑</button>}</div>
     <div className={t.line}><label htmlFor={scoped("ff-permission")}>Sample teammate · {access==="Editor"?"Can edit drafts":"Can review and publish"}</label><select id={scoped("ff-permission")} value={access} onChange={e=>permit(e.target.value)}><option>Editor</option><option>Publisher</option></select></div>
     <div className={t.line}><span role="status">{published?"Published in this demo only":"Private draft"}</span><button type="button" onClick={()=>publish(!published)}>{published?"Return to draft":"Simulate publishing"}</button></div>
    </>}
    {view===1&&<>
     <div className={t.line}><span>Subscriber 01 · {opt?"Subscribed":"Unsubscribed"}</span><button type="button" onClick={()=>{setOpt(!opt);send(false)}}>{opt?"Simulate unsubscribe":"Simulate opt-in"}</button></div>
     <div className={t.line}><span>Sample sponsor · {inquiry?inquiry.name:"No inquiry yet"}</span>{inquiry?inquiry.approved?<strong role="status">Approved in demo</strong>:<button type="button" onClick={()=>setInquiry({...inquiry,approved:true})}>Approve sample</button>:<button type="button" onClick={()=>setInquiry({name:pack.name,approved:false})}>Add sample inquiry</button>}</div>
     <div className={t.line}><span>{story}</span><textarea aria-label="Private update" value={message} onChange={e=>{write(e.target.value);send(false)}}/></div>
     <div className={t.line}><span role="status">{!opt?"No opted-in recipients":sent?"1 simulated delivery · No email sent":"Newsletter · 1 sample recipient"}</span><button type="button" disabled={!opt||!message.trim()||sent} onClick={()=>send(true)}>Simulate delivery</button></div>
    </>}
    {view===3&&

        <div className={t.line}>

        {team?<>

        <span>{lead}</span>

        <button onClick={()=>approve(!ok)}>
        {ok?"Undo approval":"Approve recognition"}
        </button>

        </>:<button onClick={()=>
        setInquiry({
        name:pack.name,
        approved:false
        })
        }>

        Add sample inquiry to Supporters

        </button>}

        </div>}

        {view===4&&<>

        <textarea
        aria-label="Draft update"
        value={message}
        onChange={e=>write(e.target.value)}
        />

        <p>{message}</p>

        </>}

        {view===5&&<>

        <button onClick={csv}>
        Export sample CSV
        </button>

        <button onClick={()=>setRefund(refund?0:75)}>
        {refund?"Clear refund":"Preview $75 refund"}
        </button>

        </>}

        {view===6&&

        <button onClick={()=>
        permit(access==="Editor"?"Publisher":"Editor")
        }>

        Sample role · {access} · Change

        </button>}

        {view===7&&

        <p>
        {draft.story} ·
        {published?"Published in demo":"Private draft"}
        </p>}

        {view===2&&<>
     <div className={t.controls}><input type="search" placeholder="Reference or status" aria-label="Search sample transactions" value={query} onChange={e=>search(e.target.value)}/><button type="button" onClick={csv}>Export sample CSV ↓</button></div>
     <div className={t.ledger}><table><thead><tr>{["Reference","Status","Gross","Refund","Retained"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
     {results.map(r=><tr key={r[0]}><td>{r[0]}</td><td>{stateOf(r)}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[1]-r[2]}</td></tr>)}</tbody></table></div>
     {!results.length&&<p role="status">No matching transactions.</p>}
     <div className={t.line}><span>All sample gifts · ${250-refund} retained</span></div>
    </>}
   </div>
  </div>
 </section>
 {showTrust&&<section id={scoped("trust")} className={t.trust} aria-labelledby={scoped("trust-heading")}>
  <p className={t.kicker}>Responsible fundraising</p><h2 id={scoped("trust-heading")}>Confidence at every step.</h2><p className={t.trustIntro}>Understand how contributions, supporter information and organizer access are managed.</p>
  <div>{trust.map(([label,detail],i)=><details key={label}><summary><Glyph index={i+3}/><strong>{label}</strong><span aria-hidden="true" className={t.disclosure}>+</span></summary><p>{detail}</p></details>)}</div>
 </section>}
 </>
}

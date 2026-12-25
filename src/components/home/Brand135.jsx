"use client";
import {Partner44,Footer44} from "./Commercial44";
import Showroom139 from "./Showroom139";
import Operations140 from "./Operations140";
import ManifestoHF3 from "./ManifestoHF3";
import "./Essentials126R1.css";
import "./Architecture126R2.css";
import "./Product125.css";
import "./VisualHF1.css";
import "./Purity24HF7R2.css";
import "./CLI22.css";

import {useState,useRef} from "react"
import {usePathname} from "next/navigation"
import {QRCodeSVG} from "qrcode.react"
import {Tour} from "./Desk118"
import OrganizerPreview, {organizerSample} from "./OrganizerPreview128"
import "./Platform128.css"
import "./Commercial125.css"
import "./Compact119.css"
import "./Finish20.css"
import "./Polish21.css"
import "./UnifiedHF3.css"
import "./Signature23.css"
import "./Flagship23B.css"
import "./Flagship23B2.css"
import "./Commercial131.css"
import "./Brand135.css"
function Crest(){return <svg width="32" height="28" viewBox="0 0 100 75" aria-hidden="true"><path fill="currentColor" d="M47 1 9 18Q2 21 2 29V74H23V49L43 42V29L23 36V30L47 19Z"/><path fill="#9775D2" d="M53 1 91 18Q98 21 98 29V74H77V49L57 42V29L77 36V30L53 19Z"/></svg>}

const url="https://getfuturefunded.com/c/connect-atx-elite"
const media="/media/connect-atx-elite/"

const photos=[
 "hero-team.webp",
 "archive-team-portrait.jpg",
 "archive-medal-team.avif",
 "kvue-feature-preview.webp"
]

const needs=[
 "Player access",
 "Practice",
 "Competition",
 "Travel",
 "Uniforms",
 "Equipment"
]

const shots=[
 "Team",
 "Coaches",
 "Medals",
 "KVUE"
]

const art=[
 "7th-gold.webp",
 ...needs.slice(1).map(
  x=>"needs/"+x.toLowerCase()+".webp"
 )
]

const captions=[
 "Help a family cover season fees.",
 "Reserve a court for weekly practice.",
 "Cover tournament entry fees.",
 "Help families reach away games.",
 "Outfit players for game day.",
 "Supply balls and training gear."
]

const tabs=[
 "Impact",
 "Sponsorships",
 "Stories & media",
 "Distribution",
 "Campaign updates"
]

const tiers=["$300","$750","$1,500"]

function Atelier({ed}) {
 const [study,setStudy]=useState(ed==='11'?1:0);
 const [step,setStep]=useState(0);
 const data=[
 ['Discover','Tell your story','Give your community a reason to care.','hero-team.webp','The game is only the beginning.','Program photography and editorial storytelling.'],
 ['Support','Inspire giving','Make meaningful contributions possible.','needs/practice.webp','Make a season possible.','Player access · Practice · Competition'],
 ['Participate','Build partnerships','Welcome businesses and community advocates.','archive-team-portrait.jpg','Season partnerships','Inquiry only · No payment'],
 ['Return','Stay connected','Keep supporters close to the mission.','archive-medal-team.avif','Building a stronger season together','Season Journal · December 11, 2026']];
 const titles=[<>One destination.<br/><em>Every way to support.</em></>,<>A place for your purpose.<br/><em>Not just a page for payments.</em></>,<>From the first connection<br/><em>to lasting support.</em></>];
 function evidence(i){return <div className="at37-proof"><small>CONNECT ATX ELITE / PRODUCT EXAMPLE</small><h3>{data[i][4]}</h3>{i===2?<div className="at37-tiers">{tiers.map((t,j)=><div key={t}><strong>{t}</strong><span>{['Supporting Sponsor','Community Partner','Season Partner'][j]}</span></div>)}</div>:i===3?<div className="at37-journal"><img src={media+data[i][3]} alt="Program archive"/><div>Season Journal<br/><small>December 11, 2026</small></div><QRCodeSVG value={url} size={64}/></div>:i===1?<div className="at37-needs">{['practice','competition','equipment'].map(n=><div key={n}><img src={media+'needs/'+n+'.webp'} alt=""/>{n}</div>)}</div>:<img className="at37-story" src={media+photos[3]} alt="KVUE program story preview"/>}<p>{data[i][5]}</p></div>}
 return <section id="r12-platform" className={'ff35-manifesto ff36-exhibition at37 at37-'+study} aria-labelledby="ff31-engage-title"><header id="r12-solutions" className="at37-head"><small>03 / THE FUNDRAISING EXPERIENCE</small><h2 id="ff31-engage-title">{titles[study]}</h2><p>Bring your story, your supporters and your fundraising together in one branded destination.</p></header><nav className="at37-review" aria-label="Creative studies">{['A / Connected experience','B / Editorial narrative','C / Supporter journey'].map((s,i)=><button key={s} type="button" aria-pressed={study===i} onClick={()=>{setStudy(i);setStep(0)}}>{s}</button>)}</nav>
 {study===0?<div className="at37-theater"><nav aria-label="Capabilities">{data.map((d,i)=><button type="button" key={d[0]} aria-pressed={step===i} onClick={()=>setStep(i)}><small>0{i+1}</small><strong>{d[1]}</strong></button>)}</nav><div className="at37-stage" key={step}><img className="at37-scene" src={media+data[step][3]} alt="Connect ATX Elite program archive"/><div className="at37-stagecopy"><small>0{step+1} / {data[step][0]}</small><h3>{data[step][2]}</h3></div>{evidence(step)}</div></div>:study===1?<div className="at37-editorial">{data.map((d,i)=><article key={d[0]}><img className="at37-editorial-photo" src={media+d[3]} alt="Connect ATX Elite program archive"/><div className="at37-editorial-copy"><small>0{i+1} / {d[0]}</small><h3>{d[1]}</h3><p>{d[2]}</p>{evidence(i)}</div></article>)}</div>:<div className="at37-journey"><div className="at37-chapters">{data.map((d,i)=><div key={d[0]} className={'at37-chapter '+(step===i?'active':'')}><button type="button" aria-expanded={step===i} onClick={()=>setStep(i)}><img src={media+d[3]} alt=""/><span><small>0{i+1}</small><strong>{d[0]}</strong></span></button>{step===i&&<div className="at37-chapterbody"><h3>{d[2]}</h3>{evidence(i)}</div>}</div>)}</div><div className="at37-controls"><button type="button" onClick={()=>setStep((step+3)%4)}>← Previous</button><span aria-live="polite">0{step+1} / 04</span><button type="button" onClick={()=>setStep((step+1)%4)}>Next →</button></div></div>}
 <div className="at37-foot"><small>Authentic campaign assets · Test-mode product illustration</small><a href={url} target="_blank" rel="noreferrer">Explore a complete campaign ↗</a></div></section>
}

export default function Exhibit({draft:current,example:active,edit,request,team,teamDraft,selectTeam}){

 const [atx,setAtx]=useState(false)

 const draft=atx?teamDraft:current
 const example=atx?team:active

 const ed=usePathname().split("/").filter(Boolean).pop()

 const [tab,T]=useState(1)
 const [photo,F]=useState(0)
 const [need,N]=useState(0)
 const [tier,S]=useState(1)
 const [copy,C]=useState("Copy campaign link")
 const [sampleView,setSampleView]=useState(2)
 const [sampleOpen,setSampleOpen]=useState(false)
 const [shareOpen,setShareOpen]=useState(false)
 const [feature,setFeature]=useState(0)
 function showSample(view){setSampleOpen(sampleOpen&&sampleView===view?false:true);setSampleView(view)}

 const dialog=useRef(null)
 const opener=useRef(null)
 const org=draft.name?.trim()||example.name

 function openDesk(event){
  setAtx(event.currentTarget.id==="open119")
  opener.current=event.currentTarget
  if(!dialog.current.open){
   dialog.current.showModal()
  }
 }

 const picture=[
  need===0?photos[0]:art[need],
  photos[1],
  photos[photo],
  photos[2],
  photos[0]
 ][tab]

 const role=[
  "Supporting Sponsor",
  "Community Partner",
  "Season Partner"
 ][tier]

 const [company,setCompany]=useState("")
 const [expanded,expand]=useState(false)
 const [mediaOpen,setMediaOpen]=useState(false)
 const mediaDialog=useRef(null)
 const [audience,A]=useState(0)
 const [invitationStatus,setInvitationStatus]=useState("")

 const invite=[
  "Join us in helping Austin families cover the cost of basketball.",
  "Would your business like to sponsor Connect ATX Elite this season?"
 ][audience]

 function options(items,index,set,pics){

  return <div className="ff7r2-options">

   {items.map((x,i)=>

    <button
     type="button"
     key={x}
     aria-pressed={index===i}
     onClick={()=>set(i)}
    >

     {pics&&<img src={media+pics[i]} alt=""/>}

     {x}

    </button>

   )}

  </div>
 }

return <><div id="ff7r2" className={"ff35 ff37 edition"+ed}>
<Showroom139 ed={ed}/><Operations140 ed={ed} openDesk={openDesk} org={org}/>
<Partner44 request={request}/></div><Footer44 brand={<><Crest/> FutureFunded</>} edit={edit} request={request} organizer={openDesk} legacy/> <div className={"compact119 edition"+ed+" hf3-product ff7r2-dialog-host"}><dialog ref={mediaDialog} className="r1-media-dialog" aria-label="Expanded team archive" onClose={()=>setMediaOpen(false)}><button type="button" autoFocus onClick={()=>mediaDialog.current.close()}>Close ×</button>{mediaOpen&&<img src={media+photos[photo]} alt={shots[photo]}/>}</dialog>
  <dialog
   ref={dialog}
   aria-label={"Organizer Studio · "+org}
   onClose={()=>{
    opener.current?.focus({preventScroll:true})
    opener.current=null
   }}
  >

   <div className="bar">

    <b>{draft.name || example.name} · {draft.priority || example.priority} · Local sample</b>

    <button
     type="button"
     onClick={()=>dialog.current.close()}
    >
     Close ×
    </button>

   </div>

   <Tour
    idPrefix="hf3-"
    key={example.id}
    draft={draft}
    example={example}
    showTrust={false}
    edit={step=>{
     opener.current=null
     dialog.current.close()
     if(atx)selectTeam()
     edit(step)
    }}
   />

  </dialog></div></>
}
"use client";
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

return <><div id="ff7r2" className={"ff31 ff32 ff33 edition"+ed}>
<section id="r12-platform" className="ff31-engage" aria-labelledby="ff31-engage-title">
<header id="r12-solutions" className="ff31-heading"><small>03 / COMMUNITY ENGAGEMENT</small><h2 id="ff31-engage-title">Build relationships.<br/>Not just revenue.</h2><a href={url}>Explore Connect ATX Elite ↗</a></header>
<div className="ff31-exhibit"><nav aria-label="Community capabilities">{["Partnerships","Stories & media","Season Journal","Distribution"].map((label,i)=><button type="button" key={label} aria-pressed={feature===i} onClick={()=>setFeature(i)}><small>0{i+1}</small>{label}<span>↗</span></button>)}</nav>
<div className="ff31-stage" aria-live="polite">
{feature===0?<><small>CONNECT ATX ELITE / PARTNERSHIP COLLECTION</small><h3>Give businesses a place in your story.</h3><div className="ff31-recognition">{tiers.map((price,i)=><a key={price} href={url+"?view=partners"}><small>{["Supporting Sponsor","Community Partner","Season Partner"][i]}</small><div className="ff33-placement" aria-label="Illustrative sponsor recognition"><span>CONNECT ATX ELITE</span><b>{["Community supporters","Partner recognition","Season partner"][i]}</b><span className="ff33-mark">{["Acknowledgment","Logo placement","Featured placement"][i]}</span></div><strong>{price}</strong><span>{["Website acknowledgment","Logo and website link","Featured sponsor placement"][i]}</span><em>Inquire ↗</em></a>)}</div><small>Recognition packages · Inquiry only · Benefits agreed with the organizer</small></>:feature===1?<><small>INDEPENDENT COVERAGE / PROGRAM ARCHIVE</small><h3>Let your story travel.</h3><div className="ff31-media"><img src={media+photos[3]} alt="Connect ATX Elite media feature"/><div><strong>Featured by KVUE</strong><a href={url+"?view=program"}>Explore program story ↗</a><button type="button" onClick={()=>{F(2);setMediaOpen(true);mediaDialog.current.showModal()}}>Open archive preview ↗</button><a href={url+"?view=program"}>Full campaign archive · 8 photos ↗</a></div></div></>:feature===2?<><small>THE SEASON JOURNAL</small><h3>Building a stronger season together.</h3><div className="ff31-paper ff32-journal"><img src={media+photos[0]} alt="Connect ATX Elite team"/><div><small>CAMPAIGN UPDATES / DEC 11, 2026</small><p>Follow the program’s season milestones and community news.</p><a href={url+"?view=updates"}>Read updates & subscribe ↗</a></div></div></>:<><small>COMMUNITY DISTRIBUTION</small><h3>Take your campaign anywhere.</h3><div className="ff31-share"><QRCodeSVG value={url} size={112} level="M"/><div><strong>One campaign. Every channel.</strong><small>Share this campaign link or scan the QR code.</small><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(url);C("Copied")}catch{C(url)}}}>{copy}</button><a href={url}>Open campaign ↗</a><span role="status">{copy==="Copied"?"Link copied":""}</span></div></div></>}
</div></div></section>
<section id="ff125-operations" className="ff31-operate" aria-labelledby="ff31-operate-title"><header className="ff31-heading"><small>04 / ORGANIZER STUDIO</small><h2 id="ff31-operate-title">Everything behind<br/>your mission.</h2><button id="open119" type="button" onClick={openDesk}>Open full workspace ↗</button></header><div className="ff31-console"><div className="ff31-ledger"><small>CONNECT ATX ELITE / SAMPLE WORKSPACE</small><dl>{[["Gross gifts",organizerSample.gross],["Refunds","$0.00"],["After refunds",organizerSample.gross]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="ff31-bar" aria-label="Sample gifts: 150, 75 and 25 dollars"><i/><i/><i/></div><div className="ff32-legend">{["$150 · 60%","$75 · 30%","$25 · 10%"].map(x=><span key={x}>{x}</span>)}</div><small>3 illustrative transactions · Before fees</small><table className="ff33-records"><caption>Sample contribution ledger</caption><thead><tr><th scope="col">Record</th><th scope="col">Status</th><th scope="col">Gift</th></tr></thead><tbody>{[150,75,25].map((amount,i)=><tr key={amount}><td>Sample gift 0{i+1}</td><td>Illustrative</td><td>${amount}.00</td></tr>)}</tbody></table></div><div className="ff31-operations">{[[2,"Contribution records"],[1,"Supporter relationships"],[0,"Campaign access"]].map(([v,label])=><button key={v} type="button" aria-expanded={sampleOpen&&sampleView===v} aria-controls="r128-sample" onClick={()=>showSample(v)}>{label}<span>{sampleOpen&&sampleView===v?"−":"+"}</span></button>)}<small>Interactive sample · No live data</small></div></div><div id="r128-sample" hidden={!sampleOpen}><OrganizerPreview idPrefix="ess-" draft={teamDraft} example={team} view={sampleView} setView={setSampleView}/></div></section>
<section id="ff125-commercial" className="ff31-invite"><header id="r12-organizations" className="ff31-heading"><small>05 / PARTNER WITH FUTUREFUNDED</small><div><h2>Make FutureFunded yours.</h2><p className="ff32-intro">Your organization’s identity, giving experience and campaign operations — together in one branded platform.</p></div><button type="button" onClick={()=>request("Request a walkthrough")}>Request a walkthrough ↗</button></header><div className="ff33-path"><span>01 / Define your brand</span><span>02 / Shape your campaign</span><span>03 / Prepare to launch</span></div><div className="ff31-disclosures"><details id="r12-infrastructure"><summary>Pricing &amp; setup</summary><p>Discuss branding, fees, payouts and launch requirements.</p><button type="button" onClick={()=>request("Setup and pricing")}>Ask about pricing ↗</button></details><details id="r12-partners"><summary>Organization &amp; agency partnerships</summary><p>Discuss organization branding and access requirements.</p><button type="button" onClick={()=>request("Partnership walkthrough")}>Discuss a partnership ↗</button></details><details><summary>Payments &amp; policies</summary><p>This demonstration uses sample data. Discuss payment setup, fees and refund policies before launch.</p><a href={url+"?view=impact"}>Campaign FAQs ↗</a> · <a href="https://getfuturefunded.com/refund-policy">Refund policy ↗</a></details></div></section>
<footer className="ff31-footer"><div className="ff31-signature"><b><Crest/> FutureFunded</b><p>Your brand. Your community.</p></div><div className="ff31-links"><div><strong>Platform</strong><a href="#community-experience">Campaigns</a><button type="button" onClick={openDesk}>Preview Organizer Studio</button></div><div><strong>Help</strong><a href="mailto:support@getfuturefunded.com">Contact support</a><a href="#flagship">Back to top ↑</a></div><div><strong>Policies · Drafts for review</strong><a href="https://getfuturefunded.com/privacy">Privacy</a><a href="https://getfuturefunded.com/terms">Terms</a><a href="https://getfuturefunded.com/refund-policy">Refunds</a></div></div><div className="ff31-end"><span>© 2026 FutureFunded</span><a href="https://getfuturefunded.com/organizer/connect-atx-elite" target="_blank" rel="noreferrer">Connect ATX Elite organizer sign in ↗</a></div></footer></div><div className={"compact119 edition"+ed+" hf3-product ff7r2-dialog-host"}><dialog ref={mediaDialog} className="r1-media-dialog" aria-label="Expanded team archive" onClose={()=>setMediaOpen(false)}><button type="button" autoFocus onClick={()=>mediaDialog.current.close()}>Close ×</button>{mediaOpen&&<img src={media+photos[photo]} alt={shots[photo]}/>}</dialog>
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
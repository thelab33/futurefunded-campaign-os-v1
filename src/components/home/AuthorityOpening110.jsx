
"use client";

import {useEffect,useState,useRef,useLayoutEffect} from "react";
import {usePathname} from "next/navigation";
import OriginalOpening from "./CinemaOpening119";
import "./authority110.css";

const SPECS={
  2:{
    name:"Maison Collective",
    ink:"#16372D",
    accent:"#245842",
    paper:"#F8F8F3",
    top:"Good things",
    end:"grow together.",
    body:"Create a fundraising experience that looks, feels and belongs to your community."
  },
  3:{
    name:"The Pursuit",
    ink:"#111C2B",
    accent:"#17283F",
    paper:"#F5F6F8",
    top:"YOUR MISSION.",
    end:"MADE POSSIBLE.",
    body:"Branded fundraising for the people building something bigger."
  },
  4:{
    name:"Signature Atelier",
    ink:"#302B25",
    accent:"#785738",
    paper:"#FBF9F4",
    top:"Your mission.",
    end:"fund it.",
    body:"Branded fundraising for teams, schools and community organizations."
  },
  5:{
    name:"Architectural Uplift",
    ink:"#142E44",
    accent:"#20577B",
    paper:"#F5F8FA",
    top:"Your brand.",
    end:"Your platform.",
    body:"Fundraising infrastructure designed around your organization."
  },
  6:{
    name:"Living Platform",
    ink:"#171F39",
    accent:"#354DB0",
    paper:"#F7F8FE",
    top:"Your mission.",
    end:"fund it.",
    body:"Branded fundraising for teams, schools and community organizations."
  }
};

const labels={
 school:"Schools & PTAs",
 nonprofit:"Nonprofits",
 community:"Churches & faith",
 faith:"Churches & faith",
 teams:"Teams & clubs",
 civic:"Civic & government",
 arts:"Arts & culture"
};

const focus={
 school:"49% 37%",
 nonprofit:"50% 55%",
 community:"52% 41%",
 faith:"50% 42%",
 teams:"57% 38%",
 civic:"56% 42%",
 arts:"49% 41%"
};

function imageOf(x){
 const a=x?.image?.src||x?.image||x?.photo||"";
 return typeof a==="string"?a:a?.src||"";
}

function Brand({light=false}){
 return <span className="fa-brand">
  <svg viewBox="0 0 64 52" width="34" height="29"
   aria-hidden="true">
   <path fill={light?"#fff":"currentColor"}
    d="M29 2 8 12Q3 14 3 21V49L15 44V33L27 28V19L15 24V20L29 14Z"/>
   <path fill="#8871C5"
    d="M35 2 56 12Q61 14 61 21V49L49 44V33L37 28V19L49 24V20L35 14Z"/>
  </svg>
  FutureFunded
 </span>
}

function Sculpture(){
 return <div className="fa-sculpture" aria-hidden="true">
 <svg viewBox="0 0 600 430">
  <defs>
   <linearGradient id="f110blue" x1="0" y1="0" x2="1" y2="1">
    <stop stopColor="#B8D7FF"/>
    <stop offset=".32" stopColor="#4779B6"/>
    <stop offset=".75" stopColor="#173F7A"/>
    <stop offset="1" stopColor="#102D56"/>
   </linearGradient>
   <linearGradient id="f110iris" x1="1" y1="0" x2="0" y2="1">
    <stop stopColor="#CDC7FA"/>
    <stop offset=".4" stopColor="#947BCB"/>
    <stop offset="1" stopColor="#493B91"/>
   </linearGradient>
   <radialGradient id="f110shadow">
    <stop stopColor="#263E75" stopOpacity=".22"/>
    <stop offset="1" stopColor="#263E75" stopOpacity="0"/>
   </radialGradient>
  </defs>
  <ellipse cx="300" cy="372" rx="255" ry="38"
   fill="url(#f110shadow)"/>
  {[0,1].map(i=><g key={i}
    transform={i?"translate(600 0) scale(-1 1)":""}>
   <path d="M285 30 100 117Q69 132 69 170V326L99 349
    169 310V229L258 190V136L169 175V155L254 117Q285 106 285 63Z"
    fill={i?"#5E4AA6":"#24477F"}/>
   <path d="M285 30 100 117Q69 132 69 170V326L99 349
    V184Q99 151 126 137L285 63Z"
    fill={i?"#BBB1ED":"#A8C6EB"}/>
   <path d="M285 48 126 123Q99 136 99 168V349L169 317
    V238L258 199V148L169 186V159L254 121Q285 108 285 73Z"
    fill={`url(#${i?"f110iris":"f110blue"})`}
    stroke="#FFFFFF" strokeOpacity=".65" strokeWidth="2"/>
   <path d="M169 238 258 199 239 184 150 222Z"
    fill={i?"#392C76":"#14294F"}/>
  </g>)}
 </svg>
 </div>
}

function Experience(props){
 const path=usePathname();
 const n=Number(path?.match(/authority\/0?([2-6])/)?.[1]||6);
 const s=SPECS[n];

 const {
  example,draft,update,audience,
  examples,changeAudience,edit,request,
  preview,setGift,gift,logo
 }=props;

 const [studio,setStudio]=useState(false);
 const [automatic,setAutomatic]=useState(true);
 const [cycle,setCycle]=useState(false);
 const [reduced,setReduced]=useState(false);
 const [replay,setReplay]=useState(0);
 const [amount,setAmount]=useState(2);
 const [monthly,setMonthly]=useState(false);
 const [mobile,setMobile]=useState("support");
 const [menu,setMenu]=useState(false);
 const [copied,setCopied]=useState("");
 const [tab,setTab]=useState("brand");
 const [original,setOriginal]=useState(false);

 const photo=useRef(null);
 const supporterPhoto=useRef(null);
 const oldRect=useRef(null);
 const animation=useRef(null);
 const stage=useRef(null);
 const region=useRef(null);

 const color=draft.color||s.accent;
 const name=draft.name||example.name||"Your organization";
 const title=draft.title||example.title||"Your campaign";
 const priority=draft.priority||example.priority||"Campaign needs";
 const image=imageOf(example);
 const category=labels[audience]||example.label;
 const money=[25,75,150];
 const selected=Number.isInteger(gift)&&gift>=0&&gift<3
    ?gift:amount;
 const other=examples.filter(x=>x.id!==audience);

 useEffect(()=>{
  const mq=matchMedia("(prefers-reduced-motion: reduce)");
  function check(){
   setReduced(mq.matches);
   if(mq.matches){
    setAutomatic(false);
    setCycle(false);
    setStudio(true);
   }
  }
  check();
  mq.addEventListener("change",check);
  return()=>mq.removeEventListener("change",check);
 },[]);

 function reveal(){
  if(photo.current){
   oldRect.current=photo.current.getBoundingClientRect();
  }
  setStudio(true);
  setAutomatic(false);
 }

 useEffect(()=>{
  if(!automatic||reduced||original)return;
  const timer=setTimeout(reveal,1600);
  return()=>clearTimeout(timer);
 },[automatic,replay,reduced,original]);

 useLayoutEffect(()=>{
  if(!studio||!oldRect.current||reduced)return;
  const target=
    photo.current?.getBoundingClientRect().width
      ?photo.current:supporterPhoto.current;
  if(!target)return;
  const a=oldRect.current;
  const b=target.getBoundingClientRect();
  oldRect.current=null;
  if(!b.width||!b.height)return;
  animation.current?.cancel();
  animation.current=target.animate([
   {
    transformOrigin:"0 0",
    transform:`translate(${a.left-b.left}px,${a.top-b.top}px)
     scale(${a.width/b.width},${a.height/b.height})`,
    borderRadius:"3px"
   },
   {
    transformOrigin:"0 0",
    transform:"translate(0,0) scale(1,1)",
    borderRadius:"10px"
   }
  ],{
    duration:850,
    easing:"cubic-bezier(.22,.76,.22,1)"
  });
  return()=>animation.current?.cancel();
 },[studio,reduced]);

 useEffect(()=>{
  if(!cycle||original||!examples.length)return;
  const timer=setTimeout(()=>{
   if(document.hidden){
    setCycle(false);
    return;
   }
   const index=examples.findIndex(x=>x.id===audience);
   changeAudience(examples[(index+1)%examples.length].id);
  },7500);
  return()=>clearTimeout(timer);
 },[cycle,audience,examples,original]);

 function stop(){
  setCycle(false);
  setAutomatic(false);
  if(animation.current?.playState==="running"){
   animation.current.finish();
  }
 }

 function choose(x){
  stop();
  changeAudience(x.id);
  setCopied("");
  setMenu(false);
 }

 function showStory(){
  stop();
  setStudio(false);
 }

 function startReplay(){
  setCycle(false);
  setStudio(reduced);
  setAutomatic(!reduced);
  setReplay(v=>v+1);
 }

 function explore(){
  stop();
  setMobile("edit");
  reveal();
 }

 function selectAmount(i){
  stop();
  setAmount(i);
  setGift?.(i);
 }

 async function copySummary(){
  const text=`${name}\n${title}\nFunding priority: ${priority}`;
  try{
   await navigator.clipboard.writeText(text);
   setCopied("Campaign summary copied");
  }catch{
   setCopied("Clipboard unavailable");
  }
 }

 if(original){
  return <>
   <button className="fa-return"
    onClick={()=>setOriginal(false)}>
    Return to R11.10
   </button>
   <OriginalOpening {...props}/>
  </>
 }

 const picture=<div className="fa-photo" ref={photo}>
   {image&&<img
    key={image}
    src={image}
    alt={example.image?.alt||name}
    loading="eager"
    fetchPriority="high"
    style={{objectPosition:focus[audience]||
     example.image?.objectPosition||"50% 45%"}}
   />}
   <div className="fa-caption">
    <span>{category}</span>
    <strong>{title}</strong>
    <small>{name}</small>
   </div>
 </div>;

 const copy=<div className="fa-copy" key={replay}>
  {(n===2||n===4||n===5)&&
   <div className="fa-eyebrow">
    FutureFunded / Community fundraising
   </div>}
  <h1>
   <span>{s.top}</span>
   {n===5&&<span>Your people.</span>}
   {n===4&&!studio&&<span>A platform</span>}
   <span>
    {n===6?"A platform to ":n===4?
     studio?"A platform to ":"to ":""}
    <em>{s.end}</em>
   </span>
  </h1>
  <div className="fa-message">
   <p>{s.body}</p>
   <div className="fa-actions">
    <button className="fa-primary" onClick={explore}>
     Explore the platform <span>→</span>
    </button>
    <button className="fa-secondary"
     onClick={()=>edit?edit("identity"):explore()}>
     Start fundraising ↗
    </button>
   </div>
  </div>
 </div>;

 const gallery=<div className="fa-gallery">
   {other.map(x=><button key={x.id}
     onClick={()=>choose(x)}
     aria-label={labels[x.id]||x.label}>
    {imageOf(x)&&<img src={imageOf(x)}
     alt="" loading="lazy"/>}
    <span>{labels[x.id]||x.label}</span>
   </button>)}
 </div>;

 const editor=<div className="fa-editor">
  <div className="fa-editor-head">
   <strong>Campaign Studio</strong>
   <span>Sample draft</span>
  </div>
  <div className="fa-editor-body">
   <aside className="fa-inspector">
    <div className="fa-tabs">
     {["brand","story"].map(t=>
      <button key={t}
       aria-pressed={tab===t}
       onClick={()=>setTab(t)}>
       {t==="brand"?"Brand":"Story"}
      </button>)}
    </div>
    {tab==="brand"?<>
     <label>Organization
      <input value={draft.name||""}
       maxLength={100}
       onChange={e=>update({name:e.target.value})}/>
     </label>
     <label>Campaign headline
      <textarea rows="2" maxLength={120}
       value={draft.title||""}
       onChange={e=>update({title:e.target.value})}/>
     </label>
     <div className="fa-color-label">Brand color</div>
     <div className="fa-swatches">
      {["#354DB0","#195B45","#A64712","#773748","#253348"].map(c=>
       <button key={c} aria-label={"Use "+c}
        aria-pressed={color.toLowerCase()===c.toLowerCase()}
        style={{background:c}}
        onClick={()=>update({color:c})}>
        {color.toLowerCase()===c.toLowerCase()?"✓":""}
       </button>)}
     </div>
    </>:<>
     <label>Campaign story
      <textarea rows="5" maxLength={600}
       value={draft.story||""}
       onChange={e=>update({story:e.target.value})}/>
     </label>
     <label>Funding priority
      <input maxLength={100}
       value={draft.priority||""}
       onChange={e=>update({priority:e.target.value})}/>
     </label>
    </>}
    <button className="fa-open"
     onClick={()=>edit?edit(tab==="brand"?"identity":"story"):
       setOriginal(true)}>
      Open full Studio ↗
    </button>
   </aside>
   <div className="fa-workarea">
    <div className="fa-canvas">
     <div className="fa-tenant">
      {logo?<img src={logo} alt=""/>:
       <i>{name.charAt(0)}</i>}
      <strong>{name}</strong>
     </div>
     {picture}
     <div className="fa-priority">
      <div><small>Funding priority</small>
       <strong>{priority}</strong></div>
      <button onClick={()=>preview?preview():setMobile("support")}>
       Preview ↗
      </button>
     </div>
    </div>
   </div>
  </div>
 </div>;

 const supporter=<aside className="fa-support">
  <div className="fa-support-head">
   <strong>Supporter experience</strong>
   <span>Preview</span>
  </div>
  <div className="fa-support-inner">
   <div className="fa-tenant">
    <i>{name.charAt(0)}</i><strong>{name}</strong>
   </div>
   {image&&<img ref={supporterPhoto} loading="eager" className="fa-support-photo"
    src={image} alt=""
    style={{objectPosition:focus[audience]||"50% 45%"}}/>}
   <h2>{title}</h2>
   <p>{draft.story||priority}</p>
   <div className="fa-funding">
    <small>What your gift supports</small>
    <strong>{priority}</strong>
   </div>
   <div className="fa-frequency">
    {[false,true].map(m=>
     <button key={String(m)}
      aria-pressed={monthly===m}
      onClick={()=>setMonthly(m)}>
      {m?"Monthly":"One time"}
     </button>)}
   </div>
   <div className="fa-amounts">
    {money.map((v,i)=>
     <button key={v}
      aria-pressed={selected===i}
      onClick={()=>selectAmount(i)}>
      ${v}
     </button>)}
   </div>
   <button className="fa-give"
    onClick={()=>preview?preview():setOriginal(true)}>
    Preview ${money[selected]}{monthly?"/month":""} →
   </button>
   <small className="fa-disclaimer">
    Illustrative example · No payment
   </small>
   <button className="fa-share" onClick={copySummary}>
    Copy campaign summary ↗
   </button>
   <small role="status">{copied}</small>
  </div>
 </aside>;

 return <section
  ref={region}
  id="flagship"
  tabIndex={-1}
  className={`fa110 fa-${n} ${studio?"is-studio":"is-story"}`}
  style={{
   "--fa-ink":s.ink,
   "--fa-accent":s.accent,
   "--fa-paper":s.paper,
   "--fa-tenant":color,
   "--fa-image":image?`url("${image}")`:"none"
  }}
  onFocusCapture={e=>{
   if(!e.target.closest("[data-fa-playback]"))stop();
  }}
  onPointerDownCapture={e=>{
   if(!e.target.closest("[data-fa-playback]"))stop();
  }}
  onMouseEnter={()=>setCycle(false)}
  onKeyDown={e=>{
   if(e.key==="Escape"){
    setMenu(false);
    stop();
   }
  }}
 >
  <header className="fa-mast">
   <button onClick={showStory} aria-label="FutureFunded opening">
    <Brand light={n===3}/>
   </button>
   <nav>
    <button onClick={explore}>Platform</button>
    <button onClick={()=>setMenu(v=>!v)}
     aria-expanded={menu}>Solutions ⌄</button>
    <button onClick={showStory}>Campaigns</button>
   </nav>
   <button className="fa-talk"
    onClick={()=>request?request("Organization walkthrough"):
     setOriginal(true)}>
    Request a walkthrough ↗
   </button>
   <button className="fa-menu-toggle"
    onClick={()=>setMenu(v=>!v)}
    aria-expanded={menu}>Menu</button>
   {menu&&<div className="fa-menu">
    {examples.map(x=>
     <button key={x.id} onClick={()=>choose(x)}>
      {labels[x.id]||x.label} ↗
     </button>)}
    <button onClick={()=>request?.("Individual fundraising inquiry")}>
     Individual fundraisers ↗
    </button>
    <button onClick={()=>request?.("Organization walkthrough")}>
     Request a walkthrough ↗
    </button>
   </div>}
  </header>

  <div className="fa-main" ref={stage}>
   {copy}
   {!studio&&<div className="fa-exhibit">
    {picture}
    {n===2&&gallery}
    {n===5&&<Sculpture/>}
   </div>}
  </div>

  {studio&&<div className="fa-product">
   {n===5&&<Sculpture/>}
   <div className="fa-product-nav">
    <strong><i/>{name}</strong>
    <div>
     <button onClick={showStory}>Story</button>
     <button aria-pressed="true" onClick={explore}>
      Campaign Studio
     </button>
    </div>
    <button onClick={()=>preview?preview():setMobile("support")}>
     Supporter preview ↗
    </button>
   </div>

   <div className="fa-mobile-tabs">
    <button aria-pressed={mobile==="edit"}
     onClick={()=>setMobile("edit")}>Organizer</button>
    <button aria-pressed={mobile==="support"}
     onClick={()=>setMobile("support")}>Supporter</button>
   </div>

   <div className={"fa-workspace show-"+mobile}>
    {n===2&&gallery}
    {editor}
    {supporter}
   </div>
  </div>}

  <div className="fa-rail" role="group" aria-label="Explore fundraising communities">
   <button onClick={startReplay}>↻ Replay</button>
   <div>
    {examples.map(x=>
     <button key={x.id}
      aria-pressed={x.id===audience}
      onClick={()=>choose(x)}>
      <i style={{background:x.color||s.accent}}/>
      {labels[x.id]||x.label}
     </button>)}
   </div>
   <button data-fa-playback=""
    onClick={()=>{
    setAutomatic(false);
    setCycle(v=>!v);
   }}>
    {cycle?"Ⅱ Pause":"▷ Play stories"}
   </button>
  </div>
 </section>
}

export default function AuthorityOpening(props){
 const valid=props.example&&props.draft&&
  typeof props.update==="function"&&
  typeof props.changeAudience==="function"&&
  Array.isArray(props.examples);

 if(!valid)return <OriginalOpening {...props}/>;

 return <Experience {...props}/>;
}

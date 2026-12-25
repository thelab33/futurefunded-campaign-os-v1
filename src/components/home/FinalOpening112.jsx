
"use client";

import {useEffect,useState,useRef,useLayoutEffect,useMemo} from "react";
import {usePathname} from "next/navigation";
import OriginalOpening from "./CinemaOpening119";
import "./authority110.css";
import "./pursuit111.css";
import "./final112.css";
import Mark112 from "./Mark112";


const SPECS={
  7:{
    name:"Humanist",
    ink:"#142438",
    accent:"#334BB1",
    paper:"#F7F8FB",
    top:"Your mission.",
    end:"Made possible.",
    body:"Create a fundraising experience that brings your people together, in your own brand."
  },
  8:{
    name:"Editorial",
    ink:"#20262C",
    accent:"#785D40",
    paper:"#FAF9F6",
    top:"Your mission.",
    end:"Made possible.",
    body:"Behind every meaningful mission is a community ready to support it."
  },
  9:{
    name:"Institutional",
    ink:"#132139",
    accent:"#354DB0",
    paper:"#F6F8FD",
    top:"Your mission.",
    end:"A platform to fund it.",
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
 school:"66% 37%",
 nonprofit:"54% 53%",
 community:"59% 42%",
 faith:"59% 42%",
 teams:"63% 38%",
 civic:"61% 43%",
 arts:"62% 40%"
};

const STORIES={
 arts:{
  line:"Give aspiring artists access to materials, instruction and a place to create together.",
  impact:["Art supplies","Clay and glazing materials","A community workshop"]
 },
 school:{
  line:"Help students discover what they can create with the right resources.",
  impact:["Classroom supplies","Creative project materials","Science and learning kits"]
 },
 civic:{
  line:"Create accessible outdoor spaces where neighbors can gather, play and belong.",
  impact:["Garden materials","Community planting supplies","Young shade trees"]
 },
 nonprofit:{
  line:"Bring fresh food and shared resources closer to families in the neighborhood.",
  impact:["Fresh produce","Community pantry supplies","Neighborhood meals"]
 },
 community:{
  line:"Bring neighbors together through community meals and shared care.",
  impact:["Meal ingredients","Community garden supplies","Kitchen equipment"]
 },
 teams:{
  line:"Help Austin student-athletes access practice, competition and development opportunities.",
  impact:["Hydration and recovery","Game-day meals","Practice court rentals"]
 }
};

STORIES.faith=STORIES.community;

const ORDER=["arts","school","civic","nonprofit","community","faith","teams"];

function ordered(items){
 return [...items].sort((a,b)=>{
  const rank=x=>ORDER.includes(x.id)?ORDER.indexOf(x.id):99;
  return rank(a)-rank(b);
 });
}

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
 
 const [,id="7",letter="a"]=path?.match(/finalists\/0([789])([abc])/i)||[];
 const family=Number(id), n=7+"abc".indexOf(letter.toLowerCase());
 const frame112=useRef(null), running112=useRef(false), flight112=useRef(null);
 const palette112={
  7:["#10192A","#354DB0","#FAFAF8"],
  8:["#282622","#805D38","#FAF9F6"],
  9:["#20243B","#354DB0","#F5F6FC"]
 }[family];
 const [ink112,accent112,paper112]=palette112;
 const lines112={
  7:[
   ["Your mission.","Made possible.","Give your community a way to fund the work you do together."],
   ["Your mission.","Made possible.","A first pottery class. A season on the court. Show supporters what their gift can make possible."],
   ["Your mission.","A platform to fund it.","Branded fundraising for teams, schools and community organizations."]],
  8:[
   ["Your story.","In your colors.","Bring your photographs, words and colors together on a page your supporters will recognize."],
   ["Your mission.","Made possible.","Show people what happens in your studio, classroom or neighborhood and invite them to take part."],
   ["Your identity.","Every gift.","Carry your organization’s name, colors and purpose from the first photograph to the gift preview."]],
  9:[
   ["One campaign.","Two perspectives.","Shape the story on your page and see what supporters see as you edit."],
   ["Your community.","In every detail.","Start with a photograph. Show what a gift can buy. Let supporters choose how often to give."],
   ["Your mission.","A platform to fund it.","Branded fundraising for teams, schools and community organizations."]]
 }[family][n-7];

 const s={...SPECS[n],top:lines112[0],end:lines112[1],body:lines112[2],ink:ink112,accent:accent112,paper:paper112};

 const {
  example,draft,update,audience,
  examples:sourceExamples,changeAudience,edit,request,
  preview,setGift,gift,logo
 }=props;

 const examples=useMemo(()=>ordered(sourceExamples),[sourceExamples]);
 const story=STORIES[audience]||{};
 const [studio,setStudio]=useState(false);
 const [showSummary,setShowSummary]=useState(false);
 const [holdStory,setHoldStory]=useState(false);
 const [visible,setVisible]=useState(true);
 const [automatic,setAutomatic]=useState(true);
 const [cycle,setCycle]=useState(false);
 const [reduced,setReduced]=useState(false);
 const [replay,setReplay]=useState(0);
 const [amount,setAmount]=useState(2);
 const [monthly,setMonthly]=useState(false);
 const [mobile,setMobile]=useState("support");

 useEffect(()=>{
  const params=new URLSearchParams(location.search);
  if(params.get("scene")==="story"){
   setAutomatic(false);
   setHoldStory(true);
  }
  if(params.get("scene")==="studio"){
   setAutomatic(false);
   setStudio(true);
  }

  function visibility(){
   setVisible(!document.hidden);
   if(document.hidden)setCycle(false);
  }

  document.addEventListener("visibilitychange",visibility);
  return()=>document.removeEventListener(
   "visibilitychange",visibility
  );
 },[]);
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

 useEffect(()=>{
  setShowSummary(false);
  setMonthly(false);
 },[audience]);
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
  if(!studio && photo.current){
    const el=photo.current.querySelector("img");
    if(el) frame112.current={box:photo.current.getBoundingClientRect(),src:el.currentSrc||el.src,pos:getComputedStyle(el).objectPosition};
  }
  if(photo.current){
   oldRect.current=photo.current.getBoundingClientRect();
  }
  setStudio(true);
  setAutomatic(false);
 }

 useEffect(()=>{
  if(!automatic||reduced||original||holdStory||!visible)return;
  const timer=setTimeout(()=>{running112.current=true;reveal()},1600);
  return()=>clearTimeout(timer);
 },[automatic,replay,reduced,original,holdStory,visible]);

 
 
 useLayoutEffect(()=>{
  const start=frame112.current; frame112.current=null;
  if(!studio||!start||reduced||!running112.current||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const end=photo.current?.offsetWidth?photo.current:supporterPhoto.current;
  if(!end?.offsetWidth)return;
  const a=start.box,b=end.getBoundingClientRect();
  if(!a.width||!b.width)return;
  const ghost=new Image();
  ghost.alt="";ghost.src=start.src;
  ghost.style.cssText="position:fixed;pointer-events:none;z-index:500;object-fit:cover;max-width:none;max-height:none;margin:0;";
  ghost.style.objectPosition=start.pos;
  document.body.append(ghost);
  const rect=(r,p=0)=>({left:r.left-p+"px",top:r.top-p+"px",width:r.width+2*p+"px",height:r.height+2*p+"px"});
  const frames=[{...rect(a),filter:family===7?"brightness(.72)":"brightness(1)",opacity:1}];
  if(family===8)frames.push({...rect(a,Math.min(26,a.width*.04)),offset:.24});
  if(family===9)frames.push({...rect(a),top:a.top+14+"px",offset:.14});
  frames.push({...rect(b),opacity:1,filter:"brightness(1)",offset:.91},{...rect(b),opacity:0});
  ghost.dataset.flight112="true";
  const anim=ghost.animate(frames,{duration:800,easing:"cubic-bezier(.42,0,.18,1)",fill:"both"});
  const clean=()=>{
   ghost.remove();anim.cancel();flight112.current=null;
   window.removeEventListener("resize",clean);window.removeEventListener("scroll",clean);
  };
  flight112.current=clean;anim.onfinish=clean;
  window.addEventListener("resize",clean);window.addEventListener("scroll",clean);
  return clean;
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
  },8500);
  return()=>clearTimeout(timer);
 },[cycle,audience,examples,original]);

 function stop(){
  running112.current=false;
  flight112.current?.();
  const host=document.querySelector("#flagship.ff112");
  host?.classList.remove("cinema112");
  host?.getAnimations({subtree:true}).forEach(a=>{
    if(a.effect?.getTiming().iterations===1)try{a.finish()}catch{}
  });
  setCycle(false);
  setAutomatic(false);
  if(animation.current?.playState==="running"){
   animation.current.finish();
  }
 }

 function choose(x){
  stop();
  changeAudience(x.id);
  setShowSummary(false);
  setMonthly(false);
  setCopied("");
  setMenu(false);
 }

 function showStory(){
  stop();
  setStudio(false);
 }

 function startReplay(){
  running112.current=false; flight112.current?.();
  setHoldStory(false);
  setShowSummary(false);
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
    <div className="p111-story-number">
     {String(examples.findIndex(x=>x.id===audience)+1).padStart(2,"0")}
     <i/>
     {String(examples.length).padStart(2,"0")}
    </div>
    <span>{category}</span>
    <strong>{title}</strong>
    <small>{name} · Sample campaign</small>
   </div>
 </div>;

 const copy=<div className="fa-copy" key={replay}>
 {family!==7&&<Mark112 warm={family===8}/>}
  <div className="p111-kicker">
   <span aria-hidden="true"/>
   Community fundraising
  </div>
  {(n===2||n===4||n===5)&&
   <div className="fa-eyebrow">
    FutureFunded / Community fundraising
   </div>}

  <h1>
   <span>{s.top}</span>
   <span><em>{s.end}</em></span>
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
   <div className="p111-window" aria-hidden="true">
    <i/><i/><i/>
   </div>
   <strong>Campaign Studio</strong>
   <span className="p111-draft">
    <i/> Sample campaign
   </span>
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
     <div className="fa-color-label">
      Brand color
      <code>{color.toUpperCase()}</code>
     </div>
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
    <div className="p111-insight">
     <span>Funding purpose</span>
     <strong>{priority}</strong>
     <small>Edit the text or color to update both previews.</small>
    </div>
    <button className="fa-open"
     onClick={()=>edit?edit(tab==="brand"?"identity":"story"):
       setOriginal(true)}>
      Open full Studio ↗
    </button>
   </aside>
   <div className="fa-workarea">
    <div className="p111-canvas-label" aria-label="Campaign composition">
     <span>Campaign page</span>
     <span>Desktop preview</span>
    </div>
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
   <div className="fa-amounts"
    role="group"
    aria-label="Choose an illustrative contribution amount">
    {money.map((v,i)=>
     <button key={v}
      aria-pressed={selected===i}
      onClick={()=>selectAmount(i)}>
      ${v}
     </button>)}
   </div>
   <div className="p111-impact" aria-live="polite">
    <strong>${money[selected]}{monthly?" monthly":""}</strong>
    <span> could help cover {
     (story.impact?.[selected]||priority).toLowerCase()
    }.</span>
   </div>
   <button className="fa-give"
    onClick={()=>setShowSummary(true)}>
    Preview ${money[selected]}{monthly?"/month":""} →
   </button>
   <small className="fa-disclaimer">
    Illustrative example · No payment
   </small>
   <button className="fa-share" onClick={copySummary}>
    Copy campaign summary ↗
   </button>
   <small role="status">{copied}</small>
   {showSummary&&<div className="p111-summary"
    role="region" aria-label="Illustrative gift summary">
    <strong>Gift preview</strong>
    <span>{name}</span>
    <b>${money[selected]} {monthly?"monthly":"one time"}</b>
    <p>{story.impact?.[selected]||priority}</p>
    <small>Sample only. No charge or recurring commitment.</small>
    <button onClick={()=>setShowSummary(false)}>
     Close preview
    </button>
   </div>}
  </div>
 </aside>;

 return <section
  ref={region}
  id="flagship"
  tabIndex={-1}
  className={`fa110 fa-3 pursuit111 pursuit-${n} subject-${audience} ff112 f${family} ${running112.current?"cinema112":""} ${studio?"is-studio":"is-story"}`}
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
    <Brand light={family===7}/>
   </button>
   <nav aria-label="Main navigation">
    <button onClick={explore}>Platform</button>
    <button onClick={()=>setMenu(v=>!v)}
     aria-expanded={menu}>Solutions ⌄</button>
    <button onClick={()=>{stop();const h=[...document.querySelectorAll("h2,h3")].find(x=>x.textContent.includes("Built for your community"));if(h){h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView({block:"start"})}else showStory()}}>Our communities</button>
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
   <button onClick={startReplay}
    aria-label="Replay the introduction">↻ Replay</button>
   <div>
    {examples.map(x=>
     <button key={x.id}
      aria-label={"Show "+(labels[x.id]||x.label)+" fundraising example"}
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

export default function FinalOpening112(props){
 const valid=props.example&&props.draft&&
  typeof props.update==="function"&&
  typeof props.changeAudience==="function"&&
  Array.isArray(props.examples);

 if(!valid)return <OriginalOpening {...props}/>;

 return <Experience {...props}/>;
}

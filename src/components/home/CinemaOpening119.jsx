
"use client";

import {useEffect,useMemo,useRef,useState} from "react";
import {useCinema119} from "./CinemaControls119";
import {collection116,editions116,resolve116}
 from "./SignatureCollection116";
import Uplift116 from "./Uplift118";
import "./signature116.css";
import "./craft117.css";
import "./craft118.css";
import "./cinema119.css";
import {useCinemaMotion119} from "./CinemaMotion119";

const messages=[
 {
  lines:["Your mission.","A platform to "],
  italic:"fund it.",
  sub:"Branded fundraising for teams, schools and community organizations."
 },
 {
  lines:["Good things"],
  italic:"grow together.",
  sub:"Give your community a beautiful place to make something happen."
 },
 {
  lines:["YOUR MISSION.","MADE POSSIBLE."],
  italic:"",
  sub:"Branded fundraising for the people building something bigger."
 },
 {
  lines:["The art of","bringing people"],
  italic:"together.",
  sub:"Thoughtfully connected fundraising, shaped around your organization."
 },
 {
  lines:["Your brand.","Your people.","Your platform."],
  italic:"",
  sub:"Fundraising infrastructure designed around your organization."
 },
 {
  lines:["Your mission.","A platform to "],
  italic:"fund it.",
  sub:"Branded fundraising for teams, schools and community organizations."
 }
];

const clamp=x=>Math.max(0,Math.min(1,x));

function photograph(item,extra=""){
 if(!item?.image)return null;

 return <img
  loading={extra==="lead118"?"eager":"lazy"}
  fetchPriority={extra==="lead118"?"high":"auto"}
  decoding="async"
  className={"photo116 "+extra}
  src={item.image}
  alt={item.alt}
  draggable="false"
 />;
}

function Mark(){
 return <svg width="35" height="32"
  viewBox="0 0 64 48" aria-hidden="true">
  <path fill="currentColor"
   d="M31 1 9 11Q2 14 2 22v25h13V34l12-4q2-1 2-4v-4l-14 4v-5q0-3 3-4l10-5q3-3 3-11Z"/>
  <path fill="#7B65BF"
   transform="translate(64 0) scale(-1 1)"
   d="M31 1 9 11Q2 14 2 22v25h13V34l12-4q2-1 2-4v-4l-14 4v-5q0-3 3-4l10-5q3-3 3-11Z"/>
 </svg>;
}

export default function CinemaOpening119({
 direction="02",example={},examples=[],
 draft={},update,audience,changeAudience,
 edit,request,preview,logo,gift,setGift,Supporter,Giving
}){
 const number=Number(direction);
 const edition=editions116.find(x=>x.number===number)
   ||editions116[0];

 const cfg=useCinema119(number-1);
 const collection=useMemo(()=>resolve116(examples),[examples]);

 const initial=Math.max(0,
  collection.findIndex(x=>x.id===edition.sector)
 );

 const [index,setIndex]=useState(initial);
 const [auto,setAuto]=useState(true);
 const [progress,setProgress]=useState(0);
 const [playing,setPlaying]=useState(true);
 const [menu,setMenu]=useState(false);
 const [custom,setCustom]=useState({});
 const [showTools,setShowTools]=useState(false);
 const [view117,setView117]=useState("studio");
 const [mode118,setMode118]=useState(
  "story"
 );
 const [hover118,setHover118]=useState(false);
 const [manual119,setManual119]=useState(false);
 const [scrub119,setScrub119]=useState(false);
 const reduced119=useRef(false);
 const [focus118,setFocus118]=useState(false);

 function changeMode118(value){
  motion119.current?.cancel();
  setManual119(true);
  setPlaying(false);
  seek(1);
  setMode118(value);
  setAuto(false);
  if(value==="studio"){
   setView117("studio");
   requestAnimationFrame(()=>{
    root.current?.querySelector(".stage116")
     ?.scrollIntoView({
      behavior:matchMedia("(prefers-reduced-motion: reduce)").matches
       ?"instant":"smooth",
      block:"nearest"
     });
   });
  }
 }
 const [reduced,setReduced]=useState(false);
 const [frameId,setFrameId]=useState(0);

 const position=useRef(0);
 const root=useRef(null);
 const timer=useRef(null);

 const motion119=useCinemaMotion119(
  root,number,mode118,progress,frameId,
  !manual119&&!scrub119&&!reduced
 );

 const current=collection[index]||collection[0];
 const identity={...current,...custom[current.id]};

 const message=messages[cfg.copy]||messages[0];

 const q=progress*progress*(3-2*progress);
 const reverse=1-q;

 function seek(value){
  const v=clamp(value);
  position.current=v;
  setProgress(v);
 }

 function pause(){
  if(motion119.current?.playState==="running"){
   motion119.current.pause();
  }
  setPlaying(false);
  setAuto(false);
 }

 function replay(){
  motion119.current?.cancel();

  if(matchMedia("(prefers-reduced-motion: reduce)").matches){
   setMode118("studio");
   seek(1);
   setPlaying(false);
   return;
  }

  setManual119(false);
  setScrub119(false);
  setMode118("story");
  seek(0);
  setFrameId(x=>x+1);
  setPlaying(true);
 }

 function select(i,manual=true){
  if(manual){
   motion119.current?.cancel();
   setAuto(false);
   setManual119(true);
   setPlaying(false);
   seek(1);
  }
  setIndex(i);
  setShowTools(false);
  const next=collection[i];
  if(next?.originalId){
   changeAudience?.(next.originalId);
  }
 }

 function change(field,value){
  motion119.current?.cancel();
  setManual119(true);
  seek(1);
  setPlaying(false);
  setAuto(false);

  setCustom(old=>({
   ...old,
   [current.id]:{
    ...old[current.id],
    [field]:value
   }
  }));

  if(audience===current.originalId){
   const key=field==="headline"?"title":field;
   update?.({[key]:value});
  }
 }

 const [pending,setPending]=useState(null);

 function openProduct(action){
  motion119.current?.cancel();
  setManual119(true);
  setMode118("studio");
  seek(1);
  pause();

  if(!current.originalId){
   setShowTools(true);
   return;
  }

  if(audience!==current.originalId){
   changeAudience?.(current.originalId);
  }

  setPending(action);
 }

 useEffect(()=>{
  if(!pending||audience!==current.originalId)return;

  update?.({
   name:identity.name,
   title:identity.headline,
   story:identity.story,
   color:identity.color,
   priority:identity.priority
  });

  const task=requestAnimationFrame(()=>{
   if(pending==="preview")preview?.();
   else edit?.(pending);
   setPending(null);
  });

  return ()=>cancelAnimationFrame(task);
 },[pending,audience,current.originalId]);

 useEffect(()=>{
  const media=matchMedia("(prefers-reduced-motion: reduce)");

  const handle=()=>{
   setReduced(media.matches);
   reduced119.current=media.matches;

   if(media.matches){
    setMode118("studio");
    seek(1);
    setPlaying(false);
    setAuto(false);
   }
  };

  handle();
  media.addEventListener("change",handle);

  if(collection[initial]?.originalId){
   changeAudience?.(collection[initial].originalId);
  }

  const args=new URLSearchParams(location.search);
  if(args.has("frame")){
   const selectedFrame=Number(args.get("frame"));
   setScrub119(true);
   setMode118(selectedFrame>=46?"studio":"story");
   setAuto(false);
   setPlaying(false);
   seek(Number(args.get("frame"))/100);
  }

  return ()=>media.removeEventListener("change",handle);
 },[]);

 useEffect(()=>{
  if(!playing)return;

  let id;
  let start;
  const origin=position.current;

  const tick=time=>{
   if(start===undefined)start=time;

   const next=clamp(origin+
    (time-start)/Math.max(600,cfg.duration));

   seek(next);

   if(!manual119&&next>=.46){
    setMode118("studio");
   }

   if(next<1)id=requestAnimationFrame(tick);
   else setPlaying(false);
  };

  id=requestAnimationFrame(tick);

  return ()=>cancelAnimationFrame(id);
 },[playing,cfg.duration,frameId,manual119]);

 useEffect(()=>{
  if(!auto||playing||reduced||hover118||focus118)return;

  timer.current=setInterval(()=>{
   if(document.hidden)return;

   const box=root.current?.getBoundingClientRect();
   if(box&&box.bottom<100)return;

   setIndex(old=>(old+1)%collection.length);
  },6500);

  return ()=>clearInterval(timer.current);
 },[auto,playing,reduced,collection.length,hover118,focus118]);

 useEffect(()=>{
  if(!auto)return;

  if(current.originalId&&current.originalId!==audience){
   changeAudience?.(current.originalId);
  }
 },[index,auto]);

 useEffect(()=>{
  const receive=e=>{
   if(e.origin!==location.origin)return;

   const type=e.data?.type;

   if(type==="FF118_MODE"){
  changeMode118(e.data.value);
 }
 if(type==="FF115_REPLAY")replay();
   if(type==="FF115_PAUSE")pause();

   if(type==="FF115_PLAY"){
    if(position.current>=1){
     replay();
    }else{
     setScrub119(false);
     setManual119(false);
     if(motion119.current?.playState==="paused"){
      motion119.current.play();
     }
     setPlaying(true);
    }
   }

   if(type==="FF115_FRAME"){
    motion119.current?.cancel();
    pause();
    setScrub119(true);
    const value=Number(e.data.value)/100;
    setMode118(value>=.46?"studio":"story");
    seek(value);
   }

   if(type==="FF116_ROTATE"){
    setAuto(Boolean(e.data.value)&&
     !matchMedia("(prefers-reduced-motion: reduce)").matches);
   }
  };

  window.addEventListener("message",receive);

  return ()=>window.removeEventListener("message",receive);
 },[]);

 useEffect(()=>{
  const report=()=>{
   if(window.parent!==window){
    window.parent.postMessage({
     type:"FF117_PROGRESS",
     value:Math.round(position.current*100)
    },location.origin);
   }
  };
  report();
 },[Math.round(progress*25)]);

 const phase119=(from,to)=>{
  const x=clamp((progress-from)/(to-from));
  return x*x*(3-2*x);
 };

 const style={
  "--arrival119":phase119(0,.22),
  "--story119":phase119(.08,.4),
  "--studio119":phase119(.46,.75),
  "--tools119":phase119(.61,.85),
  "--phone119":phase119(.76,1),
  "--recede119":1-phase119(.37,.69),
  "--paper116":cfg.colors[1],
  "--ink116":cfg.colors[2],
  "--accent116":cfg.colors[0],
  "--brand116":identity.color,
  "--tenant116":identity.paper,
  "--display116":cfg.fonts[0],
  "--text116":cfg.fonts[1],
  "--italic116":cfg.fonts[2],
  "--tracking116":cfg.tracking/1000+"em",
  "--leading116":cfg.leading/100,
  "--weight116":cfg.weight,
  "--duration117":cfg.duration+"ms",
  "--image117":clamp((progress-.03)/.68),
  "--nav117":clamp(progress*4),
  "--support117":clamp((progress-.42)/.53),
  "--scale116":cfg.scale/100,
  "--product116":cfg.product/100,
  "--lift116":cfg.lift+"px",
  "--shift116":cfg.shift+"px",
  "--crop116":cfg.crop+"%",
  "--sat116":cfg.saturation/100,
  "--contrast116":cfg.contrast/100,
  "--depth116":cfg.depth/100,
  "--q116":q,
  "--r116":reverse,
  "--type116":clamp(progress*3),
  "--canvas116":clamp((progress-.12)/.58),
  "--chrome116":clamp((progress-.26)/.5),
  "--phone116":clamp((progress-.47)/.49)
 };

 const modeControl118=(
  <div className="modes118"
   role="group" aria-label="Opening experience">

   <div className="modeidentity118">
    <i style={{background:identity.color}}/>
    <span>{identity.name}</span>
   </div>

   <div className="switch118">
    <button
     aria-pressed={mode118==="story"}
     onClick={()=>changeMode118("story")}>
     Story
    </button>
    <button
     aria-pressed={mode118==="studio"}
     onClick={()=>changeMode118("studio")}>
     Campaign Studio
    </button>
   </div>

   <button className="preview118"
    onClick={()=>openProduct("preview")}>
    Supporter preview ↗
   </button>
  </div>
 );

 const openingPhoto119=(
  <div className="openingPhoto119"
   key={"story-"+identity.id}>
   {photograph(identity,"lead118")}
   <div className="photoShade119"/>
   <div className="photoCaption119">
    <small>{identity.sector}</small>
    <strong>{identity.headline}</strong>
    <span>{identity.name}</span>
   </div>
  </div>
 );

 const playback119=(
  <div className="playback119">
   <button aria-label={
    playing?"Pause introduction":"Replay introduction"
   }
    onClick={()=>{
     if(playing)pause();
     else if(position.current>0&&position.current<1){
      motion119.current?.play();
      setPlaying(true);
     }else replay();
    }}>
    {playing?"Ⅱ Pause introduction":
     progress<1?"▷ Continue introduction":"↻ Replay introduction"}
   </button>

   <span className="progress119">
    <i style={{transform:"scaleX("+progress+")"}}/>
   </span>
  </div>
 );

 const nav=(
  <header className="nav116">
   <a href="/cinema119" className="logo116">
    <Mark/>
    <span>FutureFunded</span>
   </a>

   <nav className={menu?"links116 open":"links116"}>
    <button onClick={()=>openProduct("identity")}>
     Platform
    </button>
    <button onClick={()=>{
     setAuto(false);
     root.current?.querySelector(".sectors116")
      ?.scrollIntoView({behavior:"smooth",block:"center"});
    }}>
     Solutions
    </button>
    <button onClick={()=>openProduct("preview")}>
     Campaigns
    </button>
   </nav>

   <div className="right116">
    <button className="navcta116"
     onClick={()=>{pause();request?.("Walkthrough")}}>
     Request a walkthrough <span>↗</span>
    </button>

    <button className="menu116"
     aria-label="Toggle menu"
     aria-expanded={menu}
     onClick={()=>setMenu(!menu)}>
     {menu?"×":"☰"}
    </button>
   </div>
  </header>
 );

 const intro=(
  <div className="intro116"
  data-treatment={cfg.copy}>
   {number!==3&&number!==6&&
    <div className="eyebrow116">
     FutureFunded / Community fundraising
    </div>
   }

   <h1 aria-label={
    message.lines.join(" ")+" "+message.italic
   }>
    {message.lines.map((line,i)=>
     <span key={i} className="line116">
      <span style={{
       "--line116":clamp((progress-i*.055)*3.3)
      }}>
       {line}
       {message.italic&&
        i===message.lines.length-1&&
        message.lines.length>1&&
        cfg.copy!==3&&
        <em>{message.italic}</em>}
      </span>
     </span>
    )}

    {message.italic&&
     (message.lines.length===1||cfg.copy===3)&&
     <span className="line116">
      <span style={{"--line116":clamp((progress-.1)*3.3)}}>
       <em>{message.italic}</em>
      </span>
     </span>
    }
   </h1>

   <div className="introfoot116">
    <p>{message.sub}</p>

    <div className="actions116">
     <button className="primary116"
      onClick={()=>{
       if(mode118==="story")changeMode118("studio");
       else openProduct("identity");
      }}>
      Explore the platform <span>→</span>
     </button>

     <button className="secondary116"
      onClick={()=>{pause();request?.("Start fundraising")}}>
      Start fundraising <span>↗</span>
     </button>
    </div>

    {(number===5||number===6)&&
     <div className="audience116">
      <button onClick={()=>{pause();request?.("Organizations")}}>
       For organizations ↗
      </button>
      <button onClick={()=>{pause();request?.("Individual fundraisers")}}>
       For individual fundraisers ↗
      </button>
     </div>
    }
   </div>
  </div>
 );

 const brand=(
  <div className="identity116">
   <span>{identity.mark}</span>
   <strong>{identity.name}</strong>
  </div>
 );

 const supporter=(
  <article key={"phone"+identity.id}
   className={"supporter116 "+identity.type}>

   <div className="phonebar116">
    Supporter experience
    <button onClick={()=>openProduct("preview")}
     aria-label="Expand supporter preview">↗</button>
   </div>

   {brand}

   <div className="phoneimage116">
    {photograph(identity)}
   </div>

   <div className="phonebody116">
    <h3>{identity.headline}</h3>
    <p>{identity.story}</p>

    <div className="priority116">
  <small>Funding priority</small>
     <span>{identity.priority}</span>
    </div>

    <button className="give116"
     onClick={()=>openProduct("preview")}>
     Preview giving →
    </button>

    <small>Illustrative preview · No payment</small>
   </div>
  </article>
 );

 const tools=(
  <div className="tools116">
   <div className="tooltitle116">
    <b>Campaign identity</b>
    <span>Draft</span>
   </div>

   <label>Organization
    <input value={identity.name}
     onChange={e=>change("name",e.target.value)}
     onFocus={pause}/>
   </label>

   <label>Campaign headline
    <input value={identity.headline}
     onChange={e=>change("headline",e.target.value)}
     onFocus={pause}/>
   </label>

   <label>Brand color
    <div className="brandcolor116">
     <input type="color" value={identity.color}
      onChange={e=>change("color",e.target.value)}
      onFocus={pause}/>
     <code>{identity.color.toUpperCase()}</code>
    </div>
   </label>

   <div className="swatches116">
    {["#3156A5","#195B45","#AD490E",
      "#773748","#27354B"].map(c=>
     <button key={c} style={{background:c}}
      aria-label={"Use brand color "+c}
      onClick={()=>change("color",c)}/>
    )}
   </div>

   <button className="edit116"
    onClick={()=>openProduct("identity")}>
    Open Campaign Studio ↗
   </button>

   {!current.originalId&&
    <small>Visual concept. Full editor unavailable
    for this unmapped example.</small>
   }
  </div>
 );

 const stage=(
  <div className="stage116"
  data-view={view117}
  aria-label="Campaign Studio demonstration">

  <div className="view117">
   <button aria-pressed={view117==="studio"}
    onClick={()=>{pause();setView117("studio")}}>
    Campaign Studio
   </button>
   <button aria-pressed={view117==="supporter"}
    onClick={()=>{pause();setView117("supporter")}}>
    Supporter view
   </button>
  </div>

   <div className="light116"/>

   <div className="workspace116"
  data-chapter={identity.id}>
    <div className="toolbar116">
     <div><Mark/><strong>Campaign Studio</strong></div>

     <div>
      <small className="draft117">
 <i/> Interactive draft
 </small>
      <button onClick={()=>openProduct("preview")}>
       Preview ↗
      </button>
     </div>
    </div>

    <div className="desk116">
     <aside className="rail116">
      {[
       ["identity","Brand"],
       ["story","Story"],
       ["support","Giving"],
       ["review","Review"]
      ].map(([id,label],i)=>
       <button key={id}
        onClick={()=>openProduct(id)}>
        <span>0{i+1}</span>
        {label}
       </button>
      )}
     </aside>

     <div className="surface116">
      <div className="canvas116" key={identity.id}>
       {brand}

       <div className="image116"
  data-sector-photo={identity.id}>
        {photograph(identity,mode118==="studio"?"lead118":"")}

        <div className="imagecopy116">
         <small>{identity.sector}</small>
         <strong>{identity.headline}</strong>
        </div>
       </div>

       <div className="canvasfoot116">
        <div>
         <small>Funding priority</small>
         <strong>{identity.priority}</strong>
        </div>

        <button onClick={()=>openProduct("preview")}>
         Give ↗
        </button>
       </div>
      </div>
     </div>

     {tools}
    </div>
   </div>

   {supporter}

   <button className="mobileedit116"
    onClick={()=>{
     pause();
     setShowTools(!showTools);
    }}>
    {showTools?"Close editor":"Edit campaign"} ↗
   </button>

   {showTools&&
    <div className="floatingeditor116">
     <button onClick={()=>setShowTools(false)}>
      Close ×
     </button>
     {tools}
    </div>
   }
  </div>
 );

 const gallery=(
  <div className="gallery116"
  data-active={index}
  aria-label="Explore community campaigns">
   {collection.map((x,i)=>
    <button key={x.id}
     aria-pressed={index===i}
     style={{
      "--photo-index":i,
      order:index===i?-1:i,
      gridColumn:index===i?"1":
       ((i-index+collection.length)%collection.length===5
        ?"2 / 4":"auto"),
      gridRow:index===i?"1 / 4":"auto"
     }}
     onClick={()=>select(i)}>
     {photograph(x,index===i?"lead118":"")}
     <span>{x.sector}</span>
    </button>
   )}
  </div>
 );

 const panorama=(
  <div className="panorama116" key={identity.id}>
   {photograph(identity,"lead118")}
   <div/>
   <span className="credit117">
  <i/>
  <strong>{identity.name}</strong>
  <span>{identity.sector}</span>
 </span>
  </div>
 );

 const sculpture=(
  <div className="sculpture116">
  <div className="halo117"/>
   <Uplift116 progress={q}
    color={cfg.colors[0]}
    depth={cfg.depth/100}/>
  </div>
 );

 const sectors=(
  <div className="sectors116">
  {playback119}
  <div className="sectorheading117">
   <span>Explore by community</span>
   <strong>{String(index+1).padStart(2,"0")}
    {" / "}
    {String(collection.length).padStart(2,"0")}
   </strong>
  </div>
   <div className="rotation116">
    <button onClick={()=>{
     if(auto){
      setAuto(false);
     }else{
      if(!reduced){
      setFocus118(false);
      setAuto(true);
     }
     }
    }}>
     {auto?"Ⅱ Pause stories":"▷ Play stories"}
    </button>
   </div>

   <div className="sectorlist116">
    {collection.map((x,i)=>
     <button key={x.id}
      aria-pressed={index===i}
      onClick={()=>select(i)}>
      <i style={{background:x.color}}/>
      {x.sector}
     </button>
    )}
   </div>
  </div>
 );

 return (
  <section
   id="masthead"
   ref={root}
   tabIndex={-1}
   className={
    "signature116 craft117 craft118 cinema119 edition"+number+
    " motion116-"+cfg.motion
   }
   data-progress={Math.round(progress*100)}
   data-sector={identity.id}
   data-mode118={mode118}
   data-manual119={manual119?"true":"false"}
   data-scrub119={scrub119?"true":"false"}
   data-playing119={playing?"true":"false"}
   data-cinema119={number}
   onMouseEnter={()=>setHover118(true)}
   onMouseLeave={()=>setHover118(false)}
   onFocusCapture={()=>{
    setFocus118(true);
    setAuto(false);
   }}
   onBlurCapture={e=>{
    if(!e.currentTarget.contains(e.relatedTarget)){
     setFocus118(false);
    }
   }}
   data-review={cfg.review?"true":"false"}
   style={style}>

   {number===2&&<>
    {nav}
    <div className="maison116">
     {intro}
     {gallery}
     {modeControl118}
     {stage}
    </div>
    {sectors}
   </>}

   {number===3&&<>
    <div className="pursuit116">
     {panorama}
     {nav}
     {intro}
    </div>
    {modeControl118}
    {stage}
    {sectors}
   </>}

   {number===4&&<>
    {nav}
    <div className="atelier116">
  <div className="atelier-rule117" aria-hidden="true"/>
     {intro}
     <div className="portrait116"
  key={"portrait"+identity.id}>
      {photograph(identity,"lead118")}
      <span>{identity.name} · {identity.sector}</span>
     </div>
     {modeControl118}
     {stage}
    </div>
    {sectors}
   </>}

   {number===5&&<>
    {nav}
    <div className="architecture116">
  <div className="arch-rule117" aria-hidden="true"/>
     {mode118==="story"&&openingPhoto119}
     {sculpture}
     {intro}
     {modeControl118}
     {stage}
     {sectors}
    </div>
   </>}

   {number===6&&<>
    {nav}
    <div className="living116">
  <div className="ambient117" aria-hidden="true"/>
     {mode118==="story"&&openingPhoto119}
     {sculpture}
     {intro}
     {modeControl118}
     {stage}
     {sectors}
    </div>
   </>}
  </section>
 );
}


"use client";

import {useState,useEffect,useRef} from "react";
import "./inline114.css";
import "./flagship115.css";
import {useFlagship115,copy115} from "./FlagshipControls115";

const studies=[
 ["Signature Aperture","Centered reveal","#344DB0","#F3F5FC","#171D39"],
 ["Living Gallery","Asymmetric gallery","#17624F","#F4F1E8","#153A31"],
 ["Panoramic Purpose","Human photography","#B64A26","#F6F3EC","#202B3B"],
 ["Editorial Assembly","Editorial spread","#693D86","#F3EEF5","#30243F"],
 ["Mission Architecture","Side navigation","#244D74","#EEF3F5","#162F43"],
 ["Open Platform","Product stage","#3F51B5","#F5F5FA","#1C2348"]
];

export default function FlagshipOpening115({
 direction="01",example={},draft={},update,
 audience,changeAudience,examples=[],
 gift,setGift,edit,request,preview,
 logo,Giving,Supporter
}){
 const n=Math.max(0,Math.min(5,Number(direction)-1||0));
 const spec=studies[n];
 const cfg=useFlagship115(n);
 const message=copy115[cfg.copy]||copy115[0];

 const [progress,setProgress]=useState(0);
 const [playing,setPlaying]=useState(true);
 const [tab,setTab]=useState("identity");
 const [palette,setPalette]=useState(n);
 const [menu,setMenu]=useState(false);
 const [mobileEdit,setMobileEdit]=useState(false);

 const position=useRef(0);
 const frame=useRef(null);

 const seek=v=>{
   position.current=Math.max(0,Math.min(1,v));
   setProgress(position.current);
 };

 useEffect(()=>{
   const params=new URLSearchParams(location.search);
   if(params.has("frame")){
     setPlaying(false);
     seek(Number(params.get("frame"))/100);
   }else if(matchMedia("(prefers-reduced-motion: reduce)").matches){
     setPlaying(false);
     seek(1);
   }
 },[]);

 useEffect(()=>{
   if(!playing)return;

   let start;
   const initial=position.current;

   const tick=time=>{
     if(start===undefined)start=time;
     const value=Math.min(1,initial+(time-start)/Math.max(600,cfg.duration));
     seek(value);
     if(value<1)frame.current=requestAnimationFrame(tick);
     else setPlaying(false);
   };

   frame.current=requestAnimationFrame(tick);
   return ()=>cancelAnimationFrame(frame.current);
 },[playing,cfg.duration]);

 useEffect(()=>{
   const receive=e=>{
    if(e.origin!==location.origin)return;
    if(e.data?.type==="FF115_REPLAY"){
     setPlaying(false);
     seek(0);
     requestAnimationFrame(()=>setPlaying(true));
    }
    if(e.data?.type==="FF115_FRAME"){
     setPlaying(false);
     seek(Number(e.data.value)/100);
    }
    if(e.data?.type==="FF115_PAUSE"){
     setPlaying(false);
    }
    if(e.data?.type==="FF115_PLAY"){
     if(position.current>=1)seek(0);
     setPlaying(true);
    }
   };
   window.addEventListener("message",receive);
   return ()=>window.removeEventListener("message",receive);
 },[]);

 const replay=()=>{
   setPlaying(false);
   seek(0);
   requestAnimationFrame(()=>setPlaying(true));
 };

 const q=progress*progress*(3-2*progress);
 const reverse=1-q;
 const chrome=Math.max(0,Math.min(1,(q-.24)/.58));
 const support=Math.max(0,Math.min(1,(q-.48)/.5));

 const theme=studies[palette];
 const name=draft.name||example.label||"Your organization";
 const image=example.image?.src||example.image||"";
 const brand=draft.color||theme[2];

 const photo=x=>x?.image?.src||x?.image||"";

 const other=examples.filter(x=>x.id!==audience&&photo(x));

 const style={
   "--ff-accent":cfg.colors[0],
   "--ff-paper":cfg.colors[1],
   "--ff-ink":cfg.colors[2],
   "--ff-display":cfg.fonts[0],
   "--ff-text":cfg.fonts[1],
   "--ff-italic":cfg.fonts[2],
   "--ff-size":cfg.scale/100,
   "--ff-spacing":cfg.tracking/1000+"em",
   "--ff-leading":cfg.leading/100,
   "--ff-product":cfg.product/100,
   "--ff-lift":cfg.lift+"px",
   "--ff-shift":cfg.shift+"px",
   "--ff-crop":cfg.crop+"%",
   "--ff-saturation":cfg.saturation/100,
   "--ff-contrast":cfg.contrast/100,
   "--ff-depth":cfg.depth/100,
   "--ff-intro":Math.min(1,q*2.7),
   "--ff-photo":Math.min(1,q*1.55),
   "--ff-enter":(1-q),
   "--ff-weight":cfg.weight,
   "--ff-brand":brand,
   "--ff-q":q,
   "--ff-r":reverse,
   "--ff-c":chrome,
   "--ff-s":support
 };

 const nav=(
   <header className="ff114-nav">
    <a href="/studies" className="ff114-logo">
     <svg width="33" height="31" viewBox="0 0 64 48"
          aria-hidden="true">
      <path fill="currentColor"
       d="M31 1 9 11Q2 14 2 22v25h13V34l12-4q2-1 2-4v-4l-14 4v-5q0-3 3-4l10-5q3-3 3-11Z"/>
      <path fill="#795CC8"
       transform="translate(64 0) scale(-1 1)"
       d="M31 1 9 11Q2 14 2 22v25h13V34l12-4q2-1 2-4v-4l-14 4v-5q0-3 3-4l10-5q3-3 3-11Z"/>
     </svg>
     FutureFunded
    </a>

    <nav className={menu?"ff114-links opened":"ff114-links"}>
     <button onClick={()=>edit?.("identity")}>Platform</button>
     <button onClick={()=>edit?.("story")}>Organizations</button>
     <button onClick={()=>edit?.("support")}>Fundraising</button>
     <a href="/studies">Studies</a>
    </nav>

    <div className="ff114-actions">
     <button className="ff114-start"
       onClick={()=>edit?.("identity")}>
       Start fundraising ↗
     </button>
     <button className="ff114-menu"
       aria-label="Toggle navigation"
       aria-expanded={menu}
       onClick={()=>setMenu(!menu)}>
       {menu?"×":"☰"}
     </button>
    </div>
   </header>
 );

 const identity=(
   <div className="ff114-identity">
    {logo||example.logo?.src?
      <img src={logo||example.logo.src} alt=""/>:
      <span>{name.slice(0,1)}</span>}
    <strong>{name}</strong>
   </div>
 );


 const intro=(
  <div className="ff114-intro ff115-intro">
   <div className="ff115-overline">
    <i/>
    <span>{message.kicker}</span>
   </div>

   <h1 aria-label={message.lines.join(" ")}>
    {message.lines.map((line,i)=>
     <span className="ff115-line" key={i}>
      <span style={{"--line":i}}>
       {i===message.italic?<em>{line}</em>:line}
      </span>
     </span>
    )}
   </h1>

   <div className="ff115-description">
    <p className="ff114-sub">{message.sub}</p>

    <div className="ff114-buttons">
     <button className="ff114-primary"
       onClick={()=>edit?.("identity")}>
       {message.action}
       <span>↗</span>
     </button>

     <button className="ff114-secondary"
       onClick={()=>preview?.()}>
       See an example <span>→</span>
     </button>
    </div>
   </div>
  </div>
 );

 const editor=(
   <aside className="ff114-editor">
    <div className="ff114-editor-title">
     <strong>
      {tab==="identity"?"Brand settings":
       tab==="story"?"Your story":
       tab==="support"?"Giving":"Review"}
     </strong>
     <span>↗</span>
    </div>

    {tab==="identity"&&<>
     <label>Organization
      <select value={audience||""}
       onChange={e=>changeAudience?.(e.target.value)}>
       {examples.map(x=>
        <option key={x.id} value={x.id}>{x.label}</option>
       )}
      </select>
     </label>

     <label>Campaign name
      <input value={draft.name||""}
       onChange={e=>update?.({name:e.target.value})}/>
     </label>

     <label>Brand color</label>
     <div className="ff114-color">
      <input type="color" value={brand}
       onChange={e=>update?.({color:e.target.value})}/>
      <code>{brand}</code>
     </div>

     <div className="ff114-swatches">
      {["#354DB0","#167561","#BB5724",
        "#7655AA","#183C61"].map(color=>
       <button key={color}
        aria-label={"Use "+color}
        style={{background:color}}
        onClick={()=>update?.({color})}/>
      )}
     </div>
    </>}

    {tab==="story"&&<>
      <label>Campaign story
       <textarea rows={5}
        value={draft.story||""}
        onChange={e=>update?.({story:e.target.value})}/>
      </label>
      <button onClick={()=>edit?.("story")}>
       Open story editor →
      </button>
    </>}

    {tab==="support"&&<>
     {Giving?
      <Giving example={example}
        selected={gift} select={setGift}/>:
      <button onClick={()=>edit?.("support")}>
       Configure giving
      </button>}
    </>}

    {tab==="review"&&<>
      <p>Review the supporter experience before sharing.</p>
      <button onClick={()=>preview?.()}>
       Open preview ↗
      </button>
    </>}

    <button className="ff114-full"
      onClick={()=>edit?.(tab)}>
     Full Studio ↗
    </button>
   </aside>
 );

 return (
  <section id="masthead"
    className={"ff114 ff115 ff114-v"+(n+1)+" f115-motion-"+cfg.motion+" f115-font-"+cfg.font}
    data-study={n+1}
    data-review={cfg.review?"true":"false"}
    data-progress={Math.round(progress*100)}
    style={style}>

   {nav}

   <div className="ff114-composition">
     {image&&n===2&&
      <div className="ff115-panorama">
       <img src={image} alt=""/>
       <div/>
      </div>
     }
     {n===3&&
      <div className="ff115-editorial-number"
       aria-hidden="true">04</div>
     }
    {intro}

    <div className="ff114-stage">
      <div className="ff115-light" aria-hidden="true"/>
      <div className="ff115-caption">
       <span>FUTUREFUNDED</span>
       <span>CAMPAIGN STUDIO</span>
      </div>

     <div className="ff114-atmosphere"/>

     {n===1&&
      <div className="ff114-gallery">
       {other.slice(0,2).map(x=>
        <button key={x.id}
          onClick={()=>changeAudience?.(x.id)}>
         <img src={photo(x)} alt={x.label}/>
        </button>
       )}
      </div>
     }

     <div className="ff114-workspace">

      <div className="ff114-toolbar">
       <div>
        <span className="ff114-dot"/>
        <strong>Campaign Studio</strong>
        <small> / Local draft</small>
       </div>
       <button onClick={()=>preview?.()}>
        Preview ↗
       </button>
      </div>

      <div className="ff114-body">
       <aside className="ff114-tools">
        <small>CAMPAIGN</small>

        {[["identity","Brand"],["story","Story"],
         ["support","Giving"],["review","Review"]]
         .map(([id,label],i)=>
          <button key={id}
           aria-pressed={tab===id}
           onClick={()=>{
             setTab(id);
             setPlaying(false);
             seek(1);
           }}>
           <span>0{i+1}</span> {label}
          </button>
        )}
       </aside>

       <div className="ff114-canvas">
        <div className="ff114-canvasnav">
         {identity}
         <button onClick={()=>preview?.()}>View ↗</button>
        </div>

        <div className="ff114-picture">
         {image&&
          <img src={image} alt={example.image?.alt||name}/>
         }
         <div className="ff114-picturecopy">
          <small>{name}</small>
          <strong>{draft.headline||draft.title||name}</strong>
         </div>
        </div>

        <div className="ff114-canvasfoot">
         <div>
          <small>CAMPAIGN PREVIEW</small>
          <strong>Support our mission.</strong>
         </div>
         <button onClick={()=>preview?.()}>
          Give now →
         </button>
        </div>
       </div>

       {editor}
      </div>
     </div>

     <article className="ff114-phone">
      <div className="ff114-phonebar">
       <span>Supporter preview</span>
       <button onClick={()=>preview?.()}
        aria-label="Expand supporter preview">↗</button>
      </div>
      {identity}
      {image&&<img className="ff114-phonephoto"
        src={image} alt={example.image?.alt||name}/>}
      <div className="ff114-phonecontent">
       <strong>{draft.headline||draft.title||name}</strong>
       <p>{draft.story?.slice(0,84)||
           "Every contribution helps move our mission forward."}</p>
       <button onClick={()=>preview?.()}>
        Support this campaign
       </button>
      </div>
     </article>
    </div>
   </div>

   <div className="ff114-mobileedit">
    <button onClick={()=>{
      seek(1);
      setPlaying(false);
      setMobileEdit(!mobileEdit);
    }}>
     {mobileEdit?"Close editor":"Edit campaign"} ↗
    </button>
    {mobileEdit&&editor}
   </div>

   <details className="ff114-review">
    <summary>0{n+1} · {spec[0]} — Review controls</summary>
    <div>
     <a href="/studies">All six studies</a>
     <button onClick={replay}>Replay</button>
     <button onClick={()=>setPlaying(!playing)}>
      {playing?"Pause":"Play"}
     </button>
     <input type="range" min="0" max="100"
      aria-label="Motion progress"
      value={Math.round(progress*100)}
      onChange={e=>{
       setPlaying(false);
       seek(Number(e.target.value)/100);
      }}/>
     <span>{Math.round(progress*100)}%</span>
     <select aria-label="Material palette"
      value={palette}
      onChange={e=>setPalette(Number(e.target.value))}>
      {studies.map((s,i)=>
       <option key={i} value={i}>{s[0]}</option>
      )}
     </select>
    </div>
   </details>
  </section>
 );
}

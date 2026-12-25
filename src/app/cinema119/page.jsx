
"use client";

import {useState,useEffect,useRef} from "react";

import {
 initial115,copy115,palettes115,fonts115
} from "../../components/home/CinemaControls119";

import "../flagship/studio115.css";
import "./board117.css";

const studies=[
 [2,"Maison Collective","Photography / Editorial"],
 [3,"The Pursuit","Impact / Cinematic"],
 [4,"Signature Atelier","Typography / Luxury"],
 [5,"Architectural Uplift","Structure / Precision"],
 [6,"Living Platform","Product / Commerce"]
];

const motions=[
 "Soft elevation",
 "Editorial glide",
 "Photographic pullback",
 "Atelier rotation",
 "Architectural unfold",
 "Product elevation",
 "Reverse glide",
 "Depth arrival",
 "Aperture reveal",
 "Signature assembly"
];

const labels=[
 "Signature Editorial",
 "Human Ambition",
 "Athletic Confidence",
 "Luxury Minimalism",
 "Commercial Authority",
 "Living Platform"
];


const defaults=n=>{
 const base=initial115(n-1);

 const editions={
  2:{
   copy:1,font:2,palette:2,motion:1,
   scale:88,tracking:-44,leading:98,
   weight:400,duration:3500
  },
  3:{
   copy:2,font:1,palette:5,motion:2,
   scale:94,tracking:-55,leading:96,
   weight:400,duration:3500
  },
  4:{
   copy:0,font:0,palette:1,motion:3,
   scale:91,tracking:-52,leading:103,
   weight:500,duration:3500
  },
  5:{
   copy:4,font:4,palette:4,motion:4,
   scale:85,tracking:-55,leading:99,
   weight:600,duration:3500
  },
  6:{
   copy:5,font:7,palette:0,motion:9,
   scale:88,tracking:-53,leading:99,
   weight:600,duration:3500
  }
 };

 return {...base,...editions[n]};
};

export default function FlagshipBoard(){
 const [study,setStudy]=useState(2);
 const [cfg,setCfg]=useState(()=>defaults(2));
 const [size,setSize]=useState("100%");
 const [saved,setSaved]=useState([]);
 const [compare,setCompare]=useState(null);
 const [baseline119,setBaseline119]=useState(false);
 const [panel,setPanel]=useState(true);
 const [frame,setFrame]=useState(0);
 const [status,setStatus]=useState("Ready");
 const [tab,setTab]=useState("Type");
 const iframe=useRef(null);

 useEffect(()=>{
  const listen=e=>{
   if(e.origin!==location.origin)return;
   if(e.source!==iframe.current?.contentWindow)return;
   if(e.data?.type==="FF117_PROGRESS"){
    setFrame(e.data.value);
   }
  };
  window.addEventListener("message",listen);
  return ()=>window.removeEventListener("message",listen);
 },[]);

 const send=(type,value)=>{
  iframe.current?.contentWindow?.postMessage(
   {type,value},location.origin
  );
 };

 useEffect(()=>{
  try{
   setSaved(JSON.parse(
    localStorage.getItem("ff119-favorites")||"[]"
   ));
  }catch{}
 },[]);

 useEffect(()=>{
  send("FF115_CONFIG",cfg);
 },[cfg,study]);

 const update=(key,value)=>{
  setCfg(old=>({...old,[key]:value}));
 };

 const choose=n=>{
  setStudy(n);
  setCfg(defaults(n));
  setFrame(100);
  setStatus("Study "+String(n).padStart(2,"0"));
 };

 const chooseFont=i=>{
  setCfg(old=>({
   ...old,font:i,
   weight:[400,400,400,600,600,500,600,600][i]
  }));
 };

 const source=(n,design)=>{
  const path="/cinema119/"+String(n).padStart(2,"0");
  return path+"?review=1"+
   (design?"&design="+encodeURIComponent(JSON.stringify(design)):"");
 };

 const save=()=>{
  const name=prompt("Name this creative direction",
    studies.find(x=>x[0]===study)[1]+" "+(saved.length+1));
  if(!name)return;

  const list=[...saved,{
   name,study,cfg,id:Date.now()
  }];

  try{
   localStorage.setItem("ff119-favorites",JSON.stringify(list));
   setSaved(list);
   setStatus("Favorite saved");
  }catch{
   setStatus("Browser storage unavailable");
  }
 };

 const exportDesign=()=>{
  const blob=new Blob([
   JSON.stringify({
    release:"R11.9",study,cfg,favorites:saved
   },null,2)
  ],{type:"application/json"});

  const link=document.createElement("a");
  link.href=URL.createObjectURL(blob);
  link.download="FutureFunded-R11.9-Design.json";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
 };

 const range=(label,key,min,max,step=1,unit="")=>
  <label className="fs115-range" key={key}>
   <span>{label}<b>{cfg[key]}{unit}</b></span>
   <input type="range" min={min} max={max} step={step}
    value={cfg[key]}
    onChange={e=>update(key,Number(e.target.value))}/>
  </label>;

 const select=(label,key,items)=>
  <label className="fs115-select">
   {label}
   <select value={cfg[key]}
    onChange={e=>update(key,Number(e.target.value))}>
    {items.map((x,i)=>
     <option key={i} value={i}>{x}</option>
    )}
   </select>
  </label>;

 return <main className="fs115 board117">
  <header className="fs115-top">
   <div>
    <b>FutureFunded</b>
    <span> / Design Studio</span>
   </div>

   <div className="fs115-topright">
    <small>R11.9 · CINEMATIC CONVERGENCE</small>
    <button onClick={save}>♡ Save favorite</button>
    <button onClick={exportDesign}>Export</button>
    <button onClick={()=>setPanel(!panel)}>
     {panel?"Hide controls":"Show controls"}
    </button>
   </div>
  </header>

  <nav className="fs115-studies">
   {studies.map(([n,name,desc])=>
    <button key={n} aria-pressed={study===n}
     onClick={()=>choose(n)}>
     <small>0{n}</small>
     <div><strong>{name}</strong><span>{desc}</span></div>
    </button>
   )}
  </nav>

  <div className="fs115-toolbar">
   <button onClick={()=>send("FF115_REPLAY")}>↻ Replay intro</button>
   <button onClick={()=>send("FF115_PAUSE")}>Pause</button>
   <button onClick={()=>send("FF115_PLAY")}>Play</button>

   <input aria-label="Inspect animation frame"
    type="range" min="0" max="100" value={frame}
    onChange={e=>{
     setFrame(Number(e.target.value));
     send("FF115_FRAME",Number(e.target.value));
    }}/>

   <select value={size} onChange={e=>setSize(e.target.value)}>
    <option value="100%">Responsive</option>
    <option value="1440px">1440 Desktop</option>
    <option value="1280px">1280 Laptop</option>
    <option value="1024px">1024 Compact</option>
    <option value="768px">768 Tablet</option>
    <option value="390px">390 Mobile</option>
   </select>

   <button onClick={()=>choose(study)}>Reset</button>
 <button onClick={()=>{
   setBaseline119(v=>!v);
   setCompare(null);
 }}>
  {baseline119?"Close before/after":"Compare R11.8"}
 </button>
   <button onClick={()=>send("FF116_ROTATE",true)}>
    Rotate sectors
   </button>
   <button onClick={()=>send("FF116_ROTATE",false)}>
    Hold sector
   </button>
   <button onClick={()=>send("FF118_MODE","story")}>
 Story
 </button>
 <button onClick={()=>send("FF118_MODE","studio")}>
 Studio
 </button>
 <a href="/craft118" target="_blank" rel="noreferrer">
 R11.8 ↗
 </a>
 <a href="/craft117" target="_blank" rel="noreferrer">
 R11.7 ↗
 </a>
 <a href="/atelier116" target="_blank" rel="noreferrer">R11.6 ↗</a>
   <a href="/flagship" target="_blank" rel="noreferrer">
    R11.5 ↗
   </a>

   <a href={source(study,cfg)}
    target="_blank" rel="noreferrer">
    Full screen ↗
   </a>

   <a href="/studies" target="_blank" rel="noreferrer">
    R11.4 archive ↗
   </a>
  </div>

  <div className={"fs115-layout "+(!panel?"wide":"")}>
   <section className={"fs115-center "+((compare||baseline119)?"compare":"")}>
    <div className="fs115-window">
     <iframe ref={iframe}
      key={study}
      title="Flagship opening preview"
      style={{width:size}}
      src={source(study)}
      onLoad={()=>send("FF115_CONFIG",cfg)}/>
    </div>

    {baseline119&&
     <div className="fs115-window">
      <div className="fs115-comparison">
       R11.8 · Previous edition
       <button onClick={()=>setBaseline119(false)}>Close ×</button>
      </div>
      <iframe
       key={"baseline"+study}
       title="R11.8 previous edition"
       style={{width:size}}
       src={"/craft118/"+String(study).padStart(2,"0")+"?review=1"}/>
     </div>
    }

    {compare&&
     <div className="fs115-window">
      <div className="fs115-comparison">
       {compare.name}
       <button onClick={()=>setCompare(null)}>Close ×</button>
      </div>

      <iframe
       key={compare.id}
       title="Favorite comparison"
       style={{width:size}}
       src={source(compare.study,compare.cfg)}/>
     </div>
    }
   </section>

   {panel&&
    <aside className="fs115-panel">
     <div className="fs115-panelhead">
      <small>ART DIRECTION</small>
      <strong>{studies.find(x=>x[0]===study)[1]}</strong>
     </div>

     <div className="fs115-tabs">
      {["Type","Color","Stage","Motion","Saved"].map(x=>
       <button key={x} aria-pressed={tab===x}
        onClick={()=>setTab(x)}>{x}</button>
      )}
     </div>

     {tab==="Type"&&<>
      {select("Messaging direction","copy",labels)}

      <div className="fs115-copy">
       {copy115[cfg.copy].lines.map((l,i)=>
        <div key={i}>{l}</div>
       )}
      </div>

      <label className="fs115-select">
       Typography
       <select value={cfg.font}
        onChange={e=>chooseFont(Number(e.target.value))}>
        {fonts115.map((x,i)=>
         <option key={i} value={i}>{x[0]}</option>
        )}
       </select>
      </label>

      {range("Headline scale","scale",65,135,1,"%")}
      {range("Letter spacing","tracking",-90,10)}
      {range("Line height","leading",85,130,1,"%")}
      {range("Font weight","weight",400,700,50)}
     </>}

     {tab==="Color"&&<>
      <p className="fs115-label">Material collection</p>

      {palettes115.map((p,i)=>
       <button key={i}
        className="fs115-palette"
        aria-pressed={cfg.palette===i}
        onClick={()=>update("palette",i)}>
        <span>
         {p.slice(1).map(color=>
          <i key={color} style={{background:color}}/>
         )}
        </span>
        {p[0]}
       </button>
      )}

      <p className="fs115-help">
       Platform colors remain independent of campaign branding.
      </p>
     </>}

     {tab==="Stage"&&<>
      {range("Product scale","product",75,120,1,"%")}
      {range("Vertical position","lift",-120,100,2,"px")}
      {range("Horizontal position","shift",-120,120,2,"px")}
      {range("Photo focal point","crop",0,100,1,"%")}
      {range("Saturation","saturation",0,150,1,"%")}
      {range("Contrast","contrast",80,135,1,"%")}
     </>}

     {tab==="Motion"&&<>
      {select("Arrival choreography","motion",motions)}
      {range("Duration","duration",1200,6500,100,"ms")}
      {range("Perspective intensity","depth",0,180,5,"%")}

      <button className="fs115-mainbutton"
       onClick={()=>send("FF115_REPLAY")}>
       Replay introduction ↗
      </button>

      <div className="fs115-frames">
       {[0,25,50,75,100].map(v=>
        <button key={v} onClick={()=>{
         setFrame(v);
         send("FF115_FRAME",v);
        }}>{v}%</button>
       )}
      </div>
     </>}

     {tab==="Saved"&&<>
      <button className="fs115-mainbutton" onClick={save}>
       Save current direction
      </button>

      {!saved.length&&
       <p className="fs115-help">
        Save a design to compare it with another opening.
       </p>
      }

      {saved.map(item=>
       <article className="fs115-saved" key={item.id}>
        <strong>{item.name}</strong>
        <small>Study 0{item.study}</small>
        <div>
         <button onClick={()=>{
          setStudy(item.study);
          setCfg(item.cfg);
         }}>Restore</button>

         <button onClick={()=>{setBaseline119(false);setCompare(item)}}>
          Compare
         </button>
        </div>
       </article>
      )}
     </>}

     <footer>{status} · Local creative preview</footer>
    </aside>
   }
  </div>
 </main>
}

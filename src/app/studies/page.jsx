
"use client";
import {useState} from "react";
import "./board114.css";

const studies=[["Signature Aperture", "Centered cinematic reveal", "school", "#354DB0"], ["Living Gallery", "Asymmetric photographic gallery", "community", "#17624F"], ["Panoramic Purpose", "Human-first photographic opening", "teams", "#B64A26"], ["Editorial Assembly", "Luxury editorial composition", "school", "#693D86"], ["Mission Architecture", "Vertical navigation architecture", "community", "#244D74"], ["Open Platform", "Expansive software showcase", "teams", "#3F51B5"]];

export default function Board(){
 const [active,setActive]=useState(0);
 const [size,setSize]=useState("100%");
 const [frame,setFrame]=useState("");
 const [version,setVersion]=useState(0);
 const [compare,setCompare]=useState(false);
 const [second,setSecond]=useState(1);

 function source(i){
  return "/studies/"+String(i+1).padStart(2,"0")+
    (frame===""?"?":"?frame="+frame+"&")+"replay="+version;
 }

 return <main className="board114">
  <header>
   <div>
    <strong>FutureFunded</strong>
    <span> / Creative Studio</span>
   </div>
   <small>R11.4 · LOCAL REVIEW</small>
  </header>

  <section className="board114-title">
   <p>THE OPENING COLLECTION / 01—06</p>
   <h1>Six ways to reveal<br/>your mission.</h1>
   <p>Navigation · Human photography · Campaign Studio · Motion</p>
  </section>

  <div className="board114-cards">
   {studies.map(([name,desc,example,color],i)=>
    <button key={i}
     className={active===i?"chosen":""}
     style={{"--tone":color}}
     onClick={()=>{setActive(i);setVersion(v=>v+1)}}>
     <small>0{i+1}</small>
     <strong>{name}</strong>
     <span>{desc}</span>
    </button>
   )}
  </div>

  <div className="board114-bar">
   <strong>{studies[active][0]}</strong>
   <button onClick={()=>{
    setFrame("");setVersion(v=>v+1)
   }}>↻ Replay</button>

   <select value={size} onChange={e=>setSize(e.target.value)}>
    <option value="100%">Responsive</option>
    <option value="1440px">Desktop · 1440</option>
    <option value="1280px">Laptop · 1280</option>
    <option value="768px">Tablet · 768</option>
    <option value="390px">Mobile · 390</option>
   </select>

   <select value={frame} onChange={e=>setFrame(e.target.value)}>
    <option value="">Automatic motion</option>
    {[0,25,50,75,100].map(v=>
     <option key={v} value={v}>{v}% motion</option>
    )}
   </select>

   <button onClick={()=>setCompare(!compare)}>
    {compare?"Single view":"Compare"}
   </button>

   {compare&&
    <select value={second}
     onChange={e=>setSecond(Number(e.target.value))}>
     {studies.map((s,i)=>
      <option key={i} value={i}>{s[0]}</option>
     )}
    </select>
   }

   <a target="_blank" rel="noreferrer"
    href={source(active)}>Open full screen ↗</a>
  </div>

  <div className={"board114-views "+(compare?"double":"")}>
   {[active,...(compare?[second]:[])].map((i,index)=>
    <div className="board114-window" key={index}>
     <iframe
      title={studies[i][0]}
      key={source(i)}
      src={source(i)}
      style={{width:size}}
     />
    </div>
   )}
  </div>

  <footer>
   Isolated creative preview · R11.3 source preserved
   <a href="/workspace">Original workspace ↗</a>
  </footer>
 </main>
}

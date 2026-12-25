
"use client";
import {useState} from "react";

const items=[
 ["02","Maison Collective","Editorial gallery","#20533D"],
 ["03","The Pursuit","Cinematic photography","#18253B"],
 ["04","Signature Atelier","Luxury editorial","#795735"],
 ["05","Architectural Uplift","Proprietary identity","#245977"],
 ["06","Living Platform","Commercial precision","#354DB0"]
];

export default function Board(){
 const [current,setCurrent]=useState("03");
 const [version,setVersion]=useState(true);
 const [width,setWidth]=useState("100%");
 const [reload,setReload]=useState(0);
 const [compare,setCompare]=useState(false);
 const route=version?"/authority/":"/cinema119/";
 const url=route+current+"?review=1";

 return <main style={{
  fontFamily:"Arial,sans-serif",
  background:"#F2F4F8",color:"#18223A",
  minHeight:"100vh",padding:"24px 3vw"
 }}>
 <style>{`
 .faboard button,.faboard a{
  padding:11px 15px;
  border:1px solid #D7DDE8;
  background:white;border-radius:8px;
  color:#18223A;font-size:13px;
  text-decoration:none;cursor:pointer;
 }
 .faboard button[aria-pressed=true]{
  background:#18223A;color:#fff;
 }
 .faboard{display:flex;flex-wrap:wrap;
  gap:8px;align-items:center;margin:14px 0}
 `}</style>
 <div style={{fontSize:11,letterSpacing:2,
  fontWeight:700,color:"#354DB0"}}>
  FUTUREFUNDED / CREATIVE DIRECTION / R11.10-HF1
 </div>
 <h1 style={{fontSize:"clamp(28px,4vw,50px)",
  letterSpacing:"-.055em",margin:"12px 0"}}>
  Executive Visual Calibration
 </h1>
 <p style={{fontSize:14}}>
  Five opening studies · Local creative review
 </p>
 <div className="faboard">
 {items.map(([id,name,description,color])=>
  <button key={id}
   aria-pressed={current===id}
   onClick={()=>setCurrent(id)}
   style={{borderBottom:"3px solid "+color}}>
   {id} — {name}
  </button>)}
 </div>
 <div className="faboard">
  <button aria-pressed={version}
   onClick={()=>setVersion(true)}>R11.10-HF1</button>
  <button aria-pressed={!version}
   onClick={()=>setVersion(false)}>R11.9</button>
  <button aria-pressed={compare}
   onClick={()=>setCompare(v=>!v)}>Compare</button>
  <button onClick={()=>setReload(v=>v+1)}>↻ Replay</button>
  {["100%","1440px","1280px","768px","390px"].map(w=>
   <button key={w} aria-pressed={width===w}
    onClick={()=>setWidth(w)}>{w}</button>)}
  <a href={url} target="_blank" rel="noreferrer">
   Full screen ↗
  </a>
  <a href="/cinema119" target="_blank" rel="noreferrer">
   Previous board ↗
  </a>
 </div>
 <div style={{overflow:"auto"}}>
  <div style={{
   width,margin:"0 auto",
   display:"grid",
   gridTemplateColumns:compare?"1fr 1fr":"1fr",
   gap:14
  }}>
  {(compare?["/cinema119/","/authority/"]:[route]).map(r=>
   <div key={r}>
    {compare&&<p>{r==="/authority/"?"R11.10-HF1":"R11.9"}</p>}
    <iframe
     key={r+current+reload}
     title={r+current}
     src={r+current+"?review=1"}
     style={{
      width:"100%",height:"82vh",
      border:"1px solid #DDE2EB",
      borderRadius:14,
      background:"white"
     }}
    />
   </div>)}
  </div>
 </div>
 </main>
}

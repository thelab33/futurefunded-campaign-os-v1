
"use client";
import {useState} from "react";

const studies=[
 ["07","Humanist","Manrope · Human confidence"],
 ["08","Editorial","Manrope + Fraunces · Editorial warmth"],
 ["09","Institutional","Archivo · Commercial authority"]
];

export default function PursuitBoard(){
 const [study,setStudy]=useState("07");
 const [width,setWidth]=useState("100%");
 const [scene,setScene]=useState("auto");
 const [key,setKey]=useState(0);
 const [compare,setCompare]=useState(false);

 const query="?review=1&scene="+scene;
 const link="/pursuit/"+study+query;

 return <main style={{
  minHeight:"100vh",
  padding:"28px 3vw",
  background:"#F4F6FA",
  color:"#17243B",
  fontFamily:"Arial,sans-serif"
 }}>
 <style>{`
 .pb111{
  display:flex;gap:9px;align-items:center;
  flex-wrap:wrap;margin:15px 0;
 }
 .pb111 a,.pb111 button{
  font:500 13px Arial,sans-serif;
  color:#17243B;background:white;
  border:1px solid #DCE2EB;
  border-radius:8px;
  cursor:pointer;
  text-decoration:none;
  padding:13px 17px;
 }
 .pb111 button[aria-pressed=true]{
  color:white;background:#17243B;
  border-color:#17243B;
 }
 `}</style>

 <div style={{
  fontSize:11,fontWeight:700,
  letterSpacing:2,color:"#354DB0"
 }}>
  FUTUREFUNDED / R11.11 / CREATIVE DIRECTION
 </div>

 <h1 style={{
  fontSize:"clamp(34px,4vw,62px)",
  letterSpacing:"-.065em",
  margin:"14px 0 8px"
 }}>The Pursuit</h1>

 <p style={{fontSize:15,color:"#53647C"}}>
  Typography, photography and human storytelling
 </p>

 <div className="pb111">
 {studies.map(([id,name,font])=>
  <button key={id}
   aria-pressed={study===id}
   onClick={()=>setStudy(id)}>
   <strong>{id} — {name}</strong>
   <br/>
   <small>{font}</small>
  </button>)}
 </div>

 <div className="pb111">
  {[
   ["auto","Automatic introduction"],
   ["story","Hold photography"],
   ["studio","Hold Campaign Studio"]
  ].map(([id,label])=>
   <button key={id}
    aria-pressed={scene===id}
    onClick={()=>setScene(id)}>
    {label}
   </button>)}

  <button onClick={()=>setKey(k=>k+1)}>↻ Replay</button>

  <button
   aria-pressed={compare}
   onClick={()=>setCompare(v=>!v)}>
   Compare HF1
  </button>
 </div>

 <div className="pb111">
  {["100%","1440px","1280px","1024px","768px","390px"].map(w=>
   <button key={w}
    aria-pressed={width===w}
    onClick={()=>setWidth(w)}>
    {w}
   </button>)}

  <a href={link} target="_blank" rel="noreferrer">
   Full screen ↗
  </a>

  <a href="/authority" target="_blank" rel="noreferrer">
   HF1 collection ↗
  </a>
 </div>

 <div style={{overflow:"auto"}}>
  <div style={{
   width,margin:"0 auto",
   display:"grid",
   gridTemplateColumns:compare?"1fr 1fr":"1fr",
   gap:16
  }}>
   {compare&&<iframe
    title="Original Pursuit"
    key={"old"+key}
    src="/authority/03?review=1"
    style={{
     width:"100%",height:"82vh",
     border:"1px solid #DAE0E9",
     background:"white",borderRadius:14
    }}
   />}

   <iframe
    title={"Pursuit "+study}
    key={study+scene+key}
    src={link}
    style={{
     width:"100%",height:"82vh",
     border:"1px solid #DAE0E9",
     background:"white",borderRadius:14
    }}
   />
  </div>
 </div>

 </main>
}

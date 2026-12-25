"use client";
import {useState,useRef} from "react";
const names=["Human Signature","Signature Atelier","Living Platform"];
const types=["Humanist · Manrope","Editorial · Fraunces","Institutional · Archivo"];
const slugs=names.flatMap((_,i)=>["a","b","c"].map(l=>"0"+(i+7)+l));
const pause=t=>new Promise(r=>setTimeout(r,t));
export default function Board(){
 const [mode,select]=useState("auto"),[result,log]=useState([]),[busy,set]=useState(false),frame=useRef(null);
 async function test(){
  set(true);log([]);
  try{
   for(const size of [390,1280,1440])for(const slug of slugs){
    const f=frame.current;f.width=size;f.height=size===390?844:960;
    try{
     await new Promise((resolve,reject)=>{
      const handle=setTimeout(()=>reject(Error("load timeout")),30000);
      f.onload=()=>{clearTimeout(handle);resolve()};
      f.src="/finalists/"+slug+"?review=1&check="+Date.now()
     });
     const doc=f.contentDocument, hero=()=>doc.querySelector("#flagship.ff112");
     const reduced=f.contentWindow.matchMedia("(prefers-reduced-motion: reduce)").matches;
     const story=hero()?.classList.contains("is-story");
     let moving=false,settled=false;
     for(let i=0;i<65;i++){
      await pause(100);
      moving ||= !!doc.querySelector("body>img[data-flight112]");
      if(hero()?.classList.contains("is-studio")){settled=true;break}
     }
     await pause(2100);
     const issues=[];
     if(!hero())throw Error("hero missing");
     if(!reduced&&(!story||!moving||!settled))issues.push("check introduction");
     if(reduced&&moving)issues.push("motion in reduced mode");
     if(hero().querySelectorAll('.fa-rail button[aria-label^="Show "]').length!==6)issues.push("community count");
     if(doc.documentElement.scrollWidth>size+2)issues.push("page overflow");
     for(const el of hero().querySelectorAll(".fa-support,.fa-editor,.fa-copy h1,.fa-primary")){
      const box=el.getBoundingClientRect();
      if(box.width&&(box.x< -1||box.right>size+1||el.scrollWidth>el.clientWidth+3&&el.clientWidth))issues.push(el.className||el.tagName)
     }
     if(settled&&!hero().querySelector(".fa-support")?.offsetWidth)issues.push("supporter missing");
     if(settled&&size>900&&!hero().querySelector(".fa-editor")?.offsetWidth)issues.push("editor missing");
     if(settled){
      const replay=hero().querySelector('[aria-label="Replay the introduction"]');
      replay?.click();await pause(180);
      if(!reduced&&!hero().classList.contains("is-story"))issues.push("replay");
      hero().querySelector(".fa-rail button[aria-label^='Show Schools']")?.click();
      await pause(1800);
      if(!hero().querySelector(".fa-rail button[aria-label^='Show Schools'][aria-pressed=true]"))issues.push("switch");
      if(!reduced&&!hero().classList.contains("is-story"))issues.push("interruption");
     }
     log(x=>[...x,slug+" / "+size+(reduced?" reduced":"")+" — "+(issues.join(", ")||"PASS")]);
    }catch(e){log(x=>[...x,slug+" / "+size+" — "+e.message])}
   }
  }finally{set(false);frame.current.src="about:blank"}
 }
 return <main className="board112">
 <style>{`.board112{background:#faf9f6;color:#10192a;min-height:100vh;padding:6vw;font:16px/1.5 system-ui}.board112 h1{letter-spacing:-.055em;font-size:clamp(38px,5vw,80px);line-height:1;margin:30px 0}.board112 button,.board112 a{font:inherit;color:inherit;cursor:pointer;padding:12px 15px;border:1px solid #d5dae3;display:inline-block;margin:4px;background:white;text-decoration:none;border-radius:8px}.board112 button[aria-pressed=true],.board112 a:hover{background:#10192a;color:white}.board112 article{padding:24px 0;border-bottom:1px solid #ddd;display:flex;align-items:center;flex-wrap:wrap}.board112 h2{flex:1 1 275px;letter-spacing:-.04em;font-size:25px}.board112 small{letter-spacing:.14em}.board112 iframe{position:fixed;left:-5000px;top:0;pointer-events:none;border:0}.board112 pre{white-space:pre-wrap}`}</style>
 <small>FUTUREFUNDED  /  R11.12</small><h1>Flagship finalists</h1>
 <p>Compare the same community across three directions. Each link opens a separate preview.</p>
 {["auto","story","studio"].map((v,i)=><button key={v} aria-pressed={mode===v} onClick={()=>select(v)}>{["Play introduction","Hold photograph","Open Studio"][i]}</button>)}
 {names.map((name,i)=><article key={name}><h2>0{i+7}　{name}</h2>{types.map((t,k)=><a key={t} target="_blank" rel="noreferrer" href={"/finalists/"+slugs[i*3+k]+"?review=1&scene="+mode}>{t} ↗</a>)}</article>)}
 <p><a href="/pursuit">R11.11 · Pursuit</a><a href="/authority">HF1 · Studies 02–06</a></p>
 <button disabled={busy} onClick={test}>{busy?"Checking "+result.length+" / 27":"Run 27 browser checks"}</button>
 <p>Keep this tab active during the checks. Repeat with your device’s reduced motion setting enabled to check that mode.</p>
 <pre aria-live="polite">{result.join("\n")}</pre>
 <iframe ref={frame} tabIndex={-1} aria-hidden="true" title="Responsive test"/>
 </main>
}
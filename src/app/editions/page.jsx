"use client";
import {useState,useRef} from "react";
const changes=[
["Localized masthead shade","Brighter Studio backdrop","Faster photo crossfade","Independent supporter entrance","Compact editing rail","Combined custom color and HEX","Quarter marker","Gift projection","Mobile impact summary","Shorter selector padding"],
["Story number without plate label","Tighter italic leading","Wider portrait canvas","Champagne giving controls","Warm supporter paper","Bronze hairline detail","Collapsible color editor","Matching preview type","Milestone projections","Compact mobile caption"],
["Raised sculpture clear of faces","Deeper beveled geometry","Cool rim lighting","Animated docking into Studio","Story editing shortcut","Brand-first exploration","Named quarter milestones","Projected gift effect","Compact financial summary","Mobile mark positioning"]
]
;
const designs=["Human Authority","Editorial Prestige","Uplift Enterprise"];
const sleep=t=>new Promise(r=>setTimeout(r,t));
export default function Board(){
 const [reports,write]=useState([]),[busy,run]=useState(false),frame=useRef(null),abort=useRef(false);
 async function check(){
  run(true);write([]);abort.current=false;
  const f=frame.current;
  try{
   for(const width of [390,960,961,1280,1440])for(const id of [10,11,12]){
    if(abort.current)return;
    const record={width,id,issues:[]};
    function test(ok,what){if(!ok)record.issues.push(what)}
    try{
     f.width=width;f.height=width===390?844:900;
     await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error("Load timeout")),45000);
      f.onload=()=>{clearTimeout(timer);resolve()};
      f.src="/editions/community/"+id+"?review=1&qa="+Date.now();
     });
     const doc=f.contentDocument,w=f.contentWindow;
     const q=s=>doc.querySelector("#flagship.cv115 "+s),hero=()=>doc.querySelector("#flagship.cv115");
     const press=async s=>{const el=q(s);if(!el||!el.offsetWidth||el.disabled)throw Error("Unavailable control "+s);el.click();await sleep(100)};
     function fits(){
      for(const el of hero().querySelectorAll("header,.copy h1,.editor,.donor,.rail,.actions,.tools,.canvas")){
       const b=el.getBoundingClientRect();
       test(!b.width||(b.x>=-1&&b.right<=width+1&&el.scrollWidth<=el.clientWidth+3),"Overflow "+el.className);
      }
     }
     for(let i=0;i<160&&hero()?.dataset.ready!=="true";i++)await sleep(80);
     if(!hero()||hero().dataset.ready!=="true")throw Error("Hydration timeout");
     const reduced=w.matchMedia("(prefers-reduced-motion: reduce)").matches;
     
record.reduced=reduced;

test(
  Number(hero().dataset.id)===id,
  "Correct hero edition"
);

test(
  Number(
    doc.querySelector("[data-community116]")
      ?.getAttribute("data-community116")
  )===id,
  "Correct gallery edition"
);

test(
  !!doc.querySelector(".ff121-"+id),
  "Correct commercial edition"
);

test(
  doc.querySelectorAll(".ff121 .r12-tabs button")
    .length===5,
  "Five platform experiences"
);

test(
  !!doc.querySelector("#r12-organizations"),
  "Organization solution"
);

test(
  !!doc.querySelector("#r12-individuals"),
  "Individual solution"
);
const narrow=width<961;
     test(hero().dataset.scene==="story","First scene");test(q("figure img")?.loading==="eager","Image priority");
     test(q('[data-community="arts"]')?.getAttribute("aria-pressed")==="true","Arts first");
     await sleep(1150);fits();test(q("figure img")?.naturalWidth>0,"Opening image");
     let transfer=false;
     for(let i=0;i<43;i++){await sleep(100);transfer ||= !!doc.querySelector("[data-transfer]")}
     test(transfer!==reduced,"Photo handoff");
if(reduced){test(hero().dataset.scene==="story","Unexpected autoplay");await press(".primary");if(narrow)await press(".phone button:last-child")}
     test(hero().dataset.scene==="studio","Studio reveal");fits();

     test(!!q(".phone").offsetWidth===narrow,"Mobile control visibility");
     test(!!q(".editor").offsetWidth===!narrow&&q(".donor").offsetWidth>0,"Workspace layout");
     await press(".tools>button");test(!!q("dialog .proof"),"Full campaign preview");await press("dialog button");
     await press(".donor .choices button:last-child");await press(".donor .choices + .choices button:nth-child(2)");
     test(q(".donor .solid").textContent.includes("$75/month"),"Monthly amount");
     test(q(".donor .forecast")?.textContent.includes("$525 to 75%"),"Projected milestone");const baseline=q(".money").textContent;
     await press(".donor .solid");test(q(".estimate")?.textContent.includes("$3,525"),"Sample remaining");test(q("dialog").open&&q("dialog").textContent.includes("$75 monthly"),"Review gift");
     await press("dialog button");test(q(".money").textContent===baseline,"Sample totals changed");
     await press(".donor .between button");test(q("dialog textarea")?.value.includes("Sample campaign"),"Share summary");await press("dialog button");
     if(narrow)await press(".phone button:first-child");
     await press(".custom");test(!!q(".pigment input[type=color]")&&!!q(".hex input"),"Color editor");await press(".custom");
     const initial=hero().style.getPropertyValue("--brand");
     await press(".swatches button:first-child");
     await press('.undo button:first-child');test(hero().style.getPropertyValue("--brand")===initial,"Undo");
     await press('.undo button:last-child');
     if(id===11){await press(".typepick button:last-child");test(hero().dataset.type==="Sans","Type preview")}
     if(id===12)test(q(".target b")?.textContent.includes("$600"),"Milestone");
     test(hero().style.getPropertyValue("--brand").toLowerCase()==="#354db0","Brand update");
     await press(".tabs button:nth-child(2)");
     const title=q('[data-field="title"]');
     Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement.prototype,"value").set.call(title,"Support a local artist");
     title.dispatchEvent(new w.Event("input",{bubbles:true}));await sleep(130);
     test(q(".cover strong").textContent===q(".donor h2").textContent&&q(".donor h2").textContent==="Support a local artist","Draft sync");
     await press(".tabs button:nth-child(3)");
     const goal=q('input[type="number"]');
     Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,"value").set.call(goal,"10000");
     goal.dispatchEvent(new w.Event("input",{bubbles:true}));await sleep(150);
     test(q(".donor .money").textContent.includes("$1,600 left")&&q(".donor .money").textContent.includes("84%"),"Goal calculation");
     await press(".tabs button:last-child");fits();
     const list=hero().querySelectorAll("[data-community]");test(list.length===6,"Community count");
     for(const button of list){button.click();await sleep(110);test(button.getAttribute("aria-pressed")==="true","Community "+button.dataset.community)}
     const section=doc.querySelector('[data-community116]');test(!!section,"Community section");
     for(const b of section.querySelectorAll('[data-sector]')){b.click();await sleep(130);test(hero().dataset.audience===b.dataset.sector,"Section to hero "+b.dataset.sector);test(section.querySelectorAll('[aria-pressed=true]').length===1,"Single selection");}
     const bounds=section.getBoundingClientRect();test(bounds.left>=-1&&bounds.right<=width+1&&section.scrollWidth<=section.clientWidth+3,"Community bounds");
     await press('[data-community="arts"]');test(section.querySelector('[data-sector="arts"]').getAttribute('aria-pressed')==='true',"Hero to section");test(q(".donor h2").textContent==="Support a local artist","Draft retention");
     await press("[data-replay]");q("header .word").focus();await sleep(3100);test(hero().dataset.scene==="story","Keyboard interruption");
     await press("[data-play]");q(".primary").focus();await sleep(120);test(q("[data-play]").textContent.includes("Play stories"),"Rotation pause");
    }catch(e){record.issues.push(e.message)}
    write(prev=>[...prev,record]);
   }
  }finally{f.src="about:blank";run(false)}
 }
 return <main className="cb115"><style>{`.cb115{padding:6vw;min-height:100vh;background:#f8f8f5;color:#151e31;font:16px/1.5 system-ui}.cb115 h1{font-size:clamp(36px,5vw,80px);letter-spacing:-.06em;margin:20px 0}.cb115 article{padding:22px 0;border-top:1px solid #ccd2d9;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.cb115 h2{flex:1 1 290px;letter-spacing:-.04em}.cb115 a,.cb115 button{font:inherit;display:inline-block;background:white;color:inherit;border:1px solid #d6dbe3;border-radius:30px;text-decoration:none;padding:11px 19px;cursor:pointer;margin:3px}.cb115 article a:first-of-type,.cb115 button{background:#17233b;color:white}.cb115 iframe{position:fixed;top:0;left:-5000px;border:0}.cb115 p{max-width:75ch}`}</style>
 <small>FUTUREFUNDED　 /　 R12.4　 /　 LOCAL REVIEW</small><h1>Signature Panoramic Campaign Experiences</h1>
<div style={{
  padding:"20px 0",
  display:"flex",
  flexWrap:"wrap",
  gap:12
}}>
<a href="/editions/density">Density review ↗</a>
<a href="/editions/community/10?density=balanced&measure=1">
  Measure 10
</a>
<a href="/editions/community/11?density=balanced&measure=1">
  Measure 11
</a>
<a href="/editions/community/12?density=balanced&measure=1">
  Measure 12
</a>
</div>

 {designs.map((s,i)=><article key={s}><h2>{10+i}　{s}</h2>{["auto","story","studio"].map((mode,j)=><a key={mode} href={"/editions/community/"+(10+i)+"?review=1&scene="+mode} target="_blank" rel="noreferrer">{["Play introduction ↗","Hold story","Open Studio"][j]}</a>)}<a href={"/finalcut/"+(10+i)+"?review=1&scene=story"} target="_blank" rel="noreferrer">R11.15 story ↗</a><a href={"/finalcut/"+(10+i)+"?review=1&scene=studio"} target="_blank" rel="noreferrer">R11.15 Studio ↗</a><details style={{width:"100%"}}><summary style={{cursor:"pointer"}}>10 refinements</summary><ol>{changes[i].map(c=><li key={c}>{c}</li>)}</ol></details></article>)}
 <a href="/finalcut">R11.15</a><a href="/polish">R11.14</a><a href="/convergence">R11.13</a><a href="/finalists">R11.12</a><a href="/pursuit">R11.11</a><a href="/authority">HF1</a>
 
<div style={{
    padding:"24px 0",
    display:"flex",
    flexWrap:"wrap",
    gap:12
}}>
<a href="/editions/compare">
  Compare editions ↗
</a>
<a href="/signature-platform/10" target="_blank">
  R12.0 baseline ↗
</a>
<a href="/community" target="_blank">
  R11.17 board ↗
</a>
</div>

<h2>Browser checks</h2>
<p>Keep this tab active for about three minutes. Each run uses temporary sample edits at 390, 960, 961, 1280 and 1440 pixels. Repeat with reduced motion enabled. Review the framing and transitions by eye.</p>
 <button onClick={()=>busy?abort.current=true:check()}>{busy?"Stop after this case":"Run 15 scenarios"}</button>
 {reports.length>0&&<a download="browser116.json" href={"data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(reports,null,2))}>Save results</a>}
 <div aria-live="polite">{reports.map(r=><p key={r.id+"-"+r.width}>{r.id} · {r.width}px · {r.reduced?"Reduced":"Standard"} — {r.issues.join(", ")||"PASS"}</p>)}</div>
 <iframe ref={frame} title="Test viewport" aria-hidden="true" tabIndex={-1}/></main>
}

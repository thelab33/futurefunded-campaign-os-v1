"use client";
import {useState,useRef} from "react";
const changes=[
["Narrower headline keeps faces visible","Targeted shading preserves natural light","A restrained camera move settles on the photograph","Two-tone rule beside the community label","Previous and next story controls on desktop","Caption aligns with the masthead gutter","Higher contrast behind the Story switch","Photo framing shortcut in Brand","Taller campaign crop in the editor","Supporter card picks up the organization color"],
["Bronze rule replaces the repeated logo","Balanced italic headline with clearer word spacing","Shorter copy explains what organizations can customize","Inset portrait with a champagne keyline","Numbered plate caption","Funding priority beneath the portrait","Next campaign control in the caption strip","Numbered Studio steps","Serif and sans-serif switch for both previews","Warm paper canvas and matching control colors"],
["Tighter centered commercial headline","Balanced supporting line","Cobalt and iris lighting around the panorama","Dimensional mark anchored to the photo edge","Taller panoramic image","Separate panoramic focal point","Direct edit action on the photograph","Distinct contraction before the canvas reveal","Next quarter-goal milestone with editing shortcut","Wider supporter card with grouped financial figures"]]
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
      f.src="/polish/"+id+"?review=1&qa="+Date.now();
     });
     const doc=f.contentDocument,w=f.contentWindow;
     const q=s=>doc.querySelector("#flagship.cv114 "+s),hero=()=>doc.querySelector("#flagship.cv114");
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
     test(hero().dataset.scene==="story","First scene");test(q("figure img")?.loading==="eager","Image priority");
     test(q('[data-community="arts"]')?.getAttribute("aria-pressed")==="true","Arts first");
     await sleep(1150);fits();test(q("figure img")?.naturalWidth>0,"Opening image");
     let transfer=false;
     for(let i=0;i<43;i++){await sleep(100);transfer ||= !!doc.querySelector("[data-transfer]")}
     test(transfer!==reduced,"Photo handoff");
     if(reduced){test(hero().dataset.scene==="story","Unexpected autoplay");await press(".primary")}
     test(hero().dataset.scene==="studio","Studio reveal");fits();
     const narrow=width<961;
     test(!!q(".phone").offsetWidth===narrow,"Mobile control visibility");
     test(!!q(".editor").offsetWidth===!narrow&&q(".donor").offsetWidth>0,"Workspace layout");
     await press(".tools>button");test(!!q("dialog .proof"),"Full campaign preview");await press("dialog button");
     await press(".donor .choices button:last-child");await press(".donor .choices + .choices button:nth-child(2)");
     test(q(".donor .solid").textContent.includes("$75/month"),"Monthly amount");
     const baseline=q(".money").textContent;
     await press(".donor .solid");test(q(".estimate")?.textContent.includes("$3,525"),"Sample remaining");test(q("dialog").open&&q("dialog").textContent.includes("$75 monthly"),"Review gift");
     await press("dialog button");test(q(".money").textContent===baseline,"Sample totals changed");
     await press(".donor .between button");test(q("dialog textarea")?.value.includes("Sample campaign"),"Share summary");await press("dialog button");
     if(narrow)await press(".phone button:first-child");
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
     await press('[data-community="arts"]');test(q(".donor h2").textContent==="Support a local artist","Draft retention");
     await press("[data-replay]");q("header .word").focus();await sleep(3100);test(hero().dataset.scene==="story","Keyboard interruption");
     await press("[data-play]");q(".primary").focus();await sleep(120);test(q("[data-play]").textContent.includes("Play stories"),"Rotation pause");
    }catch(e){record.issues.push(e.message)}
    write(prev=>[...prev,record]);
   }
  }finally{f.src="about:blank";run(false)}
 }
 return <main className="cb114"><style>{`.cb114{padding:6vw;min-height:100vh;background:#f8f8f5;color:#151e31;font:16px/1.5 system-ui}.cb114 h1{font-size:clamp(36px,5vw,80px);letter-spacing:-.06em;margin:20px 0}.cb114 article{padding:22px 0;border-top:1px solid #ccd2d9;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.cb114 h2{flex:1 1 290px;letter-spacing:-.04em}.cb114 a,.cb114 button{font:inherit;display:inline-block;background:white;color:inherit;border:1px solid #d6dbe3;border-radius:30px;text-decoration:none;padding:11px 19px;cursor:pointer;margin:3px}.cb114 article a:first-of-type,.cb114 button{background:#17233b;color:white}.cb114 iframe{position:fixed;top:0;left:-5000px;border:0}.cb114 p{max-width:75ch}`}</style>
 <small>FUTUREFUNDED　 /　 R11.14　 /　 LOCAL REVIEW</small><h1>Flagship Polish</h1>
 {designs.map((s,i)=><article key={s}><h2>{10+i}　{s}</h2>{["auto","story","studio"].map((mode,j)=><a key={mode} href={"/polish/"+(10+i)+"?review=1&scene="+mode} target="_blank" rel="noreferrer">{["Play introduction ↗","Hold story","Open Studio"][j]}</a>)}<a href={"/convergence/"+(10+i)+"?review=1&scene=story"} target="_blank" rel="noreferrer">R11.13 story ↗</a><a href={"/convergence/"+(10+i)+"?review=1&scene=studio"} target="_blank" rel="noreferrer">R11.13 Studio ↗</a><details style={{width:"100%"}}><summary style={{cursor:"pointer"}}>10 refinements</summary><ol>{changes[i].map(c=><li key={c}>{c}</li>)}</ol></details></article>)}
 <a href="/convergence">R11.13</a><a href="/finalists">R11.12</a><a href="/pursuit">R11.11</a><a href="/authority">HF1</a>
 <h2>Browser checks</h2><p>Keep this tab active for about three minutes. Each run uses temporary sample edits at 390, 960, 961, 1280 and 1440 pixels. Repeat with reduced motion enabled. Review the framing and transitions by eye.</p>
 <button onClick={()=>busy?abort.current=true:check()}>{busy?"Stop after this case":"Run 15 scenarios"}</button>
 {reports.length>0&&<a download="browser114.json" href={"data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(reports,null,2))}>Save results</a>}
 <div aria-live="polite">{reports.map(r=><p key={r.id+"-"+r.width}>{r.id} · {r.width}px · {r.reduced?"Reduced":"Standard"} — {r.issues.join(", ")||"PASS"}</p>)}</div>
 <iframe ref={frame} title="Test viewport" aria-hidden="true" tabIndex={-1}/></main>
}

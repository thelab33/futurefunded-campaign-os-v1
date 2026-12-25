"use client";

import {useState,useEffect} from "react";
import {usePathname} from "next/navigation";
import {EXAMPLES} from "./Examples";

import "./Commercial125.css";
import "./Commercial126.css";

const tabs=[
 "Giving",
 "Sponsorships",
 "Engagement",
 "Management",
 "Reporting"
];

const checks=[
 "Confirm the beneficiary and payout account",
 "Approve campaign branding and organizer access",
 "Review fees, privacy and refund terms",
 "Test checkout and receipt delivery"
];

const usd=n=>"$"+n.toLocaleString("en-US");

const fresh=()=>({
 goal:20000,
 avg:75,
 rows:[],
 leads:[],
 done:[],
 note:""
});

function save(file,text){
 const a=document.createElement("a");
 const url=URL.createObjectURL(
    new Blob([text],{
      type:file.endsWith(".csv")
        ?"text/csv;charset=utf-8"
        :"text/plain;charset=utf-8"
    })
 );

 a.href=url;
 a.download=file;
 a.click();

 setTimeout(()=>URL.revokeObjectURL(url),2000);
}

export default function Commercial126({edit,request}){

 const classic=usePathname().endsWith("11");

 const [db,D]=useState({});
 const [key,K]=useState("teams");
 const [ready,R]=useState(false);
 const [warning,W]=useState("");
 const [i,T]=useState(0);
 const [v,V]=useState(150);
 const [tier,S]=useState(750);
 const [alias,A]=useState("");
 const [status,B]=useState("");
 const [version,Z]=useState(0);

 useEffect(()=>{
   try{
     const saved=JSON.parse(
       localStorage.getItem("ff126")||"{}"
     );

     if(saved&&typeof saved==="object"){
       D(saved);
     }
   }catch{
     W("Local storage unavailable.");
   }
   R(true);
 },[]);

 useEffect(()=>{
   if(!ready)return;
   try{
     localStorage.setItem(
       "ff126",
       JSON.stringify(db)
     );
   }catch{
     W("Changes are temporary. Export before closing.");
   }
 },[db,ready]);

 const x=EXAMPLES.find(e=>e.id===key)||{
   name:"Music camp",
   title:"Help me get to music camp",
   image:{
     src:"/media/futurefunded/home/flagship/arts-violin.webp"
   }
 };

 const d=db[key]||fresh();

 const set=o=>{
   D(prev=>({
      ...prev,
      [key]:{
        ...(prev[key]||fresh()),
        ...o
      }
   }));
 };

 const sum=r=>r.reduce((a,b)=>a+b.value,0);

 const gross=sum(d.rows);

 const net=sum(
   d.rows.filter(r=>!r.refund)
 );

 const left=Math.max(0,d.goal-net);

 const percent=Math.round(
    net/d.goal*100
 );

 const note=d.note||
   x.name+" has reached "+usd(net)+
   " toward our "+usd(d.goal)+
   " goal. "+x.title;

 const report=[
   "Sample ID,USD,Refunded USD,Net USD",
   ...d.rows.map((r,j)=>[
     j+1,
     r.value,
     r.refund?r.value:0,
     r.refund?0:r.value
   ].join(","))
 ].join("\n");

 const pick=k=>{
   K(k);
   A("");
   B("");
 };

 const go=n=>{
   T(n);
   document.getElementById("r12-platform")
     ?.scrollIntoView();
 };

 return (
 <div className={
   "ff125 flow "+(classic?"bronze":"ink")
 }>

 <section id="r12-platform">

 <small className="eyebrow126">
 Organizer Studio　 /　 Interactive experience
 </small>

 <h2>
 Follow a gift <em>from start to finish.</em>
 </h2>

 <div className="r12-tabs options">
 {tabs.map((s,j)=>
   <button
     key={s}
     aria-pressed={i===j}
     onClick={()=>{T(j);B("")}}
   >
     {s}
   </button>
 )}
 </div>

 <div className="spread">

 <figure>
 <img
   src={x.image.src}
   alt={x.name}
 />
 <figcaption>
 <small>{x.name}</small>
 <h3>{x.title}</h3>
 </figcaption>
 </figure>

 <div className="desk">

 <div className="line">
 <b>{x.name}</b>
 <small>Practice mode · No payments</small>
 </div>

 <div className="money126">
 <strong>{usd(net)}</strong>
 <span> of {usd(d.goal)} goal</span>
 </div>

 <progress
   value={Math.min(net,d.goal)}
   max={d.goal}
   aria-label="Campaign progress"
 />

 <div className="progress126">
 <span>{percent}% funded</span>
 <span>{usd(left)} remaining</span>
 </div>

 <div key={i} className="panel">

 {i===0&&<>

 <h3>Try a contribution</h3>

 <div className="options">
 {[25,75,150,300].map(n=>
   <button
    key={n}
    aria-pressed={n===v}
    onClick={()=>V(n)}>
    {usd(n)}
   </button>
 )}
 </div>

 <p>
 After this gift, {usd(Math.max(0,left-v))}
 {" "}would remain.
 </p>

 <button
  className="primary125"
  disabled={!ready}
  onClick={()=>{
    set({
      rows:[
       ...d.rows,
       {
         value:v,
         refund:false,
         recorded:new Date().toISOString()
       }
      ]
    });

    B(usd(v)+" test contribution recorded.");
    T(3);
  }}>

 Record {usd(v)} test gift →

 </button>

 </>}

 {i===1&&<>

 <h3>Build your sponsor pipeline.</h3>

 <div className="options">
 {[300,750,1500].map(n=>
   <button
     key={n}
     aria-pressed={tier===n}
     onClick={()=>S(n)}>
     {usd(n)}
   </button>
 )}
 </div>

 <p>
 {tier===300
   ?"Supporting sponsor"
   :tier===750
   ?"Community partner"
   :"Season partner"}
 </p>

 <input
   aria-label="Sponsor nickname"
   placeholder="Sample business nickname"
   maxLength={40}
   value={alias}
   onChange={e=>A(e.target.value)}
 />

 <button
   className="primary125"
   disabled={!alias.trim()||!ready}
   onClick={()=>{
     set({
       leads:[
        ...d.leads,
        [alias.trim(),tier]
       ]
     });
     A("");
   }}>
   Save prospect
 </button>

 {d.leads.map(([a,n],j)=>
   <div key={j} className="line">
    <span>{a} · {usd(n)}</span>
    <button onClick={()=>
      set({
       leads:d.leads.filter((_,k)=>k!==j)
      })
    }>
    Remove
    </button>
   </div>
 )}

 <p>
 Potential sponsorships ·
 {" "}{usd(d.leads.reduce((a,b)=>a+b[1],0))}
 </p>

 <small>Prospects are excluded from funds raised.</small>

 </>}

 {i===2&&<>

 <h3>Keep supporters connected.</h3>

 <textarea
  aria-label="Campaign update"
  maxLength={1000}
  value={note}
  onChange={e=>set({note:e.target.value})}
 />

 <div className="options">

 <button onClick={()=>set({note:""})}>
 Refresh totals
 </button>

 <button
  className="primary125"
  onClick={()=>save(key+"-update.txt",note)}>
 Download update ↓
 </button>

 </div>

 <small>
 Draft only. No supporter messages are sent.
 </small>

 </>}

 {i===3&&<>

 <h3>Contribution activity</h3>

 {!d.rows.length&&<>

 <p>
 Your practice ledger is ready.
 Record a test contribution to see it here.
 </p>

 <button
   className="primary125"
   onClick={()=>T(0)}>
   Try a gift →
 </button>

 </>}

 <div className="ledger126">

 {d.rows.map((r,j)=>
  <div className="line" key={j}>

   <span>
   #{String(j+1).padStart(3,"0")}
   {" "}· {usd(r.value)}
   </span>

   {r.refund?
     <b>Refunded</b>
     :
     <button onClick={()=>{
       set({
         rows:d.rows.map((a,k)=>
           k===j?{...a,refund:true}:a
         )
       });
       B("Simulated refund applied.");
     }}>
     Simulate refund
     </button>
   }

  </div>
 )}

 </div>

 {d.rows.length>0&&
   <button onClick={()=>T(4)}>
    View reporting →
   </button>
 }

 </>}

 {i===4&&<>

 <h3>Reconcile contributions.</h3>

 {[
 "Gross gifts",
 "Refunds",
 "Net before fees"
 ].map((s,j)=>

   <div className="line" key={s}>
    {s}
    <b>{usd([gross,gross-net,net][j])}</b>
   </div>

 )}

 <p>{d.rows.length} recorded test transactions</p>

 <button
  className="primary125"
  onClick={()=>save(key+"-sample.csv",report)}>
 Export CSV ↓
 </button>

 </>}

 </div>

 <div className="status126" role="status">
 {status}
 </div>

 </div>
 </div>

 {warning&&<p role="alert">{warning}</p>}

 </section>

 <section id="r12-solutions">

 <div className="plan">

 <div>

 <small className="eyebrow126">
 Fundraising planner
 </small>

 <h2>
 What will it take <em>to reach your goal?</em>
 </h2>

 <div className="options">

 <button
  id="r12-organizations"
  aria-pressed={key!=="solo"}
  onClick={()=>pick("teams")}>
 Organizations
 </button>

 <button
  id="r12-individuals"
  aria-pressed={key==="solo"}
  onClick={()=>pick("solo")}>
 Individuals
 </button>

 </div>

 {key!=="solo"&&

 <select
   aria-label="Campaign"
   value={key}
   onChange={e=>pick(e.target.value)}>

 {EXAMPLES.map(e=>
   <option key={e.id} value={e.id}>
    {e.name}
   </option>
 )}

 </select>
 }

 <p>
 Choose a campaign, set a goal and estimate how many
 contributions you need to reach it.
 </p>

 </div>

 <div
  className="planner126"
  key={key+"-"+version}>

 <b>{x.name} · Funding plan</b>

 {["goal","avg"].map((k,j)=>

 <label key={k}>

 {j?"Average gift":"Fundraising goal"} in USD

 <input
   type="number"
   min="1"
   max="10000000"
   step="1"
   defaultValue={d[k]}
   onChange={e=>{
     if(
       e.target.validity.valid&&
       +e.target.value>0
     ){
       set({[k]:+e.target.value});
     }
   }}
   onBlur={e=>e.target.value=d[k]}
 />

 </label>
 )}

 <div className="estimate126">

 <strong>
 {Math.ceil(left/d.avg).toLocaleString("en-US")}
 </strong>

 <span>
 more gifts averaging {usd(d.avg)}
 </span>

 </div>

 <p>
 {usd(net)} recorded · {usd(left)} remaining
 </p>

 <button
   className="primary125"
   onClick={()=>go(0)}>
   Test this fundraising plan ↑
 </button>

 </div>
 </div>
 </section>

 <section id="r12-infrastructure">

 <div className="plan">

 <div>

 <small className="eyebrow126">
 Launch readiness
 </small>

 <h2>
 Before you <em>go live.</em>
 </h2>

 <p>
 Review the decisions your organization needs
 to make before accepting contributions.
 </p>

 <b>
 {d.done.length} of 4 reviewed for {x.name}
 </b>

 <progress
   value={d.done.length}
   max={4}
   aria-label="Manual checklist completion"
 />

 <small>
 Manual checklist only. Account approval is separate.
 </small>

 </div>

 <div>

 {checks.map((s,j)=>

 <label key={j}>

 <input
   type="checkbox"
   checked={d.done.includes(j)}
   onChange={e=>set({
     done:e.target.checked
       ?[...d.done,j]
       :d.done.filter(k=>k!==j)
   })}
 />

 {s}

 </label>
 )}

 <details>

 <summary>Pricing, fees and policies</summary>

 <p>
 Confirm processing costs, payout timing,
 privacy requirements and refund policies
 with support before launch.
 </p>

 </details>

 <div className="options">

 <button
   className="primary125"
   onClick={()=>save(
    key+"-fundraising-plan.json",
    JSON.stringify({
      campaign:x.name,
      simulation:true,
      ...d,
      reviewed:d.done.map(j=>checks[j]),
      gross,
      refunds:gross-net,
      net,
      remaining:left
    },null,2)
   )}>
 Download campaign plan ↓
 </button>

 <button onClick={()=>{
   if(confirm("Clear this practice campaign?")){
     set(fresh());
     Z(version+1);
     B("");
   }
 }}>
 Reset example
 </button>

 </div>

 </div>
 </div>
 </section>

 <footer>

 <div className="line closing125">

 <h2>
 Bring your campaign <em>to life.</em>
 </h2>

 <div className="options">

 <button onClick={()=>edit("identity")}>
 Open Campaign Studio ↑
 </button>

 <button onClick={()=>
   request("Request a walkthrough")
 }>
 Request a walkthrough ↗
 </button>

 </div>
 </div>

 <div className="facts">

 <div>
 <b className="word125">FutureFunded</b>
 <p>
 Branded fundraising technology for
 organizations and individuals.
 </p>
 </div>

 <div>
 <b>Platform</b>
 {tabs.map((s,n)=>
   <button key={s} onClick={()=>go(n)}>
   {s}
   </button>
 )}
 </div>

 <div>
 <b>Solutions</b>
 <a href="#r12-solutions"
   onClick={()=>pick("teams")}>
 Organizations
 </a>
 <a href="#r12-solutions"
   onClick={()=>pick("solo")}>
 Individuals
 </a>
 <a href="#community-experience">
 Campaign examples
 </a>
 </div>

 <div>
 <b>Resources</b>
 <a href="#r12-infrastructure">
 Pricing and setup
 </a>
 <a href="mailto:support@getfuturefunded.com">
 Contact support
 </a>
 <a href="#flagship">
 Back to top ↑
 </a>
 </div>

 </div>

 <small>
 © 2026 FutureFunded · Local practice environment
 </small>

 </footer>

 </div>
 );
}

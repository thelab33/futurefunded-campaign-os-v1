"use client";

import {useState} from "react";
import {usePathname} from "next/navigation";
import {QRCodeSVG} from "qrcode.react";
import {EXAMPLES} from "./Examples";
import "./Commercial125.css";

const tabs=[
 "Giving",
 "Sponsorships",
 "Engagement",
 "Management",
 "Reporting"
];

const notes=[
 "Choose an amount and see how a contribution can support the season.",
 "Give local businesses a clear way to support your community.",
 "Prepare an update and explore campaign sharing.",
 "Find a contribution and review its status.",
 "Understand received gifts, refunds and retained contributions."
];

const rows=[
 ["ATX-101",150,0],
 ["ATX-102",75,75],
 ["ATX-103",300,0]
];

const trust=[
 [
 "Payment infrastructure",
 "Checkout, receipts and refunds.",
 "Confirm processing availability, payout destination and refund terms before collecting gifts."
 ],
 [
 "Organization control",
 "Access and publishing permissions.",
 "Review organizer access and campaign publishing responsibilities before launch."
 ],
 [
 "Financial reporting",
 "Contributions and reconciliation.",
 "Compare received gifts with refunds. The sample excludes fees and payouts."
 ],
 [
 "Connected operations",
 "Updates and sponsor inquiries.",
 "Assign responsibility for supporter communication and sponsorship inquiries."
 ],
 [
 "Setup, pricing and fees",
 "",
 "Request a walkthrough to confirm platform fees, processing costs and launch requirements."
 ],
 [
 "Privacy and refund policy",
 "",
 "Confirm applicable policies with support before publishing. This preview accepts no payments."
 ]
];

export default function Commercial125({edit,request}){

 const classic=usePathname().endsWith("11");

 const [i,set]=useState(0);
 const [gift,g]=useState(150);
 const [monthly,m]=useState(false);
 const [tier,t]=useState(750);
 const [msg,u]=useState(
   "Our next practice is Saturday. Thank you for helping cover gym time."
 );
 const [filter,f]=useState(false);
 const [person,p]=useState(false);
 const [title,w]=useState("Help me get to music camp");
 const [link,l]=useState("");

 const go=n=>{
   set(n);
   document.getElementById("r12-platform")
     ?.scrollIntoView();
 };

 const total=k=>rows.reduce((a,r)=>a+r[k],0);

 return (
 <div className={"ff125 "+(classic?"bronze":"ink")}>

 <section id="r12-platform">

 <h2>
 Everything behind <em>your fundraiser.</em>
 </h2>

 <div className="work">

 <div className="r12-tabs">
 {tabs.map((x,n)=>
   <button
     key={x}
     aria-pressed={i===n}
     onClick={()=>set(n)}
   >
     {x}<span>↗</span>
   </button>
 )}
 <p>{notes[i]}</p>
 </div>

 <div className="desk">

 <div className="line">
 <b>Connect ATX Elite</b>
 <small>Interactive sample · No payment</small>
 </div>

 <h3>
 {[
 "Review a gift",
 "Season partners",
 "Team update",
 "Gift activity",
 "Season summary"
 ][i]}
 </h3>

 {i===0&&<>
 <div className="options">
 {[25,75,150].map(v=>
   <button
    key={v}
    aria-pressed={gift===v}
    onClick={()=>g(v)}
   >
    ${v}
   </button>
 )}
 </div>

 <div className="options">
 <button
   aria-pressed={!monthly}
   onClick={()=>m(false)}>
   One time
 </button>
 <button
   aria-pressed={monthly}
   onClick={()=>m(true)}>
   Monthly
 </button>
 </div>

 <p>
 {gift===150
   ?"Gym time for team practices"
   :gift===75
   ?"Game-day meals"
   :"Hydration and snacks"}
 </p>

 <div className="line" aria-live="polite">
 Sample receipt
 <b>${gift} {monthly?"monthly":"once"}</b>
 </div>
 </>}

 {i===1&&<>
 <div className="options">
 {[300,750,1500].map(v=>
   <button key={v}
    aria-pressed={tier===v}
    onClick={()=>t(v)}>
    ${v.toLocaleString("en-US")}
   </button>
 )}
 </div>
 <p>
 {tier===300
   ?"Supporting sponsor · Name recognition"
   :tier===750
   ?"Community partner · Logo placement"
   :"Season partner · Featured placement"}
 </p>
 <button onClick={()=>
   request("Sponsor inquiry $"+tier)}>
   Explore this sponsorship ↗
 </button>
 </>}

 {i===2&&<>
 <textarea
   aria-label="Draft team update"
   value={msg}
   maxLength={240}
   onChange={e=>u(e.target.value)}
 />
 <p>{msg}</p>
 <button onClick={()=>
   l(location.href.split("#")[0]+"#r12-platform")}>
   Preview sharing QR
 </button>
 {link&&<div className="qr125">
   <QRCodeSVG value={link} size={112}/>
   <p>Local demonstration link only.</p>
 </div>}
 </>}

 {i===3&&<>
 <button
   aria-pressed={filter}
   onClick={()=>f(!filter)}>
   {filter?"Show all gifts":"Refunds only"}
 </button>
 {rows.filter(r=>!filter||r[2])
 .map(([id,v,r])=>
   <div className="line" key={id}>
    {id}
    <b>{r?"Refunded":"Received"} · ${v}</b>
   </div>
 )}
 </>}

 {i===4&&<>
 {["Gross gifts","Refunds","Retained before fees"]
 .map((x,n)=>
   <div className="line" key={x}>
    {x}
    <b>${[total(1),total(2),total(1)-total(2)][n]}</b>
   </div>
 )}
 <p>Illustrative ledger · Three sample transactions.</p>
 </>}

 </div>
 </div>
 </section>

 <section id="r12-solutions">

 <h2>
 Your organization. <em>Your fundraising experience.</em>
 </h2>

 <div className="work">

 <div>
 <div className="options">
 {["Organizations","Individuals"].map((x,n)=>
   <button
    id={"r12-"+x.toLowerCase()}
    key={x}
    aria-pressed={person===!!n}
    onClick={()=>p(!!n)}>
    {x}
   </button>
 )}
 </div>

 {person?<>

 <h3>A personal page for your purpose.</h3>
 <p>Individual fundraising · Concept</p>
 <label>
 Try a fundraiser title
 <input
   aria-label="Fundraiser title"
   value={title}
   maxLength={55}
   onChange={e=>w(e.target.value)}
 />
 </label>

 </>:<>

 <h3>Launch in your own identity.</h3>

 <ul>
 <li>Customize your campaign website.</li>
 <li>Present giving and sponsorship options.</li>
 <li>Review contributions and activity.</li>
 </ul>

 </>}

 <button className="primary125"
   onClick={()=>request("Request a walkthrough")}>
   Request a walkthrough ↗
 </button>

 </div>

 <div className="portfolio">

 {person?
 <div>
 <img
  src="/media/futurefunded/home/flagship/arts-violin.webp"
  alt="Violin student"
 />
 <b>{title||"Your fundraiser"}</b>
 </div>
 :
 ["teams","nonprofit","arts"].map(id=>{
   const x=EXAMPLES.find(e=>e.id===id);
   if(!x)return null;

   return (
    <button
     key={id}
     onClick={()=>
       document.querySelector(
        ".pan [data-sector="+id+"]"
       )?.click()
     }>
     <img
      alt=""
      src={id==="teams"
       ?"/media/connect-atx-elite/archive-team-portrait.jpg"
       :x.image.src}
     />
     <b>{x.name}</b>
     <span>{x.title}</span>
     <small>View campaign ↗</small>
    </button>
   );
 })}

 </div>

 </div>
 </section>

 <section id="r12-infrastructure">

 <h2>
 Know what happens <em>behind every gift.</em>
 </h2>

 <div className="facts">
 {trust.map(([x,y,z])=>
   <details key={x}>
    <summary>
     {x}
     <span>{y}</span>
    </summary>
    <p>{z}</p>
   </details>
 )}
 </div>

 <button onClick={()=>go(4)}>
 Explore sample reporting ↑
 </button>

 </section>

 <footer>

 <div className="line closing125">
 <h2>See what your organization can create.</h2>
 <div className="options">
 <button onClick={()=>edit("identity")}>
 Try Campaign Studio ↑
 </button>
 <button onClick={()=>request("Request a walkthrough")}>
 Request a walkthrough ↗
 </button>
 </div>
 </div>

 <div className="facts">

 <div>
 <b className="word125">FutureFunded</b>
 <p>White-label fundraising for organizations and individuals.</p>
 </div>

 <div>
 <b>Platform</b>
 {tabs.map((x,n)=>
   <button key={x} onClick={()=>go(n)}>
   {x}
   </button>
 )}
 </div>

 <div>
 <b>Solutions</b>
 <a href="#r12-solutions" onClick={()=>p(false)}>
 Organizations
 </a>
 <a href="#r12-solutions" onClick={()=>p(true)}>
 Individuals
 </a>
 <a href="#community-experience">Campaign examples</a>
 </div>

 <div>
 <b>Support</b>
 <a href="mailto:support@getfuturefunded.com">
 Contact support
 </a>
 <a href="#r12-infrastructure">Pricing & policies</a>
 <a href="#flagship">Back to top ↑</a>
 </div>

 </div>

 </footer>
 </div>
 );
}

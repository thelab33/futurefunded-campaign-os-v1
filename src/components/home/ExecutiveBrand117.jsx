"use client";
import {useState} from "react";
import Image from "next/image";
import {ArrowRight, ArrowUpRight, Check} from "./CanvasIcons";
import s from "./BrandOwnership.module.css";
import {EXAMPLES} from "./Examples";
const paths=[
 ["Organizations","Launch a campaign with your organization’s identity.","Customize your campaign page","Present giving and sponsorship options","Review campaign activity and contributions","Early access"],
 ["Individual fundraisers","Plan a campaign for your fundraising goal.","Shape your story and funding priorities","Preview a supporter-facing campaign","Discuss eligibility and setup before launch","Individual fundraising inquiry"]
];
const cards=["teams","nonprofit","arts"].map(id=>{const x=EXAMPLES.find(e=>e.id===id);return [x.name,x.title,x.image.src,x.color,x.mark,id,x.priority];});
const icons=["M3 9 12 3l9 6M4 10h16M6 10v10m4-10v10m4-10v10m4-10v10M3 21h18","m3 7 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 17l9 5 9-5","M9 3h6v5H9zM12 8v5M5 17v-4h14v4M2 17h6v5H2zM16 17h6v5h-6z"];
export function BrandOwnership({request,explore,onSelectExample}){
 const [active,setActive]=useState(0); const [brand,setBrand]=useState("teams"); const item=paths[active]; const x=EXAMPLES.find(e=>e.id===brand);
 return <section id="workflow" tabIndex={-1} className={s.section} data-commercial="06r1" aria-labelledby="commercial-title">
 <div className={s.heading} data-r043-brand-heading=""><h2 id="commercial-title">Your brand. Our infrastructure.</h2><p>Give supporters a consistent experience with your organization’s story, photography and identity.</p></div>
 <div className={s.body} data-r043-brand-body=""><div className={s.copy} data-r043-brand-copy=""><div className={s.switcher} role="group" aria-label="Customer pathways">{paths.map((p,i)=><button type="button" key={p[0]} aria-pressed={active===i} onClick={()=>setActive(i)}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={icons[i]}/></svg><span>{p[0]}</span></button>)}</div>
 <div aria-live="polite"><h3 className={s.benefitTitle}>{item[1]}</h3><ul>{item.slice(2,5).map(v=><li key={v}><span className={s.check}><Check size={19}/></span><span>{v}</span></li>)}</ul></div>
 <div className={s.actions}><button type="button" onClick={()=>request(item[5])}>{active===0?"Request a walkthrough":"Discuss your fundraiser"} <ArrowRight size={22}/></button></div></div>
 <figure className="ff117-identity" aria-label="Interactive sample brand transformation"><div className="ff117-identity-tools"><small>Sample identity</small><div role="group" aria-label="Choose brand">{EXAMPLES.map(e=><button key={e.id} type="button" aria-label={e.name} aria-pressed={brand===e.id} onClick={()=>setBrand(e.id)} style={{background:e.color}}/>)}</div><strong>{x.name}</strong></div><article className="ff117-specimen" style={{"--sample-brand":x.color}}><header><span>{x.mark}</span>{x.name}</header><h3>{x.title}</h3><p>{x.priority}</p><button type="button" onClick={()=>onSelectExample?.(x.id)}>Explore sample campaign ↗</button></article><figcaption>Illustrative identity · No live fundraising</figcaption></figure></div>
 <div id="organizer-demo" tabIndex={-1} className={s.footer}><button type="button" onClick={explore}>Explore organizer tools <ArrowUpRight size={16}/></button></div></section>;
}

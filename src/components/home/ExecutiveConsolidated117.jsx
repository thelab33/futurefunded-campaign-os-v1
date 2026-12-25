"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, X, List, BookOpen, Target } from "./CanvasIcons";
import { BrandOwnership } from "./ExecutiveBrand117";
import { containHomeDialogFocus } from "./HomeInquiry";
import { Tour } from "./ExecutiveTour117";
import s from "./HomeConsolidated.module.css";
import i from "./InfrastructureSignature.module.css";

const capabilities=[
 ["supporters","Supporters","Review subscriber preferences and sponsor inquiries.",List],
 ["updates","Updates","Keep your community informed as the campaign progresses.",BookOpen],
 ["reporting","Reporting","Review gifts, refunds and retained principal.",Target],
];
const questions=[
 ["How do payments, fees and launch work?","This homepage is a sample and accepts no payments. Before a real campaign launches, confirm platform and processing fees, payment availability, the recipient and any required approvals. A walkthrough request does not activate fundraising."],
 ["Who can edit or publish a campaign?","Authorized organizers manage campaign content and access through Organizer Studio. Private draft review and publication are separate from this homepage sample; editing here does not create an account or publish anything."],
 ["How is supporter information handled?","Public examples use sample records, not your private supporter directory. Email updates are opt-in and subscribers can unsubscribe. Review the privacy information and confirm your organization’s requirements during setup."],
 ["What financial information can I review?","The expanded sample tools show gross gifts, refunds and retained principal, with a sample CSV export. These are illustrative records, not a live balance. Fees and payout timing are separate; confirm reporting scope for your organization before launch."],
 ["What should we confirm before getting started?","Bring your organization’s identity, funding purpose and timing to a walkthrough. Confirm who can receive funds, who will manage the campaign and what approvals are needed. Civic and public-agency campaigns require their own authorization review."],
];

function OrganizerExplorer({ draft, example, selected, select, edit, close }) {
  const ref=useRef(null);
  useEffect(()=>{
    const dialog=ref.current,trigger=document.activeElement,overflow=document.body.style.overflow;
    dialog.showModal();document.body.style.overflow="hidden";
    dialog.querySelector('[data-explorer-close]')?.focus({preventScroll:true});
    return()=>{if(dialog.open)dialog.close();document.body.style.overflow=overflow;if(trigger instanceof HTMLElement&&trigger.isConnected)trigger.focus({preventScroll:true});};
  },[]);
  function leave(action){close();requestAnimationFrame(action);}
  return <dialog ref={ref} className={s.explorer} data-organizer-explorer="01" aria-labelledby="organizer-explorer-title" aria-modal="true" onCancel={event=>{event.preventDefault();close();}} onKeyDown={event=>{if(event.target.closest("dialog")===event.currentTarget)containHomeDialogFocus(event);}}>
    <header className={s.explorerHeader}><div><p className={s.eyebrow}>Optional product exploration</p><h2 id="organizer-explorer-title">Explore organizer tools</h2><p>Interactive sample · Nothing is saved, sent or published.</p></div><button type="button" data-explorer-close onClick={close} aria-label="Close organizer tools"><X size={20}/></button></header>
    <div className={s.explorerContent}><Tour key={example.id} draft={draft} example={example} selected={selected} select={select} idPrefix="explorer-" showTrust={false} edit={value=>leave(()=>edit(value))} onSupporterView={()=>leave(()=>{const target=document.getElementById("gift-example");target?.focus({preventScroll:true});target?.scrollIntoView({block:"start"});})}/></div>
  </dialog>;
}

export function HomeConsolidated({ example, draft, selected, select, edit, faqKeys, request, community, onSupporterView, onSelectExample }) {
  const [exploring,setExploring]=useState(false);
  useEffect(()=>{const reveal=()=>{if(location.hash==="#questions"){const panel=document.getElementById("questions");if(panel instanceof HTMLDetailsElement)panel.open=true;}};reveal();window.addEventListener("hashchange",reveal);return()=>window.removeEventListener("hashchange",reveal);},[]);
  return <>
    {community}<section data-r044-product-tour="" id="product-tour" tabIndex={-1} aria-labelledby="product-tour-title"><div data-r059-tour-sticky=""><h2 id="product-tour-title">One platform. Every stage.</h2><Tour key={example.id} draft={draft} example={example} selected={selected} select={select} edit={edit} idPrefix="inline-" compact showTrust={false} onSupporterView={onSupporterView}/></div></section><BrandOwnership request={request} onSelectExample={onSelectExample} explore={()=>setExploring(true)}/>
    <section id="trust" tabIndex={-1} className={`${s.infrastructure} ${i.section}`} data-home-infrastructure="03" aria-labelledby="infrastructure-title">
      <div data-r044-infra-heading="" className={i.heading}><img className={i.art} src="/brand/futurefunded/infrastructure-ribbons-01.png" alt="" width="1760" height="896" loading="lazy" decoding="async"/>
      
      <h2 id="infrastructure-title">Know what happens behind every gift.</h2>
      <p className={s.infrastructureIntro}>Review payment setup, organizer permissions and contribution reporting before launch.</p></div>
      <div data-r04-infrastructure-grid="" className={s.infrastructureGrid}>
        {[
          ["Payment infrastructure","Stripe checkout, receipts and refunds when payments are enabled.","M3 5h18v14H3z M3 10h18 M7 15h4"],
          ["Organization control","Authorized access and campaign publishing controls.","M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z M9 12l2 2 4-4"],
          ["Financial reporting","Review contribution records, refunds and retained principal.","M4 3v17h17 M8 16v-4 M13 16V8 M18 16V5"],
          ["Connected operations","Manage campaign updates and sponsor inquiries.","M12 3 3 8l9 5 9-5z M3 12l9 5 9-5 M3 16l9 5 9-5"]
        ].map(([title,copy,copyPath],index)=><article key={title}><div className={i.cardTop}><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={copyPath}/></svg></div><h3>{title}</h3><p>{copy}</p></article>)}
      </div>
      <div data-r044-infra-utility="" className={s.infrastructureUtility}>
        <details id="questions" className={s.infrastructureDisclosure}>
          <summary>Setup, payments &amp; fees <span aria-hidden="true">+</span></summary>
      <div className={s.questionList} onKeyDown={faqKeys}>{questions.map(([question,answer],i)=><details key={question} id={`home-question-${i+1}`}><summary>{question}<span aria-hidden="true">+</span></summary><div><p>{answer}</p>{i===2&&<Link href="/privacy">Read privacy information<ArrowRight size={15}/></Link>}</div></details>)}</div>
        </details>
        <div className={s.infrastructureLinks}><Link href="/privacy">Privacy &amp; data <ArrowUpRight size={15}/></Link><Link href="/refund-policy">Refund policy <ArrowUpRight size={15}/></Link></div>
      </div>
      <p className={s.infrastructureNote}>Payment availability, platform and processing fees, and launch requirements must be confirmed during setup.</p>
    </section>
    {exploring&&<OrganizerExplorer draft={draft} example={example} selected={selected} select={select} edit={edit} close={()=>setExploring(false)}/>}
  </>;
}

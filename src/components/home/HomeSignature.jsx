"use client";
import "./ImperialMastheadR3A3.css";
import FlagshipFinish19 from "./FlagshipFinish19";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import photos18 from "./photos18.json";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, List, X, Target, Palette, BookOpen } from "./CanvasIcons";
import { containHomeDialogFocus, HomeDialog, HomeInquiry } from "./HomeInquiry";
import { COLORS, STEPS } from "./HomeSignatureData";
import { EXAMPLES, profiles } from "./Examples";
import studio from "./SignatureStudio.module.css";
import { HomeConsolidated } from "./HomeConsolidated";
import { Sectors } from "./PlatformTour";
import t from "./PlatformTour.module.css";
import s from "./HomeSignature.module.css";
import footer from "./FooterSignature.module.css";
import commercial from "./SignatureCommercial.module.css";
import { PlatformWordmark } from "../shared/PlatformWordmark";
import "@fontsource-variable/manrope";
import "@fontsource-variable/inter";
import { HomeSupportRow } from "./HomeSupportRow";
import { HomeMotionDirector } from "./HomeMotionDirector";
import { sponsorExamples } from "./home-support-model.mjs";
import uplift from "./UpliftEvolution.module.css";
import editorial from "./HeroEditorial.module.css";
import executive from "./ExecutiveCompact.module.css";
import desktop from "./DesktopFlagship.module.css";
import flagship from "./FlagshipEleven.module.css";

const subscribeHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;

function UpliftFold(){
 return <svg aria-hidden="true" focusable="false" data-r12-fold="" data-sculpture17="" viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice"><defs>
 <linearGradient id="ff3-satin" x1="0" y1="0" x2="1" y2=".8"><stop stopColor="#19264f"/><stop offset=".22" stopColor="#526bc5"/><stop offset=".42" stopColor="#dce2ee"/><stop offset=".53" stopColor="#293d85"/><stop offset=".76" stopColor="#242c49"/><stop offset="1" stopColor="#665a94"/></linearGradient>
 <linearGradient id="ff3-return" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#191e32"/><stop offset=".5" stopColor="#293d85"/><stop offset="1" stopColor="#b0a38e"/></linearGradient>
 </defs><path d="M-90 290 C120 470 230 470 360 220 S630 -70 790 135 S1030 330 1290 45 L1290 155 C1040 430 870 330 710 220 S510 100 430 300 S150 610 -90 410Z" fill="url(#ff3-return)" transform="translate(0 20)"/>
 <path d="M-90 290 C120 470 230 470 360 220 S630 -70 790 135 S1030 330 1290 45 L1290 155 C1040 430 870 330 710 220 S510 100 430 300 S150 610 -90 410Z" fill="url(#ff3-satin)"/>
 <path d="M-90 290 C120 470 230 470 360 220 S630 -70 790 135 S1030 330 1290 45" fill="none" stroke="#faf9f6" strokeOpacity=".75" strokeWidth="3"/>
 <path d="M-90 410 C150 610 350 500 430 300 S550 110 710 220 S1040 430 1290 155" fill="none" stroke="#191e32" strokeOpacity=".35" strokeWidth="2"/></svg>;
}

function SiteFinder({edit,request}){
  const [term,setTerm]=useState("");
  const ref=useRef(null);
  const choices=[
    ["Campaign Studio","identity branding color logo",()=>edit("identity")],
    ["Campaign story","funding priority photos",()=>edit("story")],
    ["Giving and sponsorships","donate gifts partners",()=>edit("support")],
    ["Community examples","schools PTAs nonprofits churches faith teams clubs civic government arts culture","flagship"],
    ["Platform tour","create engage manage organizer reporting finances","product-tour"],
    ["For organizations","white label walkthrough","workflow"],
    ["Individual fundraising","start contact",()=>request("Individual fundraising inquiry")],
    ["Infrastructure","payments fees privacy trust setup refunds","trust"]
  ];
  const results=choices.filter(([name,tags])=>term.toLowerCase().trim().split(/\s+/).every(word=>(name+" "+tags).toLowerCase().includes(word)));
  function go(target){
    ref.current.ffReturn=null;ref.current.close();
    if(typeof target==="function") return target();
    const el=document.getElementById(target);
    el?.focus({preventScroll:true});
    el?.scrollIntoView({block:"start"});
  }
  return <dialog ref={ref} id="r12-search" onKeyDownCapture={e=>{if(e.key==="Escape"&&!e.nativeEvent.isComposing){e.preventDefault();e.stopPropagation();e.currentTarget.close();e.currentTarget.ffReturn?.()}}} data-r12-search="" aria-label="Search FutureFunded" onClose={()=>setTerm("")}>
    <form onSubmit={e=>{e.preventDefault();if(results.length)go(results[0][2])}}>
      <label>Search FutureFunded<input type="search" value={term} onChange={e=>setTerm(e.target.value)} placeholder="Try sponsors or fees"/></label>
      <button type="button" onClick={()=>{ref.current.close();ref.current.ffReturn?.()}}>Close</button>
    </form>
    <small role="status">{results.length ? results.length+" results" : "No results. Try a different term."}</small>
    {results.map(([name,,target])=><button type="button" key={name} onClick={()=>go(target)}>{name}<span aria-hidden="true">↗</span></button>)}
  </dialog>;
}

function Arrow() { return <ArrowRight size={18} />; }
function StudioJumpLink({ target, children }) {
  function jump(event) {
    const destination = document.getElementById(target);
    if (!destination) return;
    event.preventDefault();
    destination.focus({ preventScroll: true });
    destination.scrollIntoView({ block: "start" });
  }

  return <a className={s.studioJumpLink} href={`#${target}`} onClick={jump}>{children}</a>;
}
function RoyalPlatformMark() {
  return <><span className={s.upliftMark} data-ff-platform-monogram="uplift-h03"><Image className={s.upliftArtwork} src="/brand/futurefunded/signature-copper-h04.png" alt="" width={54} height={36} sizes="(max-width: 420px) 38px, 54px" loading="eager"/><svg className={s.upliftMono} viewBox="0 0 64 48" width="48" height="36" aria-hidden="true" focusable="false"><path fill="currentColor" d="M31 1 9 11Q2 14 2 22v25h13V34l12-4q2-1 2-4v-4l-14 4v-5q0-3 3-4l10-5q3-3 3-11Z"/><path fill="currentColor" transform="translate(64 0) scale(-1 1)" d="M31 1 9 11Q2 14 2 22v25h13V34l12-4q2-1 2-4v-4l-14 4v-5q0-3 3-4l10-5q3-3 3-11Z"/></svg></span><span className={s.h04BrandCopy}><span>FutureFunded</span><small className={s.h04Descriptor}>Fundraising technology</small></span></>;
}
function Brand({ light = false, royal = false }) {
  return <a className={`${s.brand} ${light ? s.brandLight : ""}`} href="#top" aria-label={royal?undefined:"FutureFunded home"}>{royal ? <RoyalPlatformMark/> : <PlatformWordmark/>}</a>;
}
function TenantMark({ example, logo }) {
  if (logo) return <Image src={logo} alt="Uploaded logo preview" width={30} height={30} className={s.tenantLogo} unoptimized/>;
  return example.logo ? <Image src={example.logo.src} alt="" width={30} height={30} className={s.tenantLogo}/> : <span className={s.tenantMark} aria-hidden="true">{example.mark}</span>;
}
function faqKeys(event){
  const items=Array.from(event.currentTarget.querySelectorAll("summary"));
  const i=items.indexOf(event.target);
  if(i<0)return;
  if(event.key==="Escape"){items[i].parentElement.open=false;return}
  const next={Home:0,End:items.length-1,ArrowDown:(i+1)%items.length,ArrowUp:(i+items.length-1)%items.length}[event.key];
  if(typeof next==="number"){event.preventDefault();items[next].focus()}
}
export function CampaignCard({ example, draft, logo, review, children }) {
  return <article className={s.campaign} style={{ "--tenant": draft.color }} data-product-preview="studio" aria-label="Campaign example preview">
    <header className={s.tenant}><TenantMark example={example} logo={logo}/><strong data-preview-name>{draft.name.trim() || "Your organization"}</strong></header>
    <div className={t.banner}><Image src={example.image.src} alt={example.image.alt} width={640} height={300} style={{objectPosition:example.image.objectPosition||"50% 44%"}} sizes="(max-width: 760px) 90vw, 550px"/><span>{example.label}</span><strong>Campaign draft</strong>
    <svg viewBox="0 0 180 88" aria-hidden="true">{Array.from({length:10},(_,i)=><path key={i} d={"M"+(i*9)+" 95 Q65 40 118 "+(38-i*6)+" T190 "+(50-i*7)} fill="none" stroke="currentColor" strokeWidth="1.5"/>)}</svg></div>
    <div className={s.campaignCopy}><h3 data-preview-title>{draft.title.trim() || "Your campaign title"}</h3><p className={s.previewStory} data-preview-story>{draft.story.trim() || "Tell people what their support makes possible."}</p><div className={s.priority}><Target size={18}/><div><span>Funding priority</span><strong data-preview-priority>{draft.priority.trim() || "Your funding priority"}</strong></div></div>{review ? <button type="button" className={s.previewAction} onClick={review}>Review campaign<Arrow/></button> : example.id === "teams" && <Link className={s.previewAction} href="/c/connect-atx-elite">Open public campaign<Arrow/></Link>}{children}</div>
  </article>;
}
export function StudioGiving({ example, selected, select }) {
  return <div className={studio.giving} data-studio-giving="">
    <div><strong>Choose a contribution</strong><small>Sample only · No payment</small></div>
    <div className={studio.amounts} role="group" aria-label="Studio sample contribution">{[25,75,150].map((amount,index)=><button type="button" key={amount} aria-pressed={selected===index} onClick={()=>select(index)}>${amount}{selected===index&&<Check size={14}/>}</button>)}</div>
    <p aria-live="polite" data-studio-impact=""><span aria-hidden="true">↳</span> <strong>${[25,75,150][selected]}</strong> could help cover {profiles[example.id][1][selected].toLowerCase()}.</p>
  </div>;
}
export function CompactStudioPreview({ example, draft, logo, selected, select }) {
  return <article className={studio.compactCard} data-compact-preview="" aria-label="Campaign example preview" style={{"--tenant":draft.color}}>
    <div className={studio.compactPhoto} data-r043-photo=""><Image src={example.image.src} alt={example.image.alt} width={640} height={440} sizes="(max-width: 760px) 90vw, 32vw" loading="eager" style={{objectPosition:example.image.objectPosition||"50% 44%"}}/></div>
    <div className={studio.compactCopy}><div data-r04-tenant="" className={studio.compactTenant}><TenantMark example={example} logo={logo}/><strong data-preview-name>{draft.name.trim()||"Your organization"}</strong></div><h3 data-preview-title>{draft.title.trim()||"Your campaign title"}</h3><p data-preview-story>{draft.story.trim()||"Tell supporters what their help makes possible."}</p><div data-r043-gifts="" role="group" aria-label="Preview contribution">{[25,75,150].map((v,i)=><button type="button" key={v} aria-pressed={selected===i} onClick={()=>select(i)}>${v}</button>)}</div><div className={executive.impact} data-gift-summary="" aria-live="polite"><strong>${[25,75,150][selected]}</strong> could help cover {profiles[example.id][1][selected].toLowerCase()}.</div><div data-r047-preview-note="">Sample giving · No payment collected</div><div data-r04-meta="" className={studio.compactMeta}><span>{example.label}</span><span>Sample campaign</span></div></div>
  </article>;
}
function InactivePanels({ items, value, prefix }) {
  return items.filter(([id]) => id !== value).map(([id]) => (
    <div key={id} role="tabpanel" id={`${prefix}-panel-${id}`} aria-labelledby={`${prefix}-${id}`} hidden />
  ));
}
function Tabs({ items, value, change, prefix, label, ready }) {
  function keys(event, index) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next=event.key === "Home" ? 0 : event.key === "End" ? items.length-1 : (index+(event.key === "ArrowRight" ? 1 : items.length-1))%items.length;
    change(items[next][0]);document.getElementById(`${prefix}-${items[next][0]}`)?.focus();
  }
  return <div className={prefix === "audience" ? s.audienceTabs : s.stepTabs} role="tablist" aria-label={label}>{items.map(([id,text],index)=><button type="button" key={id} role="tab" id={`${prefix}-${id}`} aria-selected={value===id} aria-controls={`${prefix}-panel-${id}`} tabIndex={value===id ? 0 : -1} disabled={!ready} onClick={()=>change(id)} onKeyDown={event=>keys(event,index)}>{prefix === "workflow" && <span aria-hidden="true">0{index+1}</span>}{text}</button>)}</div>;
}
function UpliftMenuIcon({label}) {
  const paths={
    "Search FutureFunded":"M17 17l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
    "Campaign pages": "M3 4h18v16H3z M3 9h18 M8 9v11",
    "Giving & sponsorships": "M12 20 4.5 12.5C.5 8.5 6 2.5 12 8c6-5.5 11.5.5 7.5 4.5Z",
    "Sharing & updates": "M8 9 16 5 M8 15l8 4 M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M21 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M21 20a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    "Organizer Studio": "M3 6h18 M3 12h18 M3 18h18 M8 3v6 M16 9v6 M10 15v6",
    "Trust & transparency": "M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6Z M8 12l3 3 5-6",
    "FAQs & launch information": "M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 4 M12 18h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
    "Try Campaign Studio": "M3 4h18v13H3z M1 21h22",
    "Request a walkthrough": "M5 4h14v17H5z M8 2v4 M16 2v4 M5 9h14"
  };
  const d=paths[label];
  return d ? <svg className={s.upliftMenuIcon} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg> : null;
}
function RoyalDisclosure({label,items,primary=false,onOpen}) {
  const [open,setOpen]=useState(false);
  const root=useRef(null), trigger=useRef(null);
  const id=useId();
  useEffect(()=>{
    const dismiss=e=>{if(!root.current?.contains(e.target))setOpen(false);};
    const other=e=>{if(e.detail!==id)setOpen(false);};
    const media=window.matchMedia("(min-width: 901px)");
    const resized=()=>setOpen(false);
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("ff:royal-disclosure",other);
    media.addEventListener("change",resized);
    return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("ff:royal-disclosure",other);media.removeEventListener("change",resized);};
  },[id]);
  function toggle(){
    const next=!open;
    document.dispatchEvent(new CustomEvent("ff:royal-disclosure",{detail:next?id:null}));
    setOpen(next);
    if(next)onOpen?.();
  }
  return <div ref={root} className={s.royalDisclosure} data-r043-disclosure="" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}} onKeyDown={e=>{if(open&&e.key==="Escape"){e.preventDefault();e.stopPropagation();setOpen(false);trigger.current?.focus();}}}>
    <button ref={trigger} type="button" className={primary?s.headerCta:s.royalTrigger} aria-expanded={open} aria-controls={id} onClick={toggle} onKeyDown={e=>{if(e.key==="ArrowDown"){e.preventDefault();if(!open)toggle();requestAnimationFrame(()=>root.current?.querySelector("ul:not([hidden]) :is(a,button)")?.focus());}}}>{label}{primary?<Arrow/>:<span aria-hidden="true" className={s.royalCaret}/>}</button>
    <ul id={id} hidden={!open} className={s.royalPanel} data-r043-nav-panel="">{items.map(({label,description,href,action})=><li key={label}>{action?<button type="button" onClick={e=>{
 const button=e.currentTarget;
 trigger.current?.focus();
 setOpen(false);
 if(label==="Search FutureFunded"){
  action(()=>{
   setOpen(true);
   return button;
  });
 }else{
  action();
 }
 }}><UpliftMenuIcon label={label}/><span className={s.upliftMenuCopy}><strong>{label}</strong>{description&&<small>{description}</small>}</span></button>:<a href={href} onClick={()=>{setOpen(false);trigger.current?.focus();}}><UpliftMenuIcon label={label}/><span className={s.upliftMenuCopy}><strong>{label}</strong>{description&&<small>{description}</small>}</span></a>}</li>)}</ul>
  </div>;
}

/** @param {{year?:number,initialExample?:string,inquiryAvailability?:{available:boolean,mode:string},canonicalCampaignUrl?:string|null}} props */
export function HomeSignature({ year=2026, inquiryAvailability={available:false,mode:"unavailable"}, canonicalCampaignUrl=null, initialExample }) {
  const ready = useSyncExternalStore(subscribeHydration, getClientHydration, getServerHydration);
  const [identity,setIdentity]=useState("uplift");
  const [reviewBrands,setReviewBrands]=useState(false);
  const [pane,viewPane]=useState("Brand"),[crops,crop]=useState({});
  const storyPane=pane==="Story",setStoryPane=()=>viewPane("Brand");
  const [heroMode,setHeroMode]=useState("preview");
  useEffect(()=>{
    if(["localhost","127.0.0.1","[::1]"].includes(location.hostname) && new URLSearchParams(location.search).get("ff-review")==="brands")setReviewBrands(true);
    if(new URLSearchParams(location.search).has("example") && location.hash==="#platform"){setFullStudio(true);setMobileMode("preview");requestAnimationFrame(()=>document.getElementById("platform")?.scrollIntoView({block:"start"}));}
  },[]);
  const [audience,setAudience]=useState(() => EXAMPLES.some(item=>item.id===initialExample)?initialExample:"school");
  const [step,setStep]=useState("identity");
  const [fullStudio,setFullStudio]=useState(false);
  const [mobileMode,setMobileMode]=useState("preview"); const previewDialog=useRef(null);
  const [gift,setGift]=useState(2);
  const [studioAttempted,setStudioAttempted]=useState(false);
  const studioTrigger=useRef(null),studioScroll=useRef(null);
  useEffect(()=>()=>{if(studioScroll.current!==null)document.body.style.overflow=studioScroll.current;},[]);
  function openStudioPreview() { if(!previewDialog.current||previewDialog.current.open)return;studioTrigger.current=document.activeElement;studioScroll.current=document.body.style.overflow;previewDialog.current.showModal();document.body.style.overflow="hidden"; }
  function closeStudioPreview() { previewDialog.current?.close(); }
  function restoreStudioFocus() { if(studioScroll.current!==null){document.body.style.overflow=studioScroll.current;studioScroll.current=null;}requestAnimationFrame(()=>studioTrigger.current?.isConnected&&studioTrigger.current.focus({preventScroll:true})); }
  const studioSteps=[["identity","Identity"],["story","Story"],["support","Giving"],["review","Review"]];
  const number=STEPS.findIndex(([id])=>id===step)+1;
  function edit(value){setFullStudio(true);setMobileMode("edit");setStep(value);requestAnimationFrame(()=>{document.getElementById("workflow-"+value)?.focus({preventScroll:true});document.getElementById("platform")?.scrollIntoView({block:"start",behavior:"instant"})})}
  const [drafts,setDrafts]=useState(()=>Object.fromEntries(EXAMPLES.map(item=>[item.id,{name:item.name,title:item.title,story:item.story,priority:item.priority,color:item.color,partner:item.partner,packages:sponsorExamples(item.id,item.partner)}])));
  const [logos,setLogos]=useState({}),[logoNotice,setLogoNotice]=useState("");
  const objectUrls=useRef(new Set());
  useEffect(()=>{const urls=objectUrls.current;return ()=>{urls.forEach(url=>URL.revokeObjectURL(url));urls.clear();};},[]);
  const [menu,setMenu]=useState(false),[inquiry,setInquiry]=useState(null),[demoNotice,setDemoNotice]=useState("");
  const invoker=useRef(null),menuButton=useRef(null);
  const pageRoot=useRef(null),masthead=useRef(null);
  const [motionPaused,setMotionPaused]=useState(false);

  useEffect(()=>{
    if(!menu)return;
    const outside=e=>{const header=menuButton.current?.closest("header");if(header&&!header.contains(e.target))setMenu(false);};
    const leave=e=>{const header=menuButton.current?.closest("header");if(header&&!header.contains(e.target))setMenu(false);};
    const media=window.matchMedia("(min-width: 901px)");
    const resized=()=>setMenu(false);
    document.addEventListener("pointerdown",outside);
    document.addEventListener("focusin",leave);
    media.addEventListener("change",resized);
    return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("focusin",leave);media.removeEventListener("change",resized);};
  },[menu]);
  useEffect(()=>{
    const bar=masthead.current,root=pageRoot.current;
    if(!bar || !root)return;
    const measure=()=>root.style.setProperty("--ff-home-header-clearance",`${Math.ceil(bar.getBoundingClientRect().height)+18}px`);
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(bar);
    const reveal=event=>{
      const target=event.target;
      if(!(target instanceof HTMLElement)||!root.contains(target)||bar.closest("header")?.contains(target)||target.closest("dialog")||target===root.querySelector("main")||!target.matches(":focus-visible"))return;
      requestAnimationFrame(()=>{
        if(document.activeElement!==target)return;
        const top=bar.getBoundingClientRect().bottom+12;
        const rect=target.getBoundingClientRect();
        if(rect.top<top && rect.height<window.innerHeight-top)window.scrollBy({top:rect.top-top,behavior:"instant"});
      });
    };
    root.addEventListener("focusin",reveal);
    return ()=>{observer.disconnect();root.removeEventListener("focusin",reveal);};
  },[]);
  const source=EXAMPLES.find(item=>item.id===audience),draft=drafts[audience];
  const focus=crops[audience]??50;
  const example={...source,image:{...source.image,objectPosition:crops[audience]==null?source.image.objectPosition:"50% "+focus+"%"}};
  function changeAudience(value) {
    const selected = EXAMPLES.find(item => item.id === value);
    if (!selected) return;
    setStoryPane(false);setGift(2);setAudience(value);setHeroMode("preview");
    setStep("identity");setMobileMode("preview");setStudioAttempted(false);
    setLogoNotice("");
    setDemoNotice(`${selected.label} example selected. Edits are temporary; nothing is published.`);
  }
  function setLogo(url) {
    if(url)objectUrls.current.add(url);
    if(logos[audience]) { URL.revokeObjectURL(logos[audience]);objectUrls.current.delete(logos[audience]); }
    setLogos(previous=>({...previous,[audience]:url}));
  }
  function upload(event) {
    const file=event.target.files?.[0];event.target.value="";
    if(!file)return;
    if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>2*1024*1024) { setLogoNotice("Choose a PNG, JPEG or WebP image up to 2 MB.");return; }
    setLogo(URL.createObjectURL(file));setLogoNotice("Logo added to this session preview. It has not been uploaded.");
  }
  function update(changes) { setDrafts(previous=>{const current=previous[audience];return {...previous,[audience]:{...current,...changes,...("partner" in changes && !("packages" in changes) ? {packages:current.packages.map((item,index)=>index===2?{...item,name:changes.partner}:item)} : {})}};}); }
  function request(purpose="Early access") { invoker.current=menu ? menuButton.current : document.activeElement;setMenu(false);setInquiry(purpose); }
  function close() { setInquiry(null);requestAnimationFrame(()=>invoker.current?.focus()); }
  const productItems=[{label:"Campaign Studio",description:"Customize a sample fundraising page",action:()=>edit("identity")},{label:"Giving & sponsorships",description:"Contributions and partnerships",href:"#inline-workflow"},{label:"Organizer Studio",description:"Operations and financial reporting",href:"#inline-organizer-demo"}];
  const audienceItems=EXAMPLES.map((item,index)=>({label:({school:"Schools & PTAs",nonprofit:"Nonprofits",community:"Faith communities",teams:"Teams & clubs",civic:"Civic organizations",arts:"Arts & culture"})[item.id] || item.label,action:()=>{changeAudience(item.id);setMenu(false);requestAnimationFrame(()=>{const target=document.getElementById("flagship");target?.focus({preventScroll:true});target?.scrollIntoView({block:"start"});});}}));
  const startItems=[{label:"Try Campaign Studio",description:"Explore a customizable sample campaign.",action:()=>edit("identity")},{label:"Individual fundraising",description:"Discuss an individual fundraising project.",action:()=>request("Individual fundraising inquiry")},{label:"Request a walkthrough",description:"Discuss setup and launch requirements.",action:()=>request()}];
  const requirements=[["Organization name",draft.name.trim()],["Our story",draft.title.trim()&&draft.story.trim()],["Funding priority",draft.priority.trim()]];
  const studioErrors={name:!draft.name.trim(),title:!draft.title.trim(),story:!draft.story.trim(),priority:!draft.priority.trim()};
  const studioProgress=[!studioErrors.name&&!studioErrors.title,!studioErrors.story&&!studioErrors.priority,draft.packages.every(item=>item.name.trim()&&Number.isInteger(item.amount)&&item.amount>0)];
  function studioContinue() {
    const missing=step==="identity"?["name","title"].find(key=>studioErrors[key]):step==="story"?["story","priority"].find(key=>studioErrors[key]):null;
    if(missing){setStudioAttempted(true);setMobileMode("edit");requestAnimationFrame(()=>document.getElementById("studio-field-"+missing)?.focus());return;}
    setStudioAttempted(false);
    if(number<4)edit(STEPS[number][0]);else openStudioPreview();
  }

  return <div ref={pageRoot} data-platform-tour="12.12f" className={`${t.root} ${s.page} ${commercial.page} ${uplift.root} ${executive.root} ${desktop.root} ${flagship.root}`} data-r04-compact="01" data-r043-finish="" data-r044-home="" data-r045-craft="" data-r046-art="" data-r047-realism="" data-r047r1="" data-r048="" data-r048r2="" data-r05={identity} data-r051="" data-r052="" data-r053="" data-r054="" data-r055="" data-r056="" data-r057="" data-r059="desktop-flagship" data-r0512="cinematic" data-r0513="enterprise" data-motion-paused={motionPaused ? "true" : "false"} id="top" data-home-closure="wave06" data-home-version="signature-v6.0" data-home-ready={ready ? "true" : "false"} data-platform-finish="7.1" data-signature-home="s3-s5-v1" data-ff22-phase="one" data-ff22-panorama="" data-ff22-continuum="" data-ff24-precision="" data-ff25-signature="" data-ff23-arrival="">
    <HomeMotionDirector flagshipPaused={motionPaused} onPauseChange={setMotionPaused} />
    <FlagshipFinish19 />
    <a className={s.skip} href="#main" onClick={event=>{event.preventDefault();const main=document.getElementById("main");main?.focus({preventScroll:true});main?.scrollIntoView({block:"start",behavior:"instant"});}}>Skip to content</a>
    <header className={s.header} data-ff-h01="true" data-ff-h02="royal" data-ff-uplift="h03" data-ff-h04="signature-copper"><div ref={masthead} data-r12-header="" className={`${s.container} ${s.headerInner}`}><Brand royal/><nav className={s.desktopNav} aria-label="Main navigation"><RoyalDisclosure label="Platform" items={productItems}/><RoyalDisclosure label="Solutions" items={[...audienceItems,{label:"Individual fundraisers",description:"Discuss your fundraising needs",action:()=>request("Individual fundraising inquiry")}]} /><RoyalDisclosure label="Resources" items={[{label:"Search FutureFunded",action:restore=>{if(menu)menuButton.current?.focus();setMenu(false);requestAnimationFrame(()=>{const el=document.getElementById("r12-search");if(el&&!el.open){el.ffReturn=()=>{
 let button;
 flushSync(()=>{
  if(menu)setMenu(true);
  button=restore();
 });
 if(button?.isConnected){
  button.focus({preventScroll:true});
 }
 el.ffReturn=null;
 };
 el.showModal();el.querySelector("input")?.focus()}})}},{label:"FAQs & launch information",href:"#questions"},{label:"Trust & transparency",href:"#trust"}]}/></nav><div className={s.headerActions}><Link className={s.signIn} href="/organizer">Sign in</Link><RoyalDisclosure label="Get started" primary items={startItems} onOpen={()=>setMenu(false)}/><button ref={menuButton} className={s.menuButton} type="button" aria-label={menu?"Close menu":"Open menu"} aria-expanded={menu} aria-controls="home-mobile-menu" onClick={()=>{document.dispatchEvent(new CustomEvent("ff:royal-disclosure",{detail:null}));setMenu(!menu);}}>{menu?<X size={22}/>:<List size={22}/>}</button></div></div><nav hidden={!menu} id="home-mobile-menu" className={`${s.container} ${s.mobileMenu}`} aria-label="Mobile navigation" onKeyDown={event=>{if(event.key==="Escape"&&!event.defaultPrevented){setMenu(false);menuButton.current?.focus();}}}><RoyalDisclosure label="Platform" items={productItems}/><RoyalDisclosure label="Solutions" items={[...audienceItems,{label:"Individual fundraisers",description:"Discuss your fundraising needs",action:()=>request("Individual fundraising inquiry")}]} /><RoyalDisclosure label="Resources" items={[{label:"Search FutureFunded",action:restore=>{if(menu)menuButton.current?.focus();setMenu(false);requestAnimationFrame(()=>{const el=document.getElementById("r12-search");if(el&&!el.open){el.ffReturn=()=>{
 let button;
 flushSync(()=>{
  if(menu)setMenu(true);
  button=restore();
 });
 if(button?.isConnected){
  button.focus({preventScroll:true});
 }
 el.ffReturn=null;
 };
 el.showModal();el.querySelector("input")?.focus()}})}},{label:"Setup & fees",href:"#questions"},{label:"Privacy & trust",href:"#trust"}]}/><Link href="/organizer">Sign in<Arrow/></Link></nav></header>
    <SiteFinder edit={edit} request={request}/>
    <main id="main" tabIndex={-1}>
      <section data-ff11-masthead="" data-ff11-hero="" id="masthead" tabIndex={-1} aria-labelledby="hero-title">
        <div data-ff11-layout="" data-ff11-sticky="">
        <div data-ff11-copy=""><p data-ff11-kicker="">FutureFunded <span data-ff33-slash="">/</span> Community fundraising</p><h1 id="hero-title">Your mission.<br/>A platform to <em data-ff33-signature="">fund it.</em></h1><p data-ff33-value="">Branded fundraising for teams, schools and community organizations.</p><p data-ff33-description="">Shape your identity, tell your story and bring giving, sponsorship and campaign management together.</p><div data-ff11-actions=""><a data-r05-primary="" href="#product-tour">Explore the platform <Arrow/></a><button type="button" onClick={()=>request("Individual fundraising inquiry")}>Start fundraising <Arrow/></button></div><div data-r05-paths="" data-ff11-paths=""><a href="#workflow">For organizations <Arrow/></a><button type="button" onClick={()=>request("Individual fundraising inquiry")}>For individual fundraisers <Arrow/></button></div></div>
        <div data-ff3-architecture="" data-ff11-stage="" data-presence15="" data-cinema16="" data-flagship17="" data-ff11-workspace-hero="" data-ff11-mode={heroMode} data-studio14={pane}><UpliftFold/><button data-ff11-motion-toggle="" type="button" aria-pressed={motionPaused} onClick={()=>setMotionPaused(v=>!v)}>{motionPaused?"Resume motion":"Pause motion"}</button><div data-ff11-hero-switch="" role="group" aria-label="Sample campaign view"><button type="button" aria-pressed={heroMode==="edit"} onClick={()=>setHeroMode("edit")}>Edit campaign</button><button type="button" aria-pressed={heroMode==="preview"} onClick={()=>setHeroMode("preview")}>Supporter preview</button></div><div data-ff11-bar="" data-toolbar15=""><strong><span data-ff11-appmark="" aria-hidden="true">F</span> Campaign Studio</strong><span data-ff11-stage-meta=""><i aria-hidden="true"/>{pane} editor <small>Sample · unsaved</small></span></div><div data-ff11-window=""><div data-ff11-body=""><nav aria-label="Sample workspace navigation">{["Brand","Story","Media","Giving"].map(k=><button type="button" key={k} data-current={pane===k} aria-pressed={pane===k} onClick={()=>viewPane(k)}><svg data-icon15="" aria-hidden="true" width="16" height="16"
 viewBox="0 0 24 24" fill="none" stroke="currentColor"
 strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
 <path d={({
 Brand:"M4 4h16v16H4Z M4 10h16 M10 10v10",
 Story:"M5 3h11l3 3v15H5Z M9 10h6 M9 14h6 M9 18h4",
 Media:"M3 5h18v14H3Z M3 16l5-5 4 4 3-3 6 6 M16 8h.01",
 Giving:"M12 21 4 13C-2 6 7 1 12 7 17 1 26 6 20 13Z"
 })[k]}/>
 </svg>{k}</button>)}</nav>
<div data-ff11-form=""><div data-ff23-canvas="" style={{"--ff23-tenant":draft.color}}><div data-ff3-canvas-toolbar=""><span>Campaign canvas</span><small>Live sample</small></div><Image src={example.image.src} alt="" width={440} height={180} style={{objectPosition:example.image.objectPosition}}/><div><small>YOUR CAMPAIGN · SAMPLE</small><strong>{draft.name}</strong><span>{draft.title}</span></div></div><div data-ff22-editor-heading=""><strong>{pane} settings</strong><small>Changes update your sample campaign.</small></div><div data-ff20-workspace-context=""><span>Workspace / Campaigns</span><span>Draft · Local preview</span></div><div data-r13-project=""><TenantMark example={example} logo={logos[audience]}/><div><small>{example.label} / Draft</small><strong>{draft.name||"Your campaign"}</strong></div><button type="button" onClick={()=>edit("review")}>Review ↗</button></div>
{pane==="Media"?<>
<div data-cover=""><Image src={example.image.src} width={440} height={150} alt={example.image.alt} style={{objectPosition:example.image.objectPosition}}/></div>
<label>Cover crop · vertical<input type="range" value={focus} onChange={e=>crop(x=>({...x,[audience]:+e.target.value}))}/></label>
<label>Logo · local preview<input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload}/></label>
{logos[audience]&&<button type="button" onClick={()=>{setLogo(null);setLogoNotice("")}}>Remove logo</button>}<small role="status">{logoNotice}</small>
</>:pane==="Giving"?<>
<strong>Preview a gift</strong>{[25,75,150].map((n,i)=><button data-impact="" type="button" key={n} aria-pressed={gift===i} onClick={()=>setGift(i)}><b>${n}</b> {profiles[audience][1][i]}</button>)}
<button type="button" onClick={()=>edit("support")}>Giving and sponsorships ↗</button></>:storyPane?<><label>Campaign story<textarea rows={4} maxLength={600} value={draft.story} onChange={e=>update({story:e.target.value})}/></label><label>Funding priority<input maxLength={100} value={draft.priority} onChange={e=>update({priority:e.target.value})}/></label></>:<><label>Organization<input value={draft.name} maxLength={100} onChange={e=>update({name:e.target.value})}/></label><label>Campaign headline<input value={draft.title} maxLength={120} onChange={e=>update({title:e.target.value})}/></label><label>Brand color<span data-r12-color=""><input type="color" value={draft.color} onChange={e=>update({color:e.target.value})}/><span>{draft.color}</span></span></label>
<div data-colors17="" role="group" aria-label="Brand presets">
{[
 ["Cobalt","#354db0"],
 ["Iris","#7056b5"],
 ["Pine","#14604a"],
 ["Berry","#783451"]
].map(([n,c])=><button
 type="button"
 key={n}
 aria-label={n}
 title={n}
 aria-pressed={String(draft.color).toLowerCase()===c}
 onClick={()=>update({color:c})}>
 <i aria-hidden="true" style={{background:c}}/>
 </button>)}
</div></>}<button type="button" onClick={openStudioPreview}>Preview campaign</button></div></div></div>
        <article data-ff11-phone="" data-supporter15="" data-preview16="" data-supporter17="" style={{"--r2-tenant":draft.color}} aria-label="Live sample campaign preview"><div data-ff11-preview-chrome=""><span>Supporter experience</span><span>Sample</span></div><div data-ff11-phonebar=""><TenantMark example={example} logo={logos[audience]}/><span style={{background:draft.color}} data-ff11-tenant-mark="" aria-hidden="true">{(draft.name||"F").slice(0,1).toUpperCase()}</span><span>{draft.name||"Your organization"}</span></div><div data-ff11-photo=""><picture data-fast18="">
 {photos18[example.image.src]&&
 <source type="image/avif"
 srcSet={photos18[example.image.src]}
 sizes="(max-width:560px) calc(100vw - 40px), (max-width:1000px) 39vw, (max-width:1200px) 23vw, 320px"/>}
 <Image src={example.image.src} alt={example.image.alt} width={320} height={220} style={{objectPosition:example.image.objectPosition}} loading="eager" fetchPriority="high" sizes="(max-width:560px) calc(100vw - 40px), (max-width:1000px) 39vw, (max-width:1200px) 23vw, 320px"/></picture></div><h2 data-campaign-heading18="">{draft.title||"Your campaign title"}</h2><p data-ff11-funding>{draft.priority||"Your funding priority"}</p><div data-r13-gift=""><span>{profiles[audience][1][gift]}</span><strong>${[25,75,150][gift]}</strong></div><div data-ff11-gifts="">{[25,75,150].map((v,i)=><button type="button" key={v} aria-pressed={gift===i} onClick={()=>setGift(i)}>${v}</button>)}</div><button type="button" onClick={openStudioPreview}>Preview giving <span aria-hidden="true">→</span></button><small aria-live="polite">{profiles[audience][1][gift]} · No payment</small></article><aside data-ff22-exhibition="" aria-label="Another sample campaign"><Image src={EXAMPLES[1].image.src} alt={EXAMPLES[1].image.alt} width={320} height={380} style={{objectPosition:EXAMPLES[1].image.objectPosition}}/><div><small>WHITE-LABEL EXAMPLE</small><strong>{EXAMPLES[1].name}</strong><p>{EXAMPLES[1].title}</p><button type="button" onClick={()=>changeAudience(EXAMPLES[1].id)}>Explore this brand <Arrow/></button></div></aside><div data-ff21-caption="" aria-hidden="true"><span>01 / Build your campaign</span><span>02 / Experience it as a supporter</span></div></div>
        </div>
      </section>
      {reviewBrands&&<div data-r2-journey="" data-r054-review=""><div data-r05-theme="" role="group" aria-label="Local brand comparison"><button type="button" aria-pressed={identity==="signature"} onClick={()=>setIdentity("signature")}>Signature</button><button type="button" aria-pressed={identity==="uplift"} onClick={()=>setIdentity("uplift")}>Uplift</button></div></div>}
      <div data-r2-full="" hidden={!fullStudio}><button type="button" onClick={()=>{setFullStudio(false);document.getElementById("masthead")?.focus();}}>Close expanded workspace</button>
      <section id="platform" tabIndex={-1} data-signature-studio="02" className={`${s.platform} ${studio.studio} ${studio.compact} ${executive.workspace}`} aria-labelledby="platform-title">
        <div className={s.srOnly}><div><p className={studio.eyebrow}>FutureFunded / Campaign Studio</p><h2 id="platform-title">Make it yours.</h2></div><p>Your organization. Your story. Your campaign.<br/><span>Try the workspace. Nothing is published.</span></p></div>
        <div data-r04-frame="" data-r04-display={mobileMode} data-r043-step={step} className={`${s.studioFrame} ${commercial.frame} ${studio.frame}`}>
          <div className={`${studio.toolbar} ${executive.toolbar}`}><strong className={studio.toolbarBrand}><span className={uplift.studioMark} aria-hidden="true"><svg viewBox="0 0 64 48" width="28" height="22"><path fill="#354db0" d="M31 1 9 11Q2 14 2 22v25h13V34l12-4q2-1 2-4v-4l-14 4v-5q0-3 3-4l10-5q3-3 3-11Z"/><path fill="#7056b5" transform="translate(64 0) scale(-1 1)" d="M31 1 9 11Q2 14 2 22v25h13V34l12-4q2-1 2-4v-4l-14 4v-5q0-3 3-4l10-5q3-3 3-11Z"/></svg></span><span><span className={studio.brandPrefix}>Campaign </span>Studio</span><small>Sample</small></strong>
            <Tabs items={studioSteps} value={step} change={value=>{setStudioAttempted(false);setStep(value);setMobileMode("edit");}} prefix="workflow" label="Campaign setup steps" ready={ready}/>
            <label className={studio.exampleSelect}><span className={s.srOnly}>Organization example</span><select aria-label="Organization example" value={audience} onChange={event=>changeAudience(event.target.value)}>{EXAMPLES.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
          </div>
          <InactivePanels items={STEPS} value={step} prefix="workflow"/>
          <div data-r04-mobile-switch="" data-r044-switch="" className={`${t.mobileSwitch} ${studio.mobileNav}`} role="group" aria-label="Studio display"><button type="button" aria-pressed={mobileMode==="edit"} onClick={()=>setMobileMode("edit")}>Edit</button><button type="button" aria-pressed={mobileMode==="preview"} onClick={()=>setMobileMode("preview")}>Preview</button></div>
          <div className={studio.panel} data-mobile-mode={mobileMode} role={mobileMode==="edit"?"tabpanel":"region"} id={`workflow-panel-${step}`} aria-labelledby={mobileMode==="edit"?`workflow-${step}`:"platform-title"} tabIndex={0}>
            <div className={`${s.studioBody} ${studio.body} ${executive.studioBody}`}>
              <div hidden={mobileMode==="preview"} data-edit-pane="" className={`${s.editor} ${studio.editor}`} id="studio-demo-editor" tabIndex={-1}>
                {step==="identity"&&<><p className={studio.stepLabel} data-r043-step-label="">01 / Organization</p><div className={s.editorHeading}><Palette size={19}/><h3>Build your identity</h3></div><label htmlFor="studio-field-name">Organization name<input id="studio-field-name" aria-invalid={studioAttempted&&studioErrors.name} aria-describedby={studioAttempted&&studioErrors.name?"studio-error-name":undefined} value={draft.name} maxLength={100} onChange={event=>update({name:event.target.value})}/></label>{studioAttempted&&studioErrors.name&&<p className={studio.error} id="studio-error-name">Enter your organization name.</p>}<label htmlFor="studio-field-title">Campaign title<input id="studio-field-title" aria-invalid={studioAttempted&&studioErrors.title} aria-describedby={studioAttempted&&studioErrors.title?"studio-error-title":undefined} value={draft.title} maxLength={120} onChange={event=>update({title:event.target.value})}/></label>{studioAttempted&&studioErrors.title&&<p className={studio.error} id="studio-error-title">Add a title for your campaign.</p>}<span className={studio.brandLabel}>Brand &amp; logo</span><div className={studio.brandRow} data-r043-brand-row=""><fieldset className={s.palette}><legend className={s.srOnly}>Brand color</legend><div>{COLORS.map(([hex,label])=><button type="button" key={hex} style={{background:hex}} aria-label={`Use ${label} campaign color`} aria-pressed={hex===draft.color} onClick={()=>update({color:hex})}>{hex===draft.color&&<Check size={16}/>}</button>)}</div></fieldset><div className={`${s.logoUpload} ${studio.upload}`}><div><label>Choose logo<input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload organization logo" aria-describedby="studio-logo-help" onChange={upload}/></label>{logos[audience]&&<button type="button" onClick={()=>{setLogo(null);setLogoNotice("Uploaded logo removed from this example.");}}>Remove</button>}</div></div></div><p className={studio.uploadNotice} role="status">{logoNotice}</p><span id="studio-logo-help" className={s.srOnly}>PNG, JPEG or WebP · Up to 2 MB. Preview only; files are not uploaded.</span></>}
                {step==="story"&&<><p className={studio.stepLabel} data-r043-step-label="">02 / Story & purpose</p><div className={s.editorHeading}><BookOpen size={19}/><h3>Tell the story behind it</h3></div><label htmlFor="studio-field-story">Our story</label><textarea aria-describedby={studioAttempted&&studioErrors.story?"studio-error-story platform-story-hint studio-story-count":"platform-story-hint studio-story-count"} id="studio-field-story" aria-invalid={studioAttempted&&studioErrors.story} rows={5} maxLength={600} value={draft.story} onChange={event=>update({story:event.target.value})}/><p id="studio-story-count" className={studio.counter}>{draft.story.length} / 600 characters</p>{studioAttempted&&studioErrors.story&&<p id="studio-error-story" className={studio.error}>Add a short story for supporters.</p>}<label htmlFor="studio-field-priority">Funding priority<input id="studio-field-priority" aria-describedby={studioAttempted&&studioErrors.priority?"studio-error-priority":undefined} aria-invalid={studioAttempted&&studioErrors.priority} maxLength={100} value={draft.priority} onChange={event=>update({priority:event.target.value})}/></label>{studioAttempted&&studioErrors.priority&&<p id="studio-error-priority" className={studio.error}>Describe what the campaign will support.</p>}<p id="platform-story-hint" className={s.fieldNote}>Tell supporters what their help makes possible.</p></>}
                {step==="support"&&<><p className={studio.stepLabel} data-r043-step-label="">03 / Giving</p><div className={s.editorHeading}><Target size={19}/><h3>Give support a purpose</h3></div><StudioGiving example={example} selected={gift} select={setGift}/><details className={studio.extras}><summary>Sponsorships &amp; sharing</summary><HomeSupportRow key={audience} audience={audience} organization={draft.name} packages={draft.packages} changePackages={packages=>update({packages,partner:packages[2].name})} canonicalCampaignUrl={canonicalCampaignUrl} example={example}/></details><output className={s.srOnly} data-preview-partner>{draft.partner}</output></>}
                {step==="review"&&<><p className={studio.stepLabel} data-r043-step-label="">04 / Final look</p><div className={s.editorHeading}><Check size={19}/><h3>Your campaign, coming together</h3></div><ul className={s.checklist}>{requirements.map(([label,ready])=><li key={label} data-complete={Boolean(ready)}>{ready?<Check size={18}/>:<span aria-hidden="true">—</span>}<span>{label}</span><small>{ready?"Added":"Needs attention"}</small></li>)}</ul><h4>Sample sponsorship review</h4><ul className={s.sponsorReview} aria-label="Sample sponsorship review" data-support-review>{draft.packages.map((item,index)=><li key={index}><span>{item.name}</span><strong>{new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(item.amount)} <small>sample</small></strong></li>)}</ul><p className={s.fieldNote}>Sample packages only. Benefits and recognition are agreed with the organizer.</p><p className={s.fieldNote}>Ready to discuss a real campaign? We’ll review your organization, timing and setup needs.</p><button type="button" className={s.secondary} onClick={()=>request()}>Discuss your campaign<Arrow/></button></>}
                <div data-r04-actions="" className={studio.actions}>{number>1&&<button type="button" onClick={()=>{setStudioAttempted(false);edit(STEPS[number-2][0]);}}>← Back</button>}<button type="button" onClick={studioContinue}>{({identity:"Continue to story",story:"Continue to giving",support:"Review campaign",review:"Open supporter preview"})[step]}<Arrow/></button></div>
              </div>
              <div data-preview-pane="" className={`${s.previewPane} ${studio.preview}`} id="studio-demo-preview" tabIndex={-1}>
                <div data-r044-preview-heading="" className={`${s.previewHeading} ${studio.previewHeading}`}><h3><i aria-hidden="true"/>{mobileMode==="preview"?"Campaign preview":"Live preview"}</h3><div data-r044-preview-actions="">{mobileMode==="preview"&&<button type="button" onClick={()=>edit("identity")} aria-label="Edit campaign example">Customize</button>}<button type="button" onClick={openStudioPreview} aria-label="Expand supporter preview">Expand <span aria-hidden="true">↗</span></button></div></div>
                <div id="gift-example" tabIndex={-1}><CompactStudioPreview example={example} draft={draft} logo={logos[audience]} selected={gift} select={setGift}/></div>
              </div>
            </div>
          </div>
          <div data-r04-footer="" className={`${s.editorFooter} ${studio.footer}`}><span role="status"><i/>{demoNotice || "Temporary example · Nothing is published."}</span><button type="button" onClick={()=>{setStudioAttempted(false);setGift(2);setDrafts(previous=>({...previous,[audience]:{...EXAMPLES.find(item=>item.id===audience),packages:sponsorExamples(audience,example.partner)}}));crop(x=>({...x,[audience]:undefined}));viewPane("Brand");setLogo(null);setLogoNotice("");setDemoNotice("Example reset. Nothing was saved or published.");}}>Reset changes</button></div>
        </div>
      </section>
      </div>
      <HomeConsolidated community={<Sectors audience={audience} change={changeAudience}/>} onSelectExample={id=>{changeAudience(id);openStudioPreview();}} example={example} draft={draft} selected={gift} select={setGift} edit={edit} faqKeys={faqKeys} request={request} onSupporterView={openStudioPreview}/>
    <section className={uplift.closing} data-r055-closing="" aria-labelledby="uplift-closing"><div><h2 id="uplift-closing">See what your organization can create.</h2><span>Explore Campaign Studio or talk through your organization’s requirements.</span></div><div><button type="button" onClick={()=>edit("identity")}>Try Campaign Studio <Arrow/></button><button type="button" onClick={()=>request()}>Request a walkthrough <Arrow/></button></div></section></main><footer className={`${s.footer} ${s.carbonSignature} ${footer.root}`} data-home-footer="02"><div className={`${s.container} ${s.footerTop} ${s.carbonTop} ${footer.top}`}><div className={`${s.carbonBrand} ${footer.brand}`}><Brand light royal/><p>White-label fundraising infrastructure and individual fundraisers.</p><a className={footer.email} href="mailto:support@getfuturefunded.com"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg><span>support@getfuturefunded.com</span></a></div><nav aria-label="Platform footer"><h2 className={s.footerGroupTitle}>Platform</h2><button type="button" onClick={()=>edit("identity")}>Campaign Studio</button><a href="#inline-organizer-demo">Organizer Studio</a><a href="#trust">Platform infrastructure</a></nav><nav aria-label="Solutions footer"><h2 className={s.footerGroupTitle}>Solutions</h2><a href="#workflow">Organizations</a><button type="button" onClick={()=>request("Individual fundraising inquiry")}>Individual fundraisers</button></nav><nav aria-label="Company footer"><h2 className={s.footerGroupTitle}>Company</h2><Link href="/contact">Contact</Link><button type="button" onClick={()=>request("Platform support")}>Platform support</button><Link href="/organizer">Organizer sign in</Link><a href="#questions">Getting started</a></nav></div><div className={`${s.container} ${s.footerBottom} ${s.carbonBottom} ${footer.bottom}`}><span>© {year} FutureFunded</span><nav aria-label="Legal footer"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/refund-policy">Refund policy</Link><a className={footer.back} href="#top">Back to top <ArrowRight size={17}/></a></nav></div></footer>
    <dialog ref={previewDialog} data-studio-dialog="01" className={`${t.expandedPreview} ${studio.dialog}`} aria-labelledby="ff-expanded-title" onClose={restoreStudioFocus} onKeyDown={containHomeDialogFocus}>
      <div className={studio.dialogHeader}><div><p className={studio.eyebrow}>Campaign Studio</p><h2 id="ff-expanded-title">Supporter preview</h2></div><button type="button" autoFocus onClick={closeStudioPreview}>Close <X size={18}/></button></div>
      <p className={studio.dialogNote}>Sample only · No payment or publication. Your edits stay in this session.</p>
      <CampaignCard example={example} draft={draft} logo={logos[audience]}><StudioGiving example={example} selected={gift} select={setGift}/></CampaignCard>
      <section className={studio.dialogPartners} aria-label="Sample partnerships"><h3>Sample partnerships</h3>{draft.packages.map((item,i)=><p key={i}><span>{item.name}</span><strong>${item.amount.toLocaleString("en-US")}</strong></p>)}<small>Examples only. Benefits and recognition are agreed with the organizer.</small></section>
    </dialog>{inquiry&&<HomeDialog title="Contact FutureFunded" close={close}><HomeInquiry availability={inquiryAvailability} purpose={inquiry} organizationType={inquiry==="Early access"?({school:"School or PTA",teams:"Team or club",nonprofit:"Nonprofit",community:"Church or community",civic:"Other",arts:"Other"}[audience]):""} onComplete={close}/></HomeDialog>}
  </div>;
}


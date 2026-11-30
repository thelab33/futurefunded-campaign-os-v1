"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, List, X, Target, Palette, BookOpen } from "./CanvasIcons";
import { HomeDialog, HomeInquiry } from "./HomeInquiry";
import { COLORS, EXAMPLES, QUESTIONS, STEPS } from "./HomeSignatureData";
import s from "./HomeSignature.module.css";
import commercial from "./SignatureCommercial.module.css";
import { PlatformWordmark } from "../shared/PlatformWordmark";
import { HomeSupportRow } from "./HomeSupportRow";
import { sponsorExamples } from "./home-support-model.mjs";

const subscribeHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;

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
function Brand({ light = false }) {
  return <a className={`${s.brand} ${light ? s.brandLight : ""}`} href="#top" aria-label="FutureFunded home"><PlatformWordmark/></a>;
}
function TenantMark({ example, logo }) {
  if (logo) return <Image src={logo} alt="Uploaded logo preview" width={30} height={30} className={s.tenantLogo} unoptimized/>;
  return example.logo ? <Image src={example.logo.src} alt="" width={30} height={30} className={s.tenantLogo}/> : <span className={s.tenantMark} aria-hidden="true">{example.mark}</span>;
}
function CampaignCard({ example, draft, logo, review }) {
  return <article className={s.campaign} style={{ "--tenant": draft.color }} data-product-preview="studio" aria-label="Campaign example preview">
    <header className={s.tenant}><TenantMark example={example} logo={logo}/><strong data-preview-name>{draft.name.trim() || "Your organization"}</strong></header>
    <Image data-home-image="studio" className={s.campaignPhoto} src={example.image.src} alt={example.image.alt} width={1200} height={800} sizes="(max-width: 420px) calc(100vw - 60px), (max-width: 760px) min(538px, calc(100vw - 64px)), (max-width: 1099px) calc(52vw - 72px), (max-width: 1303px) calc(53vw - 65px), 624px" style={{objectPosition:example.image.objectPosition || "center"}}/>
    <div className={s.campaignCopy}><h3 data-preview-title>{draft.title.trim() || "Your campaign title"}</h3><p className={s.previewStory} data-preview-story>{draft.story.trim() || "Tell people what their support makes possible."}</p><div className={s.priority}><Target size={18}/><div><span>Funding priority</span><strong data-preview-priority>{draft.priority.trim() || "Your funding priority"}</strong></div></div>{review ? <button type="button" className={s.previewAction} onClick={review}>Review campaign<Arrow/></button> : example.id === "teams" && <Link className={s.previewAction} href="/c/connect-atx-elite">Open public campaign<Arrow/></Link>}</div>
  </article>;
}
function FeaturedCampaignMedia() {
  const [failed, setFailed] = useState(false);
  return <div className={s.flagshipMedia} data-home-feature-frame>
    {failed ? <div className={s.mediaFallback} role="status" data-home-media-fallback>
      <strong>Connect ATX Elite</strong>
      <p>Team photo unavailable. Use the campaign link to explore the program.</p>
    </div> : <Image
          src="/media/connect-atx-elite/7th-gold.webp"
          alt="Connect ATX Elite athletes and coaches at a basketball event"
          width={640}
          height={420}
          sizes="(max-width: 760px) calc(100vw - 64px), (max-width: 1050px) 40vw, (max-width: 1440px) 36vw, 520px"
          style={{ objectPosition: "center 45%" }}
         loading="lazy" onError={() => setFailed(true)} data-home-feature-media="wave05" />}
  </div>;
}

function WorkspaceHeroPreview() {
  const flagship = EXAMPLES.find(example => example.id === "teams");
  const image = flagship?.image;

  return (
    <div className={`${s.workspaceHero} ${commercial.workspace}`} data-ff-workspace-hero>
      <div className={`${s.workspaceHeroFrame} ${commercial.frame}`}>
        <div className={s.workspaceHeroHeader}>
          <strong>Campaign Studio</strong>
          <span>Studio preview · illustrative</span>
        </div>
        <div className={s.workspaceHeroBody}>
          <div className={s.workspaceHeroSteps}>
            <strong>01 · Campaign identity</strong>
            <span>02 · Mission &amp; story</span>
            <span>03 · Funding priorities</span>
            <span>04 · Review</span>
          </div>
          <div className={s.workspaceHeroPreview}>
            {image && (
              <Image
                data-home-image="hero" className={s.workspaceHeroPhoto}
                src={image.src}
                alt={image.alt}
                width={600}
                height={360}
                sizes="(max-width: 360px) calc(100vw - 68px), (max-width: 420px) calc(67vw - 46px), (max-width: 760px) calc(67vw - 49px), (max-width: 1303px) 29vw, 384px"
                loading="eager"
                fetchPriority="high"
                style={{ objectPosition: image.objectPosition || "center" }}
              />
            )}
            <div className={s.workspaceHeroCopy}>
              <span>Supporter preview</span>
              <h2>Connect ATX Elite</h2>
              <p>Fuel the season. Back every athlete.</p>
              <div className={s.heroPreviewFund}><span>Shared season fund</span><strong>Supporter experience</strong></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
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
/** @param {{year?:number,initialExample?:string,inquiryAvailability?:{available:boolean,mode:string},canonicalCampaignUrl?:string|null}} props */
export function HomeSignature({ year=2026, inquiryAvailability={available:false,mode:"unavailable"}, canonicalCampaignUrl=null, initialExample }) {
  const ready = useSyncExternalStore(subscribeHydration, getClientHydration, getServerHydration);
  const [audience,setAudience]=useState(() => EXAMPLES.some(item=>item.id===initialExample)?initialExample:"school");
  const [step,setStep]=useState("identity");
  const audienceItems = EXAMPLES.map(item => [item.id, item.label]);
  const [drafts,setDrafts]=useState(()=>Object.fromEntries(EXAMPLES.map(item=>[item.id,{name:item.name,title:item.title,story:item.story,priority:item.priority,color:item.color,partner:item.partner,packages:sponsorExamples(item.id,item.partner)}])));
  const [logos,setLogos]=useState({}),[logoNotice,setLogoNotice]=useState("");
  const objectUrls=useRef(new Set());
  useEffect(()=>{const urls=objectUrls.current;return ()=>{urls.forEach(url=>URL.revokeObjectURL(url));urls.clear();};},[]);
  const [menu,setMenu]=useState(false),[inquiry,setInquiry]=useState(null),[demoNotice,setDemoNotice]=useState("");
  const invoker=useRef(null),menuButton=useRef(null);
  const pageRoot=useRef(null),masthead=useRef(null);
  useEffect(()=>{
    const bar=masthead.current,root=pageRoot.current;
    if(!bar || !root)return;
    const measure=()=>root.style.setProperty("--ff-home-header-clearance",`${Math.ceil(bar.getBoundingClientRect().height)+18}px`);
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(bar);
    return ()=>observer.disconnect();
  },[]);
  const example=EXAMPLES.find(item=>item.id===audience),draft=drafts[audience];
  function changeAudience(value) {
    const selected = EXAMPLES.find(item => item.id === value);
    if (!selected) return;
    setAudience(value);
    setStep("identity");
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
  const requirements=[["Organization name",draft.name.trim()],["Our story",draft.title.trim()&&draft.story.trim()],["Funding priority",draft.priority.trim()]];
  return <div ref={pageRoot} className={s.page} id="top" data-home-closure="wave06" data-home-version="signature-v6.0" data-home-ready={ready ? "true" : "false"} data-platform-finish="7.0" data-signature-home="s3-s5-v1">
    <a className={s.skip} href="#main">Skip to content</a>
    <header className={s.header} onKeyDown={event=>{if(menu && event.key==="Escape"){setMenu(false);menuButton.current?.focus();}}}><div ref={masthead} className={`${s.container} ${s.headerInner}`}><Brand/><nav className={s.desktopNav} aria-label="Main navigation"><a href="#platform">Campaign Studio</a><a href="#workflow">How it works</a><a href="#flagship">Flagship</a><a href="#questions">Questions</a></nav><div className={s.headerActions}><Link className={s.signIn} href="/organizer/connect-atx-elite">Organizer sign in</Link><button type="button" className={s.headerCta} onClick={()=>request()}>Get a walkthrough<Arrow/></button><button ref={menuButton} className={s.menuButton} type="button" aria-label={menu?"Close menu":"Open menu"} aria-expanded={menu} aria-controls={menu ? "home-mobile-menu" : undefined} onClick={()=>setMenu(!menu)}>{menu?<X size={22}/>:<List size={22}/>}</button></div></div>{menu&&<nav id="home-mobile-menu" className={`${s.container} ${s.mobileMenu}`} aria-label="Mobile navigation">{[["platform","Campaign Studio"],["workflow","How it works"],["flagship","Flagship"],["questions","Questions"]].map(([id,label])=><a key={id} href={`#${id}`} onClick={()=>{setMenu(false);document.getElementById(id)?.focus({preventScroll:true});}}>{label}<Arrow/></a>)}<Link href="/organizer/connect-atx-elite">Organizer sign in<Arrow/></Link><button type="button" onClick={()=>request()}>Get a walkthrough<Arrow/></button></nav>}</header>
    <main id="main" tabIndex={-1}>
      <section className={`${s.container} ${s.hero} ${commercial.hero}`} aria-labelledby="hero-title"><div className={s.heroCopy}><p className={s.eyebrow}>FutureFunded / Community fundraising</p><h1 id="hero-title">Your mission.<br/>A platform to <em>fund it.</em></h1><p className={s.lead}>Branded fundraising for teams, schools and community organizations.</p><p className={s.heroDescription}>Create a campaign around your identity, tell your story and organize giving and sponsorship in one workspace.</p><div className={s.actions}><a className={s.primary} href="#platform">Explore Campaign Studio<Arrow/></a><Link className={s.textLink} href="/c/connect-atx-elite">View the flagship campaign<Arrow/></Link></div></div>
        <WorkspaceHeroPreview />
      </section>
      <section className={`${s.container} ${s.workspaceHeroExamples}`} aria-labelledby="campaign-examples-title">
        <h2 id="campaign-examples-title" className={s.workspaceExamplesTitle}>Choose a campaign example</h2>
        <div className={s.missionGrid} role="group" aria-label="Explore organization examples">{EXAMPLES.map(item=><a key={item.id} className={s.missionTile} href={`/?example=${item.id}#platform`} onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        changeAudience(item.id);
        setStep("identity");
        const target = document.getElementById("platform");
        target?.focus({preventScroll:true});
        target?.scrollIntoView();
      }} data-organization-tile={item.id} data-selected={audience===item.id} aria-current={audience===item.id?"true":undefined} data-home-category={item.id} data-home-selected={audience === item.id ? "true" : "false"}><Image data-home-image="category" src={item.image.src} alt={item.image.alt} width={600} height={360} sizes="(max-width: 420px) calc(50vw - 22px), (max-width: 760px) calc(50vw - 24px), (max-width: 900px) calc(50vw - 38px), (max-width: 1303px) calc(25vw - 25px), 301px" style={{objectPosition:item.image.objectPosition||"center"}}/><span><strong>{item.label}</strong><small>{item.id==="teams"?"Connect ATX Elite · Flagship":"Illustrative example"}</small>{audience===item.id&&<b className={s.exampleSelected}>Selected</b>}<Arrow/></span></a>)}</div>
      </section>
      <section id="platform" tabIndex={-1} className={`${s.container} ${s.platform}`} aria-labelledby="platform-title"><div className={s.sectionHeading}><h2 id="platform-title">Explore Campaign Studio</h2><p>Choose an organization above or switch below. Explore a temporary draft; nothing is saved or published.</p></div>
        <div className={`${s.studioFrame} ${commercial.frame}`}><div className={s.studioTop}><strong><span aria-hidden="true">F</span> Campaign Studio <small className={s.demoTag}>Temporary interactive demo</small></strong><details onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();event.currentTarget.open=false;event.currentTarget.querySelector("summary")?.focus();}}}><summary>About this example</summary><p>Try an example here. Reloading clears your edits. To save a private draft, sign in to Organizer Studio.</p></details></div>
        <Tabs items={audienceItems} value={audience} change={changeAudience} prefix="audience" label="Organization examples" ready={ready}/>
        <InactivePanels items={audienceItems} value={audience} prefix="audience"/>
        <div role="tabpanel" id={`audience-panel-${audience}`} aria-labelledby={`audience-${audience}`} tabIndex={0}><div className={s.studioContext}><span><i style={{background:draft.color}}/>{draft.name.trim()||"Your organization"}</span><small>{audience==="teams"?"Flagship example":"Illustrative example"}</small></div><Tabs items={STEPS} value={step} change={setStep} prefix="workflow" label="Campaign setup steps" ready={ready}/>
        <InactivePanels items={STEPS} value={step} prefix="workflow"/>
        <div role="tabpanel" id={`workflow-panel-${step}`} aria-labelledby={`workflow-${step}`} tabIndex={0}>
        {step==="support"?<div className={s.supportStage}><div className={s.supportIntro}><div><h3>Set up sponsorship and sharing.</h3><p>Explore sample sponsorship packages and see where campaign sharing leads.</p></div><p>Edit a sample package below. Names and amounts stay in this temporary example.</p><output className={s.srOnly} data-preview-partner>{draft.partner}</output></div><HomeSupportRow key={audience} audience={audience} organization={draft.name} packages={draft.packages} changePackages={packages=>update({packages,partner:packages[2].name})} canonicalCampaignUrl={canonicalCampaignUrl} example={example}/></div>:
        <div className={s.studioBody}><div className={s.editor} id="studio-demo-editor" tabIndex={-1}>
          {step==="identity"&&<><div className={s.editorHeading}><Palette size={19}/><h3>Give the campaign its identity.</h3></div><label>Organization name<input value={draft.name} maxLength={100} onChange={event=>update({name:event.target.value})}/></label><label>Campaign headline<input value={draft.title} maxLength={120} onChange={event=>update({title:event.target.value})}/></label><div className={s.identityTools}><div className={s.logoUpload}><span>Organization logo</span><div><label>Choose logo<input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload organization logo" onChange={upload}/></label>{logos[audience]&&<button type="button" onClick={()=>{setLogo(null);setLogoNotice("Uploaded logo removed from this example.");}}>Remove</button>}</div><p role="status">{logoNotice||"PNG, JPEG or WebP · Up to 2 MB"}</p></div><fieldset className={s.palette}><legend>Campaign color</legend><div>{COLORS.map(([hex,label])=><button type="button" key={hex} style={{background:hex}} aria-label={`Use ${label} campaign color`} aria-pressed={hex===draft.color} onClick={()=>update({color:hex})}>{hex===draft.color&&<Check size={16}/>}</button>)}</div></fieldset></div></>}
          {step==="story"&&<><div className={s.editorHeading}><BookOpen size={19}/><h3>Make the purpose clear.</h3></div><label htmlFor="platform-campaign-story">Our story</label><textarea aria-describedby="platform-story-hint" id="platform-campaign-story" rows={4} maxLength={600} value={draft.story} onChange={event=>update({story:event.target.value})}/><label>Funding priority<input maxLength={100} value={draft.priority} onChange={event=>update({priority:event.target.value})}/></label><p id="platform-story-hint" className={s.fieldNote}>Tell supporters what their help makes possible.</p></>}
          {step==="review"&&<><div className={s.editorHeading}><Check size={19}/><h3>Check what your campaign needs.</h3></div><ul className={s.checklist}>{requirements.map(([label,ready])=><li key={label} data-complete={Boolean(ready)}>{ready?<Check size={18}/>:<span aria-hidden="true">—</span>}<span>{label}</span><small>{ready?"Added":"Needs attention"}</small></li>)}</ul><h4>Sample sponsorship review</h4><ul className={s.sponsorReview} aria-label="Sample sponsorship review" data-support-review>{draft.packages.map((item,index)=><li key={index}><span>{item.name}</span><strong>{new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(item.amount)} <small>sample</small></strong></li>)}</ul><p className={s.fieldNote}>Sample packages only. Benefits and recognition are agreed with the organizer.</p><p className={s.fieldNote}>Ready to discuss a real campaign? We’ll review your organization, timing and setup needs.</p><button type="button" className={s.secondary} onClick={()=>request()}>Discuss your campaign<Arrow/></button></>}
          <StudioJumpLink target="studio-demo-preview">View live preview</StudioJumpLink>
        </div><div className={s.previewPane} id="studio-demo-preview" tabIndex={-1}>
          <div className={s.previewHeading}><h3>Live campaign preview</h3><small>{example.id==="teams"?"Flagship example":"Illustrative example"}</small></div><CampaignCard example={example} draft={draft} logo={logos[audience]} review={step === "review" ? undefined : ()=>{setStep("review");document.getElementById("workflow-review")?.focus();}}/>
          <StudioJumpLink target="studio-demo-editor">Back to editing</StudioJumpLink>
        </div></div>}
        </div><div className={s.editorFooter}><span role="status"><i/>{demoNotice || "Temporary example. Your edits stay on this page; nothing is published."}</span><button type="button" onClick={()=>{setDrafts(previous=>({...previous,[audience]:{...EXAMPLES.find(item=>item.id===audience),packages:sponsorExamples(audience,example.partner)}}));setLogo(null);setLogoNotice("");setDemoNotice("Example reset. Nothing was saved or published.");}}>Reset changes</button></div></div></div>
      </section>
      <section
        id="workflow"
        tabIndex={-1}
        className={`${s.container} ${s.workflow}`}
        aria-labelledby="workflow-title"
      >
        <h2 id="workflow-title">How FutureFunded works</h2>
        <ol role="list">
          <li>
            <span aria-hidden="true">01</span>
            <div>
              <h3>Create your campaign</h3>
              <p>Explore an example here. For a real campaign, use Organizer Studio to work on an authorized private draft.</p>
            </div>
          </li>
          <li>
            <span aria-hidden="true">02</span>
            <div>
              <h3>Bring supporters together</h3>
              <p>Public sharing follows campaign review and publication. Giving and sponsorship depend on your approved setup.</p>
            </div>
          </li>
          <li>
            <span aria-hidden="true">03</span>
            <div>
              <h3>Manage your campaign</h3>
              <p>Manage authorized campaign work in Organizer Studio. Saving a draft and publishing changes are separate actions.</p>
            </div>
          </li>
        </ol>
        <Link href="/organizer/connect-atx-elite">Open Organizer Studio<Arrow/></Link>
      </section>
      <section
        id="flagship"
        tabIndex={-1}
        className={`${s.container} ${s.flagship}`}
        aria-labelledby="flagship-title"
      >
        <FeaturedCampaignMedia />
        <div className={s.flagshipFeatureCopy}>
          <p className={s.eyebrow}>Featured campaign</p>
          <h2 id="flagship-title">Connect ATX Elite</h2>
          <p className={s.flagshipLocation}>Austin, Texas · Youth basketball</p>
          <p>A real program, a shared season fund, and a clear mission: help more Austin athletes stay with their teams.</p>
          <Link className={s.flagshipFeatureLink} href="/c/connect-atx-elite">
            View the Connect ATX Elite campaign<Arrow/>
          </Link>
        </div>
      </section>
      <div className={`${s.container} ${s.supportClose}`}><section id="questions" tabIndex={-1} className={s.questions} aria-labelledby="questions-title"><h2 id="questions-title">Frequently asked questions</h2><div className={s.faqList}>{QUESTIONS.map(([question,answer])=><details key={question}><summary>{question}<span className={s.faqIndicator} aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section><section className={s.closing} aria-labelledby="closing-title"><h2 id="closing-title">Make your next campaign yours.</h2><p>Tell us about your organization, what you want to fund, and when you hope to launch.</p><button type="button" className={s.primary} onClick={()=>request()}>Request a walkthrough<Arrow/></button><small>No charge to inquire. Setup, pricing and scope confirmed before launch.</small></section></div>
    </main><footer className={s.footer}><div className={`${s.container} ${s.footerTop}`}><div><Brand light/></div><nav aria-label="Platform footer"><h2 className={s.footerGroupTitle}>Platform</h2><a href="#platform">Campaign Studio</a><Link href="/c/connect-atx-elite">Flagship campaign</Link></nav><nav aria-label="Support footer"><h2 className={s.footerGroupTitle}>Support</h2><button type="button" onClick={()=>request("Agency inquiry")}>Agency inquiries</button><button type="button" onClick={()=>request("Platform support")}>Platform support</button><Link href="/organizer/connect-atx-elite">Organizer sign in</Link></nav><nav aria-label="Information footer"><h2 className={s.footerGroupTitle}>Information</h2><Link href="/privacy">Privacy information</Link><Link href="/terms">Website terms</Link><Link href="/contact">Contact</Link><a href="#top">Back to top ↑</a></nav></div><div className={`${s.container} ${s.footerBottom}`}>© {year} FutureFunded</div></footer>
    {inquiry&&<HomeDialog title="Contact FutureFunded" close={close}><HomeInquiry availability={inquiryAvailability} purpose={inquiry} onComplete={close}/></HomeDialog>}
  </div>;
}

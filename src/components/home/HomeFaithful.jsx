"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { ArrowRight, Check, List, PencilSimple, ShareNetwork, Target, X } from "./CanvasIcons";
import s from "./HomeFaithful.module.css";

const MEDIA = "/media/futurefunded/home-obsidian-v2/";
const LEGACY = "/media/futurefunded/canvas-v31/";
const CAMPAIGN = "/c/connect-atx-elite";
const AUDIENCES = [
  { id: "schools", label: "Education", name: "Rivermere School", title: "Creative opportunities for every student.", priority: "Art supplies and equipment", story: "Help make creative opportunities more accessible to every student.", image: MEDIA + "school-art.webp", alt: "Illustrative students painting in an art classroom", mark: "R" },
  { id: "teams", label: "Teams & clubs", name: "Your community club", title: "More opportunity. Every season.", priority: "Travel and participation", story: "Bring the season together with support for equipment, travel, and participation.", image: LEGACY + "teams.webp", alt: "Illustrative team and club activities", mark: "C" },
  { id: "nonprofits", label: "Nonprofits", name: "Neighborhood Collective", title: "Everyday support. A stronger community.", priority: "Program supplies", story: "Help provide the supplies and resources behind our community programs.", image: LEGACY + "nonprofits.webp", alt: "Illustrative nonprofit community activities", mark: "N" },
  { id: "faith", label: "Faith & community", name: "Open Door Community", title: "A place for people to come together.", priority: "Community activities", story: "Support the shared spaces, activities, and resources that bring neighbors together.", image: LEGACY + "faith.webp", alt: "Illustrative faith and community program", mark: "O" },
];
const WORKFLOWS = [["brand", "Create"], ["support", "Activate support"], ["review", "Review"]];
const COLORS = [ ["#6F1726", "Burgundy"], ["#AD401E", "Burnt orange"], ["#F4B942", "Amber"], ["#252525", "Graphite"], ["#136653", "Forest green"] ];
const INITIAL_PACKAGES = [
 {name:"Supporting Sponsor",details:"Help provide the supplies that keep a program moving."},
 {name:"Community Partner",details:"Support shared activities and wider participation."},
 {name:"Season Partner",details:"Help sustain a program across its season or next chapter."}
];
function Arrow() { return <ArrowRight size={18} />; }
function foreground(hex) {
  const rgb = hex.replace("#", "").match(/.{2}/g)?.map(v => parseInt(v, 16) / 255);
  if (!rgb || rgb.length !== 3 || rgb.some(Number.isNaN)) return "#FFFFFF";
  const linear = rgb.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722 > .179 ? "#151515" : "#FFFFFF";
}
function Brand({ inverted = false }) { return <a className={`${s.brand} ${inverted ? s.brandInverted : ""}`} href="#top" aria-label="FutureFunded home"><svg className={s.brandMark} viewBox="0 0 52 36" width="44" height="30" aria-hidden="true" focusable="false"><path fill="currentColor" d="M0 0h25v8H9v7h13v8H9v13H0z"/><path fill="#F4B942" d="M27 0h25v8H36v7h13v8H36v13h-9z"/></svg><span>FutureFunded</span></a>; }
function Modal({ title, children, close }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current, old = document.body.style.overflow;
    if (!el.open) el.showModal();
    document.body.style.overflow = "hidden";
    return () => { if (el.open) el.close(); document.body.style.overflow = old; };
  }, []);
  return <dialog ref={ref} className={s.modal} aria-labelledby="home-dialog-title" onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) close(); }}><div className={s.modalHeading}><h2 id="home-dialog-title">{title}</h2><button type="button" onClick={close} className={s.close} aria-label="Close dialog"><X size={22} /></button></div>{children}</dialog>;
}
function Inquiry({ availability, purpose }) { const [state, setState] = useState(''), [error, setError] = useState(''); const request = useRef(null); async function submit(e) { e.preventDefault(); if (state === 'pending')
    return; setState('pending'); setError(''); const form = new FormData(e.currentTarget); const body = { requestId: undefined, name: form.get('name'), email: form.get('email'), organization: form.get('organization'), organizationType: form.get('organizationType'), purpose: form.get('purpose'), message: form.get('message'), consent: form.get('consent') === 'on', website: '' }; const fingerprint = JSON.stringify({ ...body, requestId: undefined }); if (!request.current || request.current.fingerprint !== fingerprint) request.current = { id: crypto.randomUUID(), fingerprint }; body.requestId = request.current.id; try {
    const response = await fetch('/api/platform/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
    const data = await response.json();
    if (!response.ok || data.ok !== true)
        throw Error(data.message || 'The server did not confirm your request.');
    setState('sent');
}
catch (err) {
    setError(err.message || 'Unable to save your request. Please try again.');
    setState('');
} } return state === 'sent' ? <p role="status">Your request was saved. Thank you for sharing your mission.</p> : <form className={s.form} onSubmit={submit}><p>Tell us about your organization and what you want to make possible.</p>{!availability.available && <p role="status">Inquiries are currently unavailable. Please try again later.</p>}{availability.mode === 'local-preview' && <p className={s.notice}>Local preview: requests are stored on this development computer. No email is sent.</p>}<div className={s.formGrid}><label>Your name<input name="name" required minLength={2} maxLength={100} autoComplete="name"/></label><label>Email<input name="email" type="email" required maxLength={254} autoComplete="email"/></label><label>Organization<input name="organization" required minLength={2} maxLength={140}/></label><label>Organization type<select aria-label="Organization type" name="organizationType" required defaultValue=""><option value="" disabled>Select an organization type</option>{['School or PTA', 'Team or club', 'Nonprofit', 'Church or community', 'Agency', 'Other'].map(v => <option key={v}>{v}</option>)}</select></label></div><label>Request purpose<select aria-label="Request purpose" name="purpose" defaultValue={purpose}>{['Early access', 'Agency inquiry', 'Platform support', 'Privacy request'].map(v => <option key={v}>{v}</option>)}</select></label><label>What are you planning?<textarea name="message" rows={3} maxLength={1600}/></label><label className={s.consent}><input type="checkbox" name="consent" required/>I agree to have these details used to review and respond to this request.</label><p className={s.notice}>This does not create an account, publish a campaign, authorize payment, or subscribe you to marketing. Please leave out sensitive information about children.</p>{error && <p role="alert">{error}</p>}<button className={s.primary} disabled={state === 'pending' || !availability.available}>{state === 'pending' ? 'Saving…' : 'Discuss your campaign'}<Arrow /></button></form>; }

function WorkflowTabs({ value, onChange, prefix }) {
  function keys(e, i) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? WORKFLOWS.length - 1 : (i + (e.key === "ArrowRight" ? 1 : WORKFLOWS.length - 1)) % WORKFLOWS.length;
    onChange(WORKFLOWS[next][0]);
    document.getElementById(`${prefix}-${WORKFLOWS[next][0]}`)?.focus();
  }
  return <><label className={s.mobileWorkflow}>Explore the workspace<select aria-label="Explore the workspace" value={value} onChange={e => onChange(e.target.value)}>{WORKFLOWS.map(([id,label]) => <option value={id} key={id}>{label}</option>)}</select></label><div className={s.tabs} role="tablist" aria-label="Demo workflows">{WORKFLOWS.map(([id, label], i) => <button type="button" key={id} id={`${prefix}-${id}`} role="tab" aria-selected={value === id} aria-controls={`${prefix}-panel`} tabIndex={value === id ? 0 : -1} onClick={() => onChange(id)} onKeyDown={e => keys(e, i)}><span className={s.tabNumber}>{String(i + 1).padStart(2,"0")}</span>{label}</button>)}</div></>;
}
function CampaignPreview({ audience, draft, logo, preview, large = false }) {
  return <div className={`${s.campaignPreview} ${large ? s.largePreview : ""}`} style={{ "--tenant-color": draft.color, "--tenant-foreground": foreground(draft.color) }}>
    <div className={s.tenantIdentity}>{logo ? <img src={logo} alt="Uploaded organization logo preview" width="32" height="32" /> : <span className={s.tenantMark} aria-hidden="true">{audience.mark}</span>}<strong>{draft.name || "Your organization"}</strong></div>
    <img className={s.schoolPhoto} src={audience.image} width="1200" height="800" alt={audience.alt} loading="lazy" />
    <div className={s.campaignBody}><h3>{draft.title || "Your campaign title"}</h3><p className={s.campaignSummary}>{draft.story || "Your campaign story will appear here."}</p><div className={s.fundingPreview}><span>FUNDING PRIORITY</span><strong>{draft.priority || "Describe your funding priority"}</strong></div><div className={s.previewBottom}><span>Campaign example</span><span className={s.previewCaption}>Changes appear as you edit.</span></div></div>
  </div>;
}
function ShareTools({ canonicalCampaignUrl, compact = false }) {
 const origin = useSyncExternalStore(() => () => {}, () => window.location.origin, () => "");
 const [status,setStatus]=useState("");
 let url="";
 try {
  const parsed=new URL(canonicalCampaignUrl || CAMPAIGN,origin || undefined);
  if(["http:","https:"].includes(parsed.protocol)&&!parsed.username&&!parsed.password)url=parsed.href;
 } catch {}
 const local=url && ["localhost","127.0.0.1","[::1]"].includes(new URL(url).hostname);
 const id=compact ? "studio-campaign-link" : "featured-campaign-link";
 async function copy(){
  try{await navigator.clipboard.writeText(url);setStatus("Campaign link copied.");}
  catch{setStatus("Select the link and copy it manually.");}
 }
 return <div className={`${s.shareTools} ${compact ? s.shareCompact : ""}`} data-has-url={Boolean(url)}>
  <div className={s.shareContent}>
   <h3>Campaign sharing</h3>
   <p>One destination for supporters, sponsors, and the wider community.</p>
   <div className={s.copyRow}>
    <label className={s.srOnly} htmlFor={id}>Featured campaign link</label>
    <input id={id} value={url} placeholder="Preparing campaign link…" readOnly onFocus={e=>e.currentTarget.select()}/>
    <button type="button" className={s.primary} disabled={!url} onClick={copy}>Copy</button>
   </div>
   {url && <a className={s.emailLink} href={`mailto:?subject=${encodeURIComponent("Connect ATX Elite campaign")}&body=${encodeURIComponent(url)}`}><ShareNetwork size={17}/>Email<Arrow/></a>}
   {local && <small className={s.localShareNote}>Local preview link · Opens on this computer.</small>}
   <p className={s.shareStatus} role="status">{status}</p>
  </div>
  {url && <div className={s.qr}><QRCodeSVG value={url} size={88} marginSize={4} level="M" title={local ? "Local campaign preview QR" : "Featured campaign QR"}/><span>{local ? "Local preview QR" : "Campaign QR"}</span></div>}
 </div>;
}
function SponsorEditor({ packages, setPackages, selected, setSelected }) {
  return <form className={s.sponsorEditor} onSubmit={e => { e.preventDefault(); setSelected(-1); }}><h3>Shape your sponsor packages.</h3><p>Try editing an example package. Nothing is published.</p><label>Package<select value={selected < 0 ? 0 : selected} onChange={e => setSelected(Number(e.target.value))}>{packages.map((p, i) => <option key={i} value={i}>{p.name || `Package ${i + 1}`}</option>)}</select></label><label>Package name<input maxLength={80} value={packages[Math.max(0, selected)].name} onChange={e => setPackages(packages.map((p, i) => i === Math.max(0, selected) ? { ...p, name: e.target.value } : p))} /></label><label>Package details<textarea rows={3} maxLength={400} value={packages[Math.max(0, selected)].details} onChange={e => setPackages(packages.map((p, i) => i === Math.max(0, selected) ? { ...p, details: e.target.value } : p))} /></label><button className={s.primary} type="submit">Keep in this demo<Check size={18} /></button><small>Details and any recognition are agreed with the organizer.</small></form>;
}
function Studio({ audience, draft, update, logo, setLogo, tab, setTab, prefix, preview, contact, packages, setPackages, canonicalCampaignUrl }) {
  const [notice, setNotice] = useState("");
  const [createView, setCreateView] = useState("brand");
  function upload(e) {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) { setNotice("Choose a PNG, JPEG, or WebP image up to 2 MB."); return; }
    setLogo(URL.createObjectURL(file)); setNotice("Logo added to this session preview. It has not been uploaded.");
  }
  return <div className={s.studio}>
    <WorkflowTabs value={tab} onChange={setTab} prefix={prefix} />
    <div className={s.studioBody} data-workflow={tab}><div className={s.panel} role="tabpanel" id={`${prefix}-panel`} aria-label={WORKFLOWS.find(([id]) => id === tab)?.[1]} tabIndex={0}>
      {tab === "brand" && <><div className={s.editorIntro}><h3>Make it yours.</h3><span>Demo changes stay in this browser.</span></div><div className={s.createSwitch} aria-label="Campaign editing tools">{[["brand","Identity"],["story","Story"],["needs","Funding"]].map(([id,label])=><button type="button" key={id} aria-pressed={createView === id} onClick={()=>setCreateView(id)}>{label}</button>)}</div></>}
      {tab === "brand" && createView === "brand" && <div className={s.brandEditor}><label>Organization name<input value={draft.name} maxLength={100} onChange={e => update({ name: e.target.value })} /></label><label>Campaign title<input value={draft.title} maxLength={110} onChange={e => update({ title: e.target.value })} /></label><details className={s.logoRow}><summary className={s.fieldLabel}>Add organization logo (optional)</summary><div>{logo ? <img src={logo} alt="Selected organization logo" width="48" height="48" /> : <span className={s.uploadMark} aria-hidden="true" style={{ color: draft.color }}>{audience.mark}</span>}<label className={s.fileLabel}>Choose image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} aria-label="Upload organization logo" /></label>{logo && <button type="button" onClick={() => setLogo(null)} className={s.textLink}>Remove</button>}</div></details><fieldset className={s.palette}><legend>Choose a campaign color</legend><div>{COLORS.map(([hex, name]) => <button type="button" key={hex} aria-label={`Use ${name} campaign color`} aria-pressed={draft.color.toLowerCase() === hex.toLowerCase()} style={{ background: hex, color: foreground(hex) }} onClick={() => update({ color: hex })}>{draft.color.toLowerCase() === hex.toLowerCase() && <Check size={19} />}</button>)}<label className={s.customColor}><span>Custom</span><input type="color" aria-label="Custom campaign color" value={draft.color} onChange={e => update({ color: e.target.value })} /></label></div></fieldset><p className={s.notice} role="status">{notice || "Illustrative Studio · You aren't publishing or accepting payments."}</p></div>}
      {tab === "brand" && createView === "story" && <div className={s.workflowContent}><h3>Tell your story.</h3><label htmlFor={`${prefix}-headline`}>Campaign headline<input id={`${prefix}-headline`} aria-label="Sample campaign headline" value={draft.title} maxLength={110} onChange={e => update({ title: e.target.value })} /></label><label>Campaign story<textarea rows={4} maxLength={1000} value={draft.story} onChange={e => update({ story: e.target.value })} /></label><p className={s.notice}>Try a different headline. The preview changes with you.</p></div>}
      {tab === "brand" && createView === "needs" && <div className={s.workflowContent}><h3>Make the need clear.</h3><label>Funding priority<input value={draft.priority} maxLength={100} onChange={e => update({ priority: e.target.value })} /></label><label>What will support make possible?<textarea rows={4} maxLength={1000} value={draft.story} onChange={e => update({ story: e.target.value })} /></label><p className={s.notice}>Priorities explain a shared campaign fund; this demo does not create restricted funds.</p></div>}
      {tab === "support" && <div className={s.workflowContent}><h3>Bring support together.</h3><div className={s.inlinePackages}>{packages.map((p, i) => <label key={i}>Example package {i + 1}<input maxLength={80} value={p.name} onChange={e => setPackages(packages.map((item, j) => i === j ? { ...item, name: e.target.value } : item))} /></label>)}</div><ShareTools compact canonicalCampaignUrl={canonicalCampaignUrl} /></div>}
      {tab === "review" && <div className={s.workflowContent}><h3>Review before sharing.</h3><ul className={s.readiness}><li><Check size={19} />{draft.title.trim() ? "Campaign title added" : "Add a campaign title"}</li><li><Check size={19} />{draft.priority.trim() ? "Funding priority added" : "Add a funding priority"}</li><li><Check size={19} />Brand color selected</li><li className={s.reviewWarning}>Organizer contact needs review</li></ul><p className={s.notice}>Illustrative checks only. This demo cannot publish a campaign or verify launch readiness.</p><button className={s.secondary} type="button" onClick={contact}>Discuss your setup<Arrow /></button></div>}
    </div><div className={s.livePreview}><div className={s.previewLabel}><span>Public campaign · Live preview</span><button type="button" onClick={preview} aria-label="Open illustrative campaign preview">Open preview<Arrow /></button></div><CampaignPreview audience={audience} draft={draft} logo={logo} preview={preview} /></div></div>
  </div>;
}
/** @param {{year?:number,givingOpen?:boolean,inquiryAvailability?:{available:boolean,mode:string},canonicalCampaignUrl?:string|null}} props */
export function HomeFaithful({ year = 2026, inquiryAvailability = { available: false, mode: "unavailable" }, canonicalCampaignUrl = null, givingOpen = false }) {
  const [audienceId, setAudienceId] = useState("schools");
  const [drafts, setDrafts] = useState(() => Object.fromEntries(AUDIENCES.map(a => [a.id, { name: a.name, title: a.title, story: a.story, priority: a.priority, color: "#6F1726" }])));
  const [logos, setLogos] = useState({});
  const [menu, setMenu] = useState(false), [modal, setModal] = useState(null), [purpose, setPurpose] = useState("Early access"), [tab, setTab] = useState("brand");
  const [packages, setPackages] = useState(() => INITIAL_PACKAGES.map(item => ({ ...item })));
  const [selectedPackage, setSelectedPackage] = useState(-1);
  const invoker = useRef(null), menuButton = useRef(null), objectUrls = useRef(new Set());
  const audience = AUDIENCES.find(a => a.id === audienceId), draft = drafts[audienceId], logo = logos[audienceId] || null;
  useEffect(() => { const urls = objectUrls.current; return () => { urls.forEach(url => URL.revokeObjectURL(url)); urls.clear(); }; }, []);
  const update = changes => setDrafts(prev => ({ ...prev, [audienceId]: { ...prev[audienceId], ...changes } }));
  function setLogo(url) { if (url) objectUrls.current.add(url); const previous = logos[audienceId]; if (previous) { URL.revokeObjectURL(previous); objectUrls.current.delete(previous); } setLogos(prev => ({ ...prev, [audienceId]: url })); }
  function show(kind) { if (!modal) invoker.current = menu ? menuButton.current : document.activeElement; setModal(kind); }
  function close() { setModal(null); requestAnimationFrame(() => invoker.current?.focus()); }
  function contact(value = "Early access") { setPurpose(value); show("inquiry"); }
  function preview() { show("preview"); }
  function audienceKeys(e, i) { if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return; e.preventDefault(); const next = e.key === "Home" ? 0 : e.key === "End" ? 3 : (i + (e.key === "ArrowRight" ? 1 : 3)) % 4; setAudienceId(AUDIENCES[next].id); document.getElementById(`audience-${AUDIENCES[next].id}`)?.focus(); }
  const studioProps = { audience, draft, update, logo, setLogo, tab, setTab, preview, contact: () => contact(), packages, setPackages, canonicalCampaignUrl };
  const questions = [
    ["What is FutureFunded?", "A fundraising software platform designed to connect an organization's brand, campaign story, funding priorities, sponsor pathways, and supporter experience."],
    ["How does Campaign Studio work?", "Choose an organization example, edit its details or funding priority, and watch the public campaign preview update. This demonstration doesn't publish a campaign."],
    ["Can we use our own organization branding?", "This demo lets you explore organization names, campaign copy, logo previews, and campaign colors. Production onboarding and feature availability are confirmed separately."],
    ["What about pricing, payments, and launch?", "Public pricing has not been announced. Live payments, receipts, branded domains, and launch certification are separate from this homepage design. Details are confirmed before launch."],
  ];
  return <div className={s.page} id="top" data-home-version="compact-flagship-v2-next"><a className={s.skip} href="#main">Skip to content</a>
    <header className={s.header} onKeyDown={e => { if (e.key === "Escape") { setMenu(false); menuButton.current?.focus(); } }}><div className={s.headerInner}><Brand /><nav className={s.desktopNav} aria-label="Main navigation"><a href="#platform">Platform</a><a href="#audiences">Solutions</a><a href="#support">Capabilities</a><a href="#questions">FAQs</a><a href="#campaigns">Flagship</a></nav><div className={s.headerActions}><Link className={s.signIn} href="/organizer/connect-atx-elite">Sign in</Link><button type="button" className={s.headerCta} onClick={() => contact()}>Request a walkthrough<Arrow /></button><button type="button" ref={menuButton} className={s.menu} aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="home-mobile-nav" onClick={() => setMenu(!menu)}>{menu ? <X size={22} /> : <List size={22} />}</button></div></div>{menu && <nav id="home-mobile-nav" className={s.mobileMenu} aria-label="Mobile navigation"><a href="#platform" onClick={() => setMenu(false)}>Platform</a><a href="#audiences" onClick={() => setMenu(false)}>Solutions</a><a href="#support" onClick={() => setMenu(false)}>Capabilities</a><a href="#questions" onClick={() => setMenu(false)}>FAQs</a><a href="#campaigns" onClick={() => setMenu(false)}>Flagship</a><Link href="/organizer/connect-atx-elite">Organizer sign in</Link><button type="button" onClick={() => { setMenu(false); contact(); }}>Request a walkthrough<Arrow /></button></nav>}</header>
    <main id="main" tabIndex={-1}>
      <section className={`${s.hero} ${s.container}`} aria-labelledby="hero-title"><div className={s.heroCopy}><p className={s.eyebrow}>FUTUREFUNDED / FUNDRAISING OPERATING SYSTEM</p><h1 id="hero-title">Your mission.<br /><span className={s.heroAccent}>A system to<br className={s.heroBreak} /> fund it.</span></h1><p className={s.lead}>Build the campaign. Shape your organization&apos;s story. Bring giving, sponsor pathways, and sharing together in one connected workspace.</p><div className={s.heroActions}><a className={s.primary} href="#platform">Explore Campaign Studio<Arrow /></a><Link href={CAMPAIGN} className={s.textLink}>See the flagship campaign<Arrow /></Link></div><p className={s.heroNote}><span aria-hidden="true">●</span> Interactive example · No account or payment required</p></div>
      <figure className={s.heroFigure}><div className={s.laptop}><img className={s.laptopFrame} src={MEDIA + "laptop.webp"} width="1564" height="1006" alt="" loading="eager" fetchPriority="high" /><div className={s.laptopScreen}><div className={s.deviceBar}><img src={MEDIA + "ff-mark.webp"} width="22" height="15" alt="" loading="eager" /><strong>Campaign Studio</strong><span>Illustrative workspace</span></div><div className={s.deviceContent}><div className={s.deviceEditor}><span className={s.heroTaskLabel}>ONE CONNECTED WORKSPACE</span><b>Make the need clear.</b><span>Organization</span><div className={s.heroOrganization}>{draft.name}</div><span>Funding priority</span><div className={s.heroPriority}><Target size={20}/><strong>{draft.priority}</strong></div><span className={s.deviceAction}><Check size={14}/> Reflected in the campaign</span></div><div className={s.devicePreview} style={{ "--tenant-color": draft.color, "--tenant-foreground": foreground(draft.color) }}><span className={s.devicePreviewLabel}>Public campaign · Example</span><div className={s.deviceTenant}>{draft.name}</div><img src={audience.image} width="1200" height="800" alt={audience.alt} loading="eager" /><h3>{draft.title}</h3></div></div></div></div><figcaption>An organizer workspace connected to the public campaign</figcaption></figure>
      </section>
      <div id="audiences" className={`${s.audienceTabs} ${s.container}`} role="tablist" aria-label="Organization examples">{AUDIENCES.map((a, i) => <button key={a.id} type="button" role="tab" id={`audience-${a.id}`} aria-selected={audienceId === a.id} aria-controls="organization-example" tabIndex={audienceId === a.id ? 0 : -1} onClick={() => setAudienceId(a.id)} onKeyDown={e => audienceKeys(e, i)}>{a.label}</button>)}</div>
      <section id="platform" className={`${s.platform} ${s.container}`} aria-labelledby="platform-title"><h2 id="platform-title">One workspace. Built around your organization.</h2><p className={s.sectionIntro}>Make the campaign yours, see it take shape, and prepare to bring people in.</p><div role="tabpanel" id="organization-example" aria-labelledby={`audience-${audienceId}`}><Studio {...studioProps} prefix="inline" /></div></section>
      <section id="support" className={`${s.supportSection} ${s.container}`} aria-labelledby="support-title"><h2 id="support-title">More than a donation page.</h2><p className={s.supportIntro}>Connect sponsorship conversations and campaign sharing to the same public destination.</p><div className={s.supportGrid}><div className={s.sponsors}><h3>Sponsor pathways</h3><p>Set clear ways for businesses and community partners to help.</p><div className={s.sponsorRows}>{packages.map((p, i) => <div key={i}><div className={s.packageCopy}><strong>{p.name || `Package ${i + 1}`}</strong><span>{p.details}</span></div><span className={s.sponsorAmount}>{["$300", "$750", "$1,500"][i]} · sample</span><button type="button" className={s.edit} aria-label={`Edit ${p.name || `package ${i + 1}`}`} onClick={() => { setSelectedPackage(i); show("sponsor"); }}><PencilSimple size={17} />Edit</button></div>)}</div><small>Sample packages · Terms and recognition require agreement with the organizer.</small></div><ShareTools canonicalCampaignUrl={canonicalCampaignUrl} /></div></section>
      <section id="campaigns" className={`${s.featured} ${s.container}`} aria-label="Flagship campaign example"><img src="/media/futurefunded/compact-v2/connect-elite.webp" width="1000" height="600" alt="Connect ATX Elite program archive photograph" loading="lazy" /><div><span>BUILT FOR A REAL PROGRAM</span><h2>Connect ATX Elite <small>· Austin, Texas</small></h2><p>One shared campaign experience—team story, funding needs, sponsorship, and supporter action.</p><Link href={CAMPAIGN}>View campaign preview<Arrow /></Link></div></section>
      <section id="questions" className={`${s.questions} ${s.container}`} aria-labelledby="questions-title"><div className={s.faq}><h2 id="questions-title">Good questions. Clear answers.</h2>{questions.map(([q, a]) => <details key={q}><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div><div className={s.invitation}><h2>Give your mission a system worthy of the work.</h2><p>See how FutureFunded can reflect your organization and support its fundraising effort.</p><button type="button" className={s.primary} onClick={() => contact()}>Request a walkthrough<Arrow /></button></div></section>
    </main>
    <footer className={s.footer}><div className={s.container}><div className={s.footerTop}><Brand inverted /><p>Fundraising software for the people behind the mission.</p></div><div className={s.footerLinks}><nav aria-label="Platform links"><h2>Platform</h2><a href="#platform">Campaign Studio</a><a href="#support">Capabilities</a><button type="button" onClick={() => { setTab("review"); document.getElementById("platform")?.scrollIntoView({ behavior: "auto" }); }}>How it works</button></nav><nav aria-label="Solutions links"><h2>Solutions</h2>{AUDIENCES.map(a => <button type="button" key={a.id} onClick={() => { setAudienceId(a.id); document.getElementById("audiences")?.scrollIntoView({ behavior: "auto" }); }}>{a.label}</button>)}</nav><nav aria-label="Support links"><h2>Support</h2><button type="button" onClick={() => contact("Platform support")}>Contact</button><a href="#questions">Common questions</a><Link href="/organizer/connect-atx-elite">Organizer sign in</Link></nav><nav aria-label="Information links"><h2>Information</h2><button type="button" onClick={() => show("privacy")}>Privacy information</button><button type="button" onClick={() => show("information")}>Platform information</button></nav></div><div className={s.footerBottom}><small>© {year} FutureFunded. Built for the people behind the mission.</small><a href="#top">Back to top</a></div></div></footer>
    {modal && <Modal title={modal === "preview" ? "Your campaign, taking shape." : modal === "inquiry" ? "Let’s start with your mission." : modal === "sponsor" ? "Example sponsor package" : modal === "privacy" ? "Privacy & contact" : "Clear from the start."} close={close}>
      {modal === "preview" ? <div className={s.previewModal}><CampaignPreview audience={audience} draft={draft} logo={logo} large preview={close} /><p>{draft.priority}</p><p className={s.notice}>Illustrative campaign. No gifts are collected and no changes are published here.</p><button type="button" className={s.secondary} onClick={close}>Return to the workspace<Arrow /></button></div>
      : modal === "sponsor" ? <SponsorEditor packages={packages} setPackages={setPackages} selected={selectedPackage} setSelected={v => { setSelectedPackage(v); if (v === -1) close(); }} />
      : modal === "inquiry" ? <Inquiry availability={inquiryAvailability} purpose={purpose} />
      : <div className={s.information}><p>{modal === "privacy" ? "Platform inquiries use your name, email, organization, request purpose, and message to review and respond to your request. This does not subscribe you to marketing, authorize payment, or publish a campaign. Logo images in the demo remain on your device for this page session." : "The organization examples and Studio are session demonstrations. Changes are not published. Public plans, fees, setup, and available capabilities are confirmed before launch. Connect ATX Elite opens the existing campaign, with its own giving details and policies."}</p><p>{inquiryAvailability.mode === "local-preview" ? "This development preview stores inquiries locally on the computer running the application. No inquiry email is sent." : "When inquiries are available publicly, they use the configured platform database. There is no automatic marketing subscription or inquiry email delivery."}</p><p>{givingOpen ? "The featured campaign reports live giving availability; see its current details." : "The homepage does not certify that live giving is available. Check the featured campaign for its current status."}</p><button type="button" className={s.primary} onClick={() => contact(modal === "privacy" ? "Privacy request" : "Platform support")}>Contact FutureFunded<Arrow /></button></div>}
    </Modal>}
  </div>;
}

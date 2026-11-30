"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { PencilSimple, ShareNetwork, ArrowUpRight } from './CanvasIcons';
import { organizationShareLink, copyShareLink } from './home-support-model.mjs';
import s from './HomeSupportRow.module.css';
const subscribe = () => () => {};
const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

export function HomeSupportRow({ audience, organization, packages, changePackages, canonicalCampaignUrl, example }) {
  const origin = useSyncExternalStore(subscribe, () => process.env.NODE_ENV === 'development' ? window.location.origin : '', () => '');
  const { url, local } = organizationShareLink(canonicalCampaignUrl, origin, audience);
  const [editing, setEditing] = useState(null), [status, setStatus] = useState(''), [busy, setBusy] = useState(false), [shareOpen,setShareOpen]=useState(false);
  const hasDeviceShare=useSyncExternalStore(subscribe,()=>typeof navigator.share==='function',()=>false);
  const shareName=example?.name || 'Connect ATX Elite';
  const shareTitle=audience==='teams'?shareName:`${shareName} · FutureFunded example`;
  const link = useRef(null), qr = useRef(null), editButtons = useRef([]);
  const [packageStatus, setPackageStatus] = useState('');
  // An editor belongs to the organization where it was opened.
  const selected = editing?.audience === audience ? editing.index : -1;
  useEffect(() => {
    if (selected >= 0) document.getElementById(`sponsor-editor-${selected}`)?.querySelector('input')?.focus();
  }, [selected]);
  function closeEditor(index) { setEditing(null); requestAnimationFrame(() => editButtons.current[index]?.focus()); }
  function cancelEditor(index) {
    setPackageStatus('Changes canceled. Sample packages are unchanged.');
    closeEditor(index);
  }
  function openEditor(index) { setPackageStatus(''); setEditing({ audience, index }); }
  function save(event, index) {
    event.preventDefault();
    const form = new FormData(event.currentTarget), name = String(form.get('packageName')).trim(), amount = Number(form.get('sampleAmount'));
    if (!name) {
      const input = event.currentTarget.elements.namedItem('packageName');
      input.setCustomValidity('Enter a name for this sample package.');
      input.reportValidity();
      return;
    }
    if (!Number.isInteger(amount) || amount < 1 || amount > 1000000) {
      const input = event.currentTarget.elements.namedItem('sampleAmount');
      input.setCustomValidity('Enter a whole-dollar sample amount from 1 to 1,000,000.');
      input.reportValidity();
      return;
    }
    changePackages(packages.map((item, i) => i === index ? { name, amount } : item));
    setPackageStatus(`${name} updated in this temporary example. Nothing was saved or published.`);
    closeEditor(index);
  }
  async function copy() {
    const copied=await copyShareLink(link.current,navigator.clipboard,document);
    setStatus(copied?'Link copied.':'Link selected. Press Ctrl+C (or ⌘C) to copy.');
  }
  async function share() {
    setBusy(true);
    try { await navigator.share({title:shareTitle,text:audience==='teams'?'Explore the Connect ATX Elite campaign.':'Explore this organization example in FutureFunded.',url}); setStatus('Device share request completed.'); }
    catch (error) { setStatus(error.name==='AbortError'?'Sharing canceled.':'Device sharing unavailable. Use Copy or Email.'); }
    finally {setBusy(false);}
  }
  function download() {
    const svg = qr.current?.querySelector('svg');
    if (!svg) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml;charset=utf-8' });
    const asset = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = asset; a.download = `futurefunded-${audience}-qr.svg`; a.click();
    setTimeout(() => URL.revokeObjectURL(asset), 1000);
    setStatus('QR download requested.');
  }
  return <section id="support" className={s.section} aria-label="Sponsor pathways and sharing" data-support-row>
    <div className={s.grid}>
      <div className={s.sponsors}>
        <div className={s.moduleHeading}><h3>Sponsor pathways</h3><span>Sample packages</span></div>
        <p className={s.organization}>For <strong>{organization.trim() || 'Your organization'}</strong></p>
        <ul className={s.packages}>{packages.map((item,index)=><li key={index}>
          <div className={s.packageRow}><strong data-sponsor-name={index}>{item.name || `Package ${index+1}`}</strong><span data-sponsor-amount={index}>{money(item.amount)}<small>sample</small></span><button ref={el=>{editButtons.current[index]=el;}} type="button" aria-label={`Edit sponsor package ${index+1}`} aria-expanded={selected===index} aria-controls={selected === index ? `sponsor-editor-${index}` : undefined} onClick={()=>selected===index?cancelEditor(index):openEditor(index)}><PencilSimple size={16}/><span>Edit</span></button></div>
          {selected===index&&<form id={`sponsor-editor-${index}`} className={s.editor} onSubmit={event=>save(event,index)} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();cancelEditor(index);}}}><label>Package name<input name="packageName" defaultValue={item.name} required maxLength={80} onInput={event=>event.currentTarget.setCustomValidity('')}/></label><label>Sample amount ($)<input name="sampleAmount" type="number" min={1} max={1000000} step={1} defaultValue={item.amount} required onInput={event=>event.currentTarget.setCustomValidity('')}/></label><div><button type="submit">Apply to example</button><button type="button" onClick={()=>cancelEditor(index)}>Cancel</button></div></form>}
        </li>)}</ul>
        <p className={s.status} role="status" data-sponsor-status>{packageStatus}</p>
        <p className={s.note}>Examples only. Benefits and recognition are agreed with the organizer.</p>
      </div>
      <div className={s.sharing}>
        <div className={s.moduleHeading}><h3>{audience==='teams'?'Share the flagship':'Share this example'}</h3><span>{audience==='teams'?'Campaign link':'Example link'}</span></div>
        <div className={s.shareGrid}><div className={s.shareControls}><p className={s.shareIdentity} data-share-name>{shareName}</p><label htmlFor="platform-flagship-link">{audience==='teams'?'Campaign link':'Example link'}</label><div className={s.copyRow}><input ref={link} id="platform-flagship-link" value={url} readOnly onFocus={event=>event.currentTarget.select()} placeholder="Public link unavailable"/><button type="button" onClick={copy} disabled={!url}>Copy</button></div><div className={s.actions}><button type="button" onClick={()=>{setShareOpen(!shareOpen);setStatus('');}} aria-expanded={shareOpen} aria-controls={shareOpen ? "platform-share-options" : undefined} disabled={!url}><ShareNetwork size={17}/>Share options</button>{url && <a href={url}>{audience==='teams'?'Open campaign':'Open example'}<ArrowUpRight size={16}/></a>}</div>
          {shareOpen&&<div id="platform-share-options" className={s.shareOptions}><a href={`mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(url)}`}>Email this link<ArrowUpRight size={15}/></a><button type="button" onClick={copy}>Copy link</button>{hasDeviceShare&&<button type="button" onClick={share} disabled={busy}>{busy?'Opening…':'Use device sharing'}</button>}</div>}
        </div><div className={s.qr} ref={qr}>{url&&<QRCodeSVG value={url} size={96} marginSize={4} level="M" title={`${shareName} ${audience==='teams'?'campaign':'example'} QR`}/>}<button type="button" disabled={!url} onClick={download}>Download QR</button></div></div>
        <p className={s.note}>{!url ? 'A public example link is unavailable. ' : local ? 'Local link · Opens on this computer. ' : ''}{audience==='teams'?'Opens the flagship campaign.':'Opens the default example. Your session edits are not shared.'}</p><p className={s.status} role="status" aria-live="polite">{status}</p>
      </div>
    </div>
  </section>;
}

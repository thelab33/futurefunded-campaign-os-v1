"use client";
import { useState, useMemo, useEffect, useRef, Children, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { BuilderPreviewContext } from "./BuilderPreviewContext";
import { CampaignFlagshipPreview } from "@/components/campaign/CampaignFlagship";
import { CampaignExperience } from "@/components/campaign/CampaignExperience";
import { campaignWithDraftBrand, validPrimary, validAccent, type CampaignBrand } from "@/domain/organizer/campaign-brand";
import { campaignWithDraftCopy, type CampaignCopy } from "@/domain/organizer/campaign-copy";
import { campaignWithPrivateMedia, type PrivateMediaSlots } from "@/domain/organizer/campaign-media";
import type { Campaign } from "@/domain/campaigns/types";
import type { CampaignPresentationV1 } from "@/domain/campaigns/presentation-contract";
import styles from "./IntegratedCampaignBuilder.module.css";
export function IntegratedCampaignBuilder({campaign, presentation, brand, copy, media, children, flagship = false}: {campaign: Campaign; presentation: CampaignPresentationV1; brand: CampaignBrand; copy: CampaignCopy; media?: PrivateMediaSlots; children: ReactNode; flagship?: boolean}) {
 const [b,setB]=useState(brand); const [c,setC]=useState(copy); const [m,setM]=useState(media); const [device,setDevice]=useState("Desktop"); const [hideEditor,setHideEditor]=useState(false);
 const context=useMemo(()=>({update(section: "brand" | "identity", value: object){if(section==="brand") setB(value as CampaignBrand); else setC(value as CampaignCopy);}, media(slot: keyof PrivateMediaSlots,value: PrivateMediaSlots[keyof PrivateMediaSlots]){setM(old=>old ? {...old,[slot]:value}:old);}}),[]);
 const safeBrand={...b,primary:validPrimary(b.primary)?b.primary:brand.primary,accent:validAccent(b.accent)?b.accent:brand.accent};
 const branded=campaignWithDraftBrand(campaignWithDraftCopy(campaign,c),safeBrand);
 const preview=m?campaignWithPrivateMedia(branded,m,b.mark==="none"):branded;
 const projection: CampaignPresentationV1={...presentation,identity:{...presentation.identity,headline:preview.headline,subhead:preview.subhead,logo:preview.media?.logo??null,hero:preview.media?.hero??null},story:presentation.story?{...presentation.story,summary:c.storySummary}:null,giving:{...presentation.giving,checkoutReady:false,checkoutMode:"preview",details:null,purposes:[]},publicUrl:null};
 const [tab,setTab]=useState(0);
 const [mount,setMount]=useState<HTMLElement|null>(null);
 const frame=useRef<HTMLIFrameElement>(null);
 const stage=useRef<HTMLDivElement>(null);
 const [available,setAvailable]=useState(800); const [canvasHeight,setCanvasHeight]=useState(700);
 const [expanded,setExpanded]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=dialog.current;if(!el)return;if(el.open)el.close();if(expanded)el.showModal();else el.show();},[expanded]);
 useEffect(()=>{const el=stage.current;if(!el)return;const observer=new ResizeObserver(()=>{setAvailable(el.clientWidth);setCanvasHeight(el.clientHeight);});observer.observe(el);return ()=>observer.disconnect();},[]);
 useEffect(()=>{if(!expanded)return;const previous=document.body.style.overflow;document.body.style.overflow="hidden";return ()=>{document.body.style.overflow=previous;};},[expanded]);
 function prepare(){const doc=frame.current?.contentDocument;if(!doc)return;doc.documentElement.className=document.documentElement.className;doc.body.className=document.body.className;doc.body.style.margin="0";const target=doc.createElement("div");if(doc.body.querySelector("[data-ff-preview-root]")) return; target.setAttribute("data-ff-preview-root", "");doc.body.replaceChildren(target);setMount(target);}
 useEffect(()=>{prepare();},[]);
 useEffect(()=>{if(!mount)return;const doc=mount.ownerDocument;function sync(){doc.head.querySelectorAll("[data-ff-style]").forEach(el=>el.remove());document.head.querySelectorAll('style,link[rel="stylesheet"]').forEach(el=>{const clone=el.cloneNode(true) as HTMLElement;clone.setAttribute("data-ff-style", "");doc.head.appendChild(clone);});}sync();const observer=new MutationObserver(sync);observer.observe(document.head,{childList:true,subtree:true,characterData:true});return ()=>observer.disconnect();},[mount]);
 const width=device==="Mobile"?390:device==="Tablet"?768:1280;const scale=Math.min(1,Math.max(0.1,(available-24)/width));
 const panels=Children.toArray(children); const frameHeight=Math.max(1,Math.floor((canvasHeight-24)/scale));
 const workspace = <div className={`${styles.shell} ${expanded?styles.expanded:""}`}><header className={styles.top}><div><strong>Campaign designer</strong><small>Private preview · Checkout disabled</small></div><div><button type="button" onClick={()=>setHideEditor(v=>!v)}>{hideEditor?"Show editor":"Hide editor"}</button><button type="button" onClick={()=>{if(expanded && device==="Desktop")setDevice("Tablet");setExpanded(v=>!v);}}>{expanded?"Exit full screen":"Full screen"}</button><a href="?view=preview">Review &amp; publish →</a></div></header><div className={`${styles.layout} ${hideEditor?styles.canvasOnly:""}`}><div className={styles.controls} hidden={hideEditor}><nav className={styles.tabs} aria-label="Campaign editor sections">{["Brand","Story","Media"].map((label,i)=><button key={label} type="button" aria-pressed={tab===i} onClick={()=>setTab(i)}>{label}</button>)}</nav>{panels.map((panel,i)=><div className={styles.panel} key={i} hidden={tab!==i}>{panel}</div>)}</div><section className={styles.preview} aria-label="Private live campaign preview"><header className={styles.toolbar}><strong>Campaign preview</strong><div>{["Desktop","Tablet","Mobile"].map(label=><button key={label} type="button" aria-pressed={device===label} onClick={()=>setDevice(label)}>{label}</button>)}</div><small>{width}px viewport · {Math.round(scale*100)}% fit · Private preview</small></header><div ref={stage} className={styles.stage}><div style={{width:width*scale,height:frameHeight*scale,position:"relative",overflow:"hidden",margin:"0 auto"}}><iframe ref={frame} title="Private campaign preview" src="about:blank" onLoad={prepare} style={{position:"absolute",top:0,left:0,maxWidth:"none",width,height:frameHeight,transform:`scale(${scale})`,transformOrigin:"top left",border:0,background:"white"}} /></div></div>{!mount&&<p role="status">Preparing campaign preview…</p>}{mount&&createPortal(flagship ? <CampaignFlagshipPreview campaign={preview} showBrand /> : <CampaignExperience campaign={preview} presentation={projection} returned={false} cancelled={false} newsletterConfigured={false} studio="private-brand" view="overview" />,mount)}</section></div></div>;
 return <BuilderPreviewContext.Provider value={context}><dialog ref={dialog} className={`${styles.dialog} ${expanded?styles.modal:""}`} aria-label="Campaign Builder" onCancel={event=>{event.preventDefault();setExpanded(false);}}>{workspace}</dialog></BuilderPreviewContext.Provider>;
}

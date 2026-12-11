"use client";
import { useState, type ReactNode } from "react";
import styles from "./LaunchPreview.module.css";
export function LaunchPreview({children, controls, readinessHref, brandHref}: {children: ReactNode; controls: ReactNode; readinessHref: string; brandHref: string}) {
 const [tab,setTab]=useState("Preview");
 const [mobile,setMobile]=useState(false);
 return <section className={styles.studio}>
 <header className={styles.header}><div><small>CAMPAIGN PUBLICATION</small><h1>Launch Studio</h1><p>Review your saved campaign and manage public visibility.</p></div><a href={brandHref}>Edit brand &amp; media</a></header>
 <p className={styles.notice}>Private workspace · Publishing content does not activate real-money payments.</p>
 <nav className={styles.nav} aria-label="Launch workspace">{["Overview","Preview","Readiness","Publication"].map(item=><button key={item} type="button" aria-pressed={tab===item} onClick={()=>setTab(item)}>{item}</button>)}</nav>
 {tab==="Overview" && <section><h2>Prepare your campaign</h2><p>Review saved content and images, check service readiness, then authorize publication.</p><button type="button" onClick={()=>setTab("Preview")}>Review saved campaign</button></section>}
 {tab==="Readiness" && <section><h2>Operational readiness</h2><p>Check the existing service report for current availability. Service availability does not establish completed payments or receipt delivery.</p><a href={readinessHref}>Open service readiness report</a></section>}
 <div hidden={tab!=="Publication"} className={styles.controls}>{controls}</div>
 <div hidden={tab!=="Preview"}><div className={styles.toolbar}><div><h2>Supporter preview</h2><small>Saved content · Private preview</small></div><div className={styles.nav}><button type="button" aria-pressed={!mobile} onClick={()=>setMobile(false)}>Desktop</button><button type="button" aria-pressed={mobile} onClick={()=>setMobile(true)}>Mobile</button></div></div><p>Width preview within the workspace; verify actual device behavior separately.</p><div className={styles.viewport} data-mobile={mobile}>{children}</div></div>
 </section>;
}

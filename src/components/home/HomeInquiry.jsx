"use client";
// Inquiry transport is preserved; the native modal explicitly wraps its tab sequence.
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, X } from "./CanvasIcons";
import s from "./HomeSignature.module.css";
export function containHomeDialogFocus(event) {
  if (event.key !== "Tab") return;
  const dialog = event.currentTarget;
  const controls = Array.from(dialog.querySelectorAll('a[href],area[href],button,input,select,textarea,summary,iframe,[tabindex],[contenteditable="true"]')).filter(element =>
    element.tabIndex >= 0 && !element.matches(':disabled') && element.getAttribute('type') !== 'hidden' && !element.closest('[inert],[hidden],[aria-hidden="true"]') && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden'
  );
  const first = controls[0], last = controls[controls.length - 1];
  if (!first) { event.preventDefault(); dialog.focus({ preventScroll: true }); return; }
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === dialog || !dialog.contains(active))) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && (active === last || active === dialog || !dialog.contains(active))) { event.preventDefault(); first.focus(); }
}
export function HomeDialog({ title, children, close }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current, old = document.body.style.overflow, trigger = document.activeElement;
    if (!el.open) el.showModal();
    document.body.style.overflow = "hidden";
    return () => { if (el.open) el.close(); document.body.style.overflow = old; if (trigger instanceof HTMLElement && trigger !== document.body && trigger.isConnected) trigger.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={ref} tabIndex={-1} aria-modal="true" onKeyDown={containHomeDialogFocus} className={s.modal} aria-labelledby="home-dialog-title" onCancel={e => { e.preventDefault(); close(); }} onClick={event => {
    if (event.target !== event.currentTarget) return;
    const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) close();
  }}><div className={s.modalHeading}><h2 id="home-dialog-title">{title}</h2><button type="button" onClick={close} className={s.close} aria-label="Close dialog"><X size={22} /></button></div><div className={s.modalBody} data-inquiry-body>{children}</div></dialog>;
}

import dynamic from "next/dynamic";

export const HomeInquiry=dynamic(
 ()=>import("./InquiryBody18").then(m=>m.HomeInquiry),
 {
  loading:()=>(
   <p role="status" aria-live="polite">
    Loading contact form…
   </p>
  )
 }
);

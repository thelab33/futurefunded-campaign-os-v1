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
function Arrow() { return <ArrowRight size={18} />; }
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
export function HomeInquiry({ availability, purpose, onComplete }) {
  if (!availability.available) return <div className={s.inquiryUnavailable}>
    <p>Online inquiries are temporarily unavailable. Use the contact page to find the current ways to reach FutureFunded.</p>
    <a className={s.primary} href="/contact">View contact information <Arrow /></a>
  </div>;
  return <InquiryForm mode={availability.mode} purpose={purpose} onComplete={onComplete} />;
}

function InquiryForm({ mode, purpose, onComplete }) {
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [receiptMode, setReceiptMode] = useState(null);
  const [submittedPurpose, setSubmittedPurpose] = useState("");
  const formId = useId();
  const errorTarget = useRef(null);
  const request = useRef(null);
  const pending = useRef(false);
  const confirmationTarget = useRef(null);
  useEffect(() => {
    if (state === "sent") confirmationTarget.current?.focus();
  }, [state]);

  useEffect(() => {
    if (error) errorTarget.current?.focus();
  }, [error]);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const form = new FormData(event.currentTarget);
    const body = {
      name: form.get("name"), email: form.get("email"), organization: form.get("organization"),
      organizationType: form.get("organizationType"), purpose: form.get("purpose"),
      message: form.get("message"), consent: form.get("consent") === "on", website: "",
    };
    pending.current = true;
    setState("pending");
    setError("");
    try {
      const fingerprint = JSON.stringify(body);
      if (request.current?.fingerprint !== fingerprint) {
        request.current = { id: crypto.randomUUID(), fingerprint };
      }
      const response = await fetch("/api/platform/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, requestId: request.current.id }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.ok !== true) {
        setError(data?.message || "We couldn’t confirm your request. Try again.");
        setState("idle");
        return;
      }
      setReceiptMode(data.mode === "local-preview" ? "local-preview" : "received");
      setSubmittedPurpose(String(body.purpose));
      setConfirmation(data.mode === "local-preview"
        ? "Request saved on this device. No email was sent."
        : "Request received. We can follow up using the email you provided.");
      setState("sent");
    } catch {
      setError("We couldn’t confirm your request. Try again.");
      setState("idle");
    } finally {
      pending.current = false;
    }
  }

  return <>
    {state === "sent" && <section className={s.inquirySuccess} data-inquiry-success={receiptMode} aria-labelledby="inquiry-success-title">
      <div ref={confirmationTarget} tabIndex={-1} role="status" className={s.inquiryReceipt}>
        <h3 id="inquiry-success-title">{receiptMode === "local-preview" ? "Preview request saved" : "Request received"}</h3>
        <p>{confirmation}</p>
      </div>
      <p>Request purpose: <strong>{submittedPurpose}</strong></p>
      <p>{receiptMode === "local-preview"
        ? "This preview does not notify FutureFunded. Close this dialog to continue exploring."
        : "You can close this dialog and continue exploring. Your campaign example stays as you left it."}</p>
      {onComplete && <button type="button" className={s.primary} onClick={onComplete}>Return to the homepage<Arrow /></button>}
    </section>}
    {state !== "sent" && <form className={s.form} onSubmit={submit} aria-label="Organizer inquiry" aria-busy={state === "pending"} aria-describedby={`${formId}-intro ${formId}-privacy${error ? ` ${formId}-error` : ""}`}>
      <p id={`${formId}-intro`}>Share your organization, what you’re planning, and how we can reach you.</p>
      {mode === "local-preview" && <p className={s.notice}>Local preview. This request stays on this device and sends no email.</p>}
      <div className={s.formGrid}>
        <label>Your name<input name="name" required minLength={2} maxLength={100} autoComplete="name" readOnly={state === "pending"}/></label>
        <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email" readOnly={state === "pending"}/></label>
        <label>Organization<input name="organization" required minLength={2} maxLength={140} autoComplete="organization" readOnly={state === "pending"}/></label>
        <div className={s.formField}><label htmlFor={`${formId}-organization-type`}>Organization type</label><select id={`${formId}-organization-type`} name="organizationType" required defaultValue="" disabled={state === "pending"}>
          <option value="" disabled>Select an organization type</option>
          {["School or PTA", "Team or club", "Nonprofit", "Church or community", "Agency", "Other"].map(value => <option key={value}>{value}</option>)}
        </select></div>
      </div>
      <div className={s.formField}><label htmlFor={`${formId}-purpose`}>Request purpose</label><select id={`${formId}-purpose`} name="purpose" defaultValue={purpose} disabled={state === "pending"}>
        {["Early access", "Agency inquiry", "Platform support", "Privacy request"].map(value => <option key={value}>{value}</option>)}
      </select></div>
      <label>What are you planning?<textarea name="message" rows={3} maxLength={1600} readOnly={state === "pending"}/></label>
      <label className={s.consent}><input type="checkbox" name="consent" required disabled={state === "pending"}/>I agree to have these details used to review and respond to this request.</label>
      <p id={`${formId}-privacy`} className={s.notice}>Use this form to make an inquiry. Leave out sensitive information about children.</p>
      {error && <p ref={errorTarget} id={`${formId}-error`} role="alert" tabIndex={-1}>{error}</p>}
      <button type="submit" className={s.primary} disabled={state === "pending"}>{state === "pending" ? "Sending…" : "Send request"}<Arrow /></button>
    </form>}
  </>;
}

"use client";
// Inquiry transport is preserved; the native modal explicitly wraps its tab sequence.
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, X } from "./CanvasIcons";
import s from "./HomeSignature.module.css";
function Arrow() { return <ArrowRight size={18} />; }
export function HomeInquiry({ availability, purpose, organizationType, onComplete }) {
  if (!availability.available) return <div className={s.inquiryUnavailable}>
    <p>Online inquiries are temporarily unavailable. Email FutureFunded to discuss your organization and request a walkthrough. This preview does not send an inquiry.</p>
    <a className={s.primary} href="mailto:support@getfuturefunded.com">Email FutureFunded <Arrow /></a>
  </div>;
  return <InquiryForm mode={availability.mode} organizationType={organizationType} purpose={purpose} onComplete={onComplete} />;
}

function InquiryForm({ mode, purpose, organizationType, onComplete }) {
  const individual = purpose === "Individual fundraising inquiry";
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
      message: individual ? ("Individual fundraising inquiry: " + String(form.get("message") || "")).slice(0,1600) : form.get("message"), consent: form.get("consent") === "on", website: "",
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
      setSubmittedPurpose(individual && body.purpose === "Early access" ? "Individual fundraising inquiry" : body.purpose === "Early access" ? "Campaign setup inquiry" : String(body.purpose));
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
    {state !== "sent" && <form className={s.form} onSubmit={submit} aria-label={individual ? "Individual fundraising inquiry" : "Organizer inquiry"} aria-busy={state === "pending"} aria-describedby={`${formId}-intro ${formId}-privacy${error ? ` ${formId}-error` : ""}`}>
      <p id={`${formId}-intro`}>{individual ? "Tell us about your fundraising project and how to reach you. We’ll discuss eligibility and setup before launch." : "Share your organization, what you’re planning, and how we can reach you."} A request does not publish a campaign or authorize payment.</p>
      {mode === "local-preview" && <p className={s.notice}>Local preview. This request stays on this device and sends no email.</p>}
      <div className={s.formGrid}>
        <label>Your name<input name="name" required minLength={2} maxLength={100} autoComplete="name" readOnly={state === "pending"}/></label>
        <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email" readOnly={state === "pending"}/></label>
        <label>{individual ? "Fundraising project or name" : "Organization"}<input name="organization" required minLength={2} maxLength={140} autoComplete="organization" readOnly={state === "pending"}/></label>
        <div className={s.formField}><label htmlFor={`${formId}-organization-type`}>Organization type</label><select id={`${formId}-organization-type`} name="organizationType" required defaultValue={individual ? "Other" : organizationType || ""} disabled={state === "pending"}>
          <option value="" disabled>Select an organization type</option>
          {["School or PTA", "Team or club", "Nonprofit", "Church or community", "Agency", "Other"].map(value => <option key={value}>{value}</option>)}
        </select></div>
      </div>
      <div className={s.formField}><label htmlFor={`${formId}-purpose`}>Request purpose</label><select id={`${formId}-purpose`} name="purpose" defaultValue={individual ? "Early access" : purpose} disabled={state === "pending"}>
        {["Early access", "Agency inquiry", "Platform support", "Privacy request"].map(value => <option key={value} value={value}>{individual && value === "Early access" ? "Individual fundraising inquiry" : value === "Early access" ? "Campaign setup inquiry" : value}</option>)}
      </select></div>
      <label>What are you planning?<textarea name="message" rows={3} maxLength={1600} readOnly={state === "pending"}/></label>
      <label className={s.consent}><input type="checkbox" name="consent" required disabled={state === "pending"}/>I agree to have these details used to review and respond to this request.</label>
      <p id={`${formId}-privacy`} className={s.notice}>Use this form to make an inquiry. Leave out sensitive information about children.</p>
      {error && <p ref={errorTarget} id={`${formId}-error`} role="alert" tabIndex={-1}>{error}</p>}
      <button type="submit" className={s.primary} disabled={state === "pending"}>{state === "pending" ? "Sending…" : "Send request"}<Arrow /></button>
    </form>}
  </>;
}

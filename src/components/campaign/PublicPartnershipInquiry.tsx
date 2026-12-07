"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { PartnershipTier } from "@/domain/organizer/partnerships";
import styles from "./PublicPartnershipInquiry.module.css";
const subscribe = () => () => {};
const client = () => true;
const server = () => false;
export function PublicPartnershipInquiry({ slug, tiers, selectedTier = "custom", onTierSelect }: { slug: string; tiers: readonly PartnershipTier[]; selectedTier?: string; onTierSelect?: (tier: string) => void }) {
  const hydrated = useSyncExternalStore(subscribe, client, server);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const issue = useRef<HTMLParagraphElement>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => { if (error) issue.current?.focus(); }, [error]);
  const confirmation = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (sent) confirmation.current?.focus();
  }, [sent]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || sent || !hydrated) return;
    const fields = new FormData(event.currentTarget);
    lock.current = true; setBusy(true); setError("");
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(`/api/campaigns/${encodeURIComponent(slug)}/partnership-inquiry`, {
        method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ business: fields.get("business"), email: fields.get("email"), tier: fields.get("tier"), note: fields.get("note"), consent: fields.get("consent") === "on" }),
        signal: controller.signal,
      });
      if (!response.ok) {
        setError(response.status === 429 ? "The inquiry register is temporarily at capacity. Please try again later." : response.status === 422 ? "Check the contact information and selected opportunity." : "We could not confirm your inquiry. Please try again.");
        return;
      }
      if ((await response.json()).ok !== true) throw new Error("unconfirmed");
      setSent(true);
    } catch { setError("We could not confirm your inquiry. Please try again."); }
    finally { window.clearTimeout(timeout); request.current = null; lock.current = false; setBusy(false); }
  }
  return <section className={styles.root} aria-label="Private partnership inquiry">
    <p className={styles.kicker}>PARTNERSHIP INQUIRY</p>
    <h3>Support the mission.</h3>
    <p>Express interest in supporting the organization. No payment or commitment is required.</p>
    {sent ? <div ref={confirmation} tabIndex={-1} role="status" className={styles.success}><strong>Inquiry saved.</strong><p>Your inquiry is in the organizer register for follow-up. No payment was collected and no email was sent.</p></div> :
      <form className="campaign-partnership-form" tabIndex={-1} onSubmit={submit} aria-busy={busy}>
        <fieldset disabled={!hydrated || busy} className={styles.fields}>
          <label>Partnership opportunity<select name="tier" required value={tiers.some(t => t.slug === selectedTier) ? selectedTier : "custom"} onChange={event => onTierSelect?.(event.target.value)}>{tiers.map(t => <option key={t.slug} value={t.slug}>{t.name} · {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(t.price)}</option>)}<option value="custom">Custom or in-kind</option></select></label>
          <label>Business or organization name<input name="business" required maxLength={120} autoComplete="organization" /></label>
          <label>Contact email<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
          <label>Partnership interests<textarea name="note" rows={3} maxLength={500} /></label>
          <label className={styles.consent}><input type="checkbox" name="consent" required /><span>I agree to share these details with the organizer for partnership follow-up. They are not public sponsor recognition.</span></label>
          <button type="submit" className={styles.submit}>{busy ? "Submitting…" : "Submit partnership inquiry"}</button>
        </fieldset>
        {error && <p ref={issue} tabIndex={-1} role="alert">{error}</p>}
      </form>}
  </section>;
}

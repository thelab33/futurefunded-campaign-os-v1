"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { TrustSettings } from "@/domain/organizer/campaign-trust";
import styles from "./CampaignTrustSettings.module.css";

type Props = { slug: string; organization: string; privateOnly?: boolean; publicPreview?: boolean; production?: boolean };

export function CampaignTrustSettings(props: Props) {
  return <CampaignTrustSettingsForm key={props.slug} {...props} />;
}

function CampaignTrustSettingsForm({ slug, organization, privateOnly = false, publicPreview = false, production = false }: Props) {
  const endpoint = `/api/organizer/${encodeURIComponent(slug)}/trust`;
  const [record, setRecord] = useState<TrustSettings | null>(null);
  const [email, setEmail] = useState("");
  const [url, setUrl] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(true);
  const [current, setCurrent] = useState(false);
  const lock = useRef(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const update = useCallback((value: TrustSettings) => {
    setCurrent(true); setRecord(value); setEmail(value.draft.supportEmail ?? ""); setUrl(value.draft.inquiryUrl ?? ""); setConfirmed(false);
  }, []);
  const [reloadVersion, setReloadVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void fetch(endpoint, { cache: "no-store", signal })
      .then(async response => {
        if (!response.ok) throw new Error("Trust settings unavailable.");
        return await response.json() as TrustSettings;
      })
      .then(value => {
        if (!signal.aborted) update(value);
      })
      .catch(() => {
        if (!signal.aborted) { setCurrent(false); setError("Saved settings unavailable. Reload to verify the current destinations before making changes."); }
      })
      .finally(() => {
        if (!signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [endpoint, update, reloadVersion]);
  function reload() {
    if (busy || lock.current) return;
    if (dirty && !window.confirm("Reload saved settings and discard your unsaved edits?")) return;
    setCurrent(false); setConfirmed(false); setBusy(true); setError(""); setNotice("");
    setReloadVersion(version => version + 1);
  }
  const dirty = record !== null && (email !== (record.draft.supportEmail ?? "") || url !== (record.draft.inquiryUrl ?? ""));
  async function mutate(action: "save" | "approve" | "withdraw") {
    if (!record || !current || busy || lock.current || (privateOnly && action !== "save") || (action === "approve" && (dirty || !confirmed))) return;
    lock.current = true; setBusy(true); setNotice(""); setError("");
    try {
      const result = await fetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, revision: record.revision, ...(action === "save" ? { supportEmail: email, inquiryUrl: url } : {}) }) });
      const value = await result.json();
      if (!result.ok) { setCurrent(false); setConfirmed(false); setError(result.status === 409 ? "Settings changed in another session. Reload before continuing." : "Settings action rejected. Reload to verify the saved state."); return; }
      update(value as TrustSettings);
      setNotice(action === "save" ? "Private draft saved." : action === "approve" ? (production ? "Public contact approval saved. Verify the published campaign." : publicPreview ? "Staging contact approval saved. Public visibility depends on campaign publication." : "Approved contact settings are visible on the local campaign.") : (production ? "Public contact approval withdrawn." : publicPreview ? "Staging contact approval withdrawn." : "Approved contact settings withdrawn from the local campaign."));
    } catch { setCurrent(false); setConfirmed(false); setError("Request outcome uncertain. Reload to confirm the saved state before retrying."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <section className={styles.root} aria-labelledby="trust-title" aria-busy={busy}>
    <div className={styles.heading}><div><p className={styles.eyebrow}>Organization settings · owner</p><h3 id="trust-title">Campaign trust &amp; partnerships</h3></div><span>{production ? "Production contact" : privateOnly ? "Protected Preview · private drafts" : publicPreview ? "Staging preview" : "Local development"}</span></div>
    <div className={styles.identity}><div><span>Campaign organization</span><strong>{organization}</strong></div><div><span>Payment recipient</span><strong>Not confirmed for live giving</strong><small>Managed by payment verification, not this form.</small></div></div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {record && !current && <p role="status">Saved settings are not verified. Saving and disclosure are paused until a successful reload.</p>}
    {!record ? <button type="button" disabled={busy} onClick={reload}>{busy ? "Loading…" : "Reload settings"}</button> : <>
      <form onSubmit={event => { event.preventDefault(); void mutate("save"); }}>
        <label>Public contact email<input type="email" maxLength={254} value={email} onChange={e => { setEmail(e.target.value); setConfirmed(false); }} disabled={busy} /></label>
        <label>Sponsorship inquiry URL<input type="url" maxLength={2048} value={url} onChange={e => { setUrl(e.target.value); setConfirmed(false); }} disabled={busy} /></label>
        <p>Use an approved HTTPS destination without query parameters. Leave it empty to use the approved email for sponsorship inquiries. Saving does not publish or send email.</p>
        <div className={styles.actions}><button type="submit" disabled={busy || !current || !dirty}>Save private draft</button><button type="button" disabled={busy} onClick={reload}>Reload saved settings</button></div>
      </form>
      {privateOnly ? <p className={styles.note}>Saved drafts remain private. Public contact disclosure is not enabled in this Preview.</p> : <>
      <div className={styles.published}><h4>{production ? "Public disclosure approval" : publicPreview ? "Staging disclosure approval" : "Currently approved for local display"}</h4>{current && !busy ? <><p>{record.approved?.supportEmail ?? "No approved contact"}</p><p>{record.approved?.inquiryUrl ?? "No approved inquiry URL"}</p><small>Revision {record.revision} · approval is not proof of email delivery or recipient ownership.</small></> : <p>Approval status unavailable until records are current.</p>}</div>
      <label className={styles.confirm}><input type="checkbox" checked={confirmed} disabled={busy || !current || dirty || !record.revision} onChange={e => setConfirmed(e.target.checked)} /> {production ? "I am authorized to disclose these saved destinations on the public campaign." : publicPreview ? "I am authorized to disclose these saved destinations on the staging campaign." : "I am authorized to disclose these saved destinations on the local campaign."}</label>
      <div className={styles.actions}><button type="button" disabled={busy || !current || dirty || !confirmed || !record.revision} onClick={() => void mutate("approve")}>{production ? "Approve public display" : publicPreview ? "Approve staging display" : "Approve local display"}</button><button type="button" disabled={busy || !current || dirty || !record.approved} onClick={() => void mutate("withdraw")}>Withdraw approved settings</button></div>
      <p className={styles.note}>{production ? "Contact approval is separate from payment recipient verification and email delivery." : publicPreview ? "Contact approval discloses the saved destination on the staging campaign. Payments remain disabled." : "No live payments, public internet publication, sponsor recognition or newsletter delivery is enabled here."}</p>
      </>}
    </>}
  </section>;
}

"use client";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import styles from "./OrganizerStudio.module.css";

type Fields = { campaignName: string; headline: string; summary: string; goalCents: number };
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function CampaignConfigurationForm({ slug, initial, revision, published }: {
  slug: string; initial: Fields; revision: number; published: boolean;
}) {
  const [message, setMessage] = useState("");
  const [currentRevision, setRevision] = useState(revision);
  const [isPublished, setPublished] = useState(published);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(false);
  const lock = useRef(false);
  const hydrated = useSyncExternalStore(subscribe, clientReady, serverReady);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || reload) return;
    const values = new FormData(event.currentTarget);
    const goal = String(values.get("goal")).match(/^(\d{1,10})(?:\.(\d{1,2}))?$/);
    if (!goal) {
      setMessage("Enter a goal in dollars with up to two decimal places.");
      return;
    }
    if (isPublished && !window.confirm("Saving these details will withdraw the public campaign until a publisher approves it again. Continue?")) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/organizer/${encodeURIComponent(slug)}/configuration`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save", revision: currentRevision,
          fields: { campaignName: values.get("campaignName"), headline: values.get("headline"),
            summary: values.get("summary"), goalCents: Number(goal[1]) * 100 + Number((goal[2] ?? "").padEnd(2, "0")) },
        }),
      });
      if (response.status === 409) {
        setReload(true);
        setMessage("Campaign details changed. Copy any unsaved changes before reloading.");
      } else if (response.status === 422) {
        setMessage("Check the name, headline, summary and goal before saving.");
      } else if (response.ok) {
        setRevision((await response.json()).revision);
        setPublished(false);
        setMessage("Campaign details saved. Review and publish when ready.");
      } else {
        throw new Error();
      }
    } catch {
      setReload(true);
      setMessage("The save could not be confirmed. Reload to check the current details.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return <form className={styles.form} onSubmit={save}>
    <h2>Campaign details</h2>
    <p>Campaign name and goal apply to this campaign. The headline and summary below are used until story copy is approved.</p>
    {isPublished && <p className={styles.identityNotice}>Saving campaign details withdraws the public campaign. A publisher must approve it again.</p>}
    <fieldset disabled={!hydrated || busy || reload}>
      <label>Campaign name<input name="campaignName" defaultValue={initial.campaignName} required minLength={2} maxLength={160} /></label>
      <label>Initial headline<input name="headline" defaultValue={initial.headline} required minLength={2} maxLength={180} /></label>
      <label>Initial summary<textarea name="summary" defaultValue={initial.summary} required minLength={2} maxLength={600} /></label>
      <label>Goal in dollars<input name="goal" inputMode="decimal" defaultValue={(initial.goalCents / 100).toFixed(2)} required /></label>
      <button className={styles.outline} style={{ minHeight: 44 }} type="submit">Save campaign details</button>
    </fieldset>
    <p role="status">{message}</p>
    {reload && <button className={styles.outline} type="button" style={{ minHeight: 44 }} onClick={() => window.location.reload()}>Reload campaign details</button>}
  </form>;
}

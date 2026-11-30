"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { campaignCopyFields, type CampaignCopyDraft } from "@/domain/organizer/campaign-copy";
import styles from "./OrganizerStudio.module.css";

const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

function protectEdits(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = "";
}

type Draft<K extends string> = Record<K, string> & { revision: number };
type Save<K extends string> = Draft<K> & { saveId: string };
type Field<K extends string> = {
  key: K;
  label: string;
  limit: number;
  rows?: number;
  options?: ReadonlyArray<{ value: string; label: string }>;
};
type Recovery<K extends string> = { kind: "interrupted"; submitted: Save<K> }
  | { kind: "conflict"; latest?: Draft<K> };

export function CampaignCopyEditor({ initial, slug }: { initial: CampaignCopyDraft; slug: string }) {
  return <CampaignDraftEditor slug={slug} initial={initial} section="identity" fields={campaignCopyFields.map(field => ({
    ...field, rows: field.key === "headline" ? undefined : field.key === "subhead" ? 2 : 5,
  }))} />;
}

export function CampaignDraftEditor<K extends string>({ initial, slug, section, fields }: {
  initial: Draft<K>;
  slug: string;
  section: "identity" | "brand";
  fields: ReadonlyArray<Field<K>>;
}) {
  const noun = section === "brand" ? "brand identity" : "campaign copy";
  const hydrated = useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState("");
  const [field, setField] = useState<K>();
  const [denied, setDenied] = useState(false);
  const [notice, setNotice] = useState("");
  const [recovery, setRecovery] = useState<Recovery<K>>();
  const lock = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const endpoint = `/api/organizer/${encodeURIComponent(slug)}/${section}`;
  const dirty = fields.some(({ key }) => draft[key] !== saved[key]);

  useEffect(() => {
    function protectSignOut(event: Event) {
      if (dirty || busy || recovery) event.preventDefault();
    }
    window.addEventListener("ff:studio-signout-check", protectSignOut);
    return () => window.removeEventListener("ff:studio-signout-check", protectSignOut);
  }, [dirty, busy, recovery]);



  useEffect(() => {
    if (!dirty) return;
    window.addEventListener("beforeunload", protectEdits);
    return () => window.removeEventListener("beforeunload", protectEdits);
  }, [dirty]);

  useEffect(() => {
    if (busy || !field || denied) return;
    const input = form.current?.elements.namedItem(field);
    if (input instanceof HTMLElement) input.focus();
  }, [busy, field, denied]);

  function accept(value: Draft<K>, message = "") {
    setDraft(value);
    setSaved(value);
    setRecovery(undefined);
    setIssue("");
    setField(undefined);
    setNotice(message);
  }

  function denyAccess() {
    setDenied(true);
    setIssue("Campaign access is no longer available.");
  }

  async function checkSaved() {
    setRecovery({ kind: "conflict" });
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      if (response.status === 403 || response.status === 401) {
        denyAccess();
        return;
      }
      if (!response.ok) throw new Error();
      const latest = await response.json() as Draft<K>;
      setRecovery({ kind: "conflict", latest });
      setIssue("The saved draft changed while you were editing.");
    } catch {
      setIssue("The saved copy could not be checked. Your edits are still here.");
    }
  }

  async function runPending(action: () => Promise<void>) {
    if (lock.current || denied) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try { await action(); }
    finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function submit(submitted: Save<K>, retry = false) {
    await runPending(async () => {
      setIssue("");
      setField(undefined);
      try {
        const response = await fetch(endpoint, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(submitted),
        });
        if (response.status === 409) {
          await checkSaved();
          return;
        }
        if (response.status === 403 || response.status === 401) {
          denyAccess();
          return;
        }
        if (response.status >= 500) throw new Error();
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          setRecovery(undefined);
          setIssue(result.error ?? "The draft was rejected.");
          setField(fields.find(({ key }) => key === result.field)?.key);
          return;
        }
        const next = await response.json() as Draft<K>;
        accept(next, retry ? `Save confirmed · Revision ${next.revision}` : `Private draft saved · Revision ${next.revision}`);
      } catch {
        setRecovery({ kind: "interrupted", submitted });
        setIssue("The save could not be confirmed. Retry the same save to recover your draft.");
      }
    });
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dirty && !recovery && !denied && !lock.current) {
      void submit({ ...draft, saveId: crypto.randomUUID() });
    }
  }

  function reapply(latest: Draft<K>) {
    const next = { ...latest };
    for (const { key } of fields) {
      if (draft[key] !== saved[key]) next[key] = draft[key];
    }
    setSaved(latest);
    setDraft(next);
    setRecovery(undefined);
    setIssue("");
    setNotice("");
  }

  return <form ref={form} className={styles.form} onSubmit={save} aria-busy={busy}>
    <fieldset disabled={!hydrated || busy || denied || recovery?.kind === "interrupted"}>
      {fields.map(({ key, label, limit, rows, options }) => {
        const input = {
          id: key, name: key, required: true, maxLength: limit, value: draft[key],
          "aria-invalid": field === key || undefined,
          "aria-describedby": field === key ? "campaign-copy-error" : undefined,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
            setDraft({ ...draft, [key]: e.target.value });
            setNotice("");
            if (field === key) { setField(undefined); setIssue(""); }
          },
        };
        return <div className={styles.copyField} key={key}>
          <label htmlFor={key}>{label}{!options && <span aria-hidden="true">{draft[key].length}/{limit}</span>}</label>
          {options ? <select {...input}>{options.map(option =>
            <option key={option.value} value={option.value}>{option.label}</option>)}</select>
            : rows ? <textarea {...input} rows={rows} /> : section === "brand" ? <div className={styles.colorField}>
              <span className={styles.colorSwatch} style={{ backgroundColor: /^#[0-9a-f]{6}$/i.test(draft[key]) ? draft[key] : "transparent" }} aria-hidden="true" />
              <input {...input} />
            </div> : <input {...input} />}
        </div>;
      })}
    </fieldset>
    {issue && <p className={styles.error} role="alert" id="campaign-copy-error">{issue}</p>}
    {recovery && !denied && <section className={styles.recovery} aria-label="Saved copy comparison">
      {recovery.kind === "interrupted" ? <button type="button" className={styles.outline} disabled={busy}
        onClick={() => void submit(recovery.submitted, true)}>Retry same save</button> : recovery.latest ? <>
        <h2>Saved revision {recovery.latest.revision}</h2>
        <dl>{fields.map(({ key, label }) => <div key={key}>
          <dt><strong>{label}</strong></dt>
          <dd className={styles.versionText}>{recovery.latest?.[key]}</dd>
        </div>)}</dl>
        <p>Your edits are still in the fields above.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.outline} disabled={busy} onClick={() => {
            if (recovery.latest && window.confirm("Discard your unsaved edits and load the saved copy?")) accept(recovery.latest);
          }}>Load saved copy</button>
          <button type="button" className={styles.outline} disabled={busy} onClick={() => {
            if (recovery.latest) reapply(recovery.latest);
          }}>Reapply my edits</button>
        </div>
      </> : <button type="button" className={styles.outline} disabled={busy}
        onClick={() => void runPending(checkSaved)}>Check saved copy</button>}
    </section>}
    <p className={styles.panelSubline} role="status">{busy ? `Working on ${noun}…` : notice ||
      (dirty ? "Unsaved private draft edits" : saved.revision ? `Saved revision ${saved.revision}` : `Starting from the current ${noun}`)}</p>
    <div className={styles.actions}>
      <a href={`/organizer/${encodeURIComponent(slug)}`} onClick={event => {
        if (dirty && !window.confirm(`Leave ${section === "brand" ? "Brand & Media" : "Campaign Identity & Story"}? Your unsaved edits will be lost.`)) event.preventDefault();
        else if (dirty) window.removeEventListener("beforeunload", protectEdits);
      }}>Back to Studio</a>
      <button type="submit" disabled={!dirty || busy || denied || Boolean(recovery)}>{busy ? "Working…" : "Save private draft"}</button>
      {dirty && !recovery && <button type="button" className={styles.outline} disabled={busy} onClick={() => {
        if (window.confirm("Discard your unsaved edits?")) accept(saved);
      }}>Discard edits</button>}
      {saved.revision > 0 && !busy && !denied && <a href="?view=preview"
        target={dirty ? "_blank" : undefined} rel={dirty ? "noopener noreferrer" : undefined}>
        {dirty ? "Preview saved copy in a new tab" : "Preview saved draft"}
      </a>}
    </div>
  </form>;
}

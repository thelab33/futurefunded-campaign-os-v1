"use client";
import { useEffect, useState } from "react";
import type { SubscriberCounts } from "@/domain/organizer/subscriber-summary";
import styles from "./SubscriberSummary.module.css";
export function SubscriberSummary({ slug, hostedPreview = false, production = false }: { slug: string; hostedPreview?: boolean; production?: boolean }) {
  const [counts, setCounts] = useState<SubscriberCounts | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/organizer/${encodeURIComponent(slug)}/subscribers`, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Unavailable");
        const data: SubscriberCounts = await response.json();
        if (!data || ![data.active, data.suppressed, data.unsubscribed, data.pendingLinks].every(n => Number.isSafeInteger(n) && n >= 0)) throw new Error("Invalid response");
        if (!controller.signal.aborted) setCounts(data);
      }).catch(() => { if (!controller.signal.aborted) { setCounts(null); setError(true); } })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [slug, revision]);
  return <section className={styles.root} aria-labelledby="subscriber-summary-title" aria-busy={busy}>
    <div className={styles.header}><div><p className={styles.eyebrow}>Campaign community</p><h3 id="subscriber-summary-title">Campaign subscribers</h3></div>
      <button type="button" disabled={busy} onClick={() => { setCounts(null); setError(false); setBusy(true); setRevision(n => n + 1); }}>Refresh counts</button></div>
    <p className={styles.note}>{production ? "Hosted campaign consent records. Counts do not establish email delivery readiness." : hostedPreview ? "Protected Preview consent counts only. Email signup and delivery are not enabled." : "Local consent records only. Email signup and delivery are not enabled."}</p>
    {busy ? <p role="status">Loading subscription counts…</p> : error || !counts ? <p role="alert">Subscriber counts unavailable. Refresh to retry.</p> :
      <><dl className={styles.metrics}>
        <div><dt>Active</dt><dd>{counts.active}</dd></div><div><dt>Suppressed</dt><dd>{counts.suppressed}</dd></div>
        <div><dt>Unsubscribed</dt><dd>{counts.unsubscribed}</dd></div><div><dt>Pending links</dt><dd>{counts.pendingLinks}</dd></div>
      </dl><p className={styles.note}>Pending links are accepted, unexpired confirmation requests, not unique subscribers. Active status is not a guarantee of provider eligibility.</p></>}
  </section>;
}

"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import styles from "./OrganizerStudio.module.css";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function CampaignPublication({ slug, revision, visibility, copyRevision, brandRevision, canPublish, mediaRevisions, publicUrl = null, publishEnabled = true }: {
  slug: string; revision: number; visibility: "private" | "published";
  copyRevision: number; brandRevision: number; canPublish: boolean;
  publicUrl?: string | null;
  publishEnabled?: boolean;
  mediaRevisions?: { logoRevision: number; heroRevision: number };
}) {
  const [current, setCurrent] = useState({ revision, visibility });
  const [includeMedia, setIncludeMedia] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(false);
  const lock = useRef(false);
  const hydrated = useSyncExternalStore(subscribe, clientReady, serverReady);
  async function change(action: "publish" | "withdraw") {
    if (lock.current || refresh || (action === "publish" && !publishEnabled)) return;
    if (!canPublish || !window.confirm(action === "publish" ? "Publish the reviewed saved campaign changes publicly? This does not activate live payments." : "Withdraw the public campaign and stop new gifts?")) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/organizer/${encodeURIComponent(slug)}/configuration`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, revision: current.revision, copyRevision, brandRevision, ...(action === "publish" && includeMedia ? { ...mediaRevisions, disclosureApproved: true } : {}) }),
      });
      if (response.status === 409) {
        setRefresh(true);
        setMessage("The campaign changed. Reload and review the latest saved preview.");
      } else if (!response.ok) {
        throw new Error();
      } else {
        setCurrent(await response.json());
        setMessage(action === "publish" ? "Campaign published." : "Campaign withdrawn.");
      }
    } catch {
      setRefresh(true);
      setMessage("The campaign status could not be confirmed. Reload to check the latest status.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return <div className={styles.publicationControls}>
    <p>Public status · {current.visibility === "published" ? "Published" : "Private"}</p>
    {refresh ? <p>Public link status is uncertain. Reload before sharing.</p> : current.visibility === "published" ? <>
      {publicUrl ? <p>Configured public address: <a href={publicUrl}>{publicUrl}</a>. Verify the hosted address before sharing.</p> :
        <p>Published in this workspace. A public HTTPS address has not been configured; do not distribute the preview link.</p>}
      <p>Withdrawing removes the public campaign and stops new gifts. Existing payment records and eligible receipt access remain separate.</p>
    </> : <p>This campaign is private. Publish reviewed content before sharing a public address.</p>}

    {canPublish && <>
      {mediaRevisions && <label style={{ display: "flex", alignItems: "center", minHeight: 44, gap: 8 }}>
        <input type="checkbox" checked={includeMedia} disabled={!hydrated || busy || refresh}
          onChange={event => setIncludeMedia(event.currentTarget.checked)} />
        Publish the reviewed images. I have permission to share them publicly.
      </label>}
      {publishEnabled ? <button className={styles.outline} type="button" disabled={!hydrated || busy || refresh} style={{ minHeight: 44 }}
        onClick={() => void change("publish")}>{current.visibility === "published" ? "Publish reviewed changes" : "Publish campaign"}</button> : <p>New publication is disabled for this campaign.</p>}
      {current.visibility === "published" && <button className={styles.outline} type="button" disabled={!hydrated || busy || refresh} style={{ minHeight: 44, background: "white", color: "#963819", border: "1px solid #963819" }}
        onClick={() => void change("withdraw")}>Withdraw campaign</button>}
    </>}
    <p role="status">{message}</p>
    {refresh && <button className={styles.outline} type="button" style={{ minHeight: 44 }} onClick={() => window.location.reload()}>Reload preview</button>}
  </div>;
}

"use client";
import { useRef, useState } from "react";
import { createAuthClient } from "better-auth/react";
import styles from "./OrganizerStudio.module.css";

const auth = createAuthClient();
export function StudioEditorSignOut({ slug }: { slug: string }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const lock = useRef(false);
  async function signOut() {
    if (lock.current) return;
    const check = new Event("ff:studio-signout-check", { cancelable: true });
    if (!window.dispatchEvent(check)) {
      setNotice("Save or discard pending edits before signing out.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      const result = await auth.signOut();
      if (result.error) throw new Error("Sign-out failed");
      window.location.replace(`/organizer/${encodeURIComponent(slug)}`);
    } catch {
      setNotice("We couldn't sign you out. Please retry. Your session may still be active.");
    } finally { lock.current = false; setBusy(false); }
  }
  return <div className={styles.editorAccountAction}>
    <button className={styles.link} type="button" disabled={busy} onClick={() => void signOut()}>{busy ? "Signing out…" : "Sign out"}</button>
    {notice && <p role="status">{notice}</p>}
  </div>;
}

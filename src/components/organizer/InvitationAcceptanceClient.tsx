"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import styles from "./InvitationAcceptance.module.css";

type Step = "loading" | "ready" | "needs-signin" | "complete" | "invalid";
type Accepted = { campaignSlug: string; role: string };

const KEY = "ff:organizer:invite-session:v1";
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const CAMPAIGN = /^[a-z0-9][a-z0-9-]{1,79}$/;
const TTL_MS = 15 * 60 * 1000;

function discardSavedToken() {
  try { window.sessionStorage.removeItem(KEY); } catch { /* Storage may be unavailable. */ }
}

function takeInvitationFragment(): string | null {
  const fragment = window.location.hash;
  // Remove the URL fragment immediately, before any network action or routing.
  if (fragment) {
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search,
    );
  }
  if (!fragment.startsWith("#")) return null;
  const params = new URLSearchParams(fragment.slice(1));
  const tokens = params.getAll("token");
  return tokens.length === 1 && TOKEN.test(tokens[0]) ? tokens[0] : null;
}

function storeToken(token: string): boolean {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({
      token, expiresAt: Date.now() + TTL_MS,
    }));
    return true;
  } catch {
    return false;
  }
}

function readSavedToken(): string | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const data = value as { token?: unknown; expiresAt?: unknown };
    if (typeof data.token !== "string" || !TOKEN.test(data.token) ||
        typeof data.expiresAt !== "number" ||
        !Number.isFinite(data.expiresAt) || data.expiresAt <= Date.now()) {
      discardSavedToken();
      return null;
    }
    return data.token;
  } catch {
    discardSavedToken();
    return null;
  }
}

export function InvitationAcceptanceClient() {
  const [step, setStep] = useState<Step>("loading");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [accepted, setAccepted] = useState<Accepted | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    // This is intentionally client-only: remove the fragment before any navigation or request.
    const fromFragment = takeInvitationFragment();
    const storageBlocked = Boolean(fromFragment && !storeToken(fromFragment));
    const initialStep: Step = readSavedToken() ? "ready" : "invalid";
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      if (storageBlocked) {
        setMessage("Your browser blocked temporary invitation storage. Reopen the original invitation link after adjusting browser settings.");
      }
      setStep(initialStep);
    });
    return () => { active = false; };
  }, []);

  async function accept() {
    if (busy) return;
    const token = readSavedToken();
    if (!token) {
      setStep("invalid");
      setMessage("The temporary invitation link is unavailable. Reopen the original invitation email.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/organizer/invitations/accept", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (response.status === 403 || response.status === 401) {
        setStep("needs-signin");
        setMessage("Sign in with the invited email address, then return to this page to accept.");
        return;
      }
      if (response.status === 400) {
        discardSavedToken();
        setStep("invalid");
        setMessage("This invitation cannot be accepted. It may have expired, been revoked, or already been used.");
        return;
      }
      if (!response.ok) {
        setMessage("Invitation acceptance is currently unavailable. No access has been granted by this attempt.");
        return;
      }
      const data: unknown = await response.json();
      if (!data || typeof data !== "object") throw new Error("Invalid acceptance response");
      const value = data as Record<string, unknown>;
      if (value.success !== true || typeof value.campaignSlug !== "string" ||
          !CAMPAIGN.test(value.campaignSlug) ||
          typeof value.role !== "string" ||
          !["owner", "publisher", "editor"].includes(value.role)) {
        throw new Error("Invalid acceptance response");
      }
      discardSavedToken();
      setAccepted({ campaignSlug: value.campaignSlug, role: value.role });
      setStep("complete");
    } catch {
      setMessage("Could not verify the invitation. You can retry without requesting a new invitation.");
    } finally {
      setBusy(false);
    }
  }

  async function requestSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) || normalized.length > 254) {
      setMessage("Enter a valid invited email address.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/sign-in/magic-link", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalized,
          callbackURL: "/organizer/invitations/accept",
          errorCallbackURL: "/organizer/invitations/accept",
        }),
      });
      if (!response.ok) {
        setMessage("Sign-in is unavailable for this email or the invitation feature is not yet enabled.");
        return;
      }
      setSent(true);
      setMessage("If this email is eligible, a sign-in link has been requested. Open it in this browser, then return to finish accepting.");
    } catch {
      setMessage("Sign-in service unavailable. Try again later.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.brand}>
          <Link href="/" aria-label="FutureFunded home" className={styles.logo}>Future<span>Funded</span></Link>
          <span className={styles.eyebrow}>ORGANIZER ACCESS</span>
        </header>
        <section className={styles.card} aria-labelledby="invite-title">
          <div className={styles.marker} aria-hidden="true">FF / INVITE</div>
          <h1 id="invite-title">Your invitation to make an impact.</h1>
          <p className={styles.intro}>Join the team behind a FutureFunded campaign through a verified, role-based invitation.</p>

          {step === "loading" && <p role="status">Checking your invitation…</p>}

          {step === "ready" && (
            <div className={styles.actionPanel}>
              <h2>Accept your organizer invitation</h2>
              <p>Only the email address named in the invitation can receive access. You will be asked to sign in if needed.</p>
              <button className={styles.primary} type="button" disabled={busy} onClick={() => void accept()}>
                {busy ? "Verifying…" : "Verify and accept invitation"}
              </button>
            </div>
          )}

          {step === "needs-signin" && (
            <div className={styles.actionPanel}>
              <h2>Verify your email</h2>
              <p>Enter the same email address that received the organizer invitation.</p>
              <form onSubmit={(event) => void requestSignIn(event)} className={styles.form}>
                <label htmlFor="ff-invite-email">Invited email address</label>
                <input id="ff-invite-email" type="email" required autoComplete="email"
                  maxLength={254} value={email} onChange={event => setEmail(event.target.value)}
                  placeholder="you@example.com" disabled={busy}/>
                <button type="submit" disabled={busy} className={styles.primary}>
                  {busy ? "Requesting…" : "Send secure sign-in link"}
                </button>
              </form>
              {sent && <p className={styles.note}>After verifying your email, use the button below to complete acceptance. If the link opens in another browser, reopen the original invitation there.</p>}
              <button type="button" className={styles.secondary} onClick={() => void accept()} disabled={busy}>
                I&apos;ve signed in — accept invitation
              </button>
            </div>
          )}

          {step === "invalid" && (
            <div className={styles.actionPanel}>
              <h2>Invitation link required</h2>
              <p>Open the original organizer invitation email on this device. If the link has expired, contact the campaign owner.</p>
              <Link className={styles.secondaryLink} href="/">Return to FutureFunded</Link>
            </div>
          )}

          {step === "complete" && accepted && (
            <div className={styles.actionPanel} role="status">
              <h2>Organizer access confirmed</h2>
              <p>You&apos;ve joined as <strong>{accepted.role}</strong>. Your permissions are managed by your campaign owner.</p>
              <a className={styles.primaryLink} href={`/organizer/${encodeURIComponent(accepted.campaignSlug)}`}>
                Open Organizer Studio
              </a>
            </div>
          )}

          {message && <p className={styles.message} role="status" aria-live="polite">{message}</p>}
          <p className={styles.security}>Security: invitation links are private. Never forward your invitation or share its token with anyone.</p>
        </section>
        <footer className={styles.footer}>© FutureFunded · Secure organizer access</footer>
      </div>
    </main>
  );
}

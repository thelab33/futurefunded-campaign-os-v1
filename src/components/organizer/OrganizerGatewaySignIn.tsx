"use client";
import { useRef, useState, type FormEvent } from "react";
import { createAuthClient } from "better-auth/react";
import { magicLinkClient } from "better-auth/client/plugins";
import { requestSignIn, type SignInFeedback } from "@/domain/organizer/sign-in-feedback";
import styles from "./OrganizerGateway.module.css";

const client = createAuthClient({ plugins: [magicLinkClient()] });

/** Uses the existing magic-link auth endpoint; no new auth or membership authority. */
export function OrganizerGatewaySignIn() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<SignInFeedback | null>(null);
  const locked = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    locked.current = true;
    setPending(true);
    setFeedback(null);
    try {
      const result = await requestSignIn(() => client.signIn.magicLink({
        email: email.trim().toLowerCase(),
        callbackURL: "/organizer",
        errorCallbackURL: "/organizer",
        fetchOptions: { signal: AbortSignal.timeout(10000) },
      }));
      setFeedback(result);
    } finally {
      locked.current = false;
      setPending(false);
    }
  }

  return <form onSubmit={submit} aria-busy={pending} className={styles.form}>
    <label htmlFor="ff-gateway-email">Approved organizer email address</label>
    <input id="ff-gateway-email" type="email" name="email" autoComplete="email" inputMode="email"
      autoCapitalize="none" spellCheck={false} required maxLength={254} disabled={pending}
      value={email} onChange={event => setEmail(event.target.value)} placeholder="you@organization.org" />
    <button type="submit" disabled={pending}>{pending ? "Sending…" : "Email me a secure sign-in link"}</button>
    <p className={styles.note}>A sign-in link does not create campaign membership. Existing development allowlist restrictions remain in force.</p>
    <div role="status" aria-live="polite" aria-atomic="true">
      {feedback?.message && <p>{feedback.message}</p>}
    </div>
  </form>;
}

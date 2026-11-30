"use client";
import {requestSignIn,signInIssueMessage,type SignInIssue,type SignInFeedback} from "@/domain/organizer/sign-in-feedback";
import { useRef, useState, type FormEvent } from "react";
import { createAuthClient } from "better-auth/react";
import { magicLinkClient } from "better-auth/client/plugins";
import access from "./OrganizerSignIn.module.css";

const authClient = createAuthClient({ plugins: [magicLinkClient()] });
export function OrganizerSignIn({ slug, initialIssue=null }: { slug: string;initialIssue?:SignInIssue }) {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState(signInIssueMessage(initialIssue));
  const [feedbackKind, setFeedbackKind] = useState<SignInFeedback["kind"]|"link-issue">(initialIssue?"link-issue":"retry");
  const lock=useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();if(lock.current)return;lock.current=true;setPending(true);setMessage("");
    try {
      const feedback=await requestSignIn(()=>authClient.signIn.magicLink({
        email:email.trim().toLowerCase(),callbackURL:`/organizer/${encodeURIComponent(slug)}`,
        errorCallbackURL:`/organizer/${encodeURIComponent(slug)}`,
        fetchOptions:{signal:AbortSignal.timeout(10000)},
      }));
      setFeedbackKind(feedback.kind);
      setMessage(feedback.message);
    }finally{lock.current=false;setPending(false);}
  }
  const feedbackTitle=feedbackKind==="accepted"?"Check your inbox":feedbackKind==="limited"?"Give it a moment":feedbackKind==="link-issue"?"Request a fresh link":"Please try again";
  return <section className={access.card} aria-labelledby="organizer-access-title">
    <div className={access.introduction}>
      <p className={access.eyebrow}>Private organizer access</p>
      <h1 id="organizer-access-title">Keep the season moving.</h1>
      <p className={access.description}>Manage accurate updates for families, donors, and community supporters. Organizer access is granted privately by the program.</p>
    </div>
    <ol className={access.steps} aria-label="How organizer sign-in works">
      <li><span className={access.stepNumber} aria-hidden="true">1</span><div><strong>Enter your email</strong><span>Use your approved organizer address.</span></div></li>
      <li><span className={access.stepNumber} aria-hidden="true">2</span><div><strong>Check your inbox</strong><span>Look for your secure sign-in link.</span></div></li>
      <li><span className={access.stepNumber} aria-hidden="true">3</span><div><strong>Open your workspace</strong><span>Follow the link to return to Studio.</span></div></li>
    </ol>
    <form onSubmit={submit} className={access.form} aria-busy={pending}>
      <div className={access.field}>
        <label htmlFor="ff-organizer-email">Organizer email address</label>
        <p id="ff-organizer-email-hint" className={access.fieldHint}>Use the email address approved for your organizer access.</p>
        <input id="ff-organizer-email" name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} required maxLength={254}
          aria-describedby="ff-organizer-email-hint" disabled={pending}
          placeholder="you@organization.org" value={email} onChange={event => setEmail(event.target.value)} />
      </div>
      <button disabled={pending} type="submit">{pending ? "Sending…" : "Email me a secure sign-in link"}</button>
      <p className={access.passwordNote}>No password needed. Your sign-in link expires after 5 minutes.</p>
      <div className={access.feedback} data-kind={feedbackKind} role="status" aria-live="polite" aria-atomic="true">
        {message && <><strong>{feedbackTitle}</strong><p>{message}</p></>}
      </div>
    </form>
    <details className={access.help}>
      <summary>Need help signing in?</summary>
      <div><p>Check your spam or junk folder if the email does not appear. Make sure you entered the address approved for organizer access.</p>
        <p>If your link has expired or has already been used, request a fresh link above. Use the newest email to sign in.</p>
        <p>If you need organizer access, contact your program organizer. Requesting a sign-in link does not grant campaign access.</p></div>
    </details>
  </section>;
}

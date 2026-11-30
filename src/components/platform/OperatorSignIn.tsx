"use client";
import { useRouter } from "next/navigation";
import { useState, useRef, type FormEvent } from "react";
import { createAuthClient } from "better-auth/react";
import { magicLinkClient } from "better-auth/client/plugins";
import s from "./PlatformInbox.module.css";
const client = createAuthClient({ basePath: "/api/platform/auth", plugins: [magicLinkClient()] });
export function OperatorSignIn() {
  const [pending,setPending] = useState(false), [message,setMessage] = useState("");
  const locked = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (locked.current) return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim().toLowerCase();
    locked.current = true; setPending(true); setMessage("");
    try {
      const result = await client.signIn.magicLink({ email, callbackURL: "/platform/inquiries", newUserCallbackURL: "/platform/inquiries", errorCallbackURL: "/platform/inquiries?notice=signin", fetchOptions: { signal: AbortSignal.timeout(15000) } });
      setMessage(result.error ? "Sign-in could not be completed. Use your approved operator email, or try again later." : "Check your email for a private link. It expires in five minutes.");
    } catch { setMessage("Sign-in could not be completed. Please try again later."); }
    finally { locked.current=false;setPending(false); }
  }
  return <form onSubmit={submit} className={s.signIn} aria-busy={pending}><label htmlFor="operator-email">Approved operator email</label><input id="operator-email" type="email" name="email" autoComplete="email" required maxLength={254} disabled={pending}/><button disabled={pending}>{pending?"Sending…":"Email a secure sign-in link"}</button><p role="status" aria-live="polite">{message}</p></form>;
}
export function OperatorSignOut() {
  const router=useRouter();
  const [pending,setPending]=useState(false),[error,setError]=useState("");
  return <><button type="button" disabled={pending} onClick={async()=>{setPending(true);try {const result=await client.signOut();if(result.error)throw Error();router.replace("/platform/inquiries");router.refresh();}catch{setError("Could not sign out. Please try again.");setPending(false);}}}>{pending?"Signing out…":"Sign out"}</button><span role="status">{error}</span></>;
}

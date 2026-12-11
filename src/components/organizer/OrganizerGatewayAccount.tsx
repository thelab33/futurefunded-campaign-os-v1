"use client";
import { useRef, useState } from "react";
import { createAuthClient } from "better-auth/react";
import styles from "./OrganizerGateway.module.css";
const auth = createAuthClient();
export function OrganizerGatewayAccount({email}:{email:string}) {
  const busy = useRef(false); const [pending,setPending] = useState(false); const [notice,setNotice] = useState("");
  async function signOut() {
    if (busy.current) return; busy.current=true;setPending(true);setNotice("");
    try { const result=await auth.signOut(); if(result.error)throw Error("Sign-out failed"); window.location.replace("/organizer"); }
    catch {setNotice("Sign-out could not be confirmed. Retry before switching accounts.");}
    finally {busy.current=false;setPending(false);}
  }
  return <details className={styles.account}><summary>Account</summary><div className={styles.accountMenu}><strong>{email}</strong><span>Verified organizer</span><button type="button" disabled={pending} onClick={()=>void signOut()}>{pending?"Signing out…":"Switch account"}</button><button type="button" disabled={pending} onClick={()=>void signOut()}>Sign out</button>{notice&&<p role="alert">{notice}</p>}</div></details>;
}

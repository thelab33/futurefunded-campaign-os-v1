"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
export function EnrollmentRevoke({id}:{id:string}){const router=useRouter();const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");async function revoke(){if(!window.confirm("Revoke this pending invitation?"))return;setBusy(true);try{const r=await fetch("/api/platform/enrollments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"revoke",id}),credentials:"same-origin"});if(!r.ok)throw new Error();router.refresh();}catch{setMessage("Revocation not confirmed.");}finally{setBusy(false);}}return <><button disabled={busy} onClick={revoke}>Revoke invitation</button><span role="status">{message}</span></>;}

"use client";
import { useFormStatus } from "react-dom";
import { useRef, useState, type FormEvent } from "react";
import { parseNewOrganizationCampaign } from "@/domain/organizer/provisioning";
import s from "./PlatformInbox.module.css";
export function InboxSubmit({children}:{children: React.ReactNode}) {
  const {pending}=useFormStatus();
  return <button type="submit" disabled={pending}>{pending?"Working…":children}</button>;
}


/** Existing operator-only provisioning endpoint; no payment or publication action. */
export function ProvisionCampaignPanel() {
  const busy = useRef(false);
  const retry = useRef<Record<string, unknown> | null>(null);
  const [pending,setPending] = useState(false);
  const [uncertain,setUncertain] = useState(false);
  const [message,setMessage] = useState("");
  const [created,setCreated] = useState<string | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || created) return;
    const form = new FormData(event.currentTarget);
    const goal = String(form.get("goal") ?? "").trim();
    const fields = Object.fromEntries(["organizationSlug","organizationName","campaignSlug","campaignName","headline","summary"].map(key=>[key,String(form.get(key)??"").trim()]));
    const parsed = parseNewOrganizationCampaign({...fields,goalCents:/^\d{1,9}(?:\.\d{1,2})?$/.test(goal)?Math.round(Number(goal)*100):0});
    const ownerEmail = String(form.get("ownerEmail")??"").trim().toLowerCase();
    if (!retry.current && (!parsed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail) || ownerEmail.length>254)) {
      setMessage("Check the organization, campaign, goal and verified owner details."); return;
    }
    const body = retry.current ?? {...parsed,ownerEmail};
    retry.current = body;
    busy.current=true;setPending(true);setMessage("");
    try {
      const response = await fetch("/api/platform/campaigns",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify(body),signal:AbortSignal.timeout(20000),cache:"no-store"});
      const result = await response.json().catch(()=>null);
      if (response.status===201 && result?.visibility==="private" && result?.campaignSlug===body.campaignSlug && result?.organizationSlug===body.organizationSlug) {
        setCreated(result.campaignSlug);setUncertain(false);retry.current=null;
        setMessage("Private campaign created. The verified owner has been assigned. Organizer sign-in must be enabled separately. No publication or payment activation occurred.");
      } else if ([400,403,409,422].includes(response.status) && !uncertain) {
        retry.current=null;setUncertain(false);
        setMessage(response.status===409?"That organization or campaign already exists or changed. Review the existing record; no overwrite was requested.":"Creation was not accepted. Check the details, verified owner and operator access.");
      } else {
        setUncertain(true);setMessage("Creation was not confirmed. Retry the same details only, or ask an operator to reconcile the existing record.");
      }
    } catch { setUncertain(true);setMessage("Creation was not confirmed. Retry the same details only to avoid a duplicate request."); }
    finally {busy.current=false;setPending(false);}
  }
  return <section className={s.provision} aria-labelledby="provision-title">
    <p className={s.eyebrow}>Customer onboarding</p><h2 id="provision-title">Create a private organization campaign</h2>
    <p>Use an existing verified organizer account. The campaign stays private until separately reviewed. Payment routing is not configured by this action.</p>
    <form className={s.provisionForm} onSubmit={submit}>
      <fieldset disabled={pending||uncertain||created!==null}>
        <label>Organization name<input name="organizationName" required minLength={2} maxLength={160}/></label>
        <label>Organization slug<input name="organizationSlug" required pattern="[a-z0-9][a-z0-9\-]{1,79}" maxLength={80}/></label>
        <label>Campaign name<input name="campaignName" required minLength={2} maxLength={160}/></label>
        <label>Campaign slug<input name="campaignSlug" required pattern="[a-z0-9][a-z0-9\-]{1,79}" maxLength={80}/></label>
        <label>Headline<input name="headline" required minLength={2} maxLength={180}/></label>
        <label>Fundraising goal (USD)<input name="goal" required inputMode="decimal" pattern="[0-9]{1,9}([.][0-9]{1,2})?"/></label>
        <label className={s.provisionWide}>Campaign summary<textarea name="summary" required minLength={2} maxLength={600} rows={3}/></label>
        <label className={s.provisionWide}>Verified owner email<input name="ownerEmail" type="email" required maxLength={254} autoComplete="off"/></label>
      </fieldset>
      <button type="submit" disabled={pending||created!==null}>{pending?"Creating…":uncertain?"Retry same request":"Create private campaign"}</button>
      <p role="status" aria-live="polite">{message}</p>
      {created&&<p>Workspace: <a href={`/organizer/${encodeURIComponent(created)}`}>{created}</a>. The operator account does not automatically gain organizer membership.</p>}
    </form>
  </section>;
}

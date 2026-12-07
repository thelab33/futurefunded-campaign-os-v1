"use client";
import type {PublicGivingDetails} from "@/domain/campaigns/payment-presentation";
import { DEFAULT_ANONYMOUS_GIVING } from "@/domain/campaigns/supporter-privacy";
import type { CampaignGiftReviewCopy } from "@/domain/campaigns/types";
import {CheckoutRecovery} from "./CheckoutRecovery";
import { useRef, useState, type FormEvent } from "react";
import styles from "@/components/campaign/checkout/DonationForm.module.css";

type GivingFrequency = "one_time" | "monthly";
type ErrorOwner = "customAmount" | "form" | null;

export function DonationForm({ campaignSlug, amountCents, purposeId, configured, frequency, impactLabel, impactDescription, impactDisclosure, giftCopy, onBack, onChangeAmount = onBack, mode="test", givingDetails, recipientName, initialCustomAmount, ownerTest=false }: {
  mode?: "test" | "live";
  ownerTest?:boolean;
  givingDetails?:PublicGivingDetails|null;
  recipientName?: string;
  initialCustomAmount?: string;
  campaignSlug: string;
  amountCents: number;
  purposeId: string;
  configured: boolean;
  frequency: GivingFrequency;
  impactLabel: string;
  impactDescription?: string;
  impactDisclosure?: string;
  giftCopy: CampaignGiftReviewCopy;
  onBack: () => void;
  onChangeAmount?: (custom?: string) => void;
}) {
  const live=mode==="live";
  const qualification=ownerTest&&!live;
  const enabled=configured&&(!live||Boolean(givingDetails));
  const [recoveryReady,setRecoveryReady]=useState(false);
  const [customAmount, setCustomAmount] = useState(initialCustomAmount ?? "");
  const [error, setError] = useState("");
  const [errorOwner, setErrorOwner] = useState<ErrorOwner>(null);
  const [busy, setBusy] = useState(false);
  const customAmountInput = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);
  const attempt = useRef<{ details: string; token: string } | null>(null);
  const retryLocked = useRef(false);
  const [retryLockedForRender, setRetryLockedForRender] = useState(false);

  function updateRetryLock(locked: boolean) {
    retryLocked.current = locked;
    setRetryLockedForRender(locked);
  }
  const selectedDollars = amountCents / 100;
  const frequencyLabel = frequency === "monthly" ? "Monthly support" : "One-time gift";
  const overrideMatch = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(customAmount.trim());
  const overrideCents = overrideMatch ? Number(overrideMatch[1])*100+Number((overrideMatch[2]??"").padEnd(2,"0")) : 0;
  const visualDollars = overrideCents >= 100 && overrideCents <= 1000000 ? overrideCents/100 : selectedDollars;
  const overrideInvalid = Boolean(customAmount.trim()) && (overrideCents < 100 || overrideCents > 1000000);
  const displayAmount = new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", minimumFractionDigits: visualDollars % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(visualDollars);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !enabled || (!recoveryReady&&!qualification) || frequency!=="one_time") return;
    const form = new FormData(event.currentTarget);
    let chosenCents = amountCents;
    if (customAmount.trim()) {
      const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(customAmount.trim());
      if (!match) {
        setError("Enter at least $1, with up to two decimal places.");
        setErrorOwner("customAmount");
        window.requestAnimationFrame(() => customAmountInput.current?.focus());
        return;
      }
      chosenCents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
      if (chosenCents < 100) {
        setError("Enter at least $1, with up to two decimal places.");
        setErrorOwner("customAmount");
        window.requestAnimationFrame(() => customAmountInput.current?.focus());
        return;
      }
    }
    if (!Number.isSafeInteger(chosenCents) || chosenCents<100 || chosenCents>1000000) {
      setError("Choose an amount from $1 to $10,000 USD.");setErrorOwner("customAmount");
      window.requestAnimationFrame(()=>customAmountInput.current?.focus());return;
    }
    const query = new URLSearchParams(window.location.search);
    const details = { campaignSlug, amountCents: chosenCents, purposeId: customAmount.trim() ? "shared-season-fund" : purposeId,
      frequency, donorName: live ? String(form.get("donorName") ?? "") : "", donorEmail: live ? String(form.get("donorEmail") ?? "") : "",
      anonymous: !live || form.get("anonymous") === "on", sourceRef: query.get("sourceRef") ?? "campaign", sourceChannel: query.get("sourceChannel") ?? "web" };
    const serialized = JSON.stringify(details);
    if (retryLocked.current && attempt.current?.details !== serialized) {
      setError("The previous checkout request may still be processing. Restore its details before retrying, or contact the organizer.");
      setErrorOwner("form");
      return;
    }
    if (!attempt.current || attempt.current.details !== serialized) attempt.current = { details: serialized, token: crypto.randomUUID() };
    inFlight.current = true; setBusy(true); setError(""); setErrorOwner(null);
    updateRetryLock(true);
    try {
      if (qualification) {
        // Retain one request token per amount for reload/retry safety. The existing
        // owner-authorized service handles payment binding and duplicate requests.
        const key=`ff-owner-campaign-test:${campaignSlug}:${chosenCents}`;
        let token=sessionStorage.getItem(key);
        if(!token){token=crypto.randomUUID();sessionStorage.setItem(key,token);}
        const response=await fetch(`/api/organizer/${encodeURIComponent(campaignSlug)}/qualification`,{
          method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({action:"campaign-checkout",amountCents:chosenCents,requestToken:token}),signal:AbortSignal.timeout(55000)
        });
        const body=await response.json();
        if(!response.ok||body.ok!==true||body.mode!=="test")throw new Error(typeof body.error==="string"?body.error:"Owner test checkout unavailable. No live payment was initiated.");
        if(typeof body.attemptId!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.attemptId))throw new Error("Test attempt reference could not be verified.");
        if(body.returnOnly===true){window.location.assign(`/organizer/${encodeURIComponent(campaignSlug)}/qualification?attempt=${encodeURIComponent(body.attemptId)}`);return;}
        const target=new URL(body.url);
        if(target.protocol!=="https:"||target.hostname!=="checkout.stripe.com"||target.username||target.password||target.port)throw new Error("Test checkout destination could not be verified.");
        window.location.assign(target.href);return;
      }
      const response = await fetch("/api/donations/checkout", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...details, requestToken: attempt.current.token }), signal: AbortSignal.timeout(55000) });
      const body = await response.json();
      if (!response.ok || !body.ok) {
        const code = body.error?.code;
        if (["invalid_amount", "amount_below_minimum", "amount_above_maximum", "invalid_email", "invalid_name", "purpose_not_allowed", "frequency_not_allowed", "invalid_json", "checkout_disabled", "checkout_not_configured", "checkout_rate_limited", "invalid_request", "campaign_not_found"].includes(code)) updateRetryLock(false);
        throw new Error(body.error?.message ?? "Checkout could not be opened. Retry with the same details.");
      }
      if(body.mode!==mode)throw new Error("The checkout environment could not be verified. Contact the organizer before retrying.");
      if (typeof body.checkout?.returnUrl === "string") {
        const back = new URL(body.checkout.returnUrl, window.location.origin);
        const id = body.checkout.attemptId;
        if (back.origin !== window.location.origin || back.pathname !== `/c/${campaignSlug}/gift` ||
            typeof id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id) || back.searchParams.get("attempt") !== id) {
          throw new Error("The confirmation destination could not be verified.");
        }
        window.location.assign(back.href);
        return;
      }
      const url = new URL(body.checkout.url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com" || url.username || url.password || url.port) throw new Error("Checkout could not be verified. Contact the organizer.");
      window.location.assign(url.href);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Checkout could not be opened. Retry with the same details.");
      setErrorOwner("form");
    }
    finally { inFlight.current = false; setBusy(false); }
  }

  return <form
    className={styles.form}
    onSubmit={submit}
    aria-labelledby="checkout-form-title"
    aria-describedby={errorOwner === "form" ? "checkout-error" : undefined}
  >
    {!enabled && <div className={styles.readiness}>
      <span className={styles.readinessDot} aria-hidden="true" />
      <div>
        <h3 id="checkout-form-title">Online giving is currently unavailable.</h3>
        <p>You can review options. No payment will be taken.</p>
      </div>
    </div>}
    <aside className={styles.summary} aria-label="Selected campaign gift">
      <div className={styles.selectionAmount}>
        <span>Selected gift · USD</span>
        <strong>{overrideInvalid ? "Check amount" : displayAmount}</strong>
        <small>{frequencyLabel}</small>
      </div>
      <div className={styles.selectionImpact}>
        <span className={styles.impactEyebrow}>
          {impactDisclosure ? "What the shared fund can support" : "The impact you support"}
        </span>
        <strong>{customAmount.trim() ? giftCopy.fundLabel : impactLabel}</strong>
        {!customAmount.trim() && impactDescription && <p>{impactDescription}</p>}
      </div>
      <dl className={styles.giftDestination}>
        {recipientName && <div><dt>Campaign organization</dt><dd>{recipientName}</dd></div>}
        {live && enabled && givingDetails?.recipientName && <div><dt>Payment recipient</dt><dd>{givingDetails.recipientName}</dd></div>}
        <div><dt>Payment mode</dt><dd>{enabled ? live ? "Live · one-time" : "Test · no real money" : "Unavailable · no payment"}</dd></div>
        <div><dt>Destination</dt><dd>{giftCopy.fundLabel}</dd></div>
        <div><dt>Fees</dt><dd>Not estimated here; confirm any charges before paying.</dd></div>
      </dl>
      {impactDisclosure && <p className={styles.sharedFund}>{impactDisclosure}</p>}
      <details className={styles.summaryContext}>
        <summary>About this gift<span className={styles.summaryIndicator} aria-hidden="true" /></summary>
        <p className={styles.sharedFund}>{impactLabel === giftCopy.fundLabel || customAmount.trim() ? giftCopy.pooledDescription : giftCopy.illustrativeDescription}</p>
      </details>
      <button type="button" className={styles.back} onClick={() => { if (!inFlight.current && !retryLocked.current) onChangeAmount(customAmount || undefined); }} disabled={busy || retryLockedForRender}>Change amount <span aria-hidden="true">←</span></button>
    </aside>

    <div className={styles.details}>
      {enabled && <header className={styles.topline}>
        <p className={styles.eyebrow}>{live ? "Next · Stripe checkout" : "Next · Stripe test checkout"}</p>
        <h3 id="checkout-form-title">{live ? "Review your gift." : "Review your test gift."}</h3>
        <p>{live ? "Continue to Stripe to enter payment details for your one-time gift." : "Use Stripe test details. No real money is collected."}</p>
      </header>}

    {enabled&&!qualification&&<CheckoutRecovery slug={campaignSlug} mode={mode} onReady={setRecoveryReady}/> }
    {enabled&&qualification&&<p className={styles.note}>Owner-only test checkout. After payment, the existing financial qualification workspace shows verified status and test receipts. Retrying the same amount in this tab resumes the same attempt.</p>}
    {enabled && <>
    <fieldset disabled={busy}>
      <legend>Gift amount</legend>
      <label className={styles.override}>
        <span>Other amount <small>optional</small></span>
        <input
          ref={customAmountInput}
          id="checkout-custom-amount"
          name="customAmount"
          type="text"
          inputMode="decimal"
          value={customAmount}
          onChange={(event) => {
            setCustomAmount(event.target.value);
            if (errorOwner === "customAmount") {
              setError("");
              setErrorOwner(null);
            }
          }}
          placeholder={`$${selectedDollars.toFixed(2)} selected`}
          maxLength={9}
          aria-invalid={errorOwner === "customAmount"}
          aria-errormessage={errorOwner === "customAmount" ? "checkout-custom-amount-error" : undefined}
          aria-describedby="checkout-custom-amount-help"
        />
        <small id="checkout-custom-amount-help">Leave blank to keep your selection. $1–$10,000 USD; custom amounts support the {giftCopy.fundLabel.toLowerCase()}.</small>
      </label>
    </fieldset>
    {live ? <fieldset disabled={busy}>
      <legend>Your details</legend>
      <div className={styles.fields}>
        <label>Email for your receipt <small>optional</small><input name="donorEmail" type="email" autoComplete="email" maxLength={254} aria-describedby="donor-receipt-email-hint"/></label>
        <p id="donor-receipt-email-hint">Provide an email to request a receipt after successful payment. Receipt access is also available from your confirmation page.</p>
        <label>Name <small>optional</small><input name="donorName" autoComplete="name" maxLength={100}/></label>
      </div>
      <label className={styles.anonymous}><input name="anonymous" type="checkbox" defaultChecked={DEFAULT_ANONYMOUS_GIVING} aria-describedby="checkout-recognition-privacy"/> Keep my name private on any future public supporter recognition</label>
      <p id="checkout-recognition-privacy" className={styles.note}>This preference alone does not authorize public recognition. Public supporter activity is currently unavailable.</p>
    </fieldset> : <p className={styles.note}>Test gifts are anonymous. Do not enter real donor or card details on the test payment screen.</p>}
    </>}

    {frequency === "monthly" && <p className={styles.note}>Monthly giving is not available. Return to the campaign and choose a one-time gift.</p>}
    {error && <p role={errorOwner === "form" ? "alert" : undefined} id={errorOwner === "customAmount" ? "checkout-custom-amount-error" : "checkout-error"} className={styles.error}>{error}</p>}
    <div className={styles.actions}>
      {enabled ? <button className={styles.submit} type="submit" disabled={busy||(!recoveryReady&&!qualification)||frequency!=="one_time"}>
        {busy ? (live?"Opening checkout…":"Opening test checkout…") : (live?"Continue to Stripe checkout":"Continue to Stripe test checkout")}
        {!busy && <span aria-hidden="true">→</span>}
      </button> : <button className={styles.returnButton} type="button" onClick={onBack}>
        Return to campaign <span aria-hidden="true">→</span>
      </button>}
    </div>
    {enabled && <p className={styles.note}>Payment details are entered on Stripe. Any applicable charges must be disclosed before payment; this summary does not estimate fees.</p>}
    {enabled&&live&&givingDetails&&<p className={styles.note}>
      <a href={`mailto:${givingDetails.supportEmail}`}>Contact the organizer</a>{" · "}<a href={givingDetails.privacyUrl}>Privacy policy</a>{" · "}<a href={givingDetails.termsUrl}>Campaign terms</a>
    </p>}
    </div>
  </form>;
}

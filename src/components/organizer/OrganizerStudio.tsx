"use client";

import Link from "next/link";
import { createAuthClient } from "better-auth/react";
import { CampaignUpdateCard } from "@/components/campaign/CampaignUpdateCard";
import { PeoplePermissions } from "./PeoplePermissions";
import { PartnershipWorkspace } from "./PartnershipWorkspace";
import { CampaignTrustSettings } from "./CampaignTrustSettings";
import { CanonicalSandboxPanel } from "./CanonicalSandboxPanel";
import { CommunicationsPanel } from "./CommunicationsPanel";
import { SubscriberSummary } from "./SubscriberSummary";
import { PaymentConnectionSummary } from "./PaymentConnectionSummary";
import { LivePaymentConnectionSummary } from "./LivePaymentConnectionSummary";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { validateDispatchDraft, DispatchValidationError, type DispatchCategory } from "@/domain/organizer/dispatch-rules";
import styles from "./OrganizerStudio.module.css";
import { isStudioAccessDenied, type StudioAccessChange } from "./studio-access";

type Entry = { id: string; title: string; summary: string; category: DispatchCategory;
  status: "draft" | "published"; version: number; updated_at: string; published_at: string | null; local_public_approved?: boolean };
type Filter = "all" | "draft" | "published";
type WorkspaceView = "overview" | "updates" | "editor" | "preview" | "operations" | "partnerships";
const seasonCategories: ReadonlyArray<{ value: DispatchCategory; label: string }> = [
  {value:"practice",label:"Practices & gym time"}, {value:"competition",label:"Tournaments"},
  {value:"travel",label:"Travel"}, {value:"equipment",label:"Uniforms & equipment"},
  {value:"access",label:"Participation & scholarships"}, {value:"community",label:"Community"},
];
const communityCategories: typeof seasonCategories = [
  {value:"practice",label:"Activities & facilities"}, {value:"competition",label:"Events & milestones"},
  {value:"travel",label:"Travel & transport"}, {value:"equipment",label:"Materials & equipment"},
  {value:"access",label:"Access & assistance"}, {value:"community",label:"Community"},
];
const blank = { title: "", summary: "", category: "practice" as DispatchCategory };
const previewEntries: Entry[] = [
  { id: "preview-draft", title: "Season preparation update", summary: "Preview sample only — organize gym time, tournament travel, and program milestones. No real campaign update is stored here.", category: "practice", status: "draft", version: 1, updated_at: "2026-10-18T12:00:00Z", published_at: null },
];

function updatedLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Update time unavailable" : new Intl.DateTimeFormat(undefined,
    { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

// Counts and write actions must be based on a successful, current read.
function studioRecordsCurrent(loaded: boolean, loading: boolean, loadError: string): boolean {
  return loaded && !loading && !loadError;
}

// A saved configuration is not proof of internet visibility or live checkout.
type SavedReadiness = { goalCents: number; visibility: "private" | "published" };
type ReadinessState = { kind: "loading" | "unavailable" | "denied" } | { kind: "available"; record: SavedReadiness };

function parseSavedReadiness(value: unknown, slug: string): SavedReadiness | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (record.campaign_slug !== slug || (record.visibility !== "private" && record.visibility !== "published")) return null;
  const raw = record.goal_cents;
  const cents = typeof raw === "number" ? raw : typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(cents) || cents < 0) return null;
  return { goalCents: cents, visibility: record.visibility };
}

async function readSavedReadiness(slug: string, signal: AbortSignal): Promise<ReadinessState> {
  try {
    const response = await fetch(`/api/organizer/${encodeURIComponent(slug)}/configuration`, {
      cache: "no-store", credentials: "same-origin", signal,
    });
    if (response.status === 401 || response.status === 403) return { kind: "denied" };
    if (!response.ok) return { kind: "unavailable" };
    const record = parseSavedReadiness(await response.json(), slug);
    return record ? { kind: "available", record } : { kind: "unavailable" };
  } catch { return { kind: "unavailable" }; }
}

function readinessPublicationLabel(record: SavedReadiness, hostedPublicEnabled: boolean): string {
  if (record.visibility === "private") return "Private record";
  return hostedPublicEnabled ? "Published staging record" : "Published configuration record";
}

function CampaignReadiness(
  props: Parameters<typeof CampaignReadinessInner>[0]
) {
  return <CampaignReadinessInner key={props.slug} {...props} />;
}

function CampaignReadinessInner({ slug, hostedPublicEnabled, busy, onOperations, onAccessChange }: {
  slug: string; hostedPublicEnabled: boolean; busy: boolean;
  onOperations: () => void; onAccessChange: (change: StudioAccessChange) => void;
}) {
  const [result, setResult] = useState<{
    slug: string;
    revision: number;
    onAccessChange: typeof onAccessChange;
    value: ReadinessState;
  } | null>(null);
  const [revision, setRevision] = useState(0);
  const state: ReadinessState =
    result &&
    result.slug === slug &&
    result.revision === revision &&
    result.onAccessChange === onAccessChange
      ? result.value
      : { kind: "loading" };
  useEffect(() => {
    const controller = new AbortController();
    void readSavedReadiness(slug, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setResult({ slug, revision, onAccessChange, value: result });
      if (result.kind === "denied") onAccessChange("revoked");
    });
    return () => controller.abort();
  }, [slug, revision, onAccessChange]);
  const record = state.kind === "available" ? state.record : null;
  return <section className={styles.panel} aria-labelledby="studio-readiness-title" aria-busy={state.kind === "loading"}>
    <div className={styles.panelHead}>
      <div><p className={styles.eyebrow}>Campaign control</p><h2 id="studio-readiness-title">Campaign readiness</h2>
        <p className={styles.panelSubline}>Campaign settings and next steps. Review payment administration for current checkout availability and financial reporting.</p></div>
      <button className={styles.outline} type="button" disabled={busy || state.kind === "loading" || state.kind === "denied"}
        onClick={() => { setRevision(value => value + 1); }}>Refresh settings</button>
    </div>
    <p className={styles.panelSubline} role="status">{state.kind === "loading" ? "Checking saved campaign settings…" : state.kind === "available" ? "Saved configuration retrieved." : "Saved configuration unavailable. Refresh settings to retry."}</p>
    <dl className={styles.overviewStats}>
      <div><dt>Saved fundraising goal</dt><dd>{record ? (record.goalCents > 0 ? new Intl.NumberFormat("en-US", {style:"currency",currency:"USD",minimumFractionDigits:0,maximumFractionDigits:2}).format(record.goalCents / 100) : "Not set") : "—"}<small>Target, not money raised</small></dd></div>
      <div><dt>Publication record</dt><dd className={styles.overviewRole}>{record ? readinessPublicationLabel(record, hostedPublicEnabled) : "Unavailable"}<small>Open the public campaign to verify visibility</small></dd></div>
      <div><dt>Giving &amp; reporting</dt><dd className={styles.overviewRole}>Review setup<small>See Payments for current checkout status; see Finances for ledger totals</small></dd></div>
    </dl>
    <div className={styles.actions}><button type="button" className={styles.outline} disabled={busy || state.kind === "denied"} onClick={onOperations}>Review contact, access &amp; payment setup</button></div>
  </section>;
}

function OverviewLedger({slug, onNavigate}: {slug:string; onNavigate:()=>boolean}) {
  type Summary = {environment:"sandbox"|"live"; gross:number; retained:number; payments:number; refunded:number};
  const [result,setResult]=useState<{slug:string; revision:number; summary:Summary|null}|null>(null);
  const [revision,setRevision]=useState(0);
  const current=result?.slug===slug && result.revision===revision ? result : null;
  useEffect(()=>{
    const controller=new AbortController();
    void fetch(`/api/organizer/${encodeURIComponent(slug)}/finances`,{credentials:"same-origin",cache:"no-store",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(20000)])}).then(async response=>{
      if(!response.ok) throw Error("Unavailable");
      const report=await response.json();
      const t=report.totals;
      if(report.campaignSlug!==slug || report.currency!=="usd" || !["sandbox","live"].includes(report.environment) || !t || ![t.grossCents,t.remainingPrincipalCents,t.successfulPayments,t.refundedCents].every(v=>Number.isSafeInteger(v)&&v>=0)) throw Error("Invalid report");
      if(!controller.signal.aborted)setResult({slug,revision,summary:{environment:report.environment,gross:t.grossCents,retained:t.remainingPrincipalCents,payments:t.successfulPayments,refunded:t.refundedCents}});
    }).catch(()=>{if(!controller.signal.aborted)setResult({slug,revision,summary:null});});
    return ()=>controller.abort();
  },[slug,revision]);
  const summary=current?.summary;
  const money=(v:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(v/100);
  return <section className={`${styles.panel} ${styles.signatureLedger}`} aria-labelledby="signature-ledger" aria-busy={!current}>
    <div className={styles.panelHead}><div><p className={styles.eyebrow}>Financial performance</p><h2 id="signature-ledger">Contribution ledger</h2><p className={styles.panelSubline}>{summary?.environment==="sandbox"?"Sandbox · Test transactions only":summary?.environment==="live"?"Live · Verified ledger":"Verified financial reporting"}</p></div><button type="button" className={styles.outline} disabled={!current} onClick={()=>setRevision(v=>v+1)}>Refresh</button></div>
    <dl className={styles.signatureMetrics}>{[["Lifetime gross",summary?money(summary.gross):"—"],["Retained principal",summary?money(summary.retained):"—"],["Successful payments",summary?String(summary.payments):"—"],["Refunded",summary?money(summary.refunded):"—"]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <p className={styles.panelSubline} role="status">{!current?"Loading verified ledger…":!summary?"Financial report unavailable. Review Finances or retry.":summary.payments===0?"No successful payments recorded.":"Ledger totals exclude fees and payouts. Payments are not unique supporters."}</p>
    <a className={styles.signatureLink} href={`/organizer/${encodeURIComponent(slug)}/finances`} onClick={event=>{if(!onNavigate())event.preventDefault();}}>Open financial report →</a>
  </section>;
}

const organizerAuthClient = createAuthClient();

type StudioProps = {
  canonicalSandbox?: boolean;
  productionRuntime?: boolean;
  financialReportingAvailable?: boolean;
  slug: string;
  organization: string;
  role: "owner" | "publisher" | "editor";
  journalPreviewUrl?: string;
  previewMode?: boolean;
  trustEnabled?: boolean;
  productionContactEnabled?: boolean;
  productionSponsorshipEnabled?: boolean;
  productionRecognitionEnabled?: boolean;
  productionUpdatesEnabled?: boolean;
  privateOperationsPreview?: boolean;
  localPublicationEnabled?: boolean;
  hostedPublicEnabled?: boolean;
  financeSetupAvailable?: boolean;
  initialView?: "overview" | "updates" | "operations";
};

export function OrganizerStudio(props: StudioProps) {
  const [accessChange, setAccessChange] = useState<StudioAccessChange | null>(null);
  const noticeRef = useRef<HTMLHeadingElement>(null);
  const closeWorkspace = useCallback((change: StudioAccessChange) => {
    setAccessChange(current => current === "revoked" ? current : change);
  }, []);

  useEffect(() => {
    if (accessChange) noticeRef.current?.focus();
  }, [accessChange]);

  if (accessChange) {
    return <section className={styles.panel} aria-labelledby="workspace-access-title">
      <div role="alert">
        <h1 ref={noticeRef} tabIndex={-1} id="workspace-access-title">
          {accessChange === "revoked" ? "Organizer access unavailable" : "Organizer permissions changed"}
        </h1>
        <p>{accessChange === "revoked"
          ? "Your session ended or access to this campaign is no longer active."
          : "Reload to continue with your current campaign permissions."}</p>
      </div>
      <a href={`/organizer/${encodeURIComponent(props.slug)}`}>Reload Organizer Studio</a>
    </section>;
  }
  return <StudioWorkspace {...props} onAccessChange={closeWorkspace} />;
}

function StudioWorkspace({ financeSetupAvailable = false, canonicalSandbox = false, productionRuntime = false, slug, organization, role, financialReportingAvailable = false, journalPreviewUrl, previewMode = false, trustEnabled = false, productionSponsorshipEnabled = false, productionRecognitionEnabled = false, productionContactEnabled = false, productionUpdatesEnabled = false, privateOperationsPreview = false, localPublicationEnabled = false, hostedPublicEnabled = false, initialView = "overview", onAccessChange }:
  StudioProps & { onAccessChange: (change: StudioAccessChange) => void }) {
  const categories = slug === "connect-atx-elite" ? seasonCategories : communityCategories;
  const [entries, setEntries] = useState<Entry[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [view, setView] = useState<WorkspaceView>(initialView);
  const [operationsSection, setOperationsSection] = useState("overview");
  const [conflict, setConflict] = useState(false);
  const [reviewedUncertainCreate, setReviewedUncertainCreate] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [publishingDevice, setPublishingDevice] = useState<"desktop" | "mobile">("desktop");
  const [confirmation, setConfirmation] = useState<Entry | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  const allowNavigation = useRef(false);
  const headline = useRef<HTMLInputElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const operationsHeading = useRef<HTMLHeadingElement>(null);
  const partnershipsHeading = useRef<HTMLHeadingElement>(null);
  const focusView = useRef(false);
  const confirmCancel = useRef<HTMLButtonElement>(null);
  const overviewHeading = useRef<HTMLHeadingElement>(null);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const retryNotice = useRef<HTMLParagraphElement>(null);
  const focusRetryNotice = useRef(false);
  const base = `/api/organizer/${encodeURIComponent(slug)}/dispatch`;
  const canReturnToDraft = role !== "editor";
  const localJournal = !previewMode && journalPreviewUrl === `/c/${encodeURIComponent(slug)}?studio=journal`;
  const campaignHref = `/c/${encodeURIComponent(slug)}`;
  const canPublishLocally = !previewMode && (localPublicationEnabled || hostedPublicEnabled || productionUpdatesEnabled) && role !== "editor";
  const archivedLabel = productionUpdatesEnabled ? "Publication records" : hostedPublicEnabled ? "Published records" : localJournal || localPublicationEnabled ? "Journal entries" : "Archived entries";
  const original = editing ?? blank;
  const recordsCurrent = studioRecordsCurrent(loaded, loading, loadError);
  const dirty = form.title !== original.title || form.summary !== original.summary || form.category !== original.category;

  const readEntries = useCallback(async (signal?: AbortSignal) => {
    if (previewMode) return previewEntries;
    const response = await fetch(base, { cache: "no-store", credentials: "same-origin", signal });
    if (isStudioAccessDenied(response)) {
      onAccessChange("revoked");
      throw new Error("Organizer access unavailable.");
    }
    if (!response.ok) throw new Error("Updates could not be loaded. Check your connection and try again.");
    const body = await response.json() as { entries?: Entry[]; role?: StudioProps["role"] };
    if (body.role !== role && (body.role === "owner" || body.role === "publisher" || body.role === "editor")) {
      onAccessChange("role-changed");
      throw new Error("Organizer permissions changed.");
    }
    if (!Array.isArray(body.entries)) throw new Error("The update list could not be read. Please retry.");
    return body.entries;
  }, [base, onAccessChange, previewMode, role]);
  async function refresh(focusFeedback = false) {
    setLoading(true); setLoadError("");
    try {
      const latest = await readEntries();
      setEntries(latest);
      setLoaded(true);
      setUncertain(false);
      if (focusFeedback) listHeading.current?.focus();
    } catch (failure) {
      focusRetryNotice.current = focusFeedback;
      setLoadError(failure instanceof Error ? failure.message : "Updates could not be loaded.");
    } finally { setLoading(false); }
  }
  useEffect(() => {
    if (!loadError || loading || !focusRetryNotice.current) return;
    focusRetryNotice.current = false;
    retryNotice.current?.focus();
  }, [loadError, loading]);
  useEffect(() => {
    const controller = new AbortController();
    void readEntries(controller.signal).then(latest => {
      if (!controller.signal.aborted) { setEntries(latest); setLoaded(true); setLoading(false); }
    }).catch(failure => {
      if (!controller.signal.aborted) {
        setLoadError(failure instanceof Error ? failure.message : "Updates could not be loaded.");
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, [readEntries]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { if (!allowNavigation.current) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (confirmation) confirmCancel.current?.focus();
  }, [confirmation]);
  useEffect(() => {
    if (!focusView.current) return;
    focusView.current = false;
    const target = { overview: overviewHeading, updates: listHeading, editor: headline, preview: previewHeading, operations: operationsHeading, partnerships: partnershipsHeading };
    target[view].current?.focus();
  }, [view]);

  function goTo(next: WorkspaceView) {
    if (next === view) return;
    focusView.current = true;
    setView(next);
  }

  function closeConfirmation() {
    setConfirmation(null);
    listHeading.current?.focus({ preventScroll: true });
  }

  function mayDiscard() {
    return !dirty || window.confirm("Discard your unsaved changes?");
  }

  function openEditor(entry: Entry | null) {
    setEditing(entry);
    setForm(entry ? { title: entry.title, summary: entry.summary, category: entry.category } : blank);
    setError("");
    setNotice("");
    setConflict(false);
    setReviewedUncertainCreate(false);
    goTo("editor");
  }

  function leaveEditor(next: "overview" | "updates" | "operations" | "partnerships") {
    if (lock.current || !mayDiscard()) return;
    setEditing(null);
    setForm(blank);
    setError("");
    setConflict(false);
    setReviewedUncertainCreate(false);
    setConfirmation(null);
    goTo(next);
  }

  async function mutate(url: string, method: "POST" | "PATCH", data: unknown) {
    let response: Response;
    try {
      response = await fetch(url, { method, credentials: "same-origin",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    } catch {
      setUncertain(true);
      throw new Error("The result could not be confirmed. Refresh updates before retrying. Your text is still here.");
    }
    if (isStudioAccessDenied(response)) {
      onAccessChange("revoked");
      throw new Error("Organizer access unavailable.");
    }
    if (response.status === 409) {
      if (view === "editor") setConflict(true);
      throw new Error("The saved update changed. Refresh updates to review the latest version. Your edits are still here.");
    }
    if (!response.ok) {
      const body = await response.json().catch(() => null) as { error?: string } | null;
      if (response.status >= 500) setUncertain(true);
      throw new Error(body?.error || "The change could not be confirmed. Refresh updates before retrying.");
    }
    return response;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (previewMode || lock.current || !recordsCurrent || uncertain || requiresReview || reviewedUncertainCreate || !dirty) return;
    let content;
    try { content = validateDispatchDraft(form); }
    catch (failure) {
      setError(failure instanceof DispatchValidationError ? failure.message : "Check the update text.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = editing
        ? await mutate(`${base}/${encodeURIComponent(editing.id)}`, "PATCH", { ...content, version: editing.version })
        : await mutate(base, "POST", content);
      const receipt = await response.json().catch(() => null) as { id?: string; version?: number } | null;
      const id = editing?.id ?? receipt?.id;
      const version = editing ? receipt?.version : 1;
      if (!id || typeof version !== "number" || !Number.isSafeInteger(version) || version < 1) {
        setUncertain(true);
        throw new Error("The save receipt could not be confirmed. Refresh updates to check the result.");
      }
      const saved: Entry = { ...content, id, version, status: "draft", updated_at: "", published_at: null };
      setEditing(saved);
      setForm(content);
      setNotice("Draft saved. You can preview it privately.");
      await refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save. Your text is preserved.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function approveLocally(entry: Entry) {
    if (!canPublishLocally || lock.current || entry.status !== "draft" || !recordsCurrent || uncertain) return;
    lock.current = true; setBusy(true); setError(""); setNotice("");
    try {
      await mutate(`${base}/${encodeURIComponent(entry.id)}`, "POST", { action: (hostedPublicEnabled || productionUpdatesEnabled) ? "publish" : "approve_local", version: entry.version, permission: true });
      closeConfirmation();
      setNotice(productionUpdatesEnabled ? "Public update approval saved. Verify the published campaign." : hostedPublicEnabled ? "Update published on staging." : "Update approved for local campaign display.");
      await refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Local approval could not be confirmed.");
    } finally { lock.current = false; setBusy(false); }
  }

  async function returnToDraft(entry: Entry) {
    if (previewMode || lock.current || !canReturnToDraft || entry.status !== "published" || !recordsCurrent || uncertain) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await mutate(`${base}/${encodeURIComponent(entry.id)}`, "POST", { action: "unpublish", version: entry.version });
      closeConfirmation();
      setNotice("Returned to private drafts. Public display is no longer approved.");
      await refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not return the entry to drafts.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function openPreview() {
    if (lock.current || loading || uncertain || requiresReview || reviewedUncertainCreate) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const latest = await readEntries();
      setEntries(latest);
      setLoaded(true);
      setLoadError("");
      if (editing && !latest.some(entry => entry.id === editing.id && entry.status === "draft" && entry.version === editing.version)) {
        setConflict(true);
        setError("The saved draft changed. Review the latest version before opening the preview.");
        return;
      }
      goTo("preview");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Preview unavailable. Try again.");
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  async function recoverMutation() {
    if (view === "editor" && !editing && uncertain) setReviewedUncertainCreate(true);
    await refresh(view === "updates");
  }

  function reviewLatest(latest: Entry) {
    if (!editing) return;
    setForm({
      title: form.title === editing.title ? latest.title : form.title,
      summary: form.summary === editing.summary ? latest.summary : form.summary,
      category: form.category === editing.category ? latest.category : form.category,
    });
    setEditing(latest);
    setConflict(false);
    setError("");
    headline.current?.focus();
  }

  async function signOut() {
    if (previewMode || busy || lock.current) return;
    if (!mayDiscard()) return;

    lock.current = true;
    setBusy(true);
    setError("");

    try {
      const result = await organizerAuthClient.signOut();

      if (result.error) {
        throw new Error("Sign-out could not be completed.");
      }

      allowNavigation.current = true;
      window.location.replace(
        `/organizer/${encodeURIComponent(slug)}`
      );
    } catch {
      setError(
        "We couldn't sign you out. Please retry. Your session may still be active."
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const privateDrafts = entries.filter(entry => entry.status === "draft");
  const drafts = privateDrafts.length;
  const recentDraft = privateDrafts[0];
  const published = entries.length - drafts;
  const publishedLabel = productionUpdatesEnabled ? "publication record" : hostedPublicEnabled ? "published record" : localJournal || localPublicationEnabled ? "journal entry" : "archived entry";
  const visible = entries.filter(entry => (filter === "all" || entry.status === filter)
    && `${entry.title} ${entry.summary}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const blocked = previewMode || busy || !recordsCurrent || uncertain;
  const latestDraft = editing && entries.find(entry => entry.id === editing.id && entry.status === "draft");
  const editingUnavailable = Boolean(editing && loaded && !loading && !loadError && !latestDraft);
  const requiresReview = conflict || editingUnavailable || Boolean(latestDraft && editing && latestDraft.version !== editing.version);
  const matchesUncertainCreate = reviewedUncertainCreate && entries.filter(entry =>
    entry.status === "draft" && entry.title === form.title.trim().normalize("NFC") && entry.summary === form.summary.trim().normalize("NFC") && entry.category === form.category);

  function beforeNavigation() {
    if (lock.current || !mayDiscard()) return false;
    allowNavigation.current = true;
    return true;
  }

  return <div className={styles.studio} data-signature-studio="s13-v1" data-ff-overview={view === "overview" ? "v53" : undefined}>
    <aside className={styles.sidebar} aria-label="Workspace navigation">
      <div className={styles.identity}>
        <p className={styles.eyebrow}>Campaign workspace</p>
        <strong>{organization}</strong>
        <span className={styles.role}>{role}</span>
      </div>
      <nav className={styles.workspaceNav} aria-label="Organizer workspace">
        <p className={styles.navCaption}>Workspace</p>
        <button type="button" className={styles.navControl} aria-current={view === "overview" ? "page" : undefined}
          onClick={() => leaveEditor("overview")} disabled={busy}>Overview</button>
        <button type="button" className={styles.navControl} aria-current={view === "updates" || view === "editor" || view === "preview" ? "page" : undefined}
          onClick={() => leaveEditor("updates")} disabled={busy}>Drafts &amp; updates</button>
        <button type="button" className={styles.navControl} aria-current={view === "operations" ? "page" : undefined}
          onClick={() => leaveEditor("operations")} disabled={busy}>Campaign operations</button>
        {(trustEnabled || productionSponsorshipEnabled) && role === "owner" && !previewMode && <button type="button" className={styles.navControl} aria-current={view === "partnerships" ? "page" : undefined} onClick={() => leaveEditor("partnerships")} disabled={busy}>Partnerships</button>}
      </nav>
      {!previewMode && <div className={styles.account}>
        <p className={styles.navCaption}>Campaign management</p>
        {role === "owner" && (financialReportingAvailable || canonicalSandbox || financeSetupAvailable) && <a href={`/organizer/${encodeURIComponent(slug)}/finances`} onClick={event=>{if(!beforeNavigation())event.preventDefault();}}>Finances</a>}
        {role === "owner" && canonicalSandbox && <a href={`/organizer/${encodeURIComponent(slug)}/stripe`} onClick={event=>{if(!beforeNavigation())event.preventDefault();}}>Payments</a>}
        <Link href={`/organizer/${encodeURIComponent(slug)}/identity`} prefetch={false} onNavigate={event => {
          if (lock.current || !mayDiscard()) event.preventDefault();
        }}>Campaign Identity &amp; Story</Link>
        <Link href={`/organizer/${encodeURIComponent(slug)}/brand`} prefetch={false} onNavigate={event => {
          if (lock.current || !mayDiscard()) event.preventDefault();
        }}>Brand &amp; Media</Link>
        <Link href="/organizer" prefetch={false} onNavigate={event => {
          if (lock.current || !mayDiscard()) event.preventDefault();
        }}>All workspaces</Link>
        {localJournal && <a href={journalPreviewUrl} onClick={event => { if (!beforeNavigation()) event.preventDefault(); }}>
          Open private journal <span aria-hidden="true">→</span>
        </a>}
        <a href={campaignHref} onClick={event => { if (!beforeNavigation()) event.preventDefault(); }}>
          View campaign <span aria-hidden="true">→</span>
        </a>
        <button className={styles.link} type="button" disabled={busy} onClick={() => void signOut()}>Sign out</button>
      </div>}
    </aside>

    <div className={styles.workspace} data-operations={view === "operations" ? "v55" : undefined} data-partnerships={view === "partnerships" ? "true" : undefined} data-publishing={view === "updates" || view === "editor" || view === "preview" ? "true" : undefined}>
      <header className={`${styles.workspaceHeader} ${styles.campaignMasthead}`}>
        <div>
          <p className={styles.eyebrow}>Organizer Studio</p>
          <div className={styles.workspaceHeading}>
            <h1>{organization}</h1>
            <span className={styles.role}>{role}</span>
          </div>
          <p>{previewMode ? "Sample workspace" : view === "overview" ? "Campaign overview · Private organizer workspace" : "Private campaign workspace"}</p>
        </div>
      </header>
      <p className={styles.notice}>{previewMode ? "Explore the workspace with sample updates." : productionUpdatesEnabled ? "Authorized public updates require review. Public visibility depends on campaign publication." : hostedPublicEnabled ? "Synthetic staging campaign: reviewed updates can be published here. Payments remain disabled." : localPublicationEnabled ? slug === "connect-atx-elite" ? "Local campaign updates require owner or publisher approval. Internet publication and payments remain disabled." : "Public updates require owner or publisher approval." : slug === "connect-atx-elite" ? "Public publishing is disabled. Drafts are available for private review." : "Review saved story and brand in Brand & Media to manage campaign publication."}</p>
      <div className={styles.feedback} role="status" aria-live="polite" aria-atomic="true">{notice}</div>
      {error && <div role="alert" className={styles.error}>{error}</div>}
      {uncertain && <div className={styles.recovery}>
        <p>Check the latest updates before retrying. For a new draft, look for a matching saved entry before creating another.</p>
        <button type="button" className={styles.outline} disabled={busy || loading} onClick={() => void recoverMutation()}>Refresh updates</button>
      </div>}
      {view !== "updates" && loadError && <div className={styles.recovery}>
        <p role="alert">{loadError}</p>
        <button type="button" className={styles.outline} disabled={busy || loading} onClick={() => void refresh()}>Retry loading updates</button>
      </div>}

      {view === "overview" && !previewMode && role === "owner" && (financialReportingAvailable || canonicalSandbox || financeSetupAvailable) && <OverviewLedger key={slug} slug={slug} onNavigate={beforeNavigation}/>}
      {view === "overview" && !previewMode && <div className={styles.signatureReadinessGrid}>
      {view === "overview" && !previewMode && <CampaignReadiness key={`${slug}:${role}`} slug={slug} hostedPublicEnabled={hostedPublicEnabled} busy={busy} onAccessChange={onAccessChange} onOperations={() => leaveEditor("operations")} />}
      {view === "overview" && !previewMode && canonicalSandbox && <CanonicalSandboxPanel key={slug} slug={slug}/>}
      </div>}

      {view === "overview" && !previewMode && (
        <section className={`${styles.panel} ${styles.campaignSetup}`} aria-labelledby="studio-campaign-setup">
          <h2 id="studio-campaign-setup">Campaign management</h2>
          <div className={styles.setupGrid}>
            <div className={`${styles.setupCard} ${styles.setupLead}`}>
              <h3>Story &amp; private preview</h3>
              <p>Edit your headline, supporting message, and story. Save a draft to preview it privately.</p>
              <Link href={`/organizer/${encodeURIComponent(slug)}/identity`}
                prefetch={false} onNavigate={event => {
                  if (lock.current || !mayDiscard()) event.preventDefault();
                }}>Edit &amp; preview campaign</Link>
            </div>
            <div className={styles.setupCard}>
              <h3>Brand &amp; photos</h3>
              <p>Update the campaign logo, colors, and photography.</p>
              <Link href={`/organizer/${encodeURIComponent(slug)}/brand`}
                prefetch={false} onNavigate={event => {
                  if (lock.current || !mayDiscard()) event.preventDefault();
                }}>Edit brand &amp; media</Link>
            </div>
            <div className={styles.setupCard}>
              <h3>Supporter view</h3>
              <p>Open the supporter view if available. Review contact, access and payment readiness in Campaign operations.</p>
              <a href={campaignHref} onClick={event => {
                if (!beforeNavigation()) event.preventDefault();
              }}>View campaign</a>
              <button className={styles.outline} type="button" disabled={busy} onClick={() => leaveEditor("operations")}>Review campaign readiness</button>
            </div>
          </div>
        </section>
      )}

      {view === "overview" && <section className={styles.panel} aria-labelledby="studio-overview" aria-busy={loading}>
        <div className={styles.panelHead}>
          <div><p className={styles.eyebrow}>Content &amp; activity</p><h2 ref={overviewHeading} tabIndex={-1} id="studio-overview">Updates overview</h2><p className={styles.panelSubline}>Review your updates and choose the next step for your campaign.</p></div>
        </div>
        {!recordsCurrent && <p className={styles.panelSubline} role="status">{loading ? "Refreshing workspace totals…" : "Current totals unavailable. Retry loading updates before making changes."}</p>}
        <dl className={styles.overviewStats}>
          <div><dt>Private drafts</dt><dd>{recordsCurrent ? drafts : "—"}<small>Available to your workspace</small></dd></div>
          <div><dt>{archivedLabel}</dt><dd>{recordsCurrent ? published : "—"}<small>{productionUpdatesEnabled ? "Public visibility requires production approval" : hostedPublicEnabled ? "Publication records · campaign visibility also applies" : localPublicationEnabled ? "Journal records · approval shown per entry" : localJournal ? "In your private journal" : "Outside your draft queue"}</small></dd></div>
          <div><dt>Your role</dt><dd className={styles.overviewRole}>{role}<small>For this campaign</small></dd></div>
        </dl>
        {!previewMode && recordsCurrent && <section className={styles.signatureActivity} aria-label="Recent update activity">
          <h3>Recent update activity</h3>
          {entries.length === 0 ? <p>No campaign updates recorded yet.</p> : <ul>{[...entries].sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).slice(0,3).map(entry=><li key={entry.id}><div><strong>{entry.title}</strong><small>{updatedLabel(entry.updated_at)}</small></div><span>{entry.status === "draft" ? "Private draft" : "Publication record"}</span></li>)}</ul>}
        </section>}
        <div className={styles.overviewCards}>
          <section className={`${styles.overviewCard} ${styles.nextAction}`} aria-labelledby="studio-next-action">
            <p className={styles.eyebrow}>Your next step</p>
            <h3 id="studio-next-action">{uncertain ? "Confirm your last change" : !recordsCurrent ? "Check workspace availability" : recentDraft ? "Review your saved draft" : "Write a campaign update"}</h3>
            <p>{uncertain ? "Refresh updates before retrying an unconfirmed change." : !recordsCurrent ? "Refresh updates before choosing your next action." : recentDraft ? recentDraft.title : "Start a private draft for your community and supporters."}</p>
            {uncertain || !recordsCurrent ? <button type="button" disabled={loading || busy} onClick={() => void (uncertain ? recoverMutation() : refresh())}>{loading ? "Checking updates…" : "Refresh updates"}</button> :
              <button type="button" disabled={busy} onClick={() => openEditor(recentDraft ?? null)}>{recentDraft ? "Open saved draft" : "New update"}</button>}
          </section>
          <section className={styles.overviewCard} aria-labelledby="studio-collection">
            <h3 id="studio-collection">Your updates</h3>
            <p>Find a private draft or review the update collection.</p>
            <div className={styles.actions}>
              <button type="button" className={styles.outline} onClick={() => goTo("updates")}>Browse updates</button>
              {recentDraft && <button type="button" className={styles.outline}
                disabled={loading || busy || uncertain || Boolean(loadError)} onClick={() => openEditor(null)}>New update</button>}
            </div>
          </section>
        </div>
      </section>}

      {view === "updates" && <section className={`${styles.panel} ${styles.signatureUpdates}`} aria-labelledby="dispatch-list-title" aria-busy={loading}>
        <div className={styles.panelHead}>
          <div>
            <p className={styles.eyebrow}>{slug === "connect-atx-elite" ? "Season dispatch" : "Campaign updates"}</p>
            <h2 ref={listHeading} tabIndex={-1} id="dispatch-list-title">Publishing Studio</h2><p className={styles.panelSubline}>Keep your community connected with campaign news and milestones.</p>
            {recordsCurrent && <p className={styles.panelSubline}>{drafts} {drafts === 1 ? "draft" : "drafts"} <span aria-hidden="true">·</span> {published} {published === 1 ? publishedLabel : archivedLabel.toLowerCase()}</p>}
          </div>
          <div className={styles.actions}>
            <button className={styles.outline} disabled={busy || loading} type="button" onClick={() => { setConfirmation(null); void refresh(true); }}>{loading ? "Loading…" : "Refresh"}</button>
            <button type="button" disabled={!recordsCurrent || busy || uncertain} onClick={() => openEditor(null)}>New update</button>
          </div>
        </div>
        {loadError && <div className={styles.error}>
          <p ref={retryNotice} role="alert" tabIndex={-1}>{loadError} {loaded && "Previously loaded updates remain below."}</p>
          <button type="button" className={styles.outline} disabled={busy || loading} onClick={() => void refresh(true)}>Retry loading updates</button>
        </div>}
        <dl className={styles.updateMetrics} aria-label="Update collection totals">
          <div><dt>All updates</dt><dd>{recordsCurrent ? entries.length : "—"}</dd></div>
          <div><dt>Private drafts</dt><dd>{recordsCurrent ? drafts : "—"}</dd></div>
          <div><dt>{archivedLabel}</dt><dd>{recordsCurrent ? published : "—"}</dd></div>
        </dl>
        <div className={styles.publishingTools}>
          <div role="group" aria-label="Filter updates" className={styles.publishingFilters}>
            {([ ["all", "All updates"], ["draft", "Drafts"], ["published", archivedLabel] ] as const).map(([value,label]) => <button key={value} type="button" aria-pressed={filter === value} className={styles.outline} onClick={() => setFilter(value)}>{label}</button>)}
          </div>
          <label className={styles.publishingSearch}><span className={styles.srOnly}>Search updates</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search updates…" /></label>
        </div>
        {recordsCurrent && <p className={styles.resultCount} role="status">
          {visible.length} {visible.length === 1 ? "update" : "updates"} shown
        </p>}
        <div className={styles.entries}>
          {visible.map(entry => <article className={styles.entry} key={entry.id}>
            <div className={styles.entryCopy}>
              <div className={styles.entryTop}>
                <span className={entry.status === "published" ? styles.published : styles.draft}>
                  {entry.status === "published" ? (productionUpdatesEnabled ? "Publication record · verify public display" : hostedPublicEnabled ? "Published record" : entry.local_public_approved ? "Approved locally" : localJournal ? "Journal entry" : "Archived entry") : "Private draft"}
                </span>
                <span>{categories.find(category => category.value === entry.category)?.label}</span>
              </div>
              <h3>{entry.title}</h3><p>{entry.summary}</p>
            </div>
            <div className={styles.entryAside}>
              <time dateTime={entry.updated_at}>Edited {updatedLabel(entry.updated_at)}</time>
              {entry.status === "draft" && <button type="button" className={styles.outline} disabled={busy || !recordsCurrent || uncertain}
                onClick={() => openEditor(entry)}>Review / edit<span className={styles.srOnly}> {entry.title}</span></button>}
              {canPublishLocally && entry.status === "draft" && confirmation?.id !== entry.id &&
                <button type="button" className={styles.outline} disabled={blocked} onClick={() => setConfirmation(entry)}>
                  {productionUpdatesEnabled ? "Publish public update" : hostedPublicEnabled ? "Publish on staging" : "Approve local display"}<span className={styles.srOnly}> {entry.title}</span>
                </button>}
              {canReturnToDraft && entry.status === "published" && confirmation?.id !== entry.id &&
                <button type="button" className={styles.outline} disabled={blocked} onClick={() => setConfirmation(entry)}>
                  Return to draft<span className={styles.srOnly}> {entry.title}</span>
                </button>}
            </div>
            {confirmation?.id === entry.id && <div className={styles.confirmation} role="group" aria-label={entry.status === "draft" ? (productionUpdatesEnabled ? "Confirm public publication" : hostedPublicEnabled ? "Confirm staging publication" : "Confirm local publication") : "Confirm return to draft"}
              onKeyDown={event => { if (event.key === "Escape" && !busy) closeConfirmation(); }}>
              <h4>{entry.status === "draft" ? (productionUpdatesEnabled ? "Publish this saved update publicly?" : hostedPublicEnabled ? "Publish this saved update on staging?" : "Approve this saved update?") : "Return this entry to drafts?"}</h4>
              <p>{entry.status === "draft" ? (productionUpdatesEnabled ? "Confirm you are authorized to publish this exact saved text on the public campaign. No email will be sent." : hostedPublicEnabled ? "Confirm you are authorized to publish this exact saved text on the staging campaign. Public visibility also depends on campaign publication. No email will be sent." : "Confirm you are authorized to share this exact saved text on the local campaign. No email will be sent.") : "The entry will be returned to private drafts and removed from public display."}</p>
              <div className={styles.actions}>
                <button ref={confirmCancel} type="button" disabled={busy} className={styles.outline} onClick={closeConfirmation}>Cancel</button>
                <button type="button" disabled={blocked} onClick={() => void (entry.status === "draft" ? approveLocally(entry) : returnToDraft(entry))}>{entry.status === "draft" ? (productionUpdatesEnabled ? "Confirm public publication" : hostedPublicEnabled ? "Confirm staging publication" : "Confirm local approval") : "Confirm return to draft"}</button>
              </div>
            </div>}
          </article>)}
          {visible.length === 0 && <div className={styles.empty} role="status">
            {loading ? "Loading your campaign updates…" : !recordsCurrent ? "Your current updates are unavailable."
              : entries.length ? "No updates match this search or filter." : slug === "connect-atx-elite" ? "No updates yet. Start with a practice milestone, tournament moment, or community thank-you." : "No updates yet. Start with a program milestone, community story, or supporter thank-you."}
            {loaded && entries.length > 0 && <button className={styles.outline} type="button" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button>}
          </div>}
        </div>
      </section>}

      {view === "updates" && <section className={`${styles.panel} ${styles.storyStarters}`} aria-labelledby="story-starters">
        <p className={styles.eyebrow}>Writing toolkit</p><h2 id="story-starters">Start with a story</h2>
        <p className={styles.panelSubline}>Choose a starting point, then make it your own. Nothing is saved or published automatically.</p>
        <div className={styles.starterGrid}>
          {([ ["Milestone", "Celebrate a meaningful achievement", "competition"], ["Supporter thank-you", "Recognize the people behind your campaign", "community"], ["Program news", "Share what your community is working on", "practice"], ["Fundraising progress", "Explain what contributions make possible", "access"] ] as const).map(([title,description,category],index) => <button key={title} type="button" className={styles.starterCard} disabled={blocked} onClick={() => {openEditor(null);setForm({...blank,title,category});}}><span aria-hidden="true" className={styles.starterNumber}>0{index+1}</span><strong>{title}</strong><span>{description}</span><span aria-hidden="true">Start writing →</span></button>)}
        </div>
      </section>}
      {view === "editor" && <section className={`${styles.panel} ${styles.editorPanel} ${styles.signatureComposer}`} aria-labelledby="dispatch-edit-title">
        <button type="button" className={styles.link} disabled={busy} onClick={() => leaveEditor("updates")}>← Back to updates</button>
        <div className={styles.panelHead}>
          <div><p className={styles.eyebrow}>{slug === "connect-atx-elite" ? "Season dispatch" : "Campaign updates"}</p><h2 id="dispatch-edit-title">{editing ? "Edit your story" : "Compose update"}</h2></div>
          <span role="status" className={dirty ? styles.saveState : styles.published}>{busy ? "Working…" : dirty ? "Unsaved changes" : editing ? `Saved · v${editing.version}` : "Private draft"}</span>
        </div>
        {(requiresReview || reviewedUncertainCreate) && !uncertain && <div className={styles.recovery}>
          {requiresReview && <>
            {editingUnavailable && <p>The original is no longer available as a draft. Your edits are below. Copy them before leaving if you need to keep them.</p>}
            {latestDraft && editing && latestDraft.version !== editing.version ? <>
              <p className={styles.eyebrow}>Resolve draft conflict</p>
              <p><strong>Latest saved version · v{latestDraft.version}</strong></p>
              <p>{latestDraft.title} · {categories.find(category => category.value === latestDraft.category)?.label}</p>
              <p className={styles.versionText}>{latestDraft.summary}</p>
              <p>Using this version keeps the fields you edited and updates the others. Compare your edits before saving.</p>
              <button type="button" className={styles.outline} disabled={busy || loading} onClick={() => reviewLatest(latestDraft)}>Use latest version</button>
            </> : !editingUnavailable && <button type="button" className={styles.outline} disabled={busy || loading}
              onClick={() => void recoverMutation()}>Refresh updates</button>}
          </>}
          {reviewedUncertainCreate && <>
            <p>{matchesUncertainCreate && matchesUncertainCreate.length > 0
              ? "A matching draft is in the refreshed collection. Open it to review the saved content."
              : "No matching draft was found in the refreshed collection. You can review your text and explicitly retry."}</p>
            {matchesUncertainCreate && matchesUncertainCreate.map(entry => <button key={entry.id} type="button" className={styles.outline}
              onClick={() => openEditor(entry)}>Open saved match · {updatedLabel(entry.updated_at)}</button>)}
            {matchesUncertainCreate && matchesUncertainCreate.length === 0 && <button type="button" className={styles.outline}
              onClick={() => { setReviewedUncertainCreate(false); setError(""); }}>Review and retry save</button>}
          </>}
        </div>}
        <div className={styles.composerGrid}><form onSubmit={save} className={styles.form} onKeyDown={event => {
          if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || event.nativeEvent.isComposing) return;
          if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) return;
          const submit = event.currentTarget.querySelector<HTMLButtonElement>('button[type="submit"]');
          if (!submit || submit.disabled) return;
          event.preventDefault();
          event.currentTarget.requestSubmit(submit);
        }}>
          <fieldset disabled={busy || uncertain || reviewedUncertainCreate}>
            <label htmlFor="dispatch-title">Headline <span>{form.title.length}/120</span></label>
            <input ref={headline} id="dispatch-title" required maxLength={120} value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="A milestone worth sharing" />
            <label htmlFor="dispatch-category">Update type</label>
            <select id="dispatch-category" value={form.category} onChange={event => setForm({ ...form, category: event.target.value as DispatchCategory })}>
              {categories.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
            <label htmlFor="dispatch-summary">The update <span>{form.summary.length}/600</span></label>
            <textarea id="dispatch-summary" required maxLength={600} rows={7} value={form.summary} aria-describedby="dispatch-hint"
              onChange={event => setForm({ ...form, summary: event.target.value })} placeholder="What happened, when, and why it matters." />
            <p id="dispatch-hint" className={styles.hint}>Share a specific moment. Get permission before identifying a child or sharing personal details.</p>
          </fieldset>
          <div className={`${styles.actions} ${styles.editorActions}`}>
            <button type="submit" aria-keyshortcuts="Control+Enter Meta+Enter" disabled={blocked || !dirty || requiresReview || reviewedUncertainCreate}>{busy ? "Working…" : "Save draft"}</button>
            <button type="button" className={styles.outline} disabled={busy || loading || uncertain || requiresReview || reviewedUncertainCreate}
              onClick={() => void openPreview()}>Preview draft</button>
            {dirty && <button type="button" className={styles.link} disabled={busy} onClick={() => {
              if (mayDiscard()) openEditor(editing);
            }}>Discard changes</button>}
            <span className={styles.saveShortcut}>Ctrl or ⌘ + Enter to save</span>
          </div>
        </form>
        <aside className={styles.composerPreview} aria-label="Composition preview">
          <div className={styles.previewToolbar}><p className={styles.eyebrow}>Supporter preview</p><div role="group" aria-label="Preview size" className={styles.publishingFilters}>{(["desktop","mobile"] as const).map(device => <button key={device} type="button" className={styles.outline} aria-pressed={publishingDevice === device} onClick={() => setPublishingDevice(device)}>{device === "desktop" ? "Desktop" : "Mobile"}</button>)}</div></div>
          <p className={styles.panelSubline}>Unsaved text is not public. Use Preview draft for the existing review workflow.</p>
          <div className={styles.publishingPreviewFrame} data-device={publishingDevice}><CampaignUpdateCard organization={organization} title={form.title || "Your headline"} summary={form.summary || "Your update will appear here."} preview /></div>
        </aside></div>
      </section>}

      {view === "preview" && <section className={styles.panel} aria-labelledby="dispatch-preview">
        <button type="button" className={styles.link} onClick={() => goTo("editor")}>← Back to editor</button>
        <div className={styles.panelHead}>
          <h2 ref={previewHeading} tabIndex={-1} id="dispatch-preview">Private draft preview</h2>
          <span className={styles.saveState}>{dirty || !editing ? "Unsaved preview" : `Saved draft · v${editing.version}`}</span>
        </div>
        <p className={styles.panelSubline}>Only visible in this Studio session. {dirty || !editing ? "This preview includes unsaved edits." : "You are reviewing the saved draft."}</p>
        <div role="group" aria-label="Preview size" className={styles.publishingFilters}>{(["desktop","mobile"] as const).map(device => <button key={device} type="button" className={styles.outline} aria-pressed={publishingDevice === device} onClick={() => setPublishingDevice(device)}>{device === "desktop" ? "Desktop" : "Mobile"}</button>)}</div>
        <div className={`${styles.preview} ${styles.publishingPreviewFrame}`} data-device={publishingDevice}>
          <CampaignUpdateCard organization={organization} title={form.title || "Your headline"}
            summary={form.summary || "Your update will appear here."} preview />
        </div>
      </section>}

      {view === "partnerships" && (trustEnabled || productionSponsorshipEnabled) && role === "owner" && !previewMode && <section className={styles.panel} aria-labelledby="partnerships-title">
        <h2 id="partnerships-title" ref={partnershipsHeading} tabIndex={-1}>Partnership Studio</h2>
        <PartnershipWorkspace key={slug} slug={slug} production={productionSponsorshipEnabled} recognitionEnabled={productionRecognitionEnabled} privateOnly={(productionSponsorshipEnabled && !productionRecognitionEnabled) || (privateOperationsPreview && !hostedPublicEnabled)} publicPreview={hostedPublicEnabled} />
      </section>}
      {view === "operations" && <section className={`${styles.panel} ${styles.signatureOperations}`} aria-labelledby="operations-title">
        <div className={styles.panelHead}><div><p className={styles.eyebrow}>Workspace management</p>
          <h2 id="operations-title" ref={operationsHeading} tabIndex={-1}>Campaign operations</h2>
          <p className={styles.panelSubline}>Manage your organization, community and team.</p></div></div>
        <nav className={styles.opsNav} aria-label="Operations sections">
          {[["overview","Overview"], ...((trustEnabled || productionContactEnabled) && role === "owner" && !previewMode ? [["organization","Organization"]] : []), ...((productionRuntime || (trustEnabled && slug === "connect-atx-elite")) && role === "owner" && !previewMode ? [["community","Community"]] : []), ["team","Team"], ["readiness","Readiness"]].map(([id,label]) => <button key={id} type="button" aria-current={operationsSection === id ? "page" : undefined} onClick={() => setOperationsSection(id)}>{label}</button>)}
        </nav>
        <div className={styles.opsSection} hidden={operationsSection !== "overview"}>
          <h3>Manage your workspace</h3>
          {!previewMode && <CampaignReadiness key={`${slug}:${role}`} slug={slug} hostedPublicEnabled={hostedPublicEnabled} busy={busy} onAccessChange={onAccessChange} onOperations={() => setOperationsSection("readiness")} />}
          <div className={styles.opsCards}>
            {[["organization","Organization profile","Public contact and disclosure"], ["community","Supporter community","Subscribers and private communications"], ["team","People & permissions","Manage campaign access"], ["readiness","Operational readiness","Payment status and financial reporting"]].filter(([id]) => id === "organization" ? (trustEnabled || productionContactEnabled) && role === "owner" && !previewMode : id === "community" ? (productionRuntime || (trustEnabled && slug === "connect-atx-elite")) && role === "owner" && !previewMode : true).map(([id,title,description]) => <button type="button" key={id} onClick={() => setOperationsSection(id)}><strong>{title}</strong><span>{description}</span><span aria-hidden="true">Open →</span></button>)}
          </div>
        </div>
        <div className={styles.opsSection} hidden={operationsSection !== "organization"}>
          <h3>Organization profile</h3>
          {(trustEnabled || productionContactEnabled) && role === "owner" && !previewMode && <CampaignTrustSettings production={productionContactEnabled} slug={slug} organization={organization} privateOnly={privateOperationsPreview && !hostedPublicEnabled} publicPreview={hostedPublicEnabled} />}
        </div>
        <div className={styles.opsSection} hidden={operationsSection !== "community"}>
          <h3>Supporter community</h3>
                  {(productionRuntime || (trustEnabled && slug === "connect-atx-elite")) && role === "owner" && !previewMode && <SubscriberSummary key={slug} slug={slug} hostedPreview={privateOperationsPreview} production={productionRuntime} />}
        {productionRuntime && role === "owner" && !previewMode && <CommunicationsPanel key={slug} slug={slug} />}
        </div>
        <div className={styles.opsSection} hidden={operationsSection !== "team"}>
          <h3>Team management</h3>
          <PeoplePermissions slug={slug} role={role} previewMode={previewMode} onAccessChange={onAccessChange} />
        </div>
        <div className={styles.opsSection} hidden={operationsSection !== "readiness"}>
          <h3>Operational readiness</h3>
          {canonicalSandbox ? <CanonicalSandboxPanel key={slug} slug={slug}/> : productionRuntime ? <LivePaymentConnectionSummary key={slug + role} slug={slug} role={role} onBeforeNavigate={beforeNavigation} /> : <PaymentConnectionSummary slug={slug} role={role} previewMode={previewMode} onBeforeNavigate={beforeNavigation} />}
{financialReportingAvailable && role === "owner" && !previewMode && <section className={styles.operationsSetupItem} aria-label="Financial reporting">
            <div><p className={styles.eyebrow}>Financial administration</p><h4>Transaction ledger</h4>
              <p>{productionRuntime ? "Review verified gifts, refunds, disputes and export the existing ledger. Retained principal is not a payout balance." : "Review verified test gifts, refunds, disputes and export the existing ledger. Retained principal is not a payout balance."}</p>
              <a className={styles.connectAction} href={`/organizer/${encodeURIComponent(slug)}/finances`} onClick={event=>{if(!beforeNavigation())event.preventDefault();}}>Open financial report <span aria-hidden="true">→</span></a>
            </div>
          </section>}
        </div>
      </section>}
    </div>
  </div>;
}

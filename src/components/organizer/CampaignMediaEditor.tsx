"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { mediaEndpoint, mediaSlots, mediaUploadLimit, privateMediaUrl, type MediaSlot, type PrivateMediaSlots } from "@/domain/organizer/campaign-media";
import { useBuilderPreview } from "./BuilderPreviewContext";
import styles from "./OrganizerStudio.module.css";

type AcceptedImage = { src: string; alt: string; objectPosition?: string };
type AcceptedMedia = Partial<Record<MediaSlot, AcceptedImage>>;
type SlotValue = PrivateMediaSlots[MediaSlot];
type Operation = { method: "PUT" | "PATCH" | "DELETE"; headers: Record<string, string>; file?: File };

export function CampaignMediaEditor({ slug, initial, accepted = {} }: { slug: string; initial: PrivateMediaSlots; accepted?: AcceptedMedia }) {
  return <section className={styles.mediaSection} aria-labelledby="campaign-media-heading">
    <h2 id="campaign-media-heading">Campaign images</h2>
    <p>Choose a PNG, JPEG, or WebP up to 5 MiB. The Text only brand setting hides the organization logo in the private preview.</p>
    {mediaSlots.map(slot => <MediaSlotEditor key={slot} slug={slug} slot={slot} initial={initial[slot]} accepted={accepted[slot]} />)}
  </section>;
}

function MediaSlotEditor({ slug, slot, initial, accepted }: { slug: string; slot: MediaSlot; initial: SlotValue; accepted?: AcceptedImage }) {
  const preview = useBuilderPreview();
  const [current, setCurrent] = useState(initial);
  const [file, setFile] = useState<File>();
  const [alt, setAlt] = useState(initial.asset?.alt ?? "");
  const [x, setX] = useState(String(initial.asset?.focalX ?? 50));
  const [y, setY] = useState(String(initial.asset?.focalY ?? 50));
  const [pending, setPending] = useState<Operation>();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [denied, setDenied] = useState(false);
  const [cleanupPending, setCleanupPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  const endpoint = mediaEndpoint(slug, slot);
  const title = slot === "logo" ? "Organization logo" : "Campaign hero photograph";
  const changed = alt !== (current.asset?.alt ?? "") || x !== String(current.asset?.focalX ?? 50) ||
    y !== String(current.asset?.focalY ?? 50);
  const dirty = Boolean(file || changed || pending);
  const [failedImage, setFailedImage] = useState<string>();
  const [localPreview, setLocalPreview] = useState<string>();
  useEffect(() => {
    return () => { if (localPreview) URL.revokeObjectURL(localPreview); };
  }, [localPreview]);
  function selectFile(next: File | undefined) {
    setFile(next);
    setLocalPreview(next ? URL.createObjectURL(next) : undefined);
  }
  const previewSrc = localPreview ?? (current.asset ? privateMediaUrl(slug, slot, current.asset.id) : accepted?.src);
  const imageUnavailable = Boolean(previewSrc && failedImage === previewSrc);

  useEffect(() => {
    function protectSignOut(event: Event) {
      if (dirty || busy || pending) event.preventDefault();
    }
    window.addEventListener("ff:studio-signout-check", protectSignOut);
    return () => window.removeEventListener("ff:studio-signout-check", protectSignOut);
  }, [dirty, busy, pending]);



  useEffect(() => {
    if (!dirty) return;
    function leave(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ""; }
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);

  async function refresh() {
    const response = await fetch(endpoint, { cache: "no-store" });
    if (response.status === 403 || response.status === 401) {
      setDenied(true);
      throw new Error("Organizer access is no longer available.");
    }
    if (!response.ok) throw new Error("Could not load the saved image.");
    const next = (await response.json() as PrivateMediaSlots)[slot];
    setCurrent(next);
    preview?.media(slot, next);
    setAlt(next.asset?.alt ?? "");
    setX(String(next.asset?.focalX ?? 50));
    setY(String(next.asset?.focalY ?? 50));
    selectFile(undefined);
    if (input.current) input.current.value = "";
    setConflict(false);
    return next.revision;
  }

  async function perform(work: () => Promise<void>, message: string) {
    if (lock.current || denied) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setStatus(message);
    try { await work(); }
    catch (cause) {
      setError(cause instanceof Error ? cause.message : "The media operation could not be confirmed.");
      setStatus("");
    } finally { lock.current = false; setBusy(false); }
  }

  async function send(operation: Operation) {
    await perform(async () => {
      setPending(operation);
      let response: Response;
      try { response = await fetch(endpoint, { method: operation.method, headers: operation.headers, body: operation.file }); }
      catch { throw new Error("Save could not be confirmed. Retry the same request."); }
      if (response.status >= 500) throw new Error("Save could not be confirmed. Retry the same request.");
      if (!response.ok) {
        setPending(undefined);
        if (response.status === 409) setConflict(true);
        if (response.status === 403 || response.status === 401) setDenied(true);
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error ?? "The image change was rejected.");
      }
      const result = await response.json();
      setCleanupPending(result.cleanupPending);
      const revision = await refresh();
      setPending(undefined);
      setStatus(`Saved revision ${revision}.`);
    }, operation.method === "PUT" ? "Uploading and validating image…" : "Saving image changes…");
  }

  function operation(method: Operation["method"]): Operation {
    const headers = {
      "x-media-revision": String(current.revision),
      "x-media-save-id": crypto.randomUUID(),
      ...(method !== "DELETE" ? { "x-media-alt": encodeURIComponent(alt), "x-media-focal-x": x, "x-media-focal-y": y } : {}),
    };
    return { method, headers, file: method === "PUT" ? file : undefined };
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending && !conflict && (file || (current.asset && changed))) void send(operation(file ? "PUT" : "PATCH"));
  }

  return <form className={`${styles.form} ${styles.mediaForm}`} onSubmit={save} aria-label={title}>
    <h3>{title}</h3>
    <div className={styles.mediaVisual}>
      <div className={styles.mediaPreview} data-slot={slot}>
        {previewSrc && !imageUnavailable ? <Image src={previewSrc}
          alt={current.asset?.alt ?? accepted?.alt ?? title} fill unoptimized
          sizes="(min-width: 1101px) 340px, (min-width: 701px) 600px, 90vw"
          style={{ objectPosition: current.asset || localPreview
            ? `${Math.max(0, Math.min(100, Number(x) || 0))}% ${Math.max(0, Math.min(100, Number(y) || 0))}%`
            : accepted?.objectPosition }} onError={() => setFailedImage(previewSrc)} />
          : <p role="status">{imageUnavailable ? "Image preview unavailable. Your saved image has not been changed." : "No campaign image is configured for this slot."}</p>}
      </div>
      {current.asset ? <p>Private draft · Revision {current.revision} · {current.asset.width} × {current.asset.height}</p>
        : <p>Current campaign image · Upload a replacement for private review.</p>}
      {file && <p role="status">Selected file: {file.name}. Upload to review the saved private image.</p>}
    </div>
    <fieldset disabled={busy || denied || conflict || Boolean(pending)}>
      <div className={styles.copyField}>
        <label htmlFor={slot + "-file"}>{current.asset ? "Replacement image" : "Choose image"}</label>
        <input ref={input} type="file" id={slot + "-file"} accept="image/png,image/jpeg,image/webp" onChange={event => {
          const selected = event.target.files?.[0];
          const oversized = Boolean(selected && selected.size > mediaUploadLimit);
          selectFile(oversized ? undefined : selected);
          if (oversized) event.target.value = "";
          setError(oversized ? "Choose an image no larger than 5 MiB." : "");
          setStatus("");
        }} />
      </div>
      <div className={styles.copyField}>
        <label htmlFor={slot + "-alt"}>Image description</label>
        <input id={slot + "-alt"} value={alt} maxLength={180} required onChange={event => setAlt(event.target.value)} />
      </div>
      {slot === "hero" && <div className={styles.mediaFocus}>
        <div className={styles.copyField}><label htmlFor="hero-focal-x">Horizontal focus (%)</label>
          <input id="hero-focal-x" type="range" min={0} max={100} value={x} onChange={event => setX(event.target.value)} /></div>
        <div className={styles.copyField}><label htmlFor="hero-focal-y">Vertical focus (%)</label>
          <input id="hero-focal-y" type="range" min={0} max={100} value={y} onChange={event => setY(event.target.value)} /></div>
      </div>}
      <div className={styles.actions}>
        <button type="submit" disabled={!file && (!current.asset || !changed)}>{file ? "Upload private image" : "Save image description"}</button>
        {current.asset && <button type="button" className={styles.outline} onClick={() => {
          if (window.confirm("Remove this private draft image?")) void send(operation("DELETE"));
        }}>Remove private image</button>}
      </div>
    </fieldset>
    {pending && !denied && <button type="button" className={styles.outline} disabled={busy}
      onClick={() => void send(pending)}>Retry same image request</button>}
    {conflict && <button type="button" className={styles.outline} disabled={busy}
      onClick={() => void perform(async () => { await refresh(); setStatus("Current saved image loaded."); }, "Loading saved image…")}>
      Discard edits and load saved image
    </button>}
    {cleanupPending && !denied && <div>
      <p>Saved changes are available. Storage cleanup is pending.</p>
      <button type="button" className={styles.outline} disabled={busy} onClick={() => void perform(async () => {
        const response = await fetch(endpoint, { method: "POST" });
        if (response.status === 403 || response.status === 401) setDenied(true);
        if (!response.ok) throw new Error("Storage cleanup could not be completed.");
        const result = await response.json();
        setCleanupPending(result.cleanupPending);
        setStatus(result.cleanupPending ? "Storage cleanup is still pending." : "Storage cleanup complete.");
      }, "Retrying storage cleanup…")}>Retry storage cleanup</button>
    </div>}
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <p className={styles.panelSubline} role="status">{status || (dirty && !error ? "Unsaved image changes" : "")}</p>
  </form>;
}

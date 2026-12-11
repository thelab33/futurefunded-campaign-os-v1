"use client";

import { campaignQrMark, downloadCampaignQr } from "./campaign-share-downloads";
import "./CarbonReserve.css";
import { useRef, useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { Campaign } from "@/domain/campaigns/types";
import { campaignShareUrl, relayLinkPresentation } from "./relay/relay-link-presentation";
import { campaignMedia } from "./campaign-media";
import styles from "./CampaignShare.module.css";
import finish from "./CampaignLowerFinish.module.css";

function subscribeToLocation(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

function currentCampaignUrl(canonicalUrl: string | null) {
  return campaignShareUrl(window.location.href, canonicalUrl);
}

export function CampaignShare({ campaign, canonicalUrl, newsletterConfigured, onShare, onNewsletter, premium = false, carbon = false, onFaq, journalHref }: {
  premium?: boolean;
  carbon?: boolean;
  onFaq?: () => void;
  journalHref?: string;
  campaign: Campaign;
  canonicalUrl: string | null;
  newsletterConfigured: boolean;
  onShare: () => void;
  onNewsletter: () => void;
}) {
  const url = useSyncExternalStore(
    subscribeToLocation,
    () => currentCampaignUrl(canonicalUrl),
    () => canonicalUrl ?? "",
  );
  const [feedback, setFeedback] = useState({ url: "", message: "" });
  const input = useRef<HTMLInputElement>(null);
  const qrFrame = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const copying = useRef(false);
  const [busy, setBusy] = useState(false);
  const [prestigePaused, setPrestigePaused] = useState(false);
  const link = relayLinkPresentation(url, canonicalUrl);
  const available = Boolean(url) && link.kind !== "loading";
  const message = feedback.url === url ? feedback.message : "";
  const updatesEnabled = link.kind === "published" && Boolean(campaign.engagement?.newsletter?.enabled && newsletterConfigured);
  const updatesVisible = updatesEnabled || (
    process.env.NODE_ENV === "development" &&
    link.kind === "local" &&
    Boolean(campaign.engagement?.newsletter?.enabled)
  );
  const textNumberPublished = link.kind === "published" && Boolean(campaign.engagement?.textToGive?.publicNumber?.trim());
  const logo = premium ? campaignMedia(campaign).identity : undefined;
  const qrCaption = link.kind === "local" ? "Preview QR" : link.kind === "loading" ? "QR unavailable" : "Scan to open";

  async function copyLink() {
    if (!available || copying.current) return;
    copying.current = true;
    setBusy(true);
    setFeedback({ url, message: "Copying link…" });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        navigator.clipboard?.writeText ? navigator.clipboard.writeText(url) : Promise.reject(new Error("Clipboard unavailable")),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Clipboard timeout")), 5000); }),
      ]);
      setFeedback({ url, message: `${link.copied}.` });
    } catch {
      input.current?.focus();
      input.current?.select();
      setFeedback({ url, message: "Link selected. Copy it manually." });
    } finally {
      clearTimeout(timer);
      copying.current = false;
      setBusy(false);
    }
  }

  async function saveQr() {
    const svg = qrFrame.current?.querySelector("svg");
    if (!svg || !available || saving) return;
    setSaving(true);
    try {
      const clone = svg.cloneNode(true) as SVGSVGElement;
      const mark = clone.querySelector("image");
      if (mark && logo) {
        const embedded = await campaignQrMark(logo.src);
        mark.setAttribute("href", embedded);
        mark.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", embedded);
      }
      await downloadCampaignQr(clone, `${campaign.slug}-qr.png`);
      setFeedback({url, message: "QR download prepared."});
    } catch {
      setFeedback({url, message: "QR download failed. Please try again."});
    } finally { setSaving(false); }
  }
  if (carbon) return (
    <section data-carbon-reserve data-prestige-paused={prestigePaused ? "true" : "false"} data-community-relay="carbon" id="supporter-desk" tabIndex={-1} aria-labelledby="campaign-share-title">
      <header className="cr-heading"><span>Community relay</span><h2 id="campaign-share-title">Great seasons are built together.</h2><p>One campaign. One community. More opportunities.</p></header>
      <div className="cr-grid">
        <div className="cr-side">
          <button type="button" className="cr-action" onClick={onShare} aria-haspopup="dialog"><i aria-hidden="true">↗</i><span><strong>Share campaign</strong><small>{link.kind === "published" ? "Invite your community" : link.kind === "local" ? "Local link · sharing disabled" : "Review sharing availability"}</small></span><b aria-hidden="true">→</b></button>
          <button type="button" className="cr-action" onClick={saveQr} disabled={!available || saving}><i aria-hidden="true">↓</i><span><strong>{saving ? "Preparing QR…" : "Save QR code"}</strong><small>{link.kind === "published" ? "Take the campaign anywhere" : "Preview QR only"}</small></span><b aria-hidden="true">→</b></button>
        </div>
        <div className="cr-center"><div className="cr-orbit"><div className="cr-qr" ref={qrFrame}>{available ? <QRCodeSVG value={url} size={176} level="H" marginSize={4} imageSettings={logo ? {src:logo.src,width:34,height:34,excavate:true} : undefined} bgColor="#ffffff" fgColor="#25282C" role="img" aria-label={`QR code: ${link.qrTitle} for ${campaign.organization}`} /> : <span>QR unavailable</span>}</div></div><small className="cr-prestige-caption">{link.kind === "published" ? "Scan to support" : qrCaption}<button type="button" className="cr-prestige-pause" aria-label="Pause decorative motion" aria-pressed={prestigePaused} onClick={() => setPrestigePaused(value => !value)}>{prestigePaused ? "▶" : "Ⅱ"}</button></small><span className="cr-inline-status" role="status">{message}</span></div>
        <div className="cr-side">
          <button type="button" className="cr-action" onClick={onFaq} aria-haspopup="dialog"><i aria-hidden="true">?</i><span><strong>Giving &amp; campaign FAQ</strong><small>Support with confidence</small></span><b aria-hidden="true">→</b></button>
          {updatesEnabled ? <button type="button" className="cr-action cr-journal" onClick={onNewsletter} aria-haspopup="dialog"><i aria-hidden="true">✉</i><span><strong>Season Journal</strong><small>Stay in the game.</small></span><b aria-hidden="true">→</b></button> : <a className="cr-action cr-journal" href={journalHref}><i aria-hidden="true">✉</i><span><strong>Season Journal</strong><small>Stay in the game.</small></span><b aria-hidden="true">→</b></a>}
        </div>
      </div>

    </section>
  );
  return (
    <section className={`${styles.shareRail} ${finish.relay}`} aria-labelledby="campaign-share-title" data-orbit-share-rail="v9" data-community-relay="v1-8" data-premium-relay={premium || undefined}>
      <div data-relay-inner className={styles.shareInner} data-updates={updatesVisible ? "true" : "false"}>
        <div data-relay-intro className={styles.shareIntro}>
          <div data-relay-heading className={styles.shareIntroCopy}>
            <span className={styles.shareKicker}>Community relay</span>
            <h2 id="campaign-share-title">Help spread the word.</h2>
          </div>
          <div data-relay-qr className={`${styles.shareQr} ${finish.qr}`}>
            {available ? <QRCodeSVG value={url} size={premium ? 176 : 92} level={premium ? "H" : "M"} marginSize={4} imageSettings={logo ? {src: logo.src, width: 38, height: 34, excavate: true} : undefined} bgColor="#ffffff" fgColor="#1d211b" role="img" aria-label={`QR code: ${link.qrTitle} for ${campaign.organization}`} /> : <span className={styles.qrPlaceholder} aria-hidden="true" />}
            <span>{qrCaption}</span>
          </div>
        </div>
        <div data-relay-tools className={styles.shareTools}>
          <label htmlFor="campaign-share-rail-link">{link.label}</label>
          {link.note && <span className={styles.sharePreviewNote} id="campaign-relay-link-note">{link.note}</span>}
          <div data-relay-link className={`${styles.shareLinkLine} ${finish.linkLine}`}>
            <input id="campaign-share-rail-link" ref={input} readOnly aria-describedby={link.note ? "campaign-relay-link-note" : undefined} value={url} placeholder="Campaign link unavailable" onFocus={(event) => event.currentTarget.select()} />
            <button type="button" className={styles.shareCopy} onClick={copyLink} disabled={!available || busy} aria-busy={busy}>{busy ? "Copying…" : link.kind === "published" ? "Copy link" : "Copy preview link"}</button>
          </div>
          <div data-relay-actions className={styles.toolFooter}>
            <button type="button" className={`${styles.shareShare} ${finish.shareAction}`} onClick={onShare} aria-haspopup="dialog" aria-controls="campaign-detail-dialog">Share options <span aria-hidden="true">→</span></button>
            {textNumberPublished && <div className={styles.relaySmsStatus}>
              <strong>Text to Give</strong>
              <span className={styles.relaySmsPending}>{"Number published"}</span>
            </div>}
          </div>
          <span className={styles.shareStatus} role="status" aria-atomic="true">{message}</span>
        </div>
        {updatesVisible ? (
          <div data-relay-updates className={`${styles.seasonUpdatesInvite} ${finish.invite}`}>
            <div>
              <strong>Stay close to the season.</strong>
              <p>Milestones, tournament news, and ways to help.</p>
            </div>
            <button type="button" onClick={onNewsletter} disabled={!updatesEnabled} title={!updatesEnabled ? "Newsletter available on the published campaign" : undefined} aria-haspopup="dialog" aria-controls="newsletter-updates-dialog">Get season updates <span aria-hidden="true">→</span></button>
          </div>
        ) : null}

      </div>
    </section>
  );
}

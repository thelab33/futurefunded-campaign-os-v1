"use client";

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

export function CampaignShare({ campaign, canonicalUrl, newsletterConfigured, onShare, onNewsletter, premium = false }: {
  premium?: boolean;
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
  const copying = useRef(false);
  const [busy, setBusy] = useState(false);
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
        navigator.clipboard.writeText(url),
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

"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";
import { campaignShareUrl, campaignShareMessage, relayLinkPresentation } from "./relay-link-presentation";
import { campaignMedia } from "../campaign-media";
import { openNativeShare } from "../campaign-share-downloads";
import type { Campaign } from "@/domain/campaigns/types";
import styles from "@/components/campaign/relay/CommunityRelay.module.css";

function subscribeToLocation(onStoreChange: () => void) {
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener("hashchange", onStoreChange);

  return () => {
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener("hashchange", onStoreChange);
  };
}

function currentCampaignUrl(canonicalUrl: string | null) {
  return campaignShareUrl(window.location.href, canonicalUrl);
}

function smsHref(number: string, keyword: string) {
  const normalized = number.replace(/[^+\d]/g, "");
  return `sms:${normalized}?&body=${encodeURIComponent(keyword)}`;
}

export function CommunityRelay({ campaign, canonicalUrl, variant, liveGiving = false }: { campaign: Campaign; canonicalUrl: string | null; variant?: "dialog"; liveGiving?: boolean }) {
  const runtimeUrl = useSyncExternalStore(
    subscribeToLocation,
    () => currentCampaignUrl(canonicalUrl),
    () => "",
  );
  const [feedback, setFeedback] = useState({ url: "", message: "" });
  const linkInput = useRef<HTMLInputElement>(null);
  const logo = campaignMedia(campaign).identity;
  const textToGive = campaign.engagement?.textToGive;
  const presentation = relayLinkPresentation(runtimeUrl, canonicalUrl);
  const link = variant === "dialog" && presentation.kind === "local"
    ? { ...presentation, intro: "A public campaign link is needed before others can open this page.",
        status: "Local link available", label: "Preview address", note: "This address opens on this computer only.",
        qrKicker: "Local QR", qrTitle: "For this computer only", qrCopy: "A phone or another computer cannot open this localhost address." }
    : presentation;
  const distributable = link.kind === "published";
  const localSharePreview = variant === "dialog" &&
    campaign.slug === "connect-atx-elite" && link.kind === "local";
  const isFlagshipDialog =
    campaign.slug === "connect-atx-elite" && variant === "dialog";

  const suggestedMessage = liveGiving
    ? "I’m sharing Connect ATX Elite’s season fund. It helps Austin families cover the cost of AAU basketball so players can keep practicing and competing together. Here’s the team’s story."
    : "Take a look at Connect ATX Elite’s season fund and meet the people behind the team.";

  const previewDisclosure = "Campaign preview · No real money is being collected.";
  const draftKey = JSON.stringify([campaign.slug, liveGiving, canonicalUrl]);
  const [draft, setDraft] = useState({ key: "", text: "" });
  const message = draft.key === draftKey ? draft.text : suggestedMessage;
  const messageInput = useRef<HTMLTextAreaElement>(null);
  const [manualCopy, setManualCopy] = useState(false);
  const composedText = [
    message.trim(),
    liveGiving ? "" : previewDisclosure,
  ].filter(Boolean).join("\n\n");
  const shareText = isFlagshipDialog
    ? composedText
    : campaignShareMessage(campaign.organization, campaign.headline);
  const invitation = [shareText, runtimeUrl].filter(Boolean).join("\n");
  const available = Boolean(runtimeUrl) && (distributable || link.kind === "local");
  const status = feedback.url === runtimeUrl && feedback.message ? feedback.message : link.status;
  const setStatus = (message: string) => setFeedback({ url: runtimeUrl, message });

  async function copyLink() {
    if (!available) return;
    try {
      await navigator.clipboard.writeText(runtimeUrl);
      setStatus(link.copied);
    } catch {
      linkInput.current?.focus();
      linkInput.current?.select();
      setStatus("Automatic copy unavailable. The link is selected; copy it manually.");
    }
  }

  async function copyInvitation() {
    if (!distributable || !isFlagshipDialog) return;
    try {
      await navigator.clipboard.writeText(invitation);
      setManualCopy(false);
      setStatus("Message and campaign link copied.");
    } catch {
      setManualCopy(true);
      setStatus("Select and copy the invitation below.");
    }
  }

  async function shareCampaign() {
    if (!distributable) return;
    const result = await openNativeShare({ title: campaign.organization, text: shareText, url: runtimeUrl });
    if (result === "opened") setStatus("Share handed off to your chosen app.");
    else if (result === "cancelled") setStatus("Sharing cancelled. The link is still available below.");
    else if (isFlagshipDialog) await copyInvitation();
    else await copyLink();
  }

  return (
    <section id="relay" data-local-share-preview={localSharePreview || undefined} data-ff-relay="vr9-c9" aria-label="Campaign sharing tools" className={`${styles.relay}${variant === "dialog" ? ` ${styles.dialog}` : ""}`}>
      <div className={`${styles.inner} ff-container`}>
        {!localSharePreview && <div className={styles.copy}>
          <p className={styles.intro}>{available ? link.intro : "Public sharing is unavailable until this campaign address is approved."}</p>
          <div className={styles.truthRail}>
            <span>{link.truth}</span>
            <span>{campaign.organization}</span>
            <span>{campaign.location}</span>
          </div>
        </div>}

        <div className={styles.shareKit} data-motion-share-kit>
          {!localSharePreview && <div className={styles.shareTopline}>
            <div>
              <strong role="status">{status}</strong>
            </div>
            <span className={styles.shareState}>{link.badge}</span>
          </div>}

          <div className={styles.urlField}>
            {localSharePreview && (
              <p id="ff-local-share-notice" className={styles.localNotice}>
                Local preview · This link opens only on this computer.
              </p>
            )}
            <label htmlFor="ff-share-campaign-link">{link.label}</label>
            {!localSharePreview && link.note && <p className={styles.previewNote}>{link.note}</p>}
            <input
              id="ff-share-campaign-link"
              aria-describedby={localSharePreview ? "ff-local-share-notice" : undefined}
              ref={linkInput}
              type="text"
              readOnly
              value={available ? runtimeUrl : ""}
              placeholder="Campaign link unavailable"
              onFocus={(event) => event.currentTarget.select()}
            />
          </div>

          {isFlagshipDialog && (
            <div className={styles.messageEditor} data-r10-share-composer>
              <label>
                <span>Your message · {message.length}/1200</span>
                <textarea
                  ref={messageInput}
                  rows={3}
                  maxLength={1200}
                  value={message}
                  onChange={event => {
                    setDraft({ key: draftKey, text: event.currentTarget.value });
                    setManualCopy(false);
                  }}
                />
              </label>
              {!liveGiving && <p data-share-preview-note>{previewDisclosure}</p>}
              {message !== suggestedMessage && (
                <button type="button" onClick={() => {
                  setDraft({ key: draftKey, text: suggestedMessage });
                  setManualCopy(false);
                  messageInput.current?.focus();
                }}>Restore suggested message</button>
              )}
            </div>
          )}
          <div className={styles.actions} data-r113-share-actions>
            {distributable && <><a className={styles.textAction} href={`sms:?&body=${encodeURIComponent(`${shareText}\n${runtimeUrl}`)}`}>Text campaign</a><a className={styles.textAction} href={`mailto:?subject=${encodeURIComponent(campaign.organization)}&body=${encodeURIComponent(`${shareText}\n${runtimeUrl}`)}`}>Email campaign</a></>}
            {distributable && <button type="button" className={styles.primary} onClick={shareCampaign}>{link.share}</button>}
            {isFlagshipDialog && distributable && (
              <button type="button" onClick={copyInvitation}>Copy message &amp; link</button>
            )}
            <button type="button" onClick={copyLink} disabled={!available}>{distributable ? "Copy link" : available ? "Copy local link" : "Link unavailable"}</button>
          </div>

          {manualCopy && isFlagshipDialog && distributable && (
            <label className={styles.messageEditor}>
              <span>Invitation to copy</span>
              <textarea rows={4} readOnly value={invitation}
                onFocus={event => event.currentTarget.select()} />
            </label>
          )}
          {localSharePreview && (
            <p role="status" className={styles.localFeedback}>
              {feedback.url === runtimeUrl ? feedback.message : ""}
            </p>
          )}
          {!localSharePreview && <div className={styles.giveTools}>
            <div id="campaign-qr" className={styles.qrPanel}>
              <div className={styles.qrFrame}>
                {available ? <QRCodeSVG aria-label={`QR code: ${link.qrTitle} for ${campaign.organization}`} value={runtimeUrl} size={164} level="H" marginSize={4} imageSettings={logo ? {src:logo.src,width:34,height:30,excavate:true} : undefined} bgColor="#ffffff" fgColor="#111315" /> : null}
              </div>
              <div>
                <span className={styles.toolKicker}>{link.qrKicker}</span>
                <strong>{link.qrTitle}</strong>
                <p>{link.qrCopy}</p>
              </div>
            </div>

            {distributable && textToGive?.publicNumber?.trim() && <div className={styles.textPanel}>
              <span className={styles.toolKicker}>Text to give</span>
              {textToGive?.publicNumber ? (
                <>
                  <strong>Text {textToGive.keyword} to {textToGive.publicNumber}</strong>
                  <p>{textToGive.replyCopy} This action starts a one-to-one response; it does not enroll the supporter in recurring texts.</p>
                  <a className={styles.textAction} href={smsHref(textToGive.publicNumber, textToGive.keyword)}>Open messages</a>
                </>
              ) : (
                <p className={styles.pending}>Messaging connection pending. Text-to-give will be available after the program number is verified.</p>
              )}
            </div>}
          </div>}
        </div>
      </div>
    </section>
  );
}

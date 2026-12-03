"use client";

import { ProgramSpotlight } from "./ProgramSpotlight";
import { CampaignUpdates } from "./CampaignUpdates";
import { publicFundingPriorities } from "@/domain/campaigns/funding-overview";
import completion from "./CampaignPublicCompletion.module.css";
import { publicContactEmail, publicSponsorInquiryUrl, sponsorshipMailto } from "@/domain/campaigns/public-trust-links";
import Image from "next/image";
import Link from "next/link";
import localFont from "next/font/local";
import {
  useRef,
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type KeyboardEvent,
} from "react";
import { QRCodeSVG } from "qrcode.react";
import { campaignStorySummary } from "@/domain/campaigns/story-copy";
import type { Campaign, CampaignMediaAsset } from "@/domain/campaigns/types";
import type { CampaignPresentationV1 } from "@/domain/campaigns/presentation-contract";
import type { CampaignChapter } from "./campaign-types";
import type { CampaignImpactChooserProps } from "./CampaignImpactChooser";
import {
  givingState,
  publicFundingSnapshot,
} from "@/domain/campaigns/payment-presentation";
import { fundingMilestoneLabel } from "@/domain/campaigns/funding-milestones";
import { campaignPublicIdentity } from "./campaign-public-identity";
import { campaignMedia } from "./campaign-media";
import { campaignContrast } from "./campaign-branding";
import { formatCampaignMoney as money } from "./campaign-format";
import { useCampaignPhotoRotation } from "./useCampaignPhotoRotation";
import { campaignShareUrl, relayLinkPresentation } from "./relay/relay-link-presentation";
import { giftEntryLabel, giftAvailabilityLabel, giftReviewLabel, validGivingPresets } from "./campaign-gift-label";
import {
  campaignGiftReviewCopy,
  campaignImpactPreview,
  sharedSeasonFundDisclosure,
} from "./campaign-gift-review-copy";
import { openNativeShare, campaignQrMark, downloadCampaignQr, downloadCampaignCard } from "./campaign-share-downloads";
import styles from "./CampaignFlagship.module.css";
import { PlatformWordmark } from "../shared/PlatformWordmark";
import relay from "./CampaignRelay.module.css";
import donation from "./CampaignDonationDrawer.module.css";
import pair from "./CampaignStorySponsors.module.css";
import recognitionStyles from "./CampaignSponsorRecognition.module.css";
import closing from "./CampaignClosing.module.css";
import signature from "./CampaignSignature.module.css";
import detailStyles from "./Campaign.module.css";
import openingDesign from "./CampaignOpening.module.css";
import commercial from "./SignatureCommercial.module.css";
import upgrade from "./CampaignWaveOne.module.css";

const sans = localFont({
  src: "../home/fonts/dm-sans.woff2",
  variable: "--flagship-sans",
  weight: "100 900",
  display: "swap",
});
const display = localFont({
  src: "./fonts/source-serif-4-latin-wght-normal.woff2",
  variable: "--flagship-display",
  weight: "200 900",
  display: "swap",
});
const iconNames = new Set([
  "coins",
  "fork-knife",
  "basketball",
  "bus",
  "t-shirt",
  "trophy",
  "check",
  "arrow-right",
  "arrow-left",
  "pause",
  "play",
  "share-network",
  "copy",
  "envelope",
  "chat-text",
  "image",
  "article",
  "info",
  "users-three",
  "handshake",
]);
function Icon({ name, className }: { name: string; className?: string }) {
  return (
    <Image
      unoptimized
      src={`/media/futurefunded/campaign-icons/${iconNames.has(name) ? name : "info"}.svg`}
      alt=""
      width={24}
      height={24}
      className={`${styles.icon} ${className ?? ""}`}
    />
  );
}
function Photo({
  image,
  className,
  priority = false,
  onError,
}: {
  image?: CampaignMediaAsset;
  className?: string;
  priority?: boolean;
  onError?: () => void;
}) {
  if (!image) return null;
  return (
    <Image
      unoptimized
      src={image.src}
      alt={image.alt}
      width={1000}
      height={650}
      preload={priority}
      onError={onError}
      loading={priority ? undefined : "lazy"}
      className={`${signature.photo} ${className ?? ""}`}
      style={{
        "--photo-position": image.objectPosition ?? "var(--photo-default-position, center)",
        "--photo-mobile-position": image.mobileObjectPosition ?? image.objectPosition ?? "var(--photo-default-position, center)",
      } as CSSProperties}
    />
  );
}
function ArchiveThumbnail({ image }: { image: CampaignMediaAsset }) {
  const [unavailable, setUnavailable] = useState(false);
  return unavailable
    ? <span className={styles.photoUnavailable}>Photo unavailable</span>
    : <Photo image={image} onError={() => setUnavailable(true)} />;
}

function ArchiveStage({ image }: { image: CampaignMediaAsset }) {
  const [unavailable, setUnavailable] = useState(false);
  return unavailable ? <p className={styles.photoUnavailable} role="status">
    This photo couldn’t load. Choose another photo to continue browsing.
  </p> : <Image
    unoptimized src={image.src} alt={image.alt} width={1400} height={900}
    loading="lazy" className={styles.galleryStageImage}
    style={{ objectPosition: image.objectPosition }}
    onError={() => setUnavailable(true)}
  />;
}
function Nameplate({ campaign, showMark }: { campaign: Campaign; showMark?: boolean }) {
  const mark = showMark ? campaign.media?.logo : undefined;
  const highlight = campaign.publicPage?.nameplateHighlight;
  const index = highlight
    ? campaign.organization.toLowerCase().lastIndexOf(highlight.toLowerCase())
    : -1;
  return (
    <div
      className={styles.nameplate} data-signature="nameplate"
    >
      {mark && <Image className={styles.previewMark} src={mark.src} alt={mark.alt}
        width={52} height={52} unoptimized /> }
      <div>
        {index >= 0 ? (
          <>
            {campaign.organization.slice(0, index)}
            <span>{campaign.organization.slice(index)}</span>
          </>
        ) : (
          campaign.organization
        )}
      </div>
      <p>
        {campaign.season}
        {/\bfund\b/i.test(campaign.season) ? "" : " fund"}{" "}
        <span aria-hidden="true">·</span> {campaign.location}
      </p>
    </div>
  );
}
function HeroMedia({ campaign }: { campaign: Campaign }) {
  const [leadPhotoReady, setLeadPhotoReady] = useState(false);
  const media = campaignMedia(campaign);
  const ref = useRef<HTMLElement>(null);
  const rotation = useCampaignPhotoRotation(
    media.heroFrames.length,
    ref,
    false,
  );
  const active = Math.min(
    rotation.active,
    Math.max(0, media.heroFrames.length - 1),
  );
  if (!media.heroFrames.length) return null;
  const allPhotosFailed = rotation.failedPhotos.size >= media.heroFrames.length;
  return (
    <section
      data-media-state={allPhotosFailed ? "unavailable" : "available"}
      className={styles.hero}
      ref={ref}
      aria-label="Program photographs"
      aria-roledescription={
        media.heroFrames.length > 1 ? "carousel" : undefined
      }
      onMouseEnter={rotation.onMouseEnter}
      onMouseLeave={rotation.onMouseLeave}
      onFocusCapture={rotation.onFocusCapture}
    >
      <div className={styles.heroImage} id="flagship-hero-media">
        <div className={styles.heroVisual} data-lead-photo-ready={leadPhotoReady}
          style={{ position: "absolute", inset: 0 }}>
        {media.heroFrames.map((frame, i) => (
          <Image
            unoptimized={i !== 0 || !frame.src.startsWith("/") || frame.src.startsWith("//") || frame.src.startsWith("/api/organizer/")}
            key={frame.src}
            src={frame.src}
            alt={i === active ? frame.alt : ""}
            aria-hidden={i !== active}
            fill
            sizes="(max-width: 533px) calc(100vw - 32px), (max-width: 1276px) 94vw, 1200px"
            loading={i === 0 ? "eager" : "lazy"}
            fetchPriority={i === 0 ? "high" : "low"}
            style={
              {
                "--hero-position": frame.objectPosition,
                "--hero-mobile-position": frame.mobileObjectPosition,
                opacity: i === active ? 1 : 0,
              } as CSSProperties
            }
            onLoad={(event) => {
              rotation.onLoad(i);
              if (i === 0) {
                const image = event.currentTarget;
                void image.decode().then(
                  () => setLeadPhotoReady(true),
                  () => {},
                );
              }
            }}
            onError={() => rotation.onError(i)}
          />
        ))}
        </div>
        {rotation.failedPhotos.has(active) && <p className={styles.heroPhotoUnavailable} role="status">
          Program photo unavailable
        </p>}
      </div>
      {media.heroFrames.length > 1 && !allPhotosFailed && (
        <div
          className={styles.mediaControls}
          role="group"
          aria-label="Photograph controls"
        >
          <button
            type="button"
            className={styles.mediaStep}
            aria-label="Previous campaign photograph"
            aria-controls="flagship-hero-media"
            onClick={() => rotation.step(-1)}
            disabled={!rotation.hydrated || rotation.readyCount < 2}
          >
            <Icon name="arrow-left" />
          </button>
          <div
            className={styles.mediaChapterLabels}
            role="group"
            aria-label="Choose a program photograph"
          >
            {media.heroFrames.map((frame, index) => (
              <button
                key={frame.src}
                type="button"
                aria-controls="flagship-hero-media"
                aria-pressed={index === active}
                disabled={
                  !rotation.hydrated || !rotation.loadedPhotos.has(index)
                }
                onClick={() => rotation.select(index)}
              >
                {campaign.publicPage?.heroFrameLabels?.[index] ?? frame.label}
              </button>
            ))}
          </div>
          <span
            className={styles.srOnly}
            aria-live={rotation.running ? "off" : "polite"}
          >
            {campaign.publicPage?.heroFrameLabels?.[active] ?? media.heroFrames[active]?.label}
          </span>
          <button
            type="button"
            aria-label={
              rotation.requested
                ? "Pause slideshow"
                : "Slideshow: play automatic photographs"
            }
            aria-controls="flagship-hero-media"
            aria-pressed={rotation.requested}
            disabled={
              !rotation.hydrated || rotation.reduced || rotation.readyCount < 2
            }
            onPointerDown={rotation.onRotationPointerDown}
            onClick={(e) => rotation.toggleRotation(e.detail > 0)}
          >
            <Icon name={rotation.requested ? "pause" : "play"} />
            <span>{rotation.requested ? "Pause" : "Play"}</span>
          </button>
          <button
            type="button"
            className={styles.mediaStep}
            aria-label="Next campaign photograph"
            aria-controls="flagship-hero-media"
            onClick={() => rotation.step(1)}
            disabled={!rotation.hydrated || rotation.readyCount < 2}
          >
            <Icon name="arrow-right" />
          </button>
        </div>
      )}
      {media.hero?.credit && (
        <p className={styles.caption}>{media.hero.credit}</p>
      )}
    </section>
  );
}
// This entry exposes public narrative priorities, never the private allocation plan.
function Needs({ campaign, onPlan, ready, showPlan }: { campaign: Campaign; onPlan: () => void; ready: boolean; showPlan: boolean }) {
  const seasonPriorities = campaign.seasonMission?.priorities ?? [];
  const playerAccess = campaign.slug === "connect-atx-elite"
    ? seasonPriorities.find((item) => item.id === "access")
    : undefined;
  const priorities = playerAccess
    ? [playerAccess, ...seasonPriorities.filter((item) => item !== playerAccess)]
    : seasonPriorities;
  const [selected, setSelected] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const active =
    priorities[Math.min(selected, Math.max(0, priorities.length - 1))];
  if (!active) return null;
  function keyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % priorities.length
        : event.key === "ArrowLeft"
          ? (index - 1 + priorities.length) % priorities.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? priorities.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    setSelected(next);
    tabRefs.current[next]?.focus();
  }
  return (
    <section
      className={styles.needs}
      id="season-needs" tabIndex={-1}
      aria-labelledby="needs-title"
    >
      <div className={styles.sectionHeading}>
        <h2 id="needs-title">{campaign.publicPage?.needsHeading ?? "Season needs"}</h2>
        <span>{campaign.seasonMission?.title ?? "Where your gift goes."}</span>
      </div>
      <div
        className={styles.needTabs}
        role="tablist"
        data-need-count={priorities.length}
        aria-label={`Explore ${campaign.publicPage?.needsHeading ?? "season needs"}`}
        aria-orientation="horizontal"
      >
        {priorities.map((item, i) => {
          const image =
            item.image ??
            campaign.athleteGallery?.[
              i % (campaign.athleteGallery.length || 1)
            ] ??
            campaign.media?.hero;
          return (
            <button
              key={item.id}
              type="button"
              id={`need-tab-${item.id}`}
              ref={(node) => {
                tabRefs.current[i] = node;
              }}
              role="tab"
              data-has-image={Boolean(image)}
              aria-selected={i === selected}
              aria-controls={`need-detail-${item.id}`}
              tabIndex={i === selected ? 0 : -1}
              onClick={() => setSelected(i)}
              onKeyDown={(e) => keyDown(e, i)}
            >
              {image && <div className={openingDesign.needPhoto} aria-hidden="true">
                <Image
                  unoptimized
                  src={image.src}
                  alt=""
                  fill
                  sizes="(max-width: 620px) 29vw, 16vw"
                  style={{ objectPosition: image.objectPosition ?? "center" }}
                />
              </div>}
              <span>
                {campaign.publicPage?.needLabels?.[item.id] ?? item.title}
              </span>

            </button>
          );
        })}
      </div>
      <div
        key={active.id}
        className={styles.needDetail}
        role="tabpanel"
        id={`need-detail-${active.id}`}
        aria-labelledby={`need-tab-${active.id}`}
        tabIndex={0}
      >
        <h3>{active.title}</h3>
        <p>{active.summary}</p>
        <p className={styles.fundNote} data-shared-fund-disclosure>Selecting a need helps explain the season. Every gift supports the shared fund; it is not reserved for this need.</p>
        <details>
          <summary>More about {campaign.publicPage?.needLabels?.[active.id] ?? active.title}</summary>
          <p>{active.detail}</p>
      <p className={styles.fundNote}>
        {/\bseason\b/i.test(campaign.season)
          ? "Every gift supports the shared season fund."
          : "Every gift supports the shared campaign fund."}
        {priorities.some((item) => item.image?.illustrative) && (
          <span className={styles.imageNote}>
            {" "}
            Needs imagery is illustrative.
          </span>
        )}
      </p>
        </details>
      </div>
      {showPlan && <div className={openingDesign.planAccess} data-public-funding-plan>
        <span>One shared {/\bseason\b/i.test(campaign.season) ? "season" : "campaign"} fund</span>
        <button type="button" className={styles.textLink} onClick={onPlan} disabled={!ready} aria-haspopup="dialog" aria-controls="campaign-detail-dialog">View funding plan <Icon name="arrow-right" /></button>
      </div>}
      {priorities.filter((item) => item.id !== active.id).map((item) => (
        <div key={item.id} hidden role="tabpanel" id={`need-detail-${item.id}`}
          aria-labelledby={`need-tab-${item.id}`} />
      ))}

    </section>
  );
}

type Props = CampaignImpactChooserProps & {
  presentation: CampaignPresentationV1;
  hydrated: boolean;
  newsletterConfigured: boolean;
  onChapter: (chapter: CampaignChapter) => void;
  onSponsorTierSelect: (tier: string) => void;
  onNewsletter: () => void;
  notice?: ReactNode;
  children: ReactNode;
};
export function FlagshipGiving(props: CampaignImpactChooserProps & {
  presentation: CampaignPresentationV1;
  hydrated: boolean;
}) {
  const {
    campaign,
    presentation,
    amount,
    custom,
    customInput,
    error,
    onPreset,
    onCustom,
    onGive,
    hydrated,
  } = props;
  const state = givingState(
    presentation.giving.checkoutMode,
    presentation.giving.checkoutReady,
  );
  const impact = campaignImpactPreview(campaign.slug, state);
  const showImpactPreview = Boolean(impact);
  const giftCopy = campaignGiftReviewCopy(campaign);
  const funding = publicFundingSnapshot(presentation.funding);
  const showFunding = funding !== null;
  const goal = funding?.goal ?? Math.max(0, campaign.goal);
  const raised = funding?.raised ?? 0;
  return (
    <section
      className={`${styles.giving} ${donation.giving}`}
      id="giving"
      data-detailed-giving
      aria-labelledby="giving-title"
      data-checkout-ready={presentation.giving.checkoutReady}
      data-giving-state={state}
      data-impact-preview={showImpactPreview ? "true" : undefined}
    >
      <div className={styles.givingHeading}>
        <h2 id="giving-title" data-dialog-title tabIndex={-1}>Choose your contribution.</h2>
        <span>One-time gifts</span>
      </div>
      <p className={styles.availability} id="checkout-availability" data-mode={state}>
        {state === "preview" ? "Giving unavailable · Review options only; no payment will be taken." : giftAvailabilityLabel(state)}
      </p>
      <details data-drawer-funding data-funding-state={funding ? funding.gifts === 0 ? "verified-zero" : "verified-progress" : "unavailable"}>
        <summary>{showFunding ? `${money(raised)} raised of ${money(goal)} goal` : `${money(goal)} campaign goal · totals unavailable`}</summary>
        <p>{showFunding
          ? `${funding?.gifts ?? 0} recorded gifts · before fees; not payouts.`
          : "Verified fundraising totals are unavailable. This is the campaign goal, not money raised."}</p>
        {showFunding && <progress max={goal} value={funding?.progressValue ?? 0}
          aria-label={`${funding?.percentLabel}% funded`} />}
      </details>
      <fieldset
        className={styles.impactChoices}
        aria-describedby="flagship-fund-note checkout-availability"
      >
        <legend>Choose an amount</legend>
        <p className={styles.givingFundGuidance} id="flagship-fund-note">
          {showImpactPreview ? sharedSeasonFundDisclosure : giftCopy.illustrativeDescription}
          {showImpactPreview && ` ${campaign.organization} decides how to allocate it across season needs.`}
        </p>
        <div>
          {validGivingPresets(presentation.giving.impact).map((item) => (
            <button
              key={item.amount}
              type="button"
              data-contribution-preset={item.amount}
              aria-labelledby={`flagship-impact-label-${item.amount}`}
              aria-describedby={`flagship-impact-${item.amount}`}
              aria-pressed={!custom.trim() && amount === item.amount}
              disabled={!hydrated}
              onClick={() => onPreset(item.amount)}
            >
              <Icon name={campaign.impact.find(option => option.amount === item.amount)?.icon ?? "heart"} />
              <strong id={`flagship-impact-label-${item.amount}`}>
                {money(item.amount)} <span>{impact?.[item.amount]?.label ?? item.label}</span>
              </strong>
              <span
                className={styles.impactDescription}
                id={`flagship-impact-${item.amount}`}
              >
                {impact?.[item.amount]?.example ?? item.description}
              </span>
              {!custom.trim() && amount === item.amount && (
                <Icon name="check" className={styles.selectedCheck} />
              )}
            </button>
          ))}
        </div>
      </fieldset>
      <p className={styles.selectionNote} aria-live="polite" aria-atomic="true">
        {custom.trim()
          ? `Your amount supports the ${giftCopy.fundLabel.toLowerCase()}.`
          : (impact?.[amount]?.detail
            ?? campaign.impact.find((item) => item.amount === amount)?.description)}
      </p>
      <div className={styles.givingReview}>
        <label className={styles.custom} htmlFor="campaign-custom-amount">
          Custom amount (USD)
          <span>
            <b aria-hidden="true">$</b>
            <input
              ref={customInput}
              id="campaign-custom-amount"
              name="customAmount"
              aria-label="Custom gift amount in dollars"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              maxLength={9}
              value={custom}
              disabled={!hydrated}
              onChange={(e) => onCustom(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={
                error
                  ? "flagship-amount-guidance amount-error"
                  : "flagship-amount-guidance"
              }
            />
          </span>
        </label>
        <p className={styles.amountGuidance} id="flagship-amount-guidance">
          $1–$10,000 · Up to two decimal places.
        </p>
        {error && (
          <p className={styles.error} id="amount-error" role="alert">
            {error}
          </p>
        )}
        <dl className={styles.giftSummary}>
          <div>
            <dt>{state === "preview" ? "Campaign organization" : "Payment recipient"}</dt>
            <dd>{state === "preview" ? campaign.organization : state === "test" ? "Test checkout — no live recipient confirmed" : presentation.giving.details?.recipientName || "Not confirmed for live giving"}</dd>
          </div>
          <div>
            <dt>Destination</dt>
            <dd>{giftCopy.fundLabel}</dd>
          </div>
        </dl>
        <button
          className={styles.primary}
          type="button"
          onClick={onGive}
          disabled={!hydrated}
          aria-haspopup="dialog"
          aria-describedby="checkout-availability"
          data-inline-gift-review
        >
          {giftReviewLabel(props.amount, props.custom, state === "test", state === "preview")}
          <Icon name="arrow-right" />
        </button>
      </div>
      <details className={styles.givingDetails}>
        <summary>How your gift works</summary>
        <p>{giftCopy.illustrativeDescription}</p>
        <p>Gifts are one-time. Monthly giving is unavailable.</p>
        {showFunding && (
          <p>
            Recorded gifts exclude refunds and open or lost disputes and are
            before fees. They do not represent payouts.
          </p>
        )}
      </details>
    </section>
  );
}
function subscribeLocation(change: () => void) {
  window.addEventListener("popstate", change);
  return () => window.removeEventListener("popstate", change);
}
function Share({
  campaign,
  canonicalUrl,
  mode,
}: {
  campaign: Campaign;
  canonicalUrl: string | null;
  mode: "preview" | "test" | "live";
}) {
  const url = useSyncExternalStore(
    subscribeLocation,
    () => campaignShareUrl(window.location.href, canonicalUrl),
    () => "",
  );
  const link = relayLinkPresentation(url, canonicalUrl);
  const distributable = link.kind === "published";
  const reviewable = distributable || link.kind === "local";
  const displayUrl = reviewable ? url : "";
  const identity = campaignPublicIdentity(campaign);
  const logoSrc = identity.logo?.src;
  const [mark, setMark] = useState<{ src: string; png: string } | null>(null);
  useEffect(() => {
    let active = true;
    if (logoSrc) {
      campaignQrMark(logoSrc).then(png => {
        if (active) setMark({ src: logoSrc, png });
      }).catch(() => { /* An unavailable mark leaves the complete QR visible. */ });
    }
    return () => { active = false; };
  }, [logoSrc]);
  const section = useRef<HTMLElement>(null);
  const qr = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<"qr" | "card" | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const linkDetails = useRef<HTMLDetailsElement>(null);
  const [feedback, setFeedback] = useState("");
  async function copy() {
    if (!reviewable) return;
    try {
      await navigator.clipboard.writeText(url);
      setFeedback(`${link.copied}.`);
    } catch {
      if (linkDetails.current) linkDetails.current.open = true;
      input.current?.focus();
      input.current?.select();
      setFeedback("Link selected. Copy it manually.");
    }
  }
  async function share() {
    if (!distributable) return;
    const result = await openNativeShare({ title: campaign.organization, text: campaign.headline, url });
    if (result === "unavailable" || result === "failed") await copy();
    else setFeedback(result === "cancelled" ? "Sharing cancelled." : "Share options opened.");
  }
  async function download(kind: "qr" | "card") {
    if (busy || !distributable) return;
    const svg = qr.current?.querySelector("svg");
    if (!svg) { setFeedback("The QR code is still preparing. Try again shortly."); return; }
    setBusy(kind);
    setFeedback(`Preparing ${kind === "qr" ? "QR code" : "campaign card"}…`);
    const name = `${campaign.slug}-${kind}.png`;
    try {
      if (kind === "qr") await downloadCampaignQr(svg, name);
      else await downloadCampaignCard(svg, {
        organization: campaign.organization, location: campaign.location,
        season: String(campaign.season), headline: campaign.headline,
        subhead: campaign.subhead, url, photo: identity.photo, logo: identity.logo, actionColor: identity.action,
        local: false, mode,
        fontFamily: section.current ? getComputedStyle(section.current).fontFamily : "sans-serif",
      }, name);
      setFeedback(`${kind === "qr" ? "QR code" : "Campaign card"} download started.`);
    } catch {
      setFeedback("The download could not be prepared. Try again or copy the campaign link.");
    } finally { setBusy(null); }
  }
  const text = `${campaign.headline} ${url}`;
  return (
    <section
      ref={section}
      id="community-relay"
      className={`${relay.panel} ${closing.share} ${commercial.share}`} data-signature="share"
      aria-labelledby="share-title" data-share-state={link.kind}
    >
      <div className={`${relay.story} ${closing.body}`} data-share-body>
        <div className={relay.copy} data-share-copy>
          <h2 id="share-title">
            {campaign.publicPage?.shareHeading ??
              "Help this campaign reach someone new."}
          </h2>
          <p>
            {distributable ? campaign.publicPage?.shareSummary ?? `Share ${campaign.organization} with your community.` : link.kind === "local" ? "Local review only. Public sharing is not available from this address." : "A public campaign address is required before sharing."}
          </p>
          <div className={relay.actions} data-signature="shareActions">
            <button
              className={styles.primary}
              type="button"
              onClick={copy}
              disabled={!reviewable}
            >
              <Icon name="copy" />
              {feedback === `${link.copied}.` ? "Copied" : distributable ? "Copy link" : link.kind === "local" ? "Copy local link" : "Link unavailable"}
            </button>
            <button className={styles.secondary} type="button" onClick={share} disabled={!distributable}>
              <Icon name="share-network" />Share
            </button>
            <a
              className={styles.secondary}
              href={distributable ? `sms:?body=${encodeURIComponent(text)}` : undefined}
              aria-disabled={!distributable || undefined}
            >
              <Icon name="chat-text" />
              Text
            </a>
            <a
              className={styles.secondary}
              href={
                distributable
                  ? `mailto:?subject=${encodeURIComponent(campaign.headline)}&body=${encodeURIComponent(text)}`
                  : undefined
              }
              aria-disabled={!distributable || undefined}
            >
              <Icon name="envelope" />
              Email
            </a>
          </div>
          <details className={`${styles.shareDetails} ${closing.downloads}`} ref={linkDetails} data-share-downloads>
            <summary>Campaign link &amp; downloads</summary>
            <label className={styles.srOnly} htmlFor="flagship-share-url">
              Campaign link
            </label>
            <input
              className={styles.shareUrl}
              ref={input}
              id="flagship-share-url"
              value={displayUrl}
              placeholder="Public campaign link unavailable"
              readOnly
              onFocus={(e) => e.target.select()}
            />
            <div className={styles.shareDownloads} aria-busy={busy !== null}>
              <button type="button" className={styles.secondary} disabled={!distributable || busy !== null} onClick={() => download("qr")}>{busy === "qr" ? "Preparing QR…" : "Download QR"}</button>
              <button type="button" className={styles.secondary} disabled={!distributable || busy !== null} onClick={() => download("card")}>{busy === "card" ? "Preparing card…" : "Download card"}</button>
            </div>
          </details>
          <p className={styles.shareFeedback} role="status">
            {feedback}
          </p>
        </div>
      </div>
      <aside className={`${relay.ticket} ${closing.ticket}`} data-qr-ticket aria-label="Campaign QR">
        <div className={relay.code} data-signature="qr" ref={qr}>
          {displayUrl && (
            <QRCodeSVG
              value={displayUrl}
              size={192}
              level="H"
              imageSettings={mark && mark.src === logoSrc ? {
                src: mark.png, width: 34, height: 34, excavate: true,
              } : undefined}
              marginSize={4}
              role="img"
              aria-label={`QR code for ${campaign.organization} ${link.kind === "local" ? "local preview" : "campaign"}`}
            />
          )}
          <span>
            {link.kind === "local"
              ? "Local QR"
              : distributable
                ? "Campaign QR"
                : "QR unavailable"}
          </span>
          {!distributable && <p className={closing.linkNote}>{link.kind === "local" ? link.note : "Public sharing is unavailable until this campaign address is approved."}</p>}
        </div>
      </aside>
    </section>
  );
}

function flagshipStyle(campaign: Campaign) {
  const accent =
    /^#[\da-f]{6}$/i.test(campaign.branding?.accent ?? "") &&
    campaignContrast(campaign.branding!.accent!, "#0b0d10") >= 4.5
      ? campaign.branding!.accent!
      : "#f0c75e";
  const actionCandidate = campaign.branding?.actionColor;
  const actionColor = actionCandidate && /^#[\da-f]{6}$/i.test(actionCandidate) &&
    campaignContrast(actionCandidate, "#ffffff") >= 4.5 &&
    campaignContrast(actionCandidate, "#fff3eb") >= 4.5 ? actionCandidate : undefined;
  return {
    ...(actionColor ? { "--page-action": actionColor, "--page-action-hover": actionColor } : {}),
    "--flagship-brand": accent,
    "--flagship-heading":
      campaign.branding?.typography === "modern"
        ? "var(--flagship-sans), sans-serif"
        : "var(--flagship-display), Georgia, serif",
  } as CSSProperties;
}

function FlagshipHeadline({ campaign, showNameplate = false }: { campaign: Campaign; showNameplate?: boolean }) {
  const highlight = campaign.publicPage?.nameplateHighlight?.trim();
  const highlightIndex = highlight ? campaign.organization.toLowerCase().lastIndexOf(highlight.toLowerCase()) : -1;
  return (
    <section className={`${styles.headline} ${commercial.headline}`} data-signature="headline" aria-labelledby="campaign-title">
      {showNameplate && <div className={`${openingDesign.missionIdentity} ${commercial.identity}`} data-campaign-nameplate
        data-nameplate-length={campaign.organization.length > 75 ? "extended" : campaign.organization.length > 42 ? "long" : "standard"}
        style={{ "--nameplate-accent": campaign.branding?.actionColor ? campaignPublicIdentity(campaign).action : "#8c4b2e" } as CSSProperties}>
        {highlightIndex >= 0 ? <>{campaign.organization.slice(0, highlightIndex)}<span>{campaign.organization.slice(highlightIndex)}</span></> : campaign.organization}
      </div>}
      <h1 id="campaign-title">{campaign.headline}</h1>
      <p>{campaign.subhead}</p>
    </section>
  );
}

function FlagshipStory({ campaign, onOpen }: { campaign: Campaign; onOpen?: () => void }) {
  // Load publisher scripts only after a visitor requests the video.
  const [videoRequested, setVideoRequested] = useState(false);
  const [videoState, setVideoState] = useState<"loading" | "loaded" | "unavailable">("loading");
  const videoPlayer = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (videoRequested) videoPlayer.current?.focus();
  }, [videoRequested]);
  useEffect(() => {
    if (!videoRequested || videoState !== "loading") return;
    const timer = window.setTimeout(() => setVideoState("unavailable"), 12000);
    return () => window.clearTimeout(timer);
  }, [videoRequested, videoState]);
  return (
    <section
      className={styles.story} data-signature="story"
      data-story-media={Boolean(campaignMedia(campaign).story || campaign.slug === "connect-atx-elite")}
      id="program-story" tabIndex={-1}
      aria-labelledby="bridge-title"
    >
      {campaign.slug === "connect-atx-elite" && onOpen ? (
        <section
          className={styles.storyVideo}
          data-story-press="kvue-split"
          data-video-state={videoRequested ? videoState : "poster"}
          aria-busy={videoRequested && videoState === "loading"}
          aria-label="KVUE feature"
        >
          {videoRequested ? (
            <>
            <iframe
              ref={videoPlayer}
              hidden={videoState === "unavailable"}
              tabIndex={0}
              className={styles.storyPressPlayer}
              title="KVUE feature on The Connect ATX and Austin basketball"
              src="https://www.kvue.com/embeds/video/responsive/269-beeecfc1-eb68-4cca-8ec5-417b66d8cbfa/iframe"
              scrolling="no"
              allow="fullscreen; picture-in-picture"
              allowFullScreen
              onLoad={() => setVideoState("loaded")}
              onError={() => setVideoState("unavailable")}
            />
            {videoState !== "loaded" && <div className={commercial.videoNotice} role="status"><p>{videoState === "loading" ? "Loading the publisher’s video…" : "Video may be unavailable. Read the KVUE story below."}</p>{videoState === "unavailable" && <button type="button" className={styles.textLink} onClick={() => { setVideoRequested(false); setVideoState("loading"); }}>Return to video preview</button>}</div>}
            </>
          ) : (
            <button type="button" className={donation.storyPoster} data-story-poster
              onClick={() => { setVideoState("loading"); setVideoRequested(true); }}
              aria-label="Watch the feature: KVUE video">
              <Image unoptimized fill loading="lazy"
                src="/media/connect-atx-elite/kvue-feature-preview.webp"
                alt="" sizes="(min-width: 980px) 35vw, 100vw" />
              <span className={donation.storyPlay}>
                <Icon name="play" /> Watch the feature
              </span>
            </button>
          )}
          <div className={styles.storyVideoMeta}>
            <span>Video hosted by KVUE</span>
            <a
              href="https://www.kvue.com/article/features/the-connect-atx-austin-barbershop-basketball/269-e18054d5-ea8e-4250-a7c5-530ae391c3fc"
              target="_blank"
              rel="noopener noreferrer"
            >
              Read the KVUE story <span className={styles.srOnly}>(opens in a new tab)</span>
            </a>
          </div>
        </section>
      ) : (
        <Photo image={campaignMedia(campaign).story} />
      )}
      <div>
        <p className={signature.eyebrow}>Our story</p>
        <h2 id="bridge-title">
          {campaign.story?.heading ?? "Our story"}
        </h2>
        <p>
          {campaignStorySummary(campaign)}
        </p>
        {onOpen && <button
          type="button"
          className={`${styles.textLink} ${pair.about}`}
          onClick={onOpen}
          aria-haspopup="dialog"
        >
          About the program <Icon name="article" />
        </button>}
      </div>
    </section>
  );
}

export function CampaignFlagshipPreview({ campaign, showBrand }: { campaign: Campaign; showBrand?: boolean }) {
  return (
    <div
      className={`${styles.root} ${signature.root} ${sans.variable} ${display.variable}`}
      style={flagshipStyle(campaign)}
      data-campaign-shell="flagship-preview"
      data-brand-preview={showBrand || undefined}
    >
      <main className={styles.main}>
        <Nameplate campaign={campaign} showMark={showBrand} />
        <FlagshipHeadline campaign={campaign} />
        <div className={styles.previewOpening}>
          <HeroMedia campaign={campaign} />
          <FlagshipStory campaign={campaign} />
        </div>
      </main>
    </div>
  );
}

export function CampaignFlagship(props: Props) {
  const {
    campaign,
    presentation,
    onChapter,
    onGive,
    onNewsletter,
    newsletterConfigured,
    hydrated,
  } = props;
  const media = campaignMedia(campaign);
  const copy = campaign.publicPage;
  const showProgram = Boolean(campaign.teams.length || copy?.programGroups === undefined || copy.programGroups.length);
  const showProgramSpread = Boolean(!campaign.teams.length && copy?.programGroupImages?.some(
    (image) => image.src,
  ));
  const archiveGroups = Boolean(copy?.programGroupImages?.some(
    (image) => image.credit === "Program archive",
  ));
  const pageRoot = useRef<HTMLDivElement>(null);
  const [showMobileGiving, setShowMobileGiving] = useState(false);
  const [inlineReviewVisible, setInlineReviewVisible] = useState(false);
  const [supportTopic, setSupportTopic] = useState<string | null>(null);
  useEffect(() => {
    const root = pageRoot.current;
    const hero = root?.querySelector(`.${styles.hero}`);
    const header = root?.querySelector(":scope > header");
    const action = root?.querySelector("[data-donate-entry]");
    if (!root || !hero || !header || !action) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const viewportBottom = document.documentElement.clientHeight;
      const headerBox = header.getBoundingClientRect();
      const actionBox = action.getBoundingClientRect();
      const headerBottom = Math.max(0, headerBox.bottom);
      const inlineVisible = actionBox.height > 0 &&
        actionBox.top >= headerBottom - 1 &&
        actionBox.bottom <= viewportBottom + 1;

      // The giving dock yields while readers use story and sponsorship actions.
      const chapterBox = root.querySelector("[data-story-sponsors-row]")?.getBoundingClientRect();
      const chapterInView = Boolean(chapterBox && chapterBox.bottom > headerBottom && chapterBox.top < viewportBottom);
      const closingControls = root.querySelectorAll<HTMLElement>(
        '#community-relay :is(button,a,summary,input), #supporter-desk :is(button,a,summary), section[aria-labelledby="program-title"] :is(button,a)',
      );
      const closingControlAtDock = Array.from(closingControls).some((control) => {
        const box = control.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && box.top < viewportBottom && box.bottom > viewportBottom - 104;
      });
      const footerBox = root.querySelector(":scope > footer")?.getBoundingClientRect();
      const footerInView = Boolean(footerBox && footerBox.bottom > headerBottom && footerBox.top < viewportBottom);
      setInlineReviewVisible(inlineVisible);
      setShowMobileGiving(hero.getBoundingClientRect().bottom <= 0 && !inlineVisible && !chapterInView && !closingControlAtDock && !footerInView);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    observer.observe(header);
    observer.observe(action);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.cancelAnimationFrame(frame);
    };
  }, []);
  // Only approved campaign archive assets are shown. Never infer a current roster.
  const gallery = (campaign.athleteGallery ?? []).filter((photo) => Boolean(photo.src));
  const featuredPhotoSources = new Set([
    ...media.heroFrames.map((image) => image.src),
    media.story?.src,
    copy?.opportunity?.image?.src ?? media.chapters.story?.src,
    ...(copy?.programGroupImages ?? []).map((image) => image.src),
    ...campaign.teams.map((team) => team.media?.src),
  ]);
  const galleryPreview = gallery
    .map((image, index) => ({ image, index }))
    .filter(({ image }) => !featuredPhotoSources.has(image.src))
    .slice(0, 3);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const galleryDialog = useRef<HTMLDialogElement>(null);
  const galleryReturnFocus = useRef<HTMLElement | null>(null);
  const activeGalleryPhoto = gallery[galleryIndex] ?? gallery[0];
  const updatesEnabled =
    newsletterConfigured && Boolean(campaign.engagement?.newsletter?.enabled);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      const element = menu.current;
      if (
        element?.open &&
        event.target instanceof Node &&
        !element.contains(event.target) &&
        !document.querySelector("dialog[open]")
      )
        element.open = false;
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  const closeMenu = () => {
    if (menu.current) menu.current.open = false;
  };
  const openGallery = (index = 0) => {
    const dialog = galleryDialog.current;
    if (!gallery.length || !dialog || dialog.open) return;
    galleryReturnFocus.current = document.activeElement instanceof HTMLElement
      ? document.activeElement : null;
    setGalleryIndex(Math.min(Math.max(0, index), gallery.length - 1));
    closeMenu();
    dialog.showModal();
  };
  const closeGallery = () => galleryDialog.current?.close();
  const moveGallery = (direction: number) => {
    setGalleryIndex((index) => (index + direction + gallery.length) % gallery.length);
  };
  const givingMode = givingState(
    presentation.giving.checkoutMode,
    presentation.giving.checkoutReady,
  );

  const donateLabel = giftEntryLabel(givingMode);
  const supportEmail = publicContactEmail(presentation.publicInformation?.supportEmail);
  const sponsorInquiryUrl = publicSponsorInquiryUrl(presentation.publicInformation?.sponsorInquiryUrl);
  const sponsorMailto = sponsorshipMailto(supportEmail, campaign.organization);
  const nativeInquiry = campaign.sponsorship?.localInquiryEnabled === true && presentation.sponsorship.inquiryConfigured;

  const tiers = [...(campaign.sponsorship?.tiers ?? [])].sort(
    (a, b) => a.price - b.price,
  );
  const openingFunding = publicFundingSnapshot(presentation.funding);
  const milestoneLabel = fundingMilestoneLabel(presentation.funding);
  const style = flagshipStyle(campaign);
  const showPlan = publicFundingPriorities(campaign).length > 0;
  const open = (chapter: CampaignChapter) => {
    if (chapter === "plan" && !showPlan) return;
    if (menu.current) menu.current.open = false;
    onChapter(chapter);
  };
  const navItems = [
    { id: "season-needs", label: "Impact" },
    { id: "program-story", label: "Story" },
    ...(campaign.capabilities.sponsorships && tiers.length
      ? [{ id: "partnerships", label: "Partners" }] : []),
    ...(showProgram ? [{ id: "program-squads", label: campaign.slug === "connect-atx-elite" ? "Photos" : "Program" }] : []),
    { id: "supporter-desk", label: "FAQ" },
  ];
  const sectionIds = navItems.map((item) => item.id).join("|");
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const navigationIntent = useRef<string | null>(null);
  useEffect(() => {
    const sections = sectionIds.split("|").map((id) =>
      pageRoot.current?.querySelector<HTMLElement>(`#${id}`),
    ).filter((element): element is HTMLElement => Boolean(element));
    let frame = 0;
    const update = () => {
      frame = 0;
      const header = pageRoot.current?.querySelector<HTMLElement>("header");
      const headerHeight = header?.getBoundingClientRect().height ?? 64;
      pageRoot.current?.style.setProperty("--campaign-header-height", `${headerHeight}px`);
      const edge = headerHeight + 28;
      let current: string | null = null;
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= edge) current = section.id;
      }
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
        const requested = sections.find((section) => section.id === navigationIntent.current);
        const bounds = requested?.getBoundingClientRect();
        current = requested && bounds && bounds.bottom > edge && bounds.top < window.innerHeight
          ? requested.id : sections.at(-1)?.id ?? current;
      }
      // Story and Partners share a horizontal row. Keep an explicit destination
      // current while it remains visible; manual scrolling clears that intent.
      const requested = sections.find((section) => section.id === navigationIntent.current);
      const requestedBounds = requested?.getBoundingClientRect();
      if (requested && requestedBounds && requestedBounds.bottom > edge && requestedBounds.top < window.innerHeight) {
        current = requested.id;
      }
      setActiveSection(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const followHash = () => {
      const id = window.location.hash.slice(1);
      navigationIntent.current = sections.some((section) => section.id === id) ? id : null;
      schedule();
    };
    const clearIntent = () => { navigationIntent.current = null; schedule(); };
    const onScrollKey = (event: globalThis.KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) clearIntent();
    };
    const headerObserver = new ResizeObserver(schedule);
    const observedHeader = pageRoot.current?.querySelector("header");
    if (observedHeader) headerObserver.observe(observedHeader);
    followHash();
    window.addEventListener("pointerdown", clearIntent, { passive: true });
    window.addEventListener("wheel", clearIntent, { passive: true });
    window.addEventListener("touchstart", clearIntent, { passive: true });
    window.addEventListener("keydown", onScrollKey);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", followHash);
    return () => {
      headerObserver.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", followHash);
      window.removeEventListener("pointerdown", clearIntent);
      window.removeEventListener("wheel", clearIntent);
      window.removeEventListener("touchstart", clearIntent);
      window.removeEventListener("keydown", onScrollKey);
    };
  }, [sectionIds]);
  const nav = (
    <ul className={styles.navList}>
      {navItems.map((item) => (
        <li key={item.id}>
          <a href={`#${item.id}`} onClick={() => { navigationIntent.current = item.id; setActiveSection(item.id); closeMenu(); }}
            aria-current={activeSection === item.id ? "location" : undefined}>
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  );
  const shareAction = (
    <button type="button" className={styles.headerShare} data-header-share onClick={() => {
      if (menu.current?.open) {
        menu.current.open = false;
        menu.current.querySelector("summary")?.focus();
      }
      open("share");
    }}
      disabled={!hydrated} aria-haspopup="dialog">
      <Icon name="share-network" /> Share
    </button>
  );
  return (
    <div
      ref={pageRoot}
      className={`${styles.root} ${commercial.page} ${signature.root} ${donation.campaign} ${openingDesign.scope} ${completion.polish} ${upgrade.page} ${sans.variable} ${display.variable}`}
      style={style}
      data-flagship-version="panoramic-donation-drawer-v1"
      data-campaign-shell="flagship"
      data-opening-design="mission-commerce-v1"
      data-signature-campaign="s6-s9-v1"
      data-campaign-ready={hydrated ? "true" : "false"}
      data-mobile-giving-visible={showMobileGiving}
      data-inline-review-visible={inlineReviewVisible}
    >
      <a className={styles.skip} href="#campaign-main">
        Skip to campaign
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.platformWordmark} data-platform-logo aria-label="FutureFunded home">
            <PlatformWordmark/>
          </Link>
          <nav className={styles.desktopNav} aria-label="Campaign navigation">
            {nav}
          </nav>
          <div className={styles.headerActions}>
            {shareAction}
            <button
              className={styles.primary}
              data-header-donate
              type="button"
              onClick={onGive}
              disabled={!hydrated}
              aria-haspopup="dialog"
              aria-describedby="campaign-giving-availability"
              aria-controls="campaign-detail-dialog"
            >
              {donateLabel} <Icon name="arrow-right" />
            </button>
          </div>
          <details
            ref={menu}
            onBlur={(event) => {
              if (
                !document.querySelector("dialog[open]") &&
                event.relatedTarget instanceof Node &&
                !event.currentTarget.contains(event.relatedTarget)
              )
                closeMenu();
            }}
            className={styles.menu}
            onKeyDown={(e) => {
              if (e.key === "Escape" && menu.current?.open) {
                menu.current.open = false;
                menu.current.querySelector("summary")?.focus();
              }
            }}
          >
            <summary>Menu</summary>
            <nav aria-label="Mobile campaign navigation">{nav}{shareAction}</nav>
          </details>
        </div>
      </header>
      <main id="campaign-main" tabIndex={-1} className={styles.main}>
        <FlagshipHeadline campaign={campaign} showNameplate />
        {props.notice}
        <div className={`${styles.opening} ${donation.opening}`} data-campaign-opening>
          <div className={donation.arrival} data-campaign-arrival>
          {media.heroFrames.length > 0 && <div className={donation.heroStage} data-panoramic-hero><HeroMedia campaign={campaign} /></div>}
          <section className={`${donation.entry} ${commercial.giving}`} data-funding-entry aria-label={/\bseason\b/i.test(campaign.season) ? "Support the season" : "Support the campaign"}>
            <div className={donation.entryFunding} data-funding-summary data-funding-state={openingFunding ? openingFunding.gifts === 0 ? "verified-zero" : "verified-progress" : "unavailable"}>
              <div className={donation.entryGoal}>
                <strong>{money(openingFunding?.raised ?? Math.max(0, campaign.goal))}</strong>
                <span>{openingFunding ? `raised of ${money(openingFunding.goal)} goal` : "Campaign goal"}</span>
              </div>
              {!openingFunding && <small className={commercial.fundingNote}>Verified totals unavailable. The amount above is the campaign goal.</small>}
              {openingFunding && <>
                <progress max={openingFunding.goal} value={openingFunding.progressValue}
                  aria-label={`Campaign fundraising progress: ${openingFunding.percentLabel === "<0.1" ? "less than 0.1" : openingFunding.percentLabel}% funded`} />
                <small>{openingFunding.percentLabel}% funded · {openingFunding.remaining > 0 ? `${money(openingFunding.remaining)} remaining` : openingFunding.exceeded > 0 ? `${money(openingFunding.exceeded)} above goal` : "Goal reached"}</small>
                <small>{openingFunding.gifts === 0 ? "Verified ledger: no recorded gifts" : `${openingFunding.gifts} recorded ${openingFunding.gifts === 1 ? "gift" : "gifts"} · before fees`}</small>
                {milestoneLabel && <small data-funding-milestone>{milestoneLabel}</small>}
              </>}
            </div>
              <div className={openingDesign.metadata} data-campaign-meta>
                <span>{campaign.season}{/\bfund\b/i.test(campaign.season) ? "" : " fund"}</span>
                <span aria-hidden="true">·</span>
                <span>{campaign.location}</span>
              </div>
            <div data-signature-gift-options>
              <strong>Choose your contribution</strong>
              <p>Every gift supports the shared { /\bseason\b/i.test(campaign.season) ? "season" : "campaign" } fund.</p>
              <div data-signature-preset-row>
                {validGivingPresets(presentation.giving.impact).slice(0, 3).map((item) => (
                  <button key={item.amount} type="button" disabled={!hydrated}
                    aria-haspopup="dialog" aria-controls="campaign-detail-dialog"
                    aria-describedby="campaign-giving-availability"
                    aria-label={`Choose ${money(item.amount)} ${givingMode === "test" ? "test gift" : "gift"}`}
                    data-entry-preset={item.amount}
                    onClick={() => { props.onPreset(item.amount); onGive(); }}>
                    <strong>{money(item.amount)}</strong>
                    <span className={commercial.presetLabel}>{campaignImpactPreview(campaign.slug, givingMode)?.[item.amount]?.label ?? campaign.impact.find(option => option.amount === item.amount)?.label ?? "Shared fund"}</span>
                  </button>
                ))}
              </div>
              <button type="button" className={commercial.moreGifts} onClick={onGive} disabled={!hydrated} aria-haspopup="dialog" aria-controls="campaign-detail-dialog" aria-describedby="campaign-giving-availability">More amounts &amp; custom gift <span aria-hidden="true">→</span></button>
            </div>
            <p id="campaign-giving-availability" className={donation.entryStatus}>
              {giftAvailabilityLabel(givingMode)}
            </p>
            <button type="button" className={styles.primary} onClick={onGive}
              disabled={!hydrated} aria-haspopup="dialog" aria-controls="campaign-detail-dialog"
              aria-describedby="campaign-giving-availability" data-donate-entry>
              {donateLabel}<Icon name="arrow-right" />
            </button>
            <div className={`${openingDesign.publicIdentity} ${commercial.trust}`} data-public-identity aria-label="Campaign status">
              <strong className={commercial.statusHeading}>Campaign status</strong>
              <span><b>Sharing</b>{presentation.publicUrl ? "Public link available" : "Public sharing unavailable"}</span>
              <span><b>Partnerships</b>{nativeInquiry || sponsorInquiryUrl ? "Inquiries available" : sponsorMailto ? "Contact by email" : "Inquiries unavailable"}</span>
              <span><b>Organization</b>{campaign.organization}</span>
              <span><b>Giving</b>{givingMode === "live" ? "Live giving open" : givingMode === "test" ? "Test only · no real payment" : "Online giving unavailable"}</span>
              {givingMode === "live" && presentation.giving.details?.recipientName && <span><b>Payment recipient</b>{presentation.giving.details.recipientName}</span>}
              {supportEmail ? <a href={`mailto:${supportEmail}`}>Contact campaign support</a> : <a href="#support-topic-contact" onClick={() => setSupportTopic("contact")}>Organizer contact</a>}
            </div>
          </section>
          </div>
          <Needs campaign={campaign} onPlan={() => open("plan")} ready={hydrated} showPlan={showPlan} />
          <div className={pair.row} data-story-sponsors-row
            data-has-sponsors={Boolean(campaign.capabilities.sponsorships && tiers.length)}>
            <FlagshipStory campaign={campaign} onOpen={() => open("story")} />
          {campaign.capabilities.sponsorships && tiers.length > 0 && (
            <section
              className={`${styles.partners} ${commercial.partners}`} data-signature="partners"
              id="partnerships" tabIndex={-1}
              aria-labelledby="partner-title"
            >
              <p className={pair.eyebrow}>Season partnerships</p>
              <h2 id="partner-title">
                {copy?.partnershipHeading ?? "Stand behind the mission."}
              </h2>
              {campaign.slug === "connect-atx-elite" && (
                <p className={styles.scholarshipIntro}>
                  Sponsorship can support scholarships that help families with AAU season fees.
                </p>
              )}
              <div className={pair.levels} data-tier-count={tiers.length} role="list" aria-label="Sponsorship levels">
                {tiers.map((tier) => (
                  <div key={tier.slug} role="listitem" className={pair.level}
                    data-featured={tier.featured || undefined}>
                    <button type="button" onClick={() => props.onSponsorTierSelect(tier.slug)} disabled={!hydrated} aria-haspopup="dialog" aria-controls="campaign-detail-dialog" aria-label={`${nativeInquiry || sponsorInquiryUrl || sponsorMailto ? "Inquire about" : "View"} ${tier.name} at ${money(tier.price)}`}>
                      <strong>{money(tier.price)}</strong><span>{tier.name}</span><small>{nativeInquiry || sponsorInquiryUrl || sponsorMailto ? "Inquire →" : "View details →"}</small>
                    </button>
                  </div>
                ))}
              </div>
              <p>
                Inquiry only · Sponsorship is confirmed separately; no payment is collected here.
              </p>
              <div className={styles.partnerActions}>
                {nativeInquiry ? (
                  <button className={styles.sponsorAction} type="button" onClick={() => open("partners")} aria-haspopup="dialog">
                    Inquire about a partnership <Icon name="arrow-right" />
                  </button>
                ) : sponsorInquiryUrl ? (
                  <a
                    className={styles.sponsorAction}
                    href={sponsorInquiryUrl}
                  >
                    Inquire about a partnership
                    <Icon name="arrow-right" />
                  </a>
                ) : sponsorMailto ? (
                  <a className={styles.sponsorAction} href={sponsorMailto}>
                    Email about a partnership <Icon name="arrow-right" />
                  </a>
                ) : (
                  <button
                    className={styles.sponsorAction}
                    type="button"
                    onClick={() => open("partners")}
                    aria-haspopup="dialog"
                  >
                    View sponsorship levels
                    <Icon name="arrow-right" />
                  </button>
                )}
                <button
                  className={styles.darkLink}
                  type="button"
                  onClick={() => open("partners")}
                  aria-haspopup="dialog"
                >
                  {nativeInquiry || sponsorInquiryUrl || sponsorMailto ? "Custom or in-kind support" : "Other ways to support"}
                </button>
              </div>
              <p>
                {nativeInquiry
                  ? "Send an inquiry to the organizer. Availability and sponsorship details are confirmed separately."
                  : sponsorInquiryUrl
                  ? "Confirm availability and details with the organizer before arranging support."
                  : supportEmail
                    ? "Contact campaign support by email to discuss availability."
                    : "Inquiries are currently unavailable. Partnership levels are for information only."}
              </p>
            </section>
          )}
          </div>
          {campaign.capabilities.sponsorships && Boolean(campaign.sponsorship?.recognizedSponsors.length) &&
            <section className={recognitionStyles.root} aria-labelledby="recognized-partners-title">
              <h2 id="recognized-partners-title">Community behind the season</h2>
              <p>Recognizing confirmed relationships. Recognition is not a statement of payment received.</p>
              <ul aria-label="Approved sponsor recognition">
                {campaign.sponsorship?.recognizedSponsors.map(sponsor=><li key={sponsor.slug}>{sponsor.logo&&<Image unoptimized src={sponsor.logo} alt="" width={112} height={56} className={recognitionStyles.logo}/>}<span>{sponsor.url
                  ? <a className={styles.textLink} href={sponsor.url} target="_blank" rel="noopener noreferrer">{sponsor.name} <span aria-hidden="true">↗</span></a>
                  : sponsor.name}</span></li>)}
              </ul>
            </section>}
          <CampaignUpdates campaign={campaign} className={completion.journal} onShare={() => open("share")} />
        {showProgram && <section className={styles.program} data-program-spread={showProgramSpread || undefined} aria-labelledby="program-title">
          <header className={styles.programHeading} data-signature="programHeading" id="program-squads" tabIndex={-1}>

            <h2 id="program-title">
              {copy?.programHeading ?? "One program. Shared opportunity."}
            </h2>
            <p>{copy?.programSummary ?? campaign.story?.programSummary}</p>
            {showProgramSpread && gallery.length > 0 && (
              <button
                type="button"
                className={styles.programSpreadArchive}
                onClick={() => openGallery()}
                disabled={!hydrated}
                aria-haspopup="dialog"
              >
                {gallery.length === 1 ? "View photo" : `View all ${gallery.length} photos`}
                <Icon name="arrow-right" />
              </button>
            )}
          </header>
          {showProgramSpread && copy?.programGroupImages ? (
            <ProgramSpotlight
              key={campaign.slug}
              images={copy.programGroupImages}
              labels={copy.programGroups}
              gallery={gallery}
              onOpen={openGallery}
              ready={hydrated}
            />
          ) : campaign.teams.length ? (
            <div className={styles.teamGrid} data-program-count={campaign.teams.length}>
              {campaign.teams.map((team) => (
                <button
                  type="button"
                  key={team.slug}
                  onClick={() => open("squads")}
                  aria-haspopup="dialog"
                >
                  <Photo image={team.media} />
                  <strong>{team.name}</strong>
                  {team.media?.credit && <span>{team.media.credit}</span>}
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className={copy?.programGroupImages?.length ? styles.programCards : styles.groupGrid} data-program-count={(copy?.programGroups ?? [campaign.organization]).length}>
                {(copy?.programGroups ?? [campaign.organization]).map(
                  (group, index) => {
                    const image = copy?.programGroupImages?.[index];
                    const photoIndex = image ? gallery.findIndex(photo => photo.src === image.src) : -1;
                    const hasArchivePhoto = photoIndex >= 0;
                    return (
                      <button
                        type="button"
                        key={group}
                        onClick={() => hasArchivePhoto ? openGallery(photoIndex) : open("squads")}
                        aria-haspopup="dialog"
                        disabled={hasArchivePhoto && !hydrated}
                      >
                        {image ? (
                          <>
                            <Photo image={image} />
                            <span className={styles.programCardInfo} data-program-card-info="">
                              <strong>{group}</strong>
                              {image.credit && image.credit !== "Program archive" && (
                                <span className={styles.archiveBadge}>{image.credit}</span>
                              )}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className={styles.programNumber} aria-hidden="true">
                              {group.match(/^\d+/)?.[0] ?? String(index + 1).padStart(2, "0")}
                            </span>
                            <strong>{group}</strong>
                          </>
                        )}
                      </button>
                    );
                  },
                )}
              </div>
              <div className={styles.programArchiveFooter}>
                {archiveGroups && <p className={styles.programArchiveNote}>
                  Photos from past seasons.
                </p>}
              </div>
            </>
          )}
          {!showProgramSpread && gallery.length > 0 && <button
            type="button"
            className={styles.textLink}
            onClick={() => openGallery()}
            disabled={!hydrated}
            aria-haspopup="dialog"
          >
            View program photos <Icon name="arrow-right" />
          </button>}
        </section>}
        </div>
        <div className={styles.campaignChapters} data-campaign-chapters>

        <div className={styles.communityRow} data-signature="communityRow" data-gallery={!showProgram && gallery.length > 0}>
          <Share
            campaign={campaign}
            canonicalUrl={presentation.publicUrl}
            mode={givingMode}
          />
          {!showProgram && gallery.length > 0 && <section className={styles.gallery} data-signature="gallery" aria-labelledby="gallery-title">
            <div className={styles.sectionHeading}>
              <h2 id="gallery-title">
                <Icon name="image" />
                Photo archive
              </h2>
              <button
                className={styles.textLink}
                type="button"
                onClick={() => openGallery()}
                disabled={!hydrated || gallery.length === 0}
                aria-haspopup="dialog"
              >
                View program photos
                <Icon name="arrow-right" />
              </button>
            </div>
            {galleryPreview.length > 0 && <div className={styles.galleryImages} data-signature="galleryImages" data-photo-count={galleryPreview.length}>
              {galleryPreview.map(({ image, index }) => (
                <button key={image.src} type="button" onClick={() => openGallery(index)}
                  disabled={!hydrated}
                  aria-label={`Open program gallery: ${image.alt}`}
                  aria-haspopup="dialog">
                  <ArchiveThumbnail image={image} />
                </button>
              ))}
            </div>}
            <p className={styles.caption}>
              {copy?.galleryCaption ?? "Historical program photos."}
            </p>
          </section>}
        </div>

        <section
          className={`${styles.support} ${closing.support}`}
          id="supporter-desk" tabIndex={-1}
          aria-labelledby="support-title"
        >
          <div className={styles.supportMasthead}>
            <h2 id="support-title">Questions about giving?</h2>
          </div>
          <div className={`${styles.supportGrid} ${closing.topics}`} role="group" aria-label="Campaign information topics">
            {[
              { id: "funding", label: "Funding & oversight" },
              { id: "giving", label: "Giving details" },
              { id: "faq", label: "Common questions" },
              { id: "contact", label: supportEmail ? "Campaign contact" : "Organizer contact" },
              ...(updatesEnabled ? [{ id: "updates", label: "Follow the season" }] : []),
            ].map((topic) => (
              <button key={topic.id} id={`support-topic-${topic.id}`} type="button"
                aria-expanded={supportTopic === topic.id}
                aria-controls={`support-panel-${topic.id}`}
                onClick={() => setSupportTopic((current) => current === topic.id ? null : topic.id)}>
                {topic.label}<span aria-hidden="true">{supportTopic === topic.id ? "−" : "+"}</span>
              </button>
            ))}
          </div>
          <div className={styles.supportPanel} id="support-panel-funding"
            role="region" aria-labelledby="support-topic-funding" hidden={supportTopic !== "funding"}>
            <p>All gifts support one organizer-directed season fund. Explore how shared support helps cover program needs across the season.</p>
            {showPlan && <button type="button" className={styles.textLink} onClick={() => open("plan")}
              aria-haspopup="dialog">Explore the funding plan <Icon name="arrow-right" /></button>}
          </div>
          <div className={styles.supportPanel} id="support-panel-giving"
            role="region" aria-labelledby="support-topic-giving" hidden={supportTopic !== "giving"}>
            <p>{giftAvailabilityLabel(givingMode)}</p>
            <button type="button" className={styles.textLink} onClick={() => open("support")}
              aria-haspopup="dialog">Giving information <Icon name="arrow-right" /></button>
          </div>
          <div className={styles.supportPanel} id="support-panel-faq"
            role="region" aria-labelledby="support-topic-faq" hidden={supportTopic !== "faq"}>
            {campaign.supporterDesk.map((item) => (
              <details key={item.slug} className={styles.faqQuestion} name="campaign-support-faq">
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
          <div className={styles.supportPanel} id="support-panel-contact"
            role="region" aria-labelledby="support-topic-contact" hidden={supportTopic !== "contact"}>
            {supportEmail ? (
              <a className={styles.textLink} href={`mailto:${supportEmail}`}>
                {supportEmail}
              </a>
            ) : <p>Organizer contact details are not published yet.</p>}
            <button type="button" className={styles.textLink} onClick={() => open("support")}
              aria-haspopup="dialog">Campaign information <Icon name="arrow-right" /></button>
          </div>
          {updatesEnabled && <div className={styles.supportPanel} id="support-panel-updates"
            role="region" aria-labelledby="support-topic-updates" hidden={supportTopic !== "updates"}>
            <button type="button" className={styles.textLink} onClick={onNewsletter}
              disabled={!hydrated} aria-haspopup="dialog">Follow updates <Icon name="arrow-right" /></button>
          </div>}
        </section>
        </div>
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerSlimIdentity}>
          <strong>{campaign.organization}</strong>
          <span>{campaign.location} · {campaign.season}</span>
        </div>
        <nav className={styles.footerSlimLinks} aria-label="Campaign information and policies">
          <a href="#supporter-desk">Questions &amp; contact</a>
          {supportEmail && <a href={`mailto:${supportEmail}`}>Email campaign support</a>}
          {showPlan && <button type="button" onClick={() => open("plan")} aria-haspopup="dialog">Funding plan</button>}
          <button type="button" onClick={() => open("support")} aria-haspopup="dialog">Campaign information</button>
          <span className={styles.footerPolicies}>
            {presentation.publicInformation?.privacyUrl && (
              <a href={presentation.publicInformation.privacyUrl}>Privacy</a>
            )}
            {presentation.publicInformation?.termsUrl && (
              <a href={presentation.publicInformation.termsUrl}>Terms</a>
            )}
          </span>
        </nav>
        <div className={styles.footerSlimMeta}>
          <Link href="/" className={styles.footerSlimPowered}>
            Powered by <b>FutureFunded</b>
          </Link>
          <p className={styles.footerSlimStatus}>
            {givingMode === "live"
              ? "Giving is open · One-time gifts"
              : givingMode === "test"
                ? "Test mode · No real money collected"
                : "Online giving unavailable"}
          </p>
        </div>
      </footer>
      {showMobileGiving && (
        <aside className={styles.mobileDock} aria-label={/\bseason\b/i.test(campaign.season) ? "Your season gift" : "Your campaign gift"}>
          <small>{givingMode === "live" ? "One-time gift" : givingMode === "test" ? "Test · No real payment" : "Giving unavailable"}</small>
          <button type="button" className={styles.primary} onClick={onGive}
            disabled={!hydrated} aria-haspopup="dialog"
            aria-describedby="campaign-giving-availability" aria-controls="campaign-detail-dialog">
            {donateLabel} <Icon name="arrow-right" />
          </button>
        </aside>
      )}
      {gallery.length > 0 && activeGalleryPhoto && (
        <dialog
          id="flagship-gallery-dialog"
          tabIndex={-1}
          ref={galleryDialog}
          className={styles.galleryDialog}
          aria-labelledby="flagship-gallery-heading"
          aria-describedby="flagship-gallery-description"
          onClose={() => {
            const previous = galleryReturnFocus.current;
            galleryReturnFocus.current = null;
            if (previous?.isConnected) previous.focus();
          }}
          onKeyDown={(event) => {
            if (event.key === "Tab" && event.currentTarget.open) {
              const dialog = event.currentTarget;
              const controls = Array.from(dialog.querySelectorAll<HTMLElement>(
                'a[href], button, input, select, textarea, summary, [tabindex]'
              )).filter((element) => {
                const style = window.getComputedStyle(element);
                return element.tabIndex >= 0 && !element.matches(":disabled") &&
                  !element.closest("[inert]") && element.getClientRects().length > 0 &&
                  style.display !== "none" && style.visibility !== "hidden";
              });
              const first = controls[0];
              const last = controls[controls.length - 1];
              const active = document.activeElement;
              if (!first || !last) {
                event.preventDefault();
                dialog.focus();
              } else if (event.shiftKey && (active === first || active === dialog || !dialog.contains(active))) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && (active === last || active === dialog || !dialog.contains(active))) {
                event.preventDefault();
                first.focus();
              }
              return;
            }
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              moveGallery(event.key === "ArrowRight" ? 1 : -1);
            }
          }}
        >
          <div className={styles.galleryDialogContent}>
            <div className={styles.galleryDialogHeader}>
              <div>
                <p className={styles.galleryDialogEyebrow}>{campaign.media?.logo && <Image unoptimized src={campaign.media.logo.src} alt="" width={24} height={24} style={{objectFit:"contain",verticalAlign:"middle",marginInlineEnd:8}}/>}{campaign.organization}</p>
                <h2 id="flagship-gallery-heading">Program photo archive</h2>
              </div>
              <button
                className={styles.galleryClose}
                type="button"
                onClick={closeGallery}
                aria-label="Close photo gallery"
              >
                Close <span aria-hidden="true">×</span>
              </button>
            </div>
            <p id="flagship-gallery-description" className={styles.galleryDialogDescription}>
              Archive images from the program. They do not represent a current roster.
            </p>
            <figure className={styles.galleryStage}>
              <ArchiveStage key={activeGalleryPhoto.src} image={activeGalleryPhoto} />
              <figcaption aria-live="polite" aria-atomic="true">
                Photo {galleryIndex + 1} of {gallery.length}
                {activeGalleryPhoto.credit ? ` · ${activeGalleryPhoto.credit}` : " · Program archive"}
              </figcaption>
            </figure>
            <div className={styles.galleryDialogActions}>
              <button type="button" onClick={() => moveGallery(-1)} disabled={gallery.length < 2}>
                Previous photo
              </button>
              <span>Use the arrows or select a thumbnail</span>
              <button type="button" onClick={() => moveGallery(1)} disabled={gallery.length < 2}>
                Next photo
              </button>
            </div>
            <div className={styles.galleryThumbs} role="group" aria-label="Select a gallery photograph">
              {gallery.map((photo, index) => (
                <button
                  key={`${photo.src}-${index}`}
                  type="button"
                  aria-pressed={index === galleryIndex}
                  aria-label={`Show photo ${index + 1}: ${photo.alt}`}
                  onClick={() => setGalleryIndex(index)}
                >
                  <Image
                    unoptimized
                    src={photo.src}
                    alt=""
                    width={176}
                    height={112}
                    loading="lazy"
                    style={{ objectPosition: photo.objectPosition }}
                  />
                </button>
              ))}
            </div>
          </div>
        </dialog>
      )}
      {/* Preserve the existing dialog's inherited token contract without applying
          the retired page composition styles to the new public surface. */}
      <div className={detailStyles.root}>{props.children}</div>
    </div>
  );
}

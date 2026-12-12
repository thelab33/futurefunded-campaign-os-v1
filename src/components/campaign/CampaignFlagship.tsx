"use client";

import { CampaignGivingAction } from "./CampaignGivingAction";
import archiveImages from "./CampaignArchiveImages.module.css";
import { approvedBenefits } from "./campaign-approved-benefits";
import { CampaignShare } from "./CampaignShare";
import { ProgramSpotlight } from "./ProgramSpotlight";
import { CampaignPartnersDetail } from "./CampaignPartnersDetail";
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
import { campaignStorySummary } from "@/domain/campaigns/story-copy";
import type { Campaign, CampaignMediaAsset } from "@/domain/campaigns/types";
import type { CampaignPresentationV1 } from "@/domain/campaigns/presentation-contract";
import type { CampaignChapter } from "./campaign-types";
import type { CampaignImpactChooserProps } from "./CampaignImpactChooser";
import {
  givingState,
  publicFundingSnapshot,
} from "@/domain/campaigns/payment-presentation";
import { campaignPublicIdentity } from "./campaign-public-identity";
import { campaignMedia } from "./campaign-media";
import { campaignContrast } from "./campaign-branding";
import { formatCampaignMoney as money } from "./campaign-format";
import { useCampaignPhotoRotation } from "./useCampaignPhotoRotation";
import { campaignShareUrl, relayLinkPresentation } from "./relay/relay-link-presentation";
import { giftEntryLabel, giftAvailabilityLabel, giftReviewLabel, displayedGiftAmount, validGivingPresets } from "./campaign-gift-label";
import {
  campaignGiftReviewCopy,
  campaignImpactPreview,
  sharedSeasonFundDisclosure,
} from "./campaign-gift-review-copy";
import styles from "./CampaignFlagship.module.css";
import { PlatformWordmark } from "../shared/PlatformWordmark";
import { ApprovedCampaignHeaderIdentity, ApprovedCampaignOpening } from "./CampaignApprovedOpening";
import approvedOpening from "./CampaignApprovedOpening.module.css";
import donation from "./CampaignDonationDrawer.module.css";
import pair from "./CampaignStorySponsors.module.css";
import recognitionStyles from "./CampaignSponsorRecognition.module.css";
import closing from "./CampaignClosing.module.css";
import signature from "./CampaignSignature.module.css";
import detailStyles from "./Campaign.module.css";
import openingDesign from "./CampaignOpening.module.css";
import commercial from "./SignatureCommercial.module.css";
import upgrade from "./CampaignWaveOne.module.css";
import heroLayout from "./CampaignHeroComposition.module.css";
import launch from "./CampaignLaunch.module.css";
import "./CampaignLaunchResponsive.css";
import courtside from "./CampaignCourtside.module.css";
import walkthrough from "./CampaignWalkthrough.module.css";
import launchPolish from "./CampaignLaunchPolish.module.css";
import "./SignaturePlatinum.css";
import { CampaignContributionRibbon } from "./CampaignContributionRibbon";
import { resolveCampaignView, type CampaignView } from "@/domain/campaigns/public-view";
import { publicCampaignUpdates } from "@/domain/campaigns/public-updates";
import { CampaignSupportPanel } from "./CampaignSupportPanel";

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
      data-campaign-icon={name}
      className={`${styles.icon} ${className ?? ""}`}
    />
  );
}
function Photo({
  image,
  className,
  priority = false,
  eager = false,
  onError,
  onLoad,
}: {
  image?: CampaignMediaAsset;
  className?: string;
  priority?: boolean;
  eager?: boolean;
  onError?: () => void;
  onLoad?: () => void;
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
      onLoad={onLoad}
      loading={priority ? undefined : eager ? "eager" : "lazy"}
      className={`${signature.photo} ${className ?? ""}`}
      style={{
        "--photo-position": image.objectPosition ?? "var(--photo-default-position, center)",
        "--photo-mobile-position": image.mobileObjectPosition ?? image.objectPosition ?? "var(--photo-default-position, center)",
      } as CSSProperties}
    />
  );
}
/** The frame reserves the original tile geometry while native lazy loading runs. */
function ArchiveCardPhoto({ image }: { image: CampaignMediaAsset }) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  return <div className={archiveImages.frame} data-archive-image-state={state}>
    {state !== "error" && <Photo image={image} eager onLoad={() => setState("ready")} onError={() => setState("error")} />}
    {state === "loading" && <span className={archiveImages.notice} aria-hidden="true">Loading photo…</span>}
    {state === "error" && <span className={archiveImages.notice} role="status">Photo unavailable. Open gallery to browse other photos.</span>}
  </div>;
}
function ArchiveStage({ image }: { image: CampaignMediaAsset }) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  return <div data-r112-stage aria-busy={state === "loading"}>
    {state !== "error" && <Image unoptimized src={image.src} alt={image.alt} width={1400} height={900} loading="eager" className={styles.galleryStageImage} style={{objectPosition:image.objectPosition}} onLoad={() => setState("ready")} onError={() => setState("error")} />}
    {state === "loading" && <p role="status">Loading photograph…</p>}
    {state === "error" && <p role="status">Photo unavailable. Choose another photo to continue browsing.</p>}
  </div>;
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
function HeroMedia({ campaign, editorial = false, onViewPhotos, headlineOverlay = false }: { campaign: Campaign; editorial?: boolean; onViewPhotos?: (index?: number) => void; headlineOverlay?: boolean }) {
  const touchStart = useRef<{ x: number; y: number } | null>(null);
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
      data-titanium-hero={editorial && campaign.slug === "connect-atx-elite" ? "true" : undefined}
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
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || rotation.readyCount < 2) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault(); rotation.step(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div className={editorial ? heroLayout.frame : styles.heroImage} id="flagship-hero-media"
        onTouchStart={(event) => {
          const touch = event.touches[0];
          touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          touchStart.current = null;
          const touch = event.changedTouches[0];
          if (!start || !touch) return;
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) rotation.step(dx < 0 ? 1 : -1);
        }}
        onTouchCancel={() => { touchStart.current = null; }}>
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
                "--hero-position": editorial && i === 0 && campaign.slug === "connect-atx-elite" ? "center 22%" : frame.objectPosition,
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
        {headlineOverlay && <div data-restored-hero-copy><h1 id="campaign-title" data-view-heading tabIndex={-1}>{campaign.headline}</h1><p>{campaign.slug === "connect-atx-elite" && campaign.subhead === "Help Austin families afford a full AAU season so more athletes can stay with their teams." ? "Help Austin families cover the cost of AAU basketball, from practice to tournaments, so more athletes can stay with their teams." : campaign.subhead}</p></div>}
        {rotation.failedPhotos.has(active) && <p className={styles.heroPhotoUnavailable} role="status">
          Program photo unavailable
        </p>}
      </div>
      <div data-titanium-rail={editorial && campaign.slug === "connect-atx-elite" ? "true" : undefined} style={editorial && campaign.slug === "connect-atx-elite" ? undefined : {display: "contents"}}>
      {editorial && campaign.slug === "connect-atx-elite" && <div data-titanium-progress aria-hidden="true">{media.heroFrames.map((frame, index) => <span key={frame.src} data-active={index === active} />)}</div>}
      {media.heroFrames.length > 1 && !allPhotosFailed && (
        <div
          className={editorial ? heroLayout.mediaControls : styles.mediaControls} data-v2-media-controls
          role="group"
          aria-label={editorial ? "Team gallery controls" : "Photograph controls"}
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
          {editorial && <span className={heroLayout.photoCaption} aria-live={rotation.running ? "off" : "polite"} aria-atomic="true">
            <span data-titanium-caption>{campaign.publicPage?.heroFrameLabels?.[active] ?? media.heroFrames[active]?.label}</span><span data-titanium-counter>{String(active + 1).padStart(2, "0")} / {String(media.heroFrames.length).padStart(2, "0")}</span>
          </span>}
          {!editorial && <div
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
          </div>}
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
            <span data-titanium-play-label>{rotation.requested ? "Pause" : "Play"}</span>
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
      {editorial && <div className={heroLayout.photoTray} data-r11-photo-tray>
        <div className={heroLayout.thumbnails} data-hero-thumbnails role="group" aria-label={campaign.slug === "connect-atx-elite" ? "Choose a team photograph" : "Choose a campaign photograph"}>
          {media.heroFrames.map((frame, index) => <button type="button" key={frame.src}
            aria-label={`Show ${campaign.publicPage?.heroFrameLabels?.[index] ?? frame.label}`}
            aria-pressed={active === index} aria-controls="flagship-hero-media"
            disabled={!rotation.hydrated || !rotation.loadedPhotos.has(index)}
            onClick={() => rotation.select(index)}>
            <Image unoptimized src={frame.src} alt="" width={112} height={72}
              style={{ objectPosition: frame.objectPosition }} />
          </button>)}
        </div>
        {onViewPhotos && <button className={heroLayout.viewPhotos} data-gallery-opener type="button" onClick={() => onViewPhotos(active)}
          disabled={!rotation.hydrated} aria-haspopup="dialog" aria-controls="flagship-gallery-dialog">
          <Icon name="image" /> All photos
        </button>}
      </div>}
      </div>
      {media.hero?.credit && (
        <p className={styles.caption}>{media.hero.credit}</p>
      )}
    </section>
  );
}
// This entry exposes public narrative priorities, never the private allocation plan.
const discoveryCopy: Record<string, { title: string; summary: string; detail: string }> = {
  "player access": { title: "A season within reach.", summary: "Help families manage player fees so more athletes can stay with their teams.", detail: "Connect ATX Elite plans to help families with season fees through player scholarships. Awards depend on the program’s approved process and available funds." },
  "practice": { title: "Progress starts here.", summary: "Consistent court time gives athletes room to develop their skills and confidence together.", detail: "The shared fund can help cover gym rentals and practice-related expenses, subject to the program’s priorities and available funds." },
  "competition": { title: "Ready for the next challenge.", summary: "Tournament experiences give athletes opportunities to put their training into practice.", detail: "Support can help with tournament entry and team registration expenses throughout the season." },
  "travel & game days": { title: "Every mile matters.", summary: "Help reduce the practical costs of getting teams to games and keeping athletes fueled.", detail: "The shared fund can support transportation, game-day meals and other approved travel-related needs." },
  "uniforms": { title: "Wear it with pride.", summary: "Team apparel helps athletes arrive prepared and feel part of something bigger.", detail: "Contributions can help with approved uniform and team apparel expenses as needs arise." },
  "equipment": { title: "Built for better.", summary: "Reliable basketball and training essentials help teams make the most of every practice.", detail: "Support can help cover basketballs, training aids and other approved equipment needs." },
};

function Needs({ campaign, onPlan, ready, showPlan, compact = false }: { campaign: Campaign; onPlan: () => void; ready: boolean; showPlan: boolean; compact?: boolean }) {
  const seasonPriorities = campaign.seasonMission?.priorities ?? [];
  const playerAccess = campaign.slug === "connect-atx-elite"
    ? seasonPriorities.find((item) => item.id === "access")
    : undefined;
  const priorities = playerAccess
    ? [playerAccess, ...seasonPriorities.filter((item) => item !== playerAccess)]
    : seasonPriorities;
  const [selected, setSelected] = useState(0);
  const discovery = compact && campaign.slug === "connect-atx-elite" && priorities.length === 6;
  const discoveryRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const active =
    priorities[Math.min(selected, Math.max(0, priorities.length - 1))];
  if (!active) return null;
  const category = (campaign.publicPage?.needLabels?.[active.id] ?? active.title).toLowerCase();
  const discoveryContent = discoveryCopy[category] ?? { title: active.title, summary: active.summary, detail: active.detail };

  const discoveryImage = active.image ?? campaign.athleteGallery?.[selected % (campaign.athleteGallery.length || 1)] ?? campaign.media?.hero;
  const examples: Record<string, string[]> = {
    "player access": ["Player scholarships", "Season participation fees", "Continued access to basketball"],
    "practice": ["Gym rentals", "Team practices", "Player development"],
    "competition": ["Tournament entry", "Team registration", "Competitive opportunities"],
    "travel & game days": ["Transportation", "Game-day meals", "Travel essentials"],
    "uniforms": ["Team uniforms", "Approved apparel", "Season essentials"],
    "equipment": ["Basketballs", "Training aids", "Practice equipment"],
  };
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
        className={styles.needTabs} data-v2-need-tabs
        role={discovery ? "group" : "tablist"}
        data-courtside-needs
        data-need-count={priorities.length}
        aria-label={`Explore ${campaign.publicPage?.needsHeading ?? (/\bseason\b/i.test(campaign.season) ? "season needs" : "campaign priorities")}`}
        aria-orientation={discovery ? undefined : "horizontal"}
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
              role={discovery ? undefined : "tab"}
              data-has-image={Boolean(image)}
              aria-selected={discovery ? undefined : i === selected}
              data-discovery-card={discovery ? "true" : undefined}
              aria-haspopup={discovery ? "dialog" : undefined}
              aria-controls={discovery ? "ff-discovery-dialog" : `need-detail-${item.id}`}
              tabIndex={discovery || i === selected ? 0 : -1}
              onClick={(event) => {
                setSelected(i);
                if (discovery) {
                  triggerRef.current = event.currentTarget;
                  discoveryRef.current?.showModal();
                }
              }}
              onKeyDown={discovery ? undefined : (e) => keyDown(e, i)}
            >
              {image && <div className={openingDesign.needPhoto} aria-hidden="true">
                <Image
                  unoptimized
                  src={image.src}
                  alt=""
                  fill
                  loading={compact ? "lazy" : "eager"}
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
      {discovery ? (
        <dialog id="ff-discovery-dialog" ref={discoveryRef} className="ff-discovery-dialog"
          aria-labelledby="ff-discovery-title"
          onClose={() => triggerRef.current?.focus()}
          onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
          <div className="ff-discovery-inner">
            <div className="ff-editorial-top"><span>SEASON NEEDS · {String(selected + 1).padStart(2, "0")} / 06</span>
              <button type="button" aria-label="Close season needs" autoFocus onClick={() => discoveryRef.current?.close()}>×</button>
            </div>
            <div className="ff-editorial-scroll" aria-live="polite" aria-atomic="true">
              {discoveryImage && <div className="ff-editorial-photo"><Image unoptimized src={discoveryImage.src} alt="" fill sizes="(max-width: 620px) 100vw, 680px" style={{objectFit:"cover", objectPosition: discoveryImage.objectPosition ?? "center"}} /></div>}
              <div className="ff-editorial-copy">
                <p className="ff-discovery-category">{campaign.publicPage?.needLabels?.[active.id] ?? active.title}</p>
                <h2 id="ff-discovery-title">{discoveryContent.title}</h2>
                <p id="ff-discovery-summary">{discoveryContent.summary}</p>
                <h3>What the season fund can support</h3>
                <ul>{(examples[category] ?? []).map(item => <li key={item}>{item}</li>)}</ul>
                {category === "player access" && <p>Scholarship awards depend on the program’s approved process and available funds.</p>}
                <div className="ff-editorial-note">Every gift supports one shared season fund, allocated according to program priorities and available funds.
                  {priorities.some(item => item.image?.illustrative) && <small>Needs imagery is illustrative.</small>}
                </div>
              </div>
            </div>
            <div className="ff-editorial-nav">
              <button type="button" disabled={selected === 0} onClick={() => {setSelected(i => Math.max(0, i - 1)); discoveryRef.current?.querySelector(".ff-editorial-scroll")?.scrollTo(0,0);}}>← Previous</button>
              <div className="ff-editorial-progress" role="group" aria-label="Choose season need">{priorities.map((item,i) => <button key={item.id} type="button" aria-label={`View ${campaign.publicPage?.needLabels?.[item.id] ?? item.title}, ${i+1} of 6`} aria-current={i===selected ? "step" : undefined} onClick={() => {setSelected(i); discoveryRef.current?.querySelector(".ff-editorial-scroll")?.scrollTo(0,0);}}><span /></button>)}</div>
              <button type="button" onClick={() => {if (selected === 5) { discoveryRef.current?.close(); return; } setSelected(i => Math.min(5, i + 1)); discoveryRef.current?.querySelector(".ff-editorial-scroll")?.scrollTo(0,0);}}>{selected === 5 ? "Done" : "Next →"}</button>
            </div>
          </div>
        </dialog>
      ) : <>
      <div
        key={active.id}
        className={styles.needDetail} data-v2-need-detail data-courtside-need-detail
        role="tabpanel"
        id={`need-detail-${active.id}`}
        aria-labelledby={`need-tab-${active.id}`}
        tabIndex={0}
      >
        <h3>{active.title}</h3>
        <p>{campaign.slug === "connect-atx-elite" && active.title === "A season within reach" ? "The season fund helps families cover player fees so more athletes can stay with their teams." : active.summary}</p>
        <p className={styles.fundNote} data-shared-fund-disclosure>Every gift supports the shared fund, rather than a single need.</p>
        <details data-r112-need-more>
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
        {showPlan && compact && <button type="button" className={styles.textLink} data-courtside-plan onClick={onPlan} disabled={!ready} aria-haspopup="dialog" aria-controls="campaign-detail-dialog">View funding plan <Icon name="arrow-right" /></button>}
      </div>
      {showPlan && !compact && <div className={openingDesign.planAccess} data-public-funding-plan>
        <span>One shared {/\bseason\b/i.test(campaign.season) ? "season" : "campaign"} fund</span>
        <button type="button" className={styles.textLink} onClick={onPlan} disabled={!ready} aria-haspopup="dialog" aria-controls="campaign-detail-dialog">View funding plan <Icon name="arrow-right" /></button>
      </div>}
      {priorities.filter((item) => item.id !== active.id).map((item) => (
        <div key={item.id} hidden role="tabpanel" id={`need-detail-${item.id}`}
          aria-labelledby={`need-tab-${item.id}`} />
      ))}

      </>}
    </section>
  );
}

type Props = CampaignImpactChooserProps & {
  presentation: CampaignPresentationV1;
  hydrated: boolean;
  newsletterConfigured: boolean;
  onChapter: (chapter: CampaignChapter) => void;
  onReviewGift: () => void;
  onSponsorTierSelect: (tier: string) => void;
  onNewsletter: () => void;
  view?: CampaignView;
  studio?: string;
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
  const flagshipDrawer = campaign.slug === "connect-atx-elite";
  const fundingDisclosure = (
      <details data-drawer-funding data-funding-state={funding ? funding.gifts === 0 ? "verified-zero" : "verified-progress" : "unavailable"}>
        <summary>{showFunding ? `${money(raised)} raised of ${money(goal)} goal` : `${money(goal)} campaign goal · totals unavailable`}</summary>
        <p>{showFunding
          ? `${funding?.gifts ?? 0} recorded gifts · before fees; not payouts.`
          : "Verified fundraising totals are unavailable. This is the campaign goal, not money raised."}</p>
        {showFunding && <progress max={goal} value={funding?.progressValue ?? 0}
          aria-label={`${funding?.percentLabel}% funded`} />}
      </details>
  );
  return (
    <section
      className={`${styles.giving} ${donation.giving}` }
      id="giving"
      data-detailed-giving
      data-r10-amount-step={flagshipDrawer || undefined}
      aria-labelledby="giving-title"
      data-checkout-ready={presentation.giving.checkoutReady}
      data-giving-state={state}
      data-impact-preview={showImpactPreview ? "true" : undefined}
    >
      <div className={styles.givingHeading}>
        <h2 id="giving-title" data-dialog-title tabIndex={-1}>{flagshipDrawer ? "Choose your gift" : "Choose your contribution."}</h2>
        <span>{flagshipDrawer ? "One-time contribution" : "One-time gifts"}</span>
      </div>
      <p className={styles.availability} id="checkout-availability" data-mode={state}>
        {state === "preview" ? "Giving unavailable · Review options only; no payment will be taken." : giftAvailabilityLabel(state)}
      </p>
      {!flagshipDrawer && fundingDisclosure}
      <fieldset
        className={styles.impactChoices}
        aria-describedby="flagship-fund-note checkout-availability"
      >
        <legend>{flagshipDrawer ? "Suggested amounts" : "Choose an amount"}</legend>
        <p className={styles.givingFundGuidance} id="flagship-fund-note">
          {flagshipDrawer
            ? "Every gift supports the shared season fund. The amounts below are examples of what it can support."
            : <>{showImpactPreview ? sharedSeasonFundDisclosure : giftCopy.illustrativeDescription}
                {showImpactPreview && ` ${campaign.organization} decides how to allocate it across season needs.`}</>}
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
      <p className={styles.selectionNote} data-v21-selection-note aria-live="polite" aria-atomic="true">
        {custom.trim()
          ? `Your amount supports the ${giftCopy.fundLabel.toLowerCase()}.`
          : (impact?.[amount]?.detail
            ?? presentation.giving.impact.find((item) => item.amount === amount)?.description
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
          <div data-selected-gift>
            <dt>Selected gift · USD</dt>
            <dd>{displayedGiftAmount(amount, custom) === null ? "Enter a valid amount" : money(displayedGiftAmount(amount, custom)!)}</dd>
          </div>
          <div>
            <dt>Campaign organization</dt>
            <dd>{campaign.organization}</dd>
          </div>
          {state === "live" && presentation.giving.details?.recipientName && <div>
            <dt>Payment recipient</dt>
            <dd>{presentation.giving.details.recipientName}</dd>
          </div>}
          <div>
            <dt>Destination</dt>
            <dd>{giftCopy.fundLabel}</dd>
          </div>
        </dl>
        <CampaignGivingAction
          enabled={flagshipDrawer}
          amount={displayedGiftAmount(amount, custom) === null
            ? "Enter an amount" : money(displayedGiftAmount(amount, custom)!)}
          note={giftAvailabilityLabel(state)}
        >
        <button
          className={styles.primary}
          type="button"
          onClick={onGive}
          disabled={!hydrated}
          aria-describedby="checkout-availability"
          data-inline-gift-review
        >
          {giftReviewLabel(props.amount, props.custom, state === "test", state === "preview")}
          <Icon name="arrow-right" />
        </button>
        </CampaignGivingAction>
      </div>
      {flagshipDrawer && fundingDisclosure}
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
    ...(campaign.slug === "connect-atx-elite" ? {
      "--page-action": actionColor ?? "#151816", "--page-action-hover": actionColor ?? "#343a35",
      "--page-soft-action": "#f7f5ef", "--page-focus": "#775b30",
      "--page-canvas": "#f7f5ef", "--page-paper": "#f7f5ef",
      "--page-line": "#e5e4df", "--page-ink": "#151816",
    } : actionColor ? { "--page-action": actionColor, "--page-action-hover": actionColor } : {}),
    "--flagship-brand": accent,
    "--campaign-highlight": campaign.slug === "connect-atx-elite" ? "#c6a65f" : accent,
    "--campaign-detail-accent": campaign.slug === "connect-atx-elite" ? "#775b30" : campaignPublicIdentity(campaign).action,
    "--flagship-heading":
      campaign.branding?.typography === "modern"
        ? "var(--flagship-sans), sans-serif"
        : "var(--flagship-display), Georgia, serif",
  } as CSSProperties & Record<`--${string}`, string | number>;
}

function FlagshipHeadline({ campaign, showNameplate = false }: { campaign: Campaign; showNameplate?: boolean }) {
  const highlight = campaign.publicPage?.nameplateHighlight?.trim();
  const highlightIndex = highlight ? campaign.organization.toLowerCase().lastIndexOf(highlight.toLowerCase()) : -1;
  return (
    <section className={showNameplate ? heroLayout.mission : `${styles.headline} ${commercial.headline}`} data-signature={showNameplate ? undefined : "headline"} data-campaign-mission={showNameplate || undefined} aria-labelledby="campaign-title">
      {showNameplate && <div className={heroLayout.identity} data-hero-organization
        data-nameplate-length={campaign.organization.length > 75 ? "extended" : campaign.organization.length > 42 ? "long" : "standard"}
        style={{ "--nameplate-accent": campaign.branding?.actionColor ? campaignPublicIdentity(campaign).action : campaign.slug === "connect-atx-elite" ? "#775b30" : "#8c4b2e" } as CSSProperties}>
        {campaign.slug !== "connect-atx-elite" && campaign.media?.logo && <Image src={campaign.media.logo.src} alt={campaign.media.logo.alt} width={52} height={52} unoptimized style={{objectFit:"contain", verticalAlign:"middle", marginRight:12}} />}
        {highlightIndex >= 0 ? <>{campaign.organization.slice(0, highlightIndex)}<span>{campaign.organization.slice(highlightIndex)}</span></> : campaign.organization}
      </div>}
      {showNameplate && <p className={heroLayout.metadata} data-hero-metadata>{campaign.season} · {campaign.location}</p>}
      <h1 id="campaign-title" data-view-heading tabIndex={-1}>{campaign.headline}</h1>
      <p>{campaign.slug === "connect-atx-elite" && campaign.subhead === "Help Austin families afford a full AAU season so more athletes can stay with their teams." ? "Help Austin families cover the cost of AAU basketball, from practice to tournaments, so more athletes can stay with their teams." : campaign.subhead}</p>
    </section>
  );
}

function FlagshipStory({ campaign, onOpen, cinematic = false }: { campaign: Campaign; onOpen?: () => void; cinematic?: boolean }) {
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
      data-courtside-story={cinematic || undefined}
      data-story-media={Boolean(campaignMedia(campaign).story || campaign.slug === "connect-atx-elite")}
      id="program-story" tabIndex={-1}
      aria-labelledby="bridge-title"
    >
      {campaign.slug === "connect-atx-elite" && onOpen ? (
        <section
          className={styles.storyVideo}
          data-story-press="kvue-split"
          id={cinematic ? "courtside-kvue-feature" : undefined}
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
              aria-label="Watch the KVUE story: KVUE video">
              <Image unoptimized fill loading="eager"
                src="/media/connect-atx-elite/kvue-feature-preview.webp"
                alt="" sizes="(min-width: 980px) 35vw, 100vw" />
              <span className={donation.storyPlay}>
                <Icon name="play" /> Watch the KVUE story
              </span>
            </button>
          )}
          <div className={styles.storyVideoMeta} data-v2-video-meta>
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
      <div data-courtside-story-copy={cinematic || undefined}>
        <p className={signature.eyebrow}>Our story</p>
        <h2 id="bridge-title">
          {cinematic ? <>The game is only<br />the beginning.</> : campaign.story?.heading ?? "Our story"}
        </h2>
        <p>
          {campaign.slug === "connect-atx-elite"
            ? cinematic ? "Every athlete deserves the opportunity to grow, compete and belong. Together, we can help make the cost of a season less of a barrier for Austin families." : "A place to develop, compete and belong. Meet the community helping Austin athletes stay in the game."
            : campaignStorySummary(campaign)}
        </p>
        <div data-courtside-story-actions={cinematic || undefined}>
        {cinematic && <button type="button" data-courtside-watch
          onClick={() => { if(videoRequested) {setVideoRequested(false); setVideoState("loading");} else {setVideoState("loading"); setVideoRequested(true);} }}
          aria-controls="courtside-kvue-feature">
          <Icon name="play" /> {videoRequested ? "Return to video preview" : "Watch the KVUE story"}
        </button>}
        {onOpen && <button
          type="button"
          className={`${styles.textLink} ${pair.about}`}
          onClick={onOpen}
          aria-haspopup="dialog"
        >
          About the program <Icon name={cinematic ? "arrow-right" : "article"} />
        </button>}
        </div>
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
  const view = resolveCampaignView(props.view);

  const courtsideOverview = campaign.slug === "connect-atx-elite" && view === "overview";
  const integratedJournal = campaign.slug === "connect-atx-elite" && view === "updates";
  const publishedUpdates = publicCampaignUpdates(campaign);
  const latestUpdate = publishedUpdates[0];
  const viewHref = (target: CampaignView) => {
    if (props.studio === "private-brand") return `/organizer/${encodeURIComponent(campaign.slug)}/brand?view=preview&studio=private-brand&section=${encodeURIComponent(target)}#campaign-main`;
    const query = new URLSearchParams();
    if (target !== "overview") query.set("view", target);
    if (props.studio !== undefined) query.set("studio", props.studio);
    return `/c/${encodeURIComponent(campaign.slug)}${query.size ? `?${query}` : ""}`;
  };
  const seasonal = /\bseason\b/i.test(campaign.season);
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

    const header = root?.querySelector(":scope > header");
    const action = root?.querySelector("[data-summary-give]");
    if (!root || !header || !action) return;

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

      // Track both the public sharing rail and relay detail. Retire the dock so
      // sharing, FAQ controls and keyboard focus never compete with the overlay.
      const closingInView = Array.from(root.querySelectorAll<HTMLElement>(
        '[data-community-relay], #relay, #supporter-desk, :scope > footer',
      )).some((section) => {
        const box = section.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && box.bottom > headerBottom && box.top < viewportBottom;
      });
      setInlineReviewVisible(inlineVisible);
      setShowMobileGiving(actionBox.bottom <= headerBottom && !inlineVisible && !closingInView);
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
  }, [view]);
  // Only approved campaign archive assets are shown. Never infer a current roster.
  const gallery = (campaign.athleteGallery ?? []).filter((photo) => Boolean(photo.src));
  const [galleryIndex, setGalleryIndex] = useState(0);
  const galleryTouch = useRef<{x:number;y:number} | null>(null);
  const galleryDialog = useRef<HTMLDialogElement>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  useEffect(() => {
    if (!galleryOpen) return;
    const body = document.body;
    const overflow = body.style.overflow;
    const padding = body.style.paddingRight;
    const gutter = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (gutter > 0) body.style.paddingRight = `${(parseFloat(getComputedStyle(body).paddingRight) || 0) + gutter}px`;
    return () => { body.style.overflow = overflow; body.style.paddingRight = padding; };
  }, [galleryOpen]);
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
    setGalleryOpen(true);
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
  const headerGiftLabel = displayedGiftAmount(props.amount, props.custom) === null || givingMode === "preview" ? donateLabel : giftReviewLabel(props.amount, props.custom, givingMode === "test");
  const resolvedShareUrl = useSyncExternalStore(
    subscribeLocation,
    () => campaignShareUrl(window.location.href, presentation.publicUrl),
    () => "",
  );
  const shareState = relayLinkPresentation(resolvedShareUrl, presentation.publicUrl);
  const supportEmail = publicContactEmail(presentation.publicInformation?.supportEmail);
  const sponsorInquiryUrl = publicSponsorInquiryUrl(presentation.publicInformation?.sponsorInquiryUrl);
  const sponsorMailto = sponsorshipMailto(supportEmail, campaign.organization);
  const nativeInquiry = campaign.sponsorship?.localInquiryEnabled === true && presentation.sponsorship.inquiryConfigured;

  const tiers = [...(campaign.sponsorship?.tiers ?? [])].sort(
    (a, b) => a.price - b.price,
  );
  const style = flagshipStyle(campaign);
  const publicPriorities = publicFundingPriorities(campaign);
  const showPlan = publicPriorities.length > 0;
  const open = (chapter: CampaignChapter) => {
    if (chapter === "plan" && !showPlan) return;
    if (menu.current) menu.current.open = false;
    onChapter(chapter);
  };
  const navItems: { id: CampaignView; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "impact", label: "Impact" },
    { id: "program", label: "Program" },
    { id: "updates", label: "Updates" },
    ...(campaign.capabilities.sponsorships && tiers.length ? [{ id: "partners" as const, label: "Partners" }] : []),
  ];
  const previousView = useRef(view);
  useEffect(() => {
    if (previousView.current === view) return;
    previousView.current = view;
    pageRoot.current?.querySelector<HTMLElement>("[data-view-heading]")?.focus({ preventScroll: true });
  }, [view]);
  const nav = (
    <ul className={styles.navList}>
      {navItems.map((item) => (
        <li key={item.id}>
          <Link href={viewHref(item.id)} onClick={closeMenu}
            aria-current={view === item.id ? "page" : undefined}>
            {item.label}
          </Link>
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
      id="campaign-app"
      data-public-view={view}
      data-courtside={campaign.slug === "connect-atx-elite" ? "v1" : undefined}
      data-approved-opening={campaign.slug === "connect-atx-elite" ? "01" : undefined}
      data-signature-launch="v2"
      data-integrated-journal={integratedJournal || undefined}
      data-signature-flagship={campaign.slug === "connect-atx-elite" ? "true" : undefined}
      data-r11-foundation={campaign.slug === "connect-atx-elite" ? "true" : undefined}
      data-r10-experience={campaign.slug === "connect-atx-elite" ? "signature" : undefined}
      className={`${walkthrough.page} ${styles.root} ${courtside.page} ${launchPolish.page} ${approvedOpening.approved} ${launch.page} ${heroLayout.page} ${commercial.page} ${signature.root} ${donation.campaign} ${openingDesign.scope} ${completion.polish} ${upgrade.page} ${sans.variable} ${display.variable}`}
      style={style}
      data-hero-composition="compact-campaign-v1"
      data-flagship-version="panoramic-donation-drawer-v1"
      data-campaign-shell="flagship" data-experience-version="2.4"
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
          {campaign.slug === "connect-atx-elite" ? (
            <ApprovedCampaignHeaderIdentity campaign={campaign} href={viewHref("overview")} />
          ) : (
            <Link href="/" className={styles.platformWordmark} data-platform-logo aria-label="FutureFunded home">
              <PlatformWordmark/>
            </Link>
          )}
          <nav className={styles.desktopNav} data-r7-desktop-nav aria-label="Campaign navigation">
            {nav}
          </nav>
          <div className={styles.headerActions}>
            {shareAction}
            <button
              className={styles.primary}
              data-header-donate
              type="button"
              onClick={courtsideOverview && displayedGiftAmount(props.amount, props.custom) !== null && givingMode !== "preview" ? props.onReviewGift : onGive}
              disabled={!hydrated}
              aria-haspopup="dialog"
              aria-describedby="hero-giving-availability"
              aria-controls="campaign-detail-dialog"
            >
              {courtsideOverview ? headerGiftLabel : donateLabel} <Icon name="arrow-right" />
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
            <summary aria-label={`Campaign menu · ${navItems.find(item => item.id === view)?.label ?? "Overview"}`}>Menu</summary>
            <nav aria-label="Mobile campaign navigation">{nav}{shareAction}</nav>
          </details>
        </div>
      </header>
      <main id="campaign-main" tabIndex={-1} className={styles.main}>
        {view === "overview" ? (campaign.slug === "connect-atx-elite"
          ? <ApprovedCampaignOpening campaign={campaign} nameplateOnly={media.heroFrames.length > 0} />
          : <FlagshipHeadline campaign={campaign} showNameplate />) : (
          <section className={launch.viewHeading} aria-labelledby="campaign-title">
            <p>{campaign.organization} · {campaign.season}</p>
            <h1 id="campaign-title" data-view-heading tabIndex={-1}>{view === "impact" ? "What your support makes possible." : view === "program" ? (seasonal ? "The program behind the season." : "The people behind the mission.") : view === "partners" ? (seasonal ? "Stand behind their season." : "Stand behind the mission.") : "Season Journal"}</h1>
            {!integratedJournal && <p>{view === "impact" ? "Explore the published priorities behind the shared fund." : view === "program" ? (seasonal ? "Meet the community helping athletes develop, compete and belong." : "Meet the people bringing this campaign to life.") : view === "partners" ? "Explore ways your business can support the shared fund." : "Published news and progress, directly from the organizer."}</p>}
          </section>
        )}
        {view === "overview" && <nav aria-label="Explore campaign" className={`${launch.r7Nav} ${launch.r8OverviewNav}`}>{navItems.map(item => <Link key={item.id} href={viewHref(item.id)} aria-current={view === item.id ? "page" : undefined}>{item.label}</Link>)}</nav>}
        {view !== "overview" && <section className={launch.r7Workspace} aria-label="Campaign workspace" data-r7-workspace={view}>
          <nav aria-label="Explore campaign" className={launch.r7Nav}>{navItems.map(item => <Link key={item.id} href={viewHref(item.id)} aria-current={view === item.id ? "page" : undefined}>{item.label}</Link>)}</nav>
          {integratedJournal ? (
            <div className={launch.r7Actions} data-journal-subscribe>
              <Link href={viewHref("overview")}>Return to campaign</Link>
              {!updatesEnabled && <p>Email registration is not currently available.</p>}
              {updatesEnabled &&
              <button type="button" aria-haspopup="dialog" aria-controls="newsletter-updates-dialog" disabled={!hydrated} onClick={onNewsletter}>Get email updates</button>}
            </div>
          ) : (
          <div className={launch.r7Actions}>
            <div><strong>{view === "impact" ? "Understand the shared fund" : view === "program" ? "Discover the community" : view === "partners" ? "Find the right partnership" : "Follow campaign progress"}</strong><p>{view === "updates" ? `${publishedUpdates.length} published ${publishedUpdates.length === 1 ? "update" : "updates"}` : view === "partners" ? `${tiers.length} partnership levels` : view === "program" ? `${gallery.length} archive photos` : "Organizer-published funding priorities"}</p></div>
            {view === "impact" && showPlan && <button type="button" disabled={!hydrated} onClick={() => open("plan")}>Funding plan</button>}
            {view === "program" && gallery.length > 0 && <button type="button" disabled={!hydrated} onClick={() => openGallery()}>Browse photos</button>}
            {view === "partners" && <button type="button" disabled={!hydrated} onClick={() => open("partners")}>Discuss a partnership</button>}
            {view === "updates" && updatesEnabled && <button type="button" aria-haspopup="dialog" aria-controls="newsletter-updates-dialog" disabled={!hydrated} onClick={onNewsletter}>Get email updates</button>}
            <button type="button" disabled={!hydrated} onClick={() => open("share")}>Share campaign</button>
          </div>
          )}
        </section>}
        {props.notice}
        <div className={`${styles.opening} ${donation.opening}`} data-campaign-opening>
          {view === "overview" && <div className={heroLayout.productOpening} data-campaign-product="signature-launch-v1">
            {media.heroFrames.length > 0 && <div className={heroLayout.panorama} data-hero-panorama>
              <HeroMedia campaign={campaign} editorial headlineOverlay={courtsideOverview} onViewPhotos={gallery.length ? (index) => { const src = media.heroFrames[index ?? 0]?.src; const match = gallery.findIndex(photo => photo.src === src); openGallery(Math.max(0, match)); } : undefined} />
            </div>}
            {courtsideOverview && <CampaignContributionRibbon campaign={campaign} presentation={presentation} amount={props.amount} custom={props.custom} onPreset={props.onPreset}
              onGive={onGive} onReviewGift={props.onReviewGift} onShare={() => open("share")} onSupport={() => open("support")} hydrated={hydrated} />}
            {!courtsideOverview && <CampaignSupportPanel campaign={campaign} presentation={presentation} amount={props.amount} custom={props.custom} onPreset={props.onPreset}
              onGive={onGive} onReviewGift={props.onReviewGift} onShare={() => open("share")} onSupport={() => open("support")} hydrated={hydrated} />}
          </div>}
          {!courtsideOverview && view === "overview" && <nav className={launch.viewNav} aria-label="Campaign views">{nav}</nav>}
          {view === "overview" && showPlan && <div className={launch.signatureImpact} data-signature-impact>
            <div className={launch.sectionIntro} data-courtside-mission-heading={courtsideOverview || undefined}><div><p className={launch.eyebrow}>The mission</p><h2>{seasonal ? "Make a season possible." : campaign.seasonMission?.rallyingCry ?? "Make the mission possible."}</h2></div><Link href={viewHref("impact")}>Explore impact <Icon name="arrow-right" /></Link></div>
            {campaign.seasonMission?.priorities.length ? <Needs campaign={campaign} onPlan={() => open("plan")} ready={hydrated} showPlan={showPlan} compact={courtsideOverview} /> : <div className={launch.priorityGrid}>{publicPriorities.slice(0,3).map(priority => <article key={priority.title}><h3>{priority.title}</h3><p>{priority.summary}</p></article>)}</div>}
          </div>}
          {view === "impact" && <>
            <Needs campaign={campaign} onPlan={() => open("plan")} ready={hydrated} showPlan={showPlan} />
            {!campaign.seasonMission?.priorities?.length && <section className={launch.impactSummary} aria-labelledby="impact-priorities-title">
              <h2 id="impact-priorities-title">Funding priorities</h2>
              {showPlan ? <><div className={launch.priorityGrid}>{publicFundingPriorities(campaign).map(priority => <article key={priority.title}><h3>{priority.title}</h3><p>{priority.summary}</p></article>)}</div><button type="button" className={styles.textLink} disabled={!hydrated} onClick={() => open("plan")}>View funding plan</button></> : <p>The organizer has not published funding priorities yet.</p>}
              <p className={launch.fundDisclosure}>Every gift supports the shared fund.</p>
            </section>}
          </>}
          {view === "overview" && !courtsideOverview && latestUpdate && <section className={launch.latestUpdate} data-latest-update aria-labelledby="latest-update-title">
            <div><p className={launch.eyebrow}>Latest from the program</p><time dateTime={latestUpdate.publishedAt}>{new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }).format(new Date(latestUpdate.publishedAt!))}</time></div>
            <h2 id="latest-update-title">{latestUpdate.title}</h2><p>{latestUpdate.summary}</p><Link href={viewHref("updates")}>Read campaign updates</Link>
          </section>}
            {!courtsideOverview && view === "overview" && <details className={heroLayout.information} data-campaign-information>
              <summary>Campaign information &amp; contact <span aria-hidden="true">+</span></summary>
            <div className={`${openingDesign.publicIdentity} ${commercial.trust}`} data-public-identity aria-label="Campaign information">
              <strong className={commercial.statusHeading}>Campaign information</strong>
              <span data-campaign-sharing-status><b>Sharing</b>{shareState.kind === "published" ? "Public link available" : shareState.kind === "local" ? "Local review only" : "Public link unavailable"}</span>
              <span><b>Partnerships</b>{nativeInquiry || sponsorInquiryUrl ? "Inquiries available" : sponsorMailto ? "Contact by email" : "Inquiries unavailable"}</span>
              <span><b>Organization</b>{campaign.organization}</span>
              <span><b>Giving</b>{givingMode === "live" ? "Live giving open" : givingMode === "test" ? "Test only · no real payment" : "Online giving unavailable"}</span>
              {givingMode === "live" && presentation.giving.details?.recipientName && <span><b>Payment recipient</b>{presentation.giving.details.recipientName}</span>}
              {supportEmail ? <a href={`mailto:${supportEmail}`}>Contact campaign support</a> : <a href="#support-topic-contact" onClick={() => setSupportTopic("contact")}>Organizer contact</a>}
            </div>
            </details>}

          {view === "partners" && campaign.capabilities.sponsorships && tiers.length > 0 && <section className={launch.r7Content} aria-labelledby="r7-partners-title"><h2 id="r7-partners-title">Compare partnership levels</h2><CampaignPartnersDetail campaign={campaign} onOpenTier={props.onSponsorTierSelect} tierActionsReady={hydrated} publicInformation={presentation.publicInformation} sponsorshipInquiryConfigured={presentation.sponsorship.inquiryConfigured} /><div className={launch.r7Actions}><button type="button" disabled={!hydrated} onClick={() => open("partners")}>{nativeInquiry ? "Start a partnership inquiry" : "View partnership contact options"}</button></div></section>}
          {(view === "overview" || view === "program" || view === "partners") && <div className={pair.row} data-story-sponsors-row
            data-has-sponsors={view !== "program" && campaign.capabilities.sponsorships && tiers.length > 0}>
            {(view === "program" || view === "overview") && <FlagshipStory campaign={campaign} onOpen={() => open("story")} cinematic={courtsideOverview} />}
          {view === "overview" && campaign.capabilities.sponsorships && tiers.length > 0 && (
            <section
              className={`${styles.partners} ${commercial.partners}`} data-signature="partners"
              id="partnerships" tabIndex={-1}
              aria-labelledby="partner-title"
            >
              {courtsideOverview ? <div data-courtside-partner-heading>
                <p className={pair.eyebrow}>{seasonal ? "Season partnerships" : "Campaign partnerships"}</p>
                <h2 id="partner-title">{copy?.partnershipHeading ?? "Stand behind the mission."}</h2>
              </div> : <>
              <p className={pair.eyebrow}>{seasonal ? "Season partnerships" : "Campaign partnerships"}</p>
              <h2 id="partner-title">{copy?.partnershipHeading ?? "Stand behind the mission."}</h2>
              </>}
              {campaign.slug === "connect-atx-elite" && !courtsideOverview && (
                <p className={styles.scholarshipIntro}>
                  Sponsorship can support scholarships that help families with AAU season fees.
                </p>
              )}
              <div className={pair.levels} data-v2-tiers data-tier-count={tiers.length} role="list" aria-label="Sponsorship levels">
                {tiers.map((tier) => (
                  <div key={tier.slug} role="listitem" className={pair.level}
                    data-featured={tier.featured || undefined}>
                    <button type="button" onClick={() => props.onSponsorTierSelect(tier.slug)} disabled={!hydrated} aria-haspopup="dialog" aria-controls="campaign-detail-dialog">
                      <strong>{money(tier.price)}</strong><span>{tier.name}</span>{campaign.slug === "connect-atx-elite" && approvedBenefits[tier.name]?.[0] && <span data-r9-benefit>{approvedBenefits[tier.name][0]}</span>}<small data-tier-action>{courtsideOverview ? <>{nativeInquiry || sponsorInquiryUrl || sponsorMailto ? "Inquire" : "View details"}<Icon name="arrow-right" /></> : nativeInquiry || sponsorInquiryUrl || sponsorMailto ? "Inquire →" : "View details →"}</small>
                    </button>
                  </div>
                ))}
              </div>
              {!courtsideOverview && <p>
                Sponsorship is confirmed directly with the program. No payment is collected here.
              </p>}
              <div className={styles.partnerActions} data-v2-partner-actions>
                {courtsideOverview ? <button className={styles.sponsorAction} type="button" disabled={!hydrated} onClick={() => props.onSponsorTierSelect("custom")} aria-haspopup="dialog">Explore season partnerships <Icon name="arrow-right" /></button> : nativeInquiry ? (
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
                  onClick={() => props.onSponsorTierSelect("custom")}
                  aria-haspopup="dialog"
                >
                  {nativeInquiry || sponsorInquiryUrl || sponsorMailto ? "Custom or in-kind support" : "Other ways to support"}
                </button>
              </div>
              <p data-partnership-note>
                {courtsideOverview && !nativeInquiry && !sponsorInquiryUrl && !supportEmail
                  ? "Partnership information only. Inquiries are unavailable; no payment is collected here."
                  : nativeInquiry
                  ? "Send an inquiry to start a conversation with the organizer."
                  : sponsorInquiryUrl
                  ? "Confirm availability and details with the organizer before arranging support."
                  : supportEmail
                    ? "Contact campaign support by email to discuss availability."
                    : "Inquiries are currently unavailable. Partnership levels are for information only."}
              </p>
            </section>
          )}
          </div>}
          {view === "partners" && tiers.length === 0 && campaign.capabilities.sponsorships && Boolean(campaign.sponsorship?.recognizedSponsors.length) &&
            <section className={recognitionStyles.root} aria-labelledby="recognized-partners-title">
              <h2 id="recognized-partners-title">{seasonal ? "Community behind the season" : "Community behind the mission"}</h2>
              <p>Recognizing confirmed relationships. Recognition is not a statement of payment received.</p>
              <ul aria-label="Approved sponsor recognition">
                {campaign.sponsorship?.recognizedSponsors.map(sponsor=><li key={sponsor.slug}>{sponsor.logo&&<Image unoptimized src={sponsor.logo} alt="" width={112} height={56} className={recognitionStyles.logo}/>}<span>{sponsor.url
                  ? <a className={styles.textLink} href={sponsor.url} target="_blank" rel="noopener noreferrer">{sponsor.name} <span aria-hidden="true">↗</span></a>
                  : sponsor.name}</span></li>)}
              </ul>
            </section>}
          {view === "overview" && gallery.length > 0 && <section className={launch.archivePreview} data-signature-archive aria-labelledby="signature-archive-title">
            <div className={launch.sectionIntro}><div><p className={launch.eyebrow}>{seasonal ? "Behind the season" : "Behind the mission"}</p><h2 id="signature-archive-title">{seasonal ? "Team photos" : "Community photos"}</h2><p>{copy?.galleryCaption ?? "Photographs from the program archive."}</p></div><button type="button" className={styles.textLink} onClick={() => openGallery()} disabled={!hydrated} aria-haspopup="dialog">View all {gallery.length} photos <Icon name="arrow-right" /></button></div>
            <div className={launch.archiveGrid}>{gallery.slice(0,4).map((photo,index) => <button type="button" key={`${photo.src}-${index}`} onClick={() => openGallery(index)} disabled={!hydrated} aria-haspopup="dialog" aria-label={`${campaign.slug === "connect-atx-elite" ? ["Medals & trophy", "Tournament team", "Courtside huddle", "Players & coaches"][index] ?? photo.alt : photo.alt}: ${photo.alt}`}><ArchiveCardPhoto key={photo.src} image={photo}/><span data-photo-caption><span aria-hidden="true" data-r10-photo-number>{String(index + 1).padStart(2, "0")}</span>{campaign.slug === "connect-atx-elite" ? ["Medals & trophy", "Tournament team", "Courtside huddle", "Players & coaches"][index] ?? photo.alt : photo.alt}</span></button>)}</div>
          </section>}
          {view === "overview" && <div className={launch.distribution} data-signature-distribution><CampaignShare campaign={campaign} canonicalUrl={presentation.publicUrl} newsletterConfigured={newsletterConfigured} onShare={() => open("share")} onNewsletter={onNewsletter} premium={courtsideOverview} carbon={courtsideOverview} onFaq={() => open("support")} journalHref={viewHref("updates")}/>{!courtsideOverview && shareState.kind === "published" && <div className={launch.distributionActions}><a href={`sms:?&body=${encodeURIComponent(resolvedShareUrl)}`}>Text campaign</a><a href={`mailto:?subject=${encodeURIComponent(campaign.organization)}&body=${encodeURIComponent(resolvedShareUrl)}`}>Email campaign</a></div>}</div>}
          {view === "updates" && (publishedUpdates.length ? <CampaignUpdates campaign={campaign} className={completion.journal} onShare={() => open("share")} /> : (
            <section className={launch.emptyUpdates} data-updates-empty aria-labelledby="updates-empty-title"><p className={launch.eyebrow}>The Season Journal</p><h2 id="updates-empty-title">Every season has a story.</h2><p>Follow the athletes, celebrate the milestones and stay connected to the program. No stories have been published yet.</p><div className={launch.journalActions}><button type="button" disabled={!hydrated} onClick={() => open("share")} aria-haspopup="dialog">Share campaign</button><Link href={viewHref("overview")}>Return to the campaign</Link></div></section>
          ))}
        {view === "program" && showProgram && <section className={styles.program} data-program-spread={showProgramSpread || undefined} aria-labelledby="program-title">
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
            {view !== "overview" && <details className={`${heroLayout.information} ${launch.r8Information}`} data-campaign-information>
              <summary>Campaign information &amp; contact <span aria-hidden="true">+</span></summary>
            <div className={`${openingDesign.publicIdentity} ${commercial.trust}`} data-public-identity aria-label="Campaign information">
              <strong className={commercial.statusHeading}>Campaign information</strong>
              <span data-campaign-sharing-status><b>Sharing</b>{shareState.kind === "published" ? "Public link available" : shareState.kind === "local" ? "Local review only" : "Public link unavailable"}</span>
              <span><b>Partnerships</b>{nativeInquiry || sponsorInquiryUrl ? "Inquiries available" : sponsorMailto ? "Contact by email" : "Inquiries unavailable"}</span>
              <span><b>Organization</b>{campaign.organization}</span>
              <span><b>Giving</b>{givingMode === "live" ? "Live giving open" : givingMode === "test" ? "Test only · no real payment" : "Online giving unavailable"}</span>
              {givingMode === "live" && presentation.giving.details?.recipientName && <span><b>Payment recipient</b>{presentation.giving.details.recipientName}</span>}
              {supportEmail ? <a href={`mailto:${supportEmail}`}>Contact campaign support</a> : <a href="#support-topic-contact" onClick={() => setSupportTopic("contact")}>Organizer contact</a>}
            </div>
            </details>}
          {view !== "overview" && <section className={launch.r7Giving} data-r7-giving aria-label="Support the campaign">
            <div><p className={launch.eyebrow}>{seasonal ? "Shared season fund" : "Shared campaign fund"}</p><h2>{money(publicFundingSnapshot(presentation.funding)?.goal ?? Math.max(0, campaign.goal))} campaign goal</h2><p>{publicFundingSnapshot(presentation.funding) ? `${money(publicFundingSnapshot(presentation.funding)!.raised)} raised · before fees` : "Verified fundraising totals are not available yet."}</p><p id="hero-giving-availability">{giftAvailabilityLabel(givingMode)}</p></div>
            <button type="button" disabled={!hydrated} onClick={onGive} aria-haspopup="dialog" aria-controls="campaign-detail-dialog">{donateLabel} <Icon name="arrow-right" /></button>
          </section>}
        </div>
        <div className={styles.campaignChapters} data-campaign-chapters>

        {!courtsideOverview && <section
          className={`${styles.support} ${closing.support}`}
          id="supporter-desk" tabIndex={-1}
          aria-labelledby="support-title"
        >
          <div className={styles.supportMasthead}>
            <h2 id="support-title">Giving &amp; campaign FAQ</h2>
          </div>
          <div className={`${styles.supportGrid} ${closing.topics}`} data-v2-support-topics role="group" aria-label="Campaign information topics">
            {[
              { id: "funding", label: "Funding & oversight" },
              { id: "giving", label: "Giving details" },
              { id: "faq", label: "Common questions" },
              { id: "contact", label: supportEmail ? "Campaign contact" : "Organizer contact" },
              ...(updatesEnabled ? [{ id: "updates", label: seasonal ? "Follow the season" : "Follow campaign updates" }] : []),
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
            <p>{seasonal ? "All gifts support one organizer-directed season fund. Explore how shared support helps cover program needs across the season." : "All gifts support one organizer-directed campaign fund. Explore the published funding priorities and allocation details."}</p>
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
        </section>}
        </div>
      </main>
      {courtsideOverview ? (
        <footer data-apex-atelier aria-label="Campaign footer">
          <div className="aa-upper">
            <div className="aa-identity">
              <span className="aa-eyebrow">{campaign.season} fund</span>
              <strong><Link href={viewHref("overview")}>{campaign.organization}</Link></strong>
              <span>{campaign.location}</span>
            </div>

          </div>
          <div className="aa-signature">
            <Link href="/" className="aa-brand"><span className="aa-mark" aria-hidden="true">F</span><span><small>Fundraising powered by</small><b>FutureFunded</b></span></Link>
            <nav aria-label="Policies and updates" className="aa-legal">{updatesEnabled && <Link href={viewHref("updates")}>Season Journal</Link>}<a href={presentation.publicInformation?.privacyUrl || "/privacy"}>Privacy</a><a href={presentation.publicInformation?.termsUrl || "/terms"}>Terms</a><a href="/refund-policy">Refund policy</a>{supportEmail && <a href={`mailto:${supportEmail}`}>Email support</a>}</nav>
            <p className="aa-status">{givingMode === "live" ? "Giving is open · One-time gifts" : givingMode === "test" ? "Test mode · No real money collected" : "Online giving unavailable"}</p>
          </div>
        </footer>
      ) : (
      <footer className={`${styles.footer} ${launch.r8Footer}`} data-courtside-footer={courtsideOverview || undefined} aria-label="Campaign footer">
        <div className={styles.footerSlimIdentity}>
          <strong><Link href={viewHref("overview")}>{campaign.organization}</Link></strong>
          <span>{campaign.location} · {campaign.season}</span>
        </div>
        <nav className={styles.footerSlimLinks} aria-label="Campaign information and policies">
          {courtsideOverview ? <button type="button" onClick={() => open("support")} aria-haspopup="dialog">Questions &amp; contact</button> : <a href="#supporter-desk">Questions &amp; contact</a>}
          {supportEmail && <a href={`mailto:${supportEmail}`}>Email campaign support</a>}
          {showPlan && <button type="button" disabled={!hydrated} onClick={() => open("plan")} aria-haspopup="dialog">Funding plan</button>}
          {!courtsideOverview && <button type="button" disabled={!hydrated} onClick={() => open("support")} aria-haspopup="dialog">Campaign information</button>}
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
      )}

      {showMobileGiving && (
        <aside className={styles.mobileDock} data-mobile-gift-dock aria-label={/\bseason\b/i.test(campaign.season) ? "Your season gift" : "Your campaign gift"}>
          <small>{campaign.organization}<br />{displayedGiftAmount(props.amount, props.custom) !== null ? `${money(displayedGiftAmount(props.amount, props.custom)!)} selected` : "Choose your gift"}</small>
          <button type="button" className={styles.primary} onClick={props.onReviewGift}
            disabled={!hydrated} aria-haspopup="dialog"
            aria-describedby="hero-giving-availability" aria-controls="campaign-detail-dialog">
            {displayedGiftAmount(props.amount, props.custom) === null ? donateLabel : giftReviewLabel(props.amount, props.custom, givingMode === "test", givingMode === "preview")} <Icon name="arrow-right" />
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
            setGalleryOpen(false);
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
            if (event.key === "Home" || event.key === "End") {
              event.preventDefault();
              setGalleryIndex(event.key === "Home" ? 0 : gallery.length - 1);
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
            <figure className={styles.galleryStage} data-r112-gallery onTouchStart={e => { const t=e.touches[0]; galleryTouch.current=e.touches.length===1 && t ? {x:t.clientX,y:t.clientY}:null; }} onTouchCancel={() => {galleryTouch.current=null;}} onTouchEnd={e => {const start=galleryTouch.current; galleryTouch.current=null; const t=e.changedTouches[0]; if(start && t && Math.abs(t.clientX-start.x)>55 && Math.abs(t.clientX-start.x)>1.5*Math.abs(t.clientY-start.y)) moveGallery(t.clientX<start.x?1:-1);}}>
              <ArchiveStage key={activeGalleryPhoto.src} image={activeGalleryPhoto} />
              <figcaption aria-live="polite" aria-atomic="true">
                Photo {galleryIndex + 1} of {gallery.length}
                {activeGalleryPhoto.credit ? ` · ${activeGalleryPhoto.credit}` : " · Program archive"}<span data-r112-caption>{activeGalleryPhoto.alt}</span>
              </figcaption>
            </figure>
            <div className={styles.galleryDialogActions}>
              <button type="button" onClick={() => moveGallery(-1)} disabled={gallery.length < 2}>
                Previous photo
              </button>
              <span>Swipe, choose a thumbnail or use arrow keys</span>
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

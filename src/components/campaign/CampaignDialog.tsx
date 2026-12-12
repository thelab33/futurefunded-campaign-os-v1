import { useEffect, type ReactNode, type RefObject } from "react";
import Image from "next/image";
import type { PublicCampaignInformation } from "@/domain/campaigns/public-information";
import type { RecordProps } from "@/components/campaign/campaign-types";
import { CampaignRecord } from "@/components/campaign/CampaignRecord";
import styles from "@/components/campaign/Campaign.module.css";
import drawer from "./CampaignDonationDrawer.module.css";
import finish from "./CampaignDialogFinish.module.css";
import giftStyles from "@/components/campaign/checkout/CampaignCheckout.module.css";
import givingFinish from "./CampaignGivingFinish.module.css";
import completion from "./CampaignPublicCompletion.module.css";

type Props = RecordProps & {
  publicInformation?: PublicCampaignInformation;
  content?: ReactNode;
  givingDrawer?: boolean;
  onDismiss?: () => void;
  title: string;
  dialogRef: RefObject<HTMLDialogElement | null>;
  returnFocus: RefObject<HTMLElement | null>;
};

export function CampaignDialog({
  campaign,
  publicInformation,
  content,
  givingDrawer = false,
  onDismiss,
  chapter,
  title,
  dialogRef,
  returnFocus: returnFocusRef,
  onBack,
  onChangeAmount,
  onPlanGive,
  sponsorshipInquiryConfigured,
  sponsorTier,
  onSponsorTierSelect,
  amount,
  custom,
  purposes,
  checkoutReady,
  ownerTest,
  checkoutMode, fundingSource, givingDetails,
  canonicalUrl,
}: Props) {
  useEffect(() => {
    const dialog = dialogRef.current;
    const viewport = window.visualViewport;
    if (!givingDrawer || campaign.slug !== "connect-atx-elite" || !dialog || !viewport) return;

    function fitViewport() {
      if (!dialog || !viewport || viewport.scale !== 1) return;
      dialog.style.setProperty("--r10-viewport-height", `${viewport.height}px`);
      dialog.style.setProperty("--r10-viewport-top", `${viewport.offsetTop}px`);
    }

    fitViewport();
    viewport.addEventListener("resize", fitViewport);
    viewport.addEventListener("scroll", fitViewport);

    return () => {
      viewport.removeEventListener("resize", fitViewport);
      viewport.removeEventListener("scroll", fitViewport);
      dialog.style.removeProperty("--r10-viewport-height");
      dialog.style.removeProperty("--r10-viewport-top");
    };
  }, [givingDrawer, campaign.slug, dialogRef]);

  function restoreFocus() {
    onDismiss?.();
    const target = returnFocusRef.current;
    returnFocusRef.current = null;
    if (target?.isConnected) target.focus({ preventScroll: true });
  }

  const eyebrow = {
    story: "Our story",
    plan: "Funding priorities",
    squads: "Program archive",
    partners: "Season partnerships",
    share: "Community sharing",
    support: "Supporter desk",
    give: "Contribution",
    gear: "Official gear",
  }[chapter];

  return (
    <dialog
      id="campaign-detail-dialog"
      data-premium-giving={givingDrawer && campaign.slug === "connect-atx-elite" ? "v1" : undefined}
      data-r10-signature-drawer={givingDrawer && campaign.slug === "connect-atx-elite" || undefined}
      data-chapter={chapter}
      data-giving-stage={givingDrawer ? content ? "choose" : "review" : undefined}
      ref={dialogRef}
      className={`${styles.campaignDialog} ${finish.dialog}${givingDrawer ? ` ${drawer.drawer} ${campaign.slug === "connect-atx-elite" ? givingFinish.drawer : ""}` : ""}${chapter === "give" ? ` ${giftStyles.dialog}` : ""}${chapter === "plan" ? ` ${completion.fundingDialog}` : ""}`}
      aria-labelledby={content ? "giving-title" : "chapter-title"}
      onClose={restoreFocus}
      onKeyDown={(event) => {
        if (event.key !== "Tab" || !dialogRef.current?.open) return;

        const dialog = dialogRef.current;
        const candidates = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'
          )
        );

        const tabbable = candidates.filter((element) => {
          const style = window.getComputedStyle(element);
          return !element.matches(":disabled") &&
            !element.closest("[inert]") &&
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            element.getClientRects().length > 0 &&
            element.tabIndex >= 0;
        });

        if (!tabbable.length) {
          event.preventDefault();
          dialog.querySelector<HTMLElement>("[data-dialog-title]")?.focus();
          return;
        }

        const first = tabbable[0];
        const last = tabbable[tabbable.length - 1];
        const active = document.activeElement;

        if (!event.shiftKey &&
            (active === dialog ||
             active?.matches("[data-dialog-title]") ||
             !dialog.contains(active) ||
             active === last)) {
          event.preventDefault();
          first.focus();
        } else if (event.shiftKey &&
            (active === dialog ||
             active?.matches("[data-dialog-title]") ||
             !dialog.contains(active) ||
             active === first)) {
          event.preventDefault();
          last.focus();
        }
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onBack();
      }}
    >
      <div className={`${styles.campaignDialogHeader} ${finish.header}`}>
        <span className={completion.identity} data-dialog-identity>
          {campaign.media?.logo && <Image unoptimized src={campaign.media.logo.src} alt="" width={28} height={28} style={{objectFit:"contain",flexShrink:0}}/>}
          <span className={completion.identityText}><span>{campaign.organization}</span><span data-dialog-season>{campaign.season}</span></span>
        </span>
        <button type="button" onClick={onBack} aria-label="Close campaign detail">
          <span className={styles.campaignDialogCloseLabel}>Close</span>
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <div data-r10-drawer-body={givingDrawer && campaign.slug === "connect-atx-elite" || undefined} className={`${styles.campaignDialogBody} ${finish.body}${chapter === "give" ? ` ${giftStyles.body}` : ""}`}>
        {eyebrow.toLowerCase() !== title.trim().toLowerCase() && <p className={`${styles.campaignDialogEyebrow} ${finish.eyebrow}`}>
          {eyebrow}
        </p>}
        {!content && <h2 id="chapter-title" data-dialog-title tabIndex={-1}>{title}</h2>}
        {content ?? <CampaignRecord
          chapter={chapter}
          campaign={campaign}
          amount={amount}
          custom={custom}
          purposes={purposes}
          checkoutReady={checkoutReady}
          checkoutMode={checkoutMode}
          ownerTest={ownerTest}
          fundingSource={fundingSource}
          givingDetails={givingDetails}
          canonicalUrl={canonicalUrl}
          onBack={onBack}
          onPlanGive={onPlanGive}
          onChangeAmount={onChangeAmount}
          publicInformation={publicInformation}
          sponsorshipInquiryConfigured={sponsorshipInquiryConfigured}
          sponsorTier={sponsorTier}
          onSponsorTierSelect={onSponsorTierSelect}
        />}
        {chapter === "give" && publicInformation && (publicInformation.supportEmail || publicInformation.privacyUrl || publicInformation.termsUrl) && <nav className={finish.supportLinks} aria-label="Published campaign support">
          {publicInformation.supportEmail && <a href={`mailto:${publicInformation.supportEmail}`}>Contact campaign support</a>}
          {publicInformation.privacyUrl && <a href={publicInformation.privacyUrl}>Privacy policy</a>}
          {publicInformation.termsUrl && <a href={publicInformation.termsUrl}>Campaign terms</a>}
        </nav>}
      </div>
      {givingDrawer && campaign.slug === "connect-atx-elite" && (
        <div data-r10-giving-footer />
      )}
    </dialog>
  );
}

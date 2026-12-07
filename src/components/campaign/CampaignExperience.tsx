"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CampaignView } from "@/domain/campaigns/public-view";
import type { Campaign } from "@/domain/campaigns/types";
import type { CampaignPresentationV1 } from "@/domain/campaigns/presentation-contract";
import type { CampaignChapter } from "@/components/campaign/campaign-types";
import { CampaignDialog } from "@/components/campaign/CampaignDialog";
import styles from "@/components/campaign/Campaign.module.css";
import { CampaignFlagship, FlagshipGiving } from "./CampaignFlagship";
import { displayedGiftAmount, giftReviewLabel, initialGiftAmount } from "./campaign-gift-label";
import { givingState } from "@/domain/campaigns/payment-presentation";
import { NewsletterPopup } from "@/components/campaign/newsletter/NewsletterPopup";
// Stable server/client snapshots: controls remain disabled in SSR markup and
// during hydration, then become enabled after React takes control.
const subscribeHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;
type Chapter = CampaignChapter;
export function CampaignExperience({
  campaign,
  presentation,
  returned,
  cancelled,
  newsletterConfigured,
  ownerTest = false,
  view = "overview",
  studio,
}: {
  campaign: Campaign;
  presentation: CampaignPresentationV1;
  returned: boolean;
  cancelled: boolean;
  newsletterConfigured: boolean;
  ownerTest?: boolean;
  view?: CampaignView;
  studio?: string;
}) {
  const {
    checkoutReady,
    checkoutMode,
    purposes,
    details: givingDetails,
  } = presentation.giving;
  const canonicalUrl = presentation.publicUrl;
  // Only the support chapter may use independently published contact metadata.
  // The gift/checkout chapter always receives the original payment-authorized details.
  const publicInfo = presentation.publicInformation;
  const publicSupportDetails = publicInfo?.supportEmail && publicInfo.privacyUrl && publicInfo.termsUrl
    ? { recipientName: campaign.organization, supportEmail: publicInfo.supportEmail,
        privacyUrl: publicInfo.privacyUrl, termsUrl: publicInfo.termsUrl }
    : null;
  const [amount, setAmount] = useState(
    initialGiftAmount(presentation.giving.impact),
  );
  const [custom, setCustom] = useState("");
  const [error, setError] = useState("");
  const [giftStage, setGiftStage] = useState<"choose" | "review">("choose");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [chapter, setChapter] = useState<Chapter>("story");
  const [sponsorTier, setSponsorTier] = useState("custom");
  const [newsletterRequest, requestNewsletter] = useState(0);
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    getClientHydration,
    getServerHydration,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const customInput = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!dialogOpen) return;
    const body = document.body;
    const overflow = body.style.overflow;
    const padding = body.style.paddingRight;
    const gutter = window.innerWidth - document.documentElement.clientWidth;
    const previousPadding = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
    body.style.overflow = "hidden";
    if (gutter > 0) body.style.paddingRight = `${previousPadding + gutter}px`;
    return () => {
      body.style.overflow = overflow;
      body.style.paddingRight = padding;
    };
  }, [dialogOpen]);
  function focusGiftStage(customField = false) {
    window.requestAnimationFrame(() => {
      const element = dialog.current;
      if (!element?.open) return;
      element.scrollTop = 0;
      const target = customField ? customInput.current : element.querySelector<HTMLElement>("[data-dialog-title]");
      target?.focus({ preventScroll: true });
      if (customField) target?.scrollIntoView({ block: "nearest" });
    });
  }
  function open(id: Chapter, stage: "choose" | "review" = "choose") {
    if (id === "give") setGiftStage(stage);
    returnFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setChapter(id);
    window.requestAnimationFrame(() => {
      const campaignDialog = dialog.current;
      if (!campaignDialog || campaignDialog.open) return;
      campaignDialog.showModal();
      setDialogOpen(true);
      campaignDialog.scrollTop = 0;
      campaignDialog
        .querySelector<HTMLElement>("[data-dialog-title]")
        ?.focus({ preventScroll: true });
    });
  }
  function close() {
    dialog.current?.close();
  }
  function selectPreset(value: number) {
    setAmount(value);
    setCustom("");
    setError("");
  }
  function changeCustom(value: string) {
    setCustom(value);
    setError("");
  }
  const reviewAmount = displayedGiftAmount(amount, custom);
  const testGiving = givingState(checkoutMode, checkoutReady) === "test";
  function continueGift() {
    if (reviewAmount === null) {
      setError("Enter a gift from $1 to $10,000, with up to two decimal places.");
      customInput.current?.focus();
      return;
    }
    setError("");
    setGiftStage("review");
    focusGiftStage();
  }
  function changeGiftAmount(value?: string) {
    if (value !== undefined) { setCustom(value); setError(""); }
    setGiftStage("choose");
    focusGiftStage(true);
  }
  const titles: Record<Chapter, string> = {
    story: campaign.story?.heading ?? "Our story",
    plan: "Funding priorities",
    squads: "The program. The opportunity.",
    partners: /\bseason\b/i.test(campaign.season) ? "Partner with the season" : "Partner with the mission",
    share: "Share the campaign",
    support: "Campaign support",
    give: giftReviewLabel(amount, custom, testGiving, givingState(checkoutMode, checkoutReady) === "preview"),
    gear: "Official gear",
  };
  return (
    <CampaignFlagship
      view={view}
      studio={studio}
      campaign={campaign}
      presentation={presentation}
      hydrated={hydrated}
      newsletterConfigured={newsletterConfigured}
      checkoutReady={checkoutReady}
      checkoutMode={checkoutMode}
      amount={amount}
      custom={custom}
      error={error}
      customInput={customInput}
      onPreset={selectPreset}
      onCustom={changeCustom}
      onGive={() => open("give")}
      onReviewGift={() => {
        setError("");
        open("give", reviewAmount === null ? "choose" : "review");
      }}
      onChapter={open}
      onSponsorTierSelect={(tier) => { setSponsorTier(tier); open("partners"); }}
      onNewsletter={() => requestNewsletter((n) => n + 1)}
      notice={
        returned || cancelled ? (
          <p role="status" className={styles.returnNotice}>
            {returned
              ? "You returned from checkout. Payment confirmation is pending; this page does not prove payment."
              : "You left checkout. No payment status is confirmed here."}
          </p>
        ) : undefined
      }
    >
      <CampaignDialog
        publicInformation={presentation.publicInformation}
        sponsorshipInquiryConfigured={presentation.sponsorship.inquiryConfigured}
        campaign={campaign}
        chapter={chapter}
        title={chapter === "give" && giftStage === "choose" ? "Choose your contribution." : titles[chapter]}
        givingDrawer={chapter === "give"}
        onDismiss={() => setDialogOpen(false)}
        content={chapter === "give" && giftStage === "choose" ? (
          <FlagshipGiving campaign={campaign} presentation={presentation}
            hydrated={hydrated} amount={amount} custom={custom} error={error}
            customInput={customInput} onPreset={selectPreset} onCustom={changeCustom}
            onGive={continueGift} checkoutReady={checkoutReady} checkoutMode={checkoutMode} />
        ) : undefined}
        dialogRef={dialog}
        returnFocus={returnFocus}
        onBack={close}
        onChangeAmount={changeGiftAmount}
        sponsorTier={sponsorTier}
        onSponsorTierSelect={setSponsorTier}
        amount={chapter === "give" ? (reviewAmount ?? amount) : amount}
        custom={custom}
        purposes={purposes.map((p) => ({
          id: p.id,
          amountCents: p.amountCents,
        }))}
        checkoutReady={checkoutReady}
        checkoutMode={checkoutMode}
        ownerTest={ownerTest}
        canonicalUrl={canonicalUrl}
        givingDetails={chapter === "support" ? (publicSupportDetails ?? givingDetails) : givingDetails}
        fundingSource={presentation.funding.source}
      />
      <NewsletterPopup
        campaign={campaign}
        configured={newsletterConfigured}
        openRequest={newsletterRequest}
      />
    </CampaignFlagship>
  );
}

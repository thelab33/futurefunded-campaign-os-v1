
"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import type {
  CampaignView,
} from "@/domain/campaigns/public-view";

import type {
  Campaign,
} from "@/domain/campaigns/types";

import type {
  CampaignPresentationV1,
} from "@/domain/campaigns/presentation-contract";

import type {
  CampaignChapter,
} from "@/components/campaign/campaign-types";

import {
  CampaignDialog,
} from "@/components/campaign/CampaignDialog";

import {
  CampaignFlagship,
  FlagshipGiving,
} from "./CampaignFlagship";

import {
  displayedGiftAmount,
  giftReviewLabel,
  initialGiftAmount,
} from "./campaign-gift-label";

import {
  resolvePaymentPresentation,
  validCurrencyAmount,
  type CheckoutMode,
} from "@/domain/campaigns/payment-presentation";

import {
  NewsletterPopup,
} from "@/components/campaign/newsletter/NewsletterPopup";

import styles from "@/components/campaign/Campaign.module.css";

/**
 * FUTUREFUNDED
 * Canonical Campaign Experience
 *
 * Customer interaction controller for:
 *
 * - Contribution selection
 * - Donation drawer
 * - Contribution review
 * - Secure checkout presentation
 * - Sponsorship inquiries
 * - Program storytelling
 * - Campaign sharing
 * - Newsletter registration
 * - Public support information
 *
 * Payment availability is determined by the
 * authoritative server presentation.
 *
 * Never manufacture checkout readiness or
 * override financial authorization in the browser.
 */

/* ========================================================
   HYDRATION CONTRACT
   ======================================================== */

const subscribeHydration = () => () => {};

const getClientHydration = () => true;

const getServerHydration = () => false;

/* ========================================================
   INTERACTION CONTRACTS
   ======================================================== */

type Chapter = CampaignChapter;

type GiftStage =
  | "choose"
  | "review";

type CampaignExperienceProps = {
  campaign: Campaign;

  presentation: CampaignPresentationV1;

  returned: boolean;

  cancelled: boolean;

  newsletterConfigured: boolean;

  /**
   * Retained for compatibility with the current
   * server page contract. Does not authorize checkout.
   */
  ownerTest?: boolean;

  configuredPaymentMode?: CheckoutMode;

  view?: CampaignView;

  studio?: string;
};

const MIN_GIFT = 1;

const MAX_GIFT = 10_000;

const GIFT_ERROR =
  "Enter a gift from $1 to $10,000, with up to two decimal places.";

/* ========================================================
   CONTRIBUTION VALIDATION
   ======================================================== */

function validGiftAmount(
  amount: unknown
): amount is number {
  return (
    validCurrencyAmount(amount) &&
    amount >= MIN_GIFT &&
    amount <= MAX_GIFT
  );
}

/* ========================================================
   CAMPAIGN EXPERIENCE
   ======================================================== */

export function CampaignExperience({
  campaign,

  presentation,

  returned,

  cancelled,

  newsletterConfigured,

  configuredPaymentMode,

  view = "overview",

  studio,
}: CampaignExperienceProps) {
  /* ------------------------------------------------------
     1. Authoritative payment presentation
     ------------------------------------------------------ */

  const {
    checkoutReady,

    checkoutMode,

    purposes,

    details: givingDetails,
  } = presentation.giving;

  const canonicalUrl =
    presentation.publicUrl;

  const studioRequested =
    studio !== undefined;

  const payment =
    resolvePaymentPresentation(
      checkoutMode,

      checkoutReady &&
        campaign.capabilities.donations &&
        !studioRequested,

      configuredPaymentMode
    );

  /**
   * Preserve existing child-component contracts
   * while keeping effective checkout authorization
   * centralized in the payment presentation.
   */

  const effectiveCheckoutReady =
    payment.canCheckout;

  const effectiveCheckoutMode: CheckoutMode =
    payment.canCheckout && payment.mode
      ? payment.mode
      : "preview";

  /* ------------------------------------------------------
     2. Approved public support information
     ------------------------------------------------------ */

  const publicInfo =
    presentation.publicInformation;

  const publicSupportDetails =
    publicInfo?.supportEmail &&
    publicInfo.privacyUrl &&
    publicInfo.termsUrl

      ? {
          recipientName:
            campaign.organization,

          supportEmail:
            publicInfo.supportEmail,

          privacyUrl:
            publicInfo.privacyUrl,

          termsUrl:
            publicInfo.termsUrl,
        }

      : null;

  /**
   * Public contact information must not replace
   * the original payment-authorized recipient
   * information in the donation drawer.
   */

  /* ------------------------------------------------------
     3. Customer interaction state
     ------------------------------------------------------ */

  const [amount, setAmount] =
    useState(() => {
      const initial =
        initialGiftAmount(
          presentation.giving.impact
        );

      return validGiftAmount(initial)
        ? initial
        : 75;
    });

  const [custom, setCustom] =
    useState("");

  const [error, setError] =
    useState("");

  const [giftStage, setGiftStage] =
    useState<GiftStage>("choose");

  const [dialogOpen, setDialogOpen] =
    useState(false);

  const [chapter, setChapter] =
    useState<Chapter>("story");

  const [sponsorTier, setSponsorTier] =
    useState("custom");

  const [
    newsletterRequest,
    requestNewsletter,
  ] = useState(0);

  const hydrated =
    useSyncExternalStore(
      subscribeHydration,
      getClientHydration,
      getServerHydration
    );

  /* ------------------------------------------------------
     4. Dialog and accessibility references
     ------------------------------------------------------ */

  const dialog =
    useRef<HTMLDialogElement>(null);

  const customInput =
    useRef<HTMLInputElement>(null);

  const returnFocus =
    useRef<HTMLElement | null>(null);

  const focusFrame =
    useRef<number | null>(null);

  const openingFrame =
    useRef<number | null>(null);

  /* ------------------------------------------------------
     5. Preserve page scrolling while drawer is open
     ------------------------------------------------------ */

  useEffect(() => {
    if (!dialogOpen) {
      return;
    }

    const body =
      document.body;

    const previousOverflow =
      body.style.overflow;

    const previousInlinePadding =
      body.style.paddingRight;

    const gutter = Math.max(
      0,

      window.innerWidth -
        document.documentElement.clientWidth
    );

    const previousPadding =
      Number.parseFloat(
        window.getComputedStyle(body)
          .paddingRight
      ) || 0;

    body.style.overflow =
      "hidden";

    if (gutter > 0) {
      body.style.paddingRight =
        `${previousPadding + gutter}px`;
    }

    return () => {
      body.style.overflow =
        previousOverflow;

      body.style.paddingRight =
        previousInlinePadding;
    };
  }, [dialogOpen]);

  /* ------------------------------------------------------
     6. Cancel scheduled interaction work on unmount
     ------------------------------------------------------ */

  useEffect(() => {
    return () => {
      if (focusFrame.current !== null) {
        window.cancelAnimationFrame(
          focusFrame.current
        );
      }

      if (openingFrame.current !== null) {
        window.cancelAnimationFrame(
          openingFrame.current
        );
      }
    };
  }, []);

  /* ------------------------------------------------------
     7. Contribution amount calculation
     ------------------------------------------------------ */

  const candidateAmount =
    displayedGiftAmount(
      amount,
      custom
    );

  const reviewAmount =
    validGiftAmount(candidateAmount)
      ? candidateAmount
      : null;

  /* ------------------------------------------------------
     8. Accessible gift-stage focus management
     ------------------------------------------------------ */

  function focusGiftStage(
    customField = false
  ): void {
    if (focusFrame.current !== null) {
      window.cancelAnimationFrame(
        focusFrame.current
      );
    }

    focusFrame.current =
      window.requestAnimationFrame(() => {
        focusFrame.current = null;

        const element =
          dialog.current;

        if (!element?.open) {
          return;
        }

        element.scrollTop = 0;
        const body = element.querySelector<HTMLElement>("[data-r10-drawer-body]");
        if (body) body.scrollTop = 0;

        const title =
          element.querySelector<HTMLElement>(
            "[data-dialog-title]"
          );

        const target =
          customField
            ? customInput.current ?? title
            : title;

        target?.focus({
          preventScroll: true,
        });

        if (customField) {
          target?.scrollIntoView({
            block: "nearest",
          });
        }
      });
  }

  /* ------------------------------------------------------
     9. Open campaign chapters
     ------------------------------------------------------ */

  function open(
    id: Chapter,

    stage: GiftStage = "choose"
  ): void {
    if (!hydrated) {
      return;
    }

    if (id === "give") {
      setError("");

      setGiftStage(
        stage === "review" &&
        reviewAmount === null

          ? "choose"

          : stage
      );
    }

    const existingDialog =
      dialog.current;

    /**
     * Preserve the original external focus target
     * when switching chapters inside an open dialog.
     */

    if (
      !existingDialog?.open &&
      openingFrame.current === null
    ) {
      returnFocus.current =
        document.activeElement instanceof HTMLElement

          ? document.activeElement

          : null;
    }

    setChapter(id);

    if (openingFrame.current !== null) {
      window.cancelAnimationFrame(
        openingFrame.current
      );
    }

    openingFrame.current =
      window.requestAnimationFrame(() => {
        openingFrame.current = null;

        const element =
          dialog.current;

        if (!element?.isConnected) {
          return;
        }

        if (!element.open) {
          try {
            element.showModal();

          } catch {
            setDialogOpen(false);

            return;
          }
        }

        setDialogOpen(true);

        element.scrollTop = 0;
        const body = element.querySelector<HTMLElement>("[data-r10-drawer-body]");
        if (body) body.scrollTop = 0;

        element
          .querySelector<HTMLElement>(
            "[data-dialog-title]"
          )
          ?.focus({
            preventScroll: true,
          });
      });
  }

  /* ------------------------------------------------------
     10. Close campaign chapters
     ------------------------------------------------------ */

  function close(): void {
    if (openingFrame.current !== null) {
      window.cancelAnimationFrame(
        openingFrame.current
      );

      openingFrame.current = null;
    }

    if (focusFrame.current !== null) {
      window.cancelAnimationFrame(
        focusFrame.current
      );

      focusFrame.current = null;
    }

    if (dialog.current?.open) {
      dialog.current.close();

    } else {
      setDialogOpen(false);
    }
  }

  function dismiss(): void {
    setDialogOpen(false);

    setError("");
  }

  /* ------------------------------------------------------
     11. Contribution preset selection
     ------------------------------------------------------ */

  function selectPreset(
    value: number
  ): void {
    if (!validGiftAmount(value)) {
      setError(GIFT_ERROR);

      return;
    }

    setAmount(value);

    setCustom("");

    setError("");
  }

  /* ------------------------------------------------------
     12. Custom contribution input
     ------------------------------------------------------ */

  function changeCustom(
    value: string
  ): void {
    setCustom(value);

    setError("");
  }

  /* ------------------------------------------------------
     13. Continue to contribution review
     ------------------------------------------------------ */

  function continueGift(): void {
    if (!hydrated) {
      return;
    }

    if (reviewAmount === null) {
      setError(GIFT_ERROR);

      focusGiftStage(true);

      return;
    }

    setError("");

    setGiftStage("review");

    focusGiftStage();
  }

  /* ------------------------------------------------------
     14. Change contribution amount
     ------------------------------------------------------ */

  function changeGiftAmount(
    value?: string
  ): void {
    if (value !== undefined) {
      setCustom(value);
    }

    setError("");

    setGiftStage("choose");

    focusGiftStage(true);
  }

  /* ------------------------------------------------------
     15. Open direct contribution review
     ------------------------------------------------------ */

  function openGiftReview(): void {
    setError("");

    open(
      "give",

      reviewAmount === null

        ? "choose"

        : "review"
    );
  }

  /* ------------------------------------------------------
     16. Independent sponsorship interactions
     ------------------------------------------------------ */

  function openSponsorTier(
    tier: string
  ): void {
    setSponsorTier(tier);

    open("partners");
  }

  /* ------------------------------------------------------
     17. Independent newsletter interactions
     ------------------------------------------------------ */

  function openNewsletter(): void {
    if (
      !hydrated ||
      !newsletterConfigured ||
      studioRequested
    ) {
      return;
    }

    requestNewsletter(
      previous => previous + 1
    );
  }

  /* ------------------------------------------------------
     18. Campaign chapter titles
     ------------------------------------------------------ */

  const titles: Record<
    Chapter,
    string
  > = {
    story:
      campaign.story?.heading ??
      "Our story",

    plan:
      "Funding priorities",

    squads:
      "The program. The opportunity.",

    partners:
      /\bseason\b/i.test(campaign.season)

        ? "Partner with the season"

        : "Partner with the mission",

    share:
      "Share the campaign",

    support:
      "Campaign support",

    give:
      giftReviewLabel(
        amount,

        custom,

        payment.isTest,

        !payment.canCheckout
      ),

    gear:
      "Official gear",
  };

  const dialogTitle =
    chapter === "give" &&
    giftStage === "choose"

      ? "Choose your contribution."

      : titles[chapter];

  /* ------------------------------------------------------
     19. Checkout return presentation
     ------------------------------------------------------ */

  const checkoutNotice =
    returned || cancelled

      ? (
          <p
            role="status"
            className={styles.returnNotice}
          >
            {returned

              ? "You returned from checkout. Your payment status must be verified through the contribution confirmation."

              : "You left checkout. No payment status is confirmed here. Check your existing contribution before starting another gift."}
          </p>
        )

      : undefined;

  /* ------------------------------------------------------
     20. Render approved flagship experience
     ------------------------------------------------------ */

  return (
    <CampaignFlagship
      view={view}
      studio={studio}
      campaign={campaign}
      presentation={presentation}
      hydrated={hydrated}

      newsletterConfigured={
        newsletterConfigured &&
        !studioRequested
      }

      checkoutReady={
        effectiveCheckoutReady
      }

      checkoutMode={
        effectiveCheckoutMode
      }

      amount={amount}

      custom={custom}

      error={error}

      customInput={
        customInput
      }

      onPreset={
        selectPreset
      }

      onCustom={
        changeCustom
      }

      onGive={() =>
        open("give")
      }

      onReviewGift={
        openGiftReview
      }

      onChapter={open}

      onSponsorTierSelect={
        openSponsorTier
      }

      onNewsletter={
        openNewsletter
      }

      notice={
        checkoutNotice
      }
    >
      {/* -----------------------------------------------
          Campaign chapter and donation drawer
          ----------------------------------------------- */}

      <CampaignDialog
        publicInformation={
          presentation.publicInformation
        }

        sponsorshipInquiryConfigured={
          presentation.sponsorship
            .inquiryConfigured &&
          !studioRequested
        }

        campaign={campaign}

        chapter={chapter}

        title={
          dialogTitle
        }

        givingDrawer={
          chapter === "give"
        }

        onDismiss={
          dismiss
        }

        content={
          chapter === "give" &&
          giftStage === "choose"

            ? (
                <FlagshipGiving
                  campaign={campaign}

                  presentation={
                    presentation
                  }

                  hydrated={
                    hydrated
                  }

                  amount={amount}

                  custom={custom}

                  error={error}

                  customInput={
                    customInput
                  }

                  onPreset={
                    selectPreset
                  }

                  onCustom={
                    changeCustom
                  }

                  onGive={
                    continueGift
                  }

                  checkoutReady={
                    effectiveCheckoutReady
                  }

                  checkoutMode={
                    effectiveCheckoutMode
                  }
                />
              )

            : undefined
        }

        dialogRef={dialog}

        returnFocus={
          returnFocus
        }

        onBack={close}
        onPlanGive={() => open("give")}

        onChangeAmount={
          changeGiftAmount
        }

        sponsorTier={
          sponsorTier
        }

        onSponsorTierSelect={
          setSponsorTier
        }

        amount={
          chapter === "give"

            ? reviewAmount ?? amount

            : amount
        }

        custom={custom}

        purposes={
          purposes.map(purpose => ({
            id:
              purpose.id,

            amountCents:
              purpose.amountCents,
          }))
        }

        checkoutReady={
          effectiveCheckoutReady
        }

        checkoutMode={
          effectiveCheckoutMode
        }

        ownerTest={false}

        canonicalUrl={
          canonicalUrl
        }

        givingDetails={
          chapter === "support"

            ? publicSupportDetails ??
              givingDetails

            : givingDetails
        }

        fundingSource={
          presentation.funding.source
        }
      />

      {/* -----------------------------------------------
          Independent community newsletter
          ----------------------------------------------- */}

      <NewsletterPopup
        campaign={campaign}

        configured={
          newsletterConfigured &&
          !studioRequested
        }

        openRequest={
          newsletterRequest
        }
      />
    </CampaignFlagship>
  );
}

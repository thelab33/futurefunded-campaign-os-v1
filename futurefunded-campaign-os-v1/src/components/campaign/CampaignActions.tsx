"use client";

import {
  createContext,
  type FormEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Campaign, CampaignSponsorTier } from "../../lib/campaign";
import { formatMoney } from "../../lib/campaign";

const defaultGiftAmountCents = 5_000;
const checkoutEndpoint = "/api/checkout/session";
const noticeTimeoutMs = 4_500;

type GiftState = {
  open: boolean;
  amountCents: number;
};

type SponsorState = {
  open: boolean;
  tier?: CampaignSponsorTier;
};

type CampaignUIContextValue = {
  campaign: Campaign;
  gift: GiftState;
  sponsor: SponsorState;
  notice: string;
  openGift: (amountCents?: number) => void;
  closeGift: () => void;
  setGiftAmount: (amountCents: number) => void;
  openSponsor: (tier?: CampaignSponsorTier) => void;
  closeSponsor: () => void;
  shareCampaign: () => Promise<void>;
};

type GiveButtonProps = {
  label?: string;
  amountCents?: number;
  className?: string;
  ariaLabel?: string;
};

type SponsorButtonProps = {
  tier?: CampaignSponsorTier;
  label?: string;
  className?: string;
  ariaLabel?: string;
};

type ShareCampaignButtonProps = {
  label?: string;
  className?: string;
  ariaLabel?: string;
};

type CheckoutResponse = {
  ok?: boolean;
  checkoutUrl?: string;
  error?: string;
};

const CampaignUIContext = createContext<CampaignUIContextValue | null>(null);

function useCampaignUI(): CampaignUIContextValue {
  const context = useContext(CampaignUIContext);

  if (!context) {
    throw new Error("Campaign action used outside CampaignUIProvider");
  }

  return context;
}

function normalizeCheckoutError(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Unable to start secure checkout.";
}

function defaultSponsorTier(campaign: Campaign) {
  return campaign.sponsorTiers.find((tier) => tier.featured) ?? campaign.sponsorTiers[1] ?? campaign.sponsorTiers[0];
}

function uniqueGiftAmounts(campaign: Campaign) {
  const amounts = [...new Set(campaign.impact.map((item) => item.amountCents))]
    .filter((amount) => Number.isFinite(amount) && amount > 0)
    .sort((a, b) => a - b);

  return amounts.length ? amounts : [2_500, 5_000, 10_000, 25_000, 50_000];
}

function impactTitleForAmount(campaign: Campaign, amountCents: number) {
  return campaign.impact.find((item) => item.amountCents === amountCents)?.title ?? "Season support";
}

function canUseNativeShare() {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

function canUseClipboard() {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.clipboard !== "undefined" &&
    typeof navigator.clipboard.writeText === "function"
  );
}

function compactProgress(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(value)));
}

export function CampaignUIProvider({
  campaign,
  children,
}: {
  campaign: Campaign;
  children: ReactNode;
}) {
  const [gift, setGift] = useState<GiftState>({
    open: false,
    amountCents: defaultGiftAmountCents,
  });

  const [sponsor, setSponsor] = useState<SponsorState>({
    open: false,
  });

  const [notice, setNotice] = useState("");
  const anyOverlayOpen = gift.open || sponsor.open;

  const openGift = useCallback((amountCents = defaultGiftAmountCents) => {
    setGift({ open: true, amountCents });
    setSponsor({ open: false });
    setNotice("");
  }, []);

  const closeGift = useCallback(() => {
    setGift((current) => ({ ...current, open: false }));
  }, []);

  const setGiftAmount = useCallback((amountCents: number) => {
    setGift((current) => ({ ...current, amountCents }));
  }, []);

  const openSponsor = useCallback((tier?: CampaignSponsorTier) => {
    setSponsor({ open: true, tier });
    setGift((current) => ({ ...current, open: false }));
    setNotice("");
  }, []);

  const closeSponsor = useCallback(() => {
    setSponsor({ open: false });
  }, []);

  const shareCampaign = useCallback(async () => {
    const shareData = {
      title: `${campaign.teamName} — FutureFunded`,
      text: `Support ${campaign.teamName} this season.`,
      url: campaign.publicUrl,
    };

    try {
      if (canUseNativeShare()) {
        await navigator.share(shareData);
        setNotice("Campaign shared. Thank you for moving it forward.");
        return;
      }

      if (canUseClipboard()) {
        await navigator.clipboard.writeText(campaign.publicUrl);
        setNotice("Campaign link copied.");
        return;
      }

      setNotice("Copy the campaign link from the share station to send it manually.");
    } catch {
      setNotice("Share was canceled. The campaign link is still available in the share station.");
    }
  }, [campaign.publicUrl, campaign.teamName]);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timeout = window.setTimeout(() => setNotice(""), noticeTimeoutMs);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!anyOverlayOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeGift();
        closeSponsor();
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [anyOverlayOpen, closeGift, closeSponsor]);

  const value = useMemo<CampaignUIContextValue>(() => {
    return {
      campaign,
      gift,
      sponsor,
      notice,
      openGift,
      closeGift,
      setGiftAmount,
      openSponsor,
      closeSponsor,
      shareCampaign,
    };
  }, [campaign, gift, sponsor, notice, openGift, closeGift, setGiftAmount, openSponsor, closeSponsor, shareCampaign]);

  return (
    <CampaignUIContext.Provider value={value}>
      {children}
      <GivingDrawer />
      <SponsorModal />
      <LiveNotice message={notice} />
    </CampaignUIContext.Provider>
  );
}

export function GiveButton({
  label = "Give securely",
  amountCents,
  className = "ffBtn ffBtn--primary",
  ariaLabel,
}: GiveButtonProps) {
  const { openGift } = useCampaignUI();

  return (
    <button
      className={className}
      type="button"
      onClick={() => openGift(amountCents)}
      aria-label={ariaLabel ?? label}
      data-ff-open-checkout
      data-ff-donate-trigger
    >
      {label}
    </button>
  );
}

export function SponsorButton({
  tier,
  label = "Select tier",
  className = "ffBtn ffBtn--dark",
  ariaLabel,
}: SponsorButtonProps) {
  const { openSponsor } = useCampaignUI();

  return (
    <button
      className={className}
      type="button"
      onClick={() => openSponsor(tier)}
      aria-label={ariaLabel ?? (tier ? `${label}: ${tier.name}` : label)}
      data-ff-open-sponsor
    >
      {label}
    </button>
  );
}

export function ShareCampaignButton({
  label = "Share campaign",
  className = "ffBtn ffBtn--secondary",
  ariaLabel,
}: ShareCampaignButtonProps) {
  const { shareCampaign } = useCampaignUI();

  return (
    <button
      className={className}
      type="button"
      onClick={() => void shareCampaign()}
      aria-label={ariaLabel ?? label}
      data-ff-share
    >
      {label}
    </button>
  );
}

function GivingDrawer() {
  const { campaign, gift, closeGift, setGiftAmount } = useCampaignUI();
  const amounts = uniqueGiftAmounts(campaign);

  const [email, setEmail] = useState("");
  const [donorName, setDonorName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [focus, setFocus] = useState("season");
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  if (!gift.open) {
    return null;
  }

  async function submitCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutError("");
    setCheckoutLoading(true);

    try {
      const response = await fetch(checkoutEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          campaignSlug: campaign.slug,
          amountCents: gift.amountCents,
          donorEmail: email,
          supportFocus: focus,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as CheckoutResponse;

      if (!response.ok || !data.ok || !data.checkoutUrl) {
        throw new Error(data.error || "Unable to start secure checkout.");
      }

      window.location.assign(data.checkoutUrl);
    } catch (error) {
      setCheckoutError(normalizeCheckoutError(error));
    } finally {
      setCheckoutLoading(false);
    }
  }

  return (
    <div className="ffDrawer" data-state="open" data-ff-giving-drawer>
      <button className="ffDrawer__shade" type="button" onClick={closeGift} aria-label="Close giving panel" />

      <aside className="ffDrawer__panel" role="dialog" aria-modal="true" aria-labelledby="giving-drawer-title">
        <div className="ffDrawer__head">
          <span>Secure giving preview</span>
          <button className="ffDrawer__close" type="button" onClick={closeGift} aria-label="Close giving panel">
            ×
          </button>
        </div>

        <form id="donationForm" className="ffGivingForm" onSubmit={submitCheckout} data-ff-checkout-form>
          <header className="ffGivingForm__intro">
            <p className="ffKicker">FutureFunded giving system</p>
            <h2 id="giving-drawer-title">Choose an amount to support the season.</h2>
            <p>
              Your gift opens secure Stripe Checkout. FutureFunded does not store card details, and
              supporter recognition can stay anonymous.
            </p>
          </header>

          <div className="ffAmountGrid" aria-label="Donation amounts">
            {amounts.map((amount) => (
              <button
                key={amount}
                type="button"
                className={amount === gift.amountCents ? "is-active" : ""}
                onClick={() => setGiftAmount(amount)}
                aria-pressed={amount === gift.amountCents}
                data-ff-donate-trigger
              >
                <strong>{formatMoney(amount)}</strong>
                <span>{impactTitleForAmount(campaign, amount)}</span>
              </button>
            ))}
          </div>

          <label className="ffField">
            <span>Email for receipt</span>
            <input
              type="email"
              placeholder="name@example.com"
              value={email}
              autoComplete="email"
              required
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <label className="ffField">
            <span>Donor name</span>
            <input
              placeholder="Family, business, or supporter name"
              value={donorName}
              autoComplete="name"
              onChange={(event) => setDonorName(event.target.value)}
            />
          </label>

          <label className="ffCheck">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(event) => setAnonymous(event.target.checked)}
            />
            <span>
              Keep my public recognition anonymous
              <small>Receipts still use the checkout email.</small>
            </span>
          </label>

          <label className="ffField">
            <span>Support focus</span>
            <select value={focus} onChange={(event) => setFocus(event.target.value)}>
              <option value="season">Full season fund</option>
              <option value="travel">Travel and meals</option>
              <option value="gym">Gym time and practice</option>
              <option value="gear">Gear and essentials</option>
            </select>
          </label>

          <div className="ffGivingSummary">
            <span>Selected amount</span>
            <strong>{formatMoney(gift.amountCents)}</strong>
            <small>Secure Stripe Checkout opens next.</small>
          </div>

          {checkoutError ? (
            <p className="ffPaymentError" role="alert">
              {checkoutError}
            </p>
          ) : null}

          <button
            className="ffBtn ffBtn--primary ffBtn--wide"
            type="submit"
            disabled={checkoutLoading}
            aria-busy={checkoutLoading}
            data-ff-payment-trigger
          >
            {checkoutLoading ? "Opening secure checkout..." : "Continue to secure checkout"}
          </button>
        </form>
      </aside>
    </div>
  );
}

function SponsorModal() {
  const { sponsor, closeSponsor, campaign } = useCampaignUI();
  const tier = sponsor.tier ?? defaultSponsorTier(campaign);

  if (!sponsor.open || !tier) {
    return null;
  }

  return (
    <div className="ffModal" data-state="open" data-ff-sponsor-modal>
      <button className="ffModal__shade" type="button" onClick={closeSponsor} aria-label="Close sponsor request" />

      <section className="ffModal__card" role="dialog" aria-modal="true" aria-labelledby="sponsor-title">
        <div className="ffModal__head">
          <span>Sponsor request preview</span>
          <button className="ffModal__close" type="button" onClick={closeSponsor} aria-label="Close sponsor request">
            ×
          </button>
        </div>

        <p className="ffKicker">{tier.eyebrow}</p>
        <h2 id="sponsor-title">{tier.name}</h2>
        <p>{tier.description}</p>

        <div className="ffSponsorPreview">
          <strong>{formatMoney(tier.amountCents)}</strong>
          <span>Reviewed sponsor recognition</span>
        </div>

        <ul className="ffSponsorBenefits" aria-label={`${tier.name} benefits`}>
          {tier.benefits.map((benefit) => (
            <li key={benefit}>{benefit}</li>
          ))}
        </ul>

        <form className="ffSponsorForm" data-ff-sponsor-form>
          <label className="ffField">
            <span>Business or family name</span>
            <input placeholder="Example: River City Dental" autoComplete="organization" />
          </label>

          <label className="ffField">
            <span>Contact email</span>
            <input type="email" placeholder="sponsor@example.com" autoComplete="email" />
          </label>

          <label className="ffField">
            <span>Recognition note</span>
            <textarea placeholder="Tell the organizer how you want to be recognized." />
          </label>

          <button className="ffBtn ffBtn--primary ffBtn--wide" type="button">
            Save sponsor request flow
          </button>
        </form>
      </section>
    </div>
  );
}

function LiveNotice({ message }: { message: string }) {
  if (!message) return null;

  return (
    <div className="ffToast" role="status" aria-live="polite">
      {message}
    </div>
  );
}

export function MobileDonateDock() {
  const { campaign } = useCampaignUI();

  return (
    <div className="ffMobileDock" data-ff-mobile-donate-dock>
      <div>
        <strong>{formatMoney(campaign.raisedCents, true)}</strong>
        <span>{compactProgress(campaign.progress)}% funded</span>
      </div>
      <GiveButton label="Give now" amountCents={defaultGiftAmountCents} className="ffBtn ffBtn--primary" />
    </div>
  );
}

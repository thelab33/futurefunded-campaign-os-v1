"use client";

import {
  createContext,
  type FormEvent,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from "react";
import type { Campaign, CampaignSponsorTier } from "../../lib/campaign";
import { formatMoney } from "../../lib/campaign";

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

const CampaignUIContext = createContext<CampaignUIContextValue | null>(null);

function useCampaignUI(): CampaignUIContextValue {
  const ctx = useContext(CampaignUIContext);

  if (!ctx) {
    throw new Error("Campaign action used outside CampaignUIProvider");
  }

  return ctx;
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
    amountCents: 5_000,
  });

  const [sponsor, setSponsor] = useState<SponsorState>({
    open: false,
  });

  const [notice, setNotice] = useState("");

  const value = useMemo<CampaignUIContextValue>(() => {
    return {
      campaign,
      gift,
      sponsor,
      notice,
      openGift(amountCents = gift.amountCents) {
        setGift({ open: true, amountCents });
        setNotice("");
      },
      closeGift() {
        setGift((current) => ({ ...current, open: false }));
      },
      setGiftAmount(amountCents: number) {
        setGift((current) => ({ ...current, amountCents }));
      },
      openSponsor(tier) {
        setSponsor({ open: true, tier });
        setNotice("");
      },
      closeSponsor() {
        setSponsor({ open: false });
      },
      async shareCampaign() {
        const shareData = {
          title: `${campaign.teamName} — FutureFunded`,
          text: `Support ${campaign.teamName} this season.`,
          url: campaign.publicUrl,
        };

        try {
          if (navigator.share) {
            await navigator.share(shareData);
            setNotice("Campaign shared. Thank you for moving it forward.");
            return;
          }

          await navigator.clipboard.writeText(campaign.publicUrl);
          setNotice("Campaign link copied.");
        } catch {
          setNotice("Share was canceled. The campaign link is still available in the share station.");
        }
      },
    };
  }, [campaign, gift, sponsor, notice]);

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
}: {
  label?: string;
  amountCents?: number;
  className?: string;
}) {
  const { openGift } = useCampaignUI();

  return (
    <button className={className} type="button" onClick={() => openGift(amountCents)}>
      {label}
    </button>
  );
}

export function SponsorButton({
  tier,
  label = "Select tier",
  className = "ffBtn ffBtn--dark",
}: {
  tier?: CampaignSponsorTier;
  label?: string;
  className?: string;
}) {
  const { openSponsor } = useCampaignUI();

  return (
    <button className={className} type="button" onClick={() => openSponsor(tier)}>
      {label}
    </button>
  );
}

export function ShareCampaignButton({
  label = "Share campaign",
  className = "ffBtn ffBtn--light",
}: {
  label?: string;
  className?: string;
}) {
  const { shareCampaign } = useCampaignUI();

  return (
    <button className={className} type="button" onClick={() => void shareCampaign()}>
      {label}
    </button>
  );
}

function GivingDrawer() {
  const { campaign, gift, closeGift, setGiftAmount } = useCampaignUI();
  const amounts = campaign.impact.map((item) => item.amountCents);
  const [email, setEmail] = useState("");
  const [donorName, setDonorName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [focus, setFocus] = useState("season");
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  async function submitCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutError("");
    setCheckoutLoading(true);

    try {
      const response = await fetch("/api/checkout/session", {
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

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        checkoutUrl?: string;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.checkoutUrl) {
        throw new Error(data.error || "Unable to start secure checkout.");
      }

      window.location.assign(data.checkoutUrl);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to start secure checkout.";

      setCheckoutError(message);
    } finally {
      setCheckoutLoading(false);
    }
  }

  return (
    <div
      className="ffDrawer"
      data-state={gift.open ? "open" : "closed"}
      aria-hidden={!gift.open}
    >
      <button className="ffDrawer__shade" type="button" onClick={closeGift} aria-label="Close giving panel" />

      <aside
        className="ffDrawer__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="giving-title"
      >
        <div className="ffDrawer__head">
          <span>Secure giving preview</span>
          <button type="button" onClick={closeGift} aria-label="Close giving panel">
            ×
          </button>
        </div>

        <form className="ffGivingForm" onSubmit={submitCheckout}>
          <div>
            <p className="ffKicker">FutureFunded giving system</p>
            <h2 id="giving-title">Choose an amount to support the season.</h2>
            <p>
              Your gift opens secure Stripe Checkout. FutureFunded does not store card
              details, and supporter recognition can stay anonymous.
            </p>
          </div>

          <div className="ffAmountGrid" aria-label="Donation amounts">
            {amounts.map((amount) => (
              <button
                key={amount}
                type="button"
                className={amount === gift.amountCents ? "is-active" : ""}
                onClick={() => setGiftAmount(amount)}
              >
                <strong>{formatMoney(amount)}</strong>
                <span>{campaign.impact.find((item) => item.amountCents === amount)?.title}</span>
              </button>
            ))}
          </div>

          <label className="ffField">
            <span>Email for receipt</span>
            <input
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <label className="ffField">
            <span>Donor name</span>
            <input
              placeholder="Family, business, or supporter name"
              value={donorName}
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
  const tier = sponsor.tier ?? campaign.sponsorTiers[1];

  return (
    <div
      className="ffModal"
      data-state={sponsor.open ? "open" : "closed"}
      aria-hidden={!sponsor.open}
    >
      <button className="ffModal__shade" type="button" onClick={closeSponsor} aria-label="Close sponsor request" />

      <section
        className="ffModal__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sponsor-title"
      >
        <div className="ffModal__head">
          <span>Sponsor request preview</span>
          <button type="button" onClick={closeSponsor} aria-label="Close sponsor request">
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

        <form className="ffSponsorForm">
          <label className="ffField">
            <span>Business or family name</span>
            <input placeholder="Example: River City Dental" />
          </label>

          <label className="ffField">
            <span>Contact email</span>
            <input type="email" placeholder="sponsor@example.com" />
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
    <div className="ffToast" role="status">
      {message}
    </div>
  );
}

export function MobileDonateDock() {
  const { campaign } = useCampaignUI();

  return (
    <div className="ffMobileDock">
      <div>
        <strong>{formatMoney(campaign.raisedCents, true)}</strong>
        <span>{campaign.progress}% funded</span>
      </div>
      <GiveButton label="Give now" amountCents={5_000} className="ffBtn ffBtn--primary" />
    </div>
  );
}

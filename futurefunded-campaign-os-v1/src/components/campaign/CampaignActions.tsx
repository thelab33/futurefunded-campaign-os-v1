"use client";

import {
  createContext,
  type FormEvent,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { Campaign, CampaignSponsorTier } from "../../lib/campaign";
import { formatMoney } from "../../lib/campaign";

const defaultGiftAmountCents = 5_000;
const checkoutEndpoint = "/api/checkout/session";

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
};

type SponsorButtonProps = {
  tier?: CampaignSponsorTier;
  label?: string;
  className?: string;
};

type ShareCampaignButtonProps = {
  label?: string;
  className?: string;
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
  return [...new Set(campaign.impact.map((item) => item.amountCents))];
}

function impactForAmount(campaign: Campaign, amountCents: number) {
  return campaign.impact.find((item) => item.amountCents === amountCents);
}

function impactTitleForAmount(campaign: Campaign, amountCents: number) {
  return impactForAmount(campaign, amountCents)?.title ?? "Season support";
}

function impactDescriptionForAmount(campaign: Campaign, amountCents: number) {
  return impactForAmount(campaign, amountCents)?.description ?? "Helps cover a real season need.";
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

  const openGift = useCallback((amountCents = defaultGiftAmountCents) => {
    setSponsor({ open: false });
    setGift({ open: true, amountCents });
    setNotice("");
  }, []);

  const closeGift = useCallback(() => {
    setGift((current) => ({ ...current, open: false }));
  }, []);

  const setGiftAmount = useCallback((amountCents: number) => {
    setGift((current) => ({ ...current, amountCents }));
  }, []);

  const openSponsor = useCallback((tier?: CampaignSponsorTier) => {
    setGift((current) => ({ ...current, open: false }));
    setSponsor({ open: true, tier });
    setNotice("");
  }, []);

  const closeSponsor = useCallback(() => {
    setSponsor({ open: false });
  }, []);

  const shareCampaign = useCallback(async () => {
    const shareData = {
      title: `${campaign.teamName} — FutureFunded`,
      text: `Support ${campaign.teamName} this season. Every gift helps cover gym time, travel, meals, gear, and tournament needs.`,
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
}: GiveButtonProps) {
  const { openGift } = useCampaignUI();

  return (
    <button
      className={className}
      type="button"
      onClick={() => openGift(amountCents)}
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
}: SponsorButtonProps) {
  const { openSponsor } = useCampaignUI();

  return (
    <button className={className} type="button" onClick={() => openSponsor(tier)} data-ff-open-sponsor>
      {label}
    </button>
  );
}

export function ShareCampaignButton({
  label = "Share campaign",
  className = "ffBtn ffBtn--light",
}: ShareCampaignButtonProps) {
  const { shareCampaign } = useCampaignUI();

  return (
    <button className={className} type="button" onClick={() => void shareCampaign()} data-ff-share>
      {label}
    </button>
  );
}

function GivingDrawer() {
  const { campaign, gift, closeGift, setGiftAmount, openSponsor } = useCampaignUI();
  const amounts = uniqueGiftAmounts(campaign);
  const currentImpact = impactForAmount(campaign, gift.amountCents);
  const featuredTier = defaultSponsorTier(campaign);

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
    <div className="ffDrawer" data-state={gift.open ? "open" : "closed"} aria-hidden={!gift.open}>
      <button className="ffDrawer__shade" type="button" onClick={closeGift} aria-label="Close giving panel" />

      <aside className="ffDrawer__panel" role="dialog" aria-modal="true" aria-labelledby="giving-drawer-title">
        <div className="ffDrawer__head">
          <span>Secure giving checkout</span>
          <button type="button" onClick={closeGift} aria-label="Close giving panel">
            ×
          </button>
        </div>

        <form id="donationForm" className="ffGivingForm" onSubmit={submitCheckout} data-ff-checkout-form>
          <section className="ffGivingIntro" aria-labelledby="giving-drawer-title">
            <p className="ffKicker">FutureFunded giving system</p>
            <h2 id="giving-drawer-title">Choose the support that moves the season.</h2>
            <p>
              Select an amount, confirm your receipt email, and continue into secure Stripe Checkout. FutureFunded never stores card details on the campaign page.
            </p>
          </section>

          <section className="ffGivingAssurance ffGivingAssurance--v56" aria-label="Giving trust signals">
            <span>Secure Stripe checkout</span>
            <span>Email receipt</span>
            <span>No account required</span>
          </section>

          <section className="ffConversionRail ffConversionRail--v56" aria-label="Selected support summary">
            <div>
              <span>Selected support</span>
              <strong>{formatMoney(gift.amountCents)}</strong>
              <small>{currentImpact?.title ?? "Season support"}</small>
            </div>
            <p>{currentImpact?.description ?? "Helps cover a real season need."}</p>
          </section>

          <div className="ffAmountGrid ffAmountGrid--v56" aria-label="Donation amounts">
            {amounts.map((amount) => (
              <button
                key={amount}
                type="button"
                className={`ffAmountOption${amount === gift.amountCents ? " is-active" : ""}`}
                onClick={() => setGiftAmount(amount)}
                aria-pressed={amount === gift.amountCents}
                data-ff-donate-trigger
              >
                <strong>{formatMoney(amount)}</strong>
                <span>{impactTitleForAmount(campaign, amount)}</span>
                <small>{impactDescriptionForAmount(campaign, amount)}</small>
              </button>
            ))}
          </div>

          <div className="ffFormGrid ffFormGrid--v56">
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
          </div>

          <label className="ffCheck ffCheck--v56">
            <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} />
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

          <div className="ffGivingSummary ffGivingSummary--v56">
            <span>Secure checkout step</span>
            <strong>{formatMoney(gift.amountCents)}</strong>
            <small>Stripe Checkout opens next. Your card details stay with Stripe, and your receipt goes to the email above.</small>
          </div>

          <div className="ffCheckoutFooter" aria-label="Checkout confidence summary">
            <span>Encrypted checkout</span>
            <span>Organizer-ready record</span>
            <span>Fast mobile flow</span>
          </div>

          {checkoutError ? (
            <p className="ffPaymentError" role="alert">
              {checkoutError}
            </p>
          ) : null}

          <button className="ffBtn ffBtn--primary ffBtn--wide" type="submit" disabled={checkoutLoading} aria-busy={checkoutLoading} data-ff-payment-trigger>
            {checkoutLoading ? "Opening secure checkout..." : `Continue with ${formatMoney(gift.amountCents)}`}
          </button>

          {featuredTier ? (
            <section className="ffSponsorBridge" aria-label="Business sponsor path">
              <div>
                <span>Business or family sponsor?</span>
                <strong>{featuredTier.name}</strong>
                <small>Packages start at {formatMoney(featuredTier.amountCents)} with reviewed recognition.</small>
              </div>
              <button type="button" onClick={() => openSponsor(featuredTier)} data-ff-open-sponsor>
                View sponsor path
              </button>
            </section>
          ) : null}
        </form>
      </aside>
    </div>
  );
}

function SponsorModal() {
  const { sponsor, closeSponsor, campaign, openGift } = useCampaignUI();
  const tier = sponsor.tier ?? defaultSponsorTier(campaign);
  const [submitted, setSubmitted] = useState(false);

  if (!tier) {
    return null;
  }

  function submitSponsorRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="ffModal" data-state={sponsor.open ? "open" : "closed"} aria-hidden={!sponsor.open} data-ff-sponsor-modal>
      <button className="ffModal__shade" type="button" onClick={closeSponsor} aria-label="Close sponsor request" />

      <section className="ffModal__card ffModal__card--sponsorV56" role="dialog" aria-modal="true" aria-labelledby="sponsor-title">
        <div className="ffModal__head">
          <span>Sponsor package preview</span>
          <button type="button" onClick={closeSponsor} aria-label="Close sponsor request">
            ×
          </button>
        </div>

        <div className="ffSponsorModalHero ffSponsorModalHero--v56">
          <p className="ffKicker">{tier.eyebrow}</p>
          <h2 id="sponsor-title">{tier.name}</h2>
          <p>{tier.description}</p>
        </div>

        <div className="ffSponsorPreview ffSponsorPreview--v56">
          <span>Package amount</span>
          <strong>{formatMoney(tier.amountCents)}</strong>
          <small>Reviewed, family-safe sponsor recognition before anything appears publicly.</small>
        </div>

        <div className="ffSponsorConfidence" aria-label="Sponsor confidence signals">
          <article>
            <strong>Recognition</strong>
            <span>Visible campaign placement after organizer review.</span>
          </article>
          <article>
            <strong>Brand safe</strong>
            <span>Family-first recognition built for local businesses.</span>
          </article>
          <article>
            <strong>Follow-up</strong>
            <span>Clean request details for sponsor coordination.</span>
          </article>
        </div>

        <ul className="ffSponsorBenefits" aria-label={`${tier.name} benefits`}>
          {tier.benefits.map((benefit) => (
            <li key={benefit}>{benefit}</li>
          ))}
        </ul>

        <form className="ffSponsorForm ffSponsorForm--v56" onSubmit={submitSponsorRequest} data-ff-sponsor-form>
          <div className="ffFormGrid">
            <label className="ffField">
              <span>Business or family name</span>
              <input placeholder="Example: River City Dental" autoComplete="organization" required />
            </label>

            <label className="ffField">
              <span>Contact email</span>
              <input type="email" placeholder="sponsor@example.com" autoComplete="email" required />
            </label>
          </div>

          <label className="ffField">
            <span>Recognition note</span>
            <textarea placeholder="Tell the organizer how you want to be recognized." />
          </label>

          <div className="ffSponsorNext">
            <strong>What happens next?</strong>
            <span>The organizer reviews your details before sponsor recognition appears publicly.</span>
          </div>

          {submitted ? (
            <p className="ffSponsorSaved" role="status">
              Sponsor request saved locally for this preview. Connect the sponsor backend when ready for live intake.
            </p>
          ) : null}

          <button className="ffBtn ffBtn--primary ffBtn--wide" type="submit">
            Save sponsor request
          </button>

          <button className="ffSponsorModalGiftLink" type="button" onClick={() => openGift(defaultGiftAmountCents)} data-ff-open-checkout>
            Prefer a regular gift? Open secure giving instead.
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
    <div className="ffMobileDock" data-ff-mobile-donate-dock>
      <div className="ffMobileDock__meta">
        <strong>{formatMoney(campaign.raisedCents, true)}</strong>
        <span>{campaign.progress}% funded · secure checkout</span>
      </div>
      <GiveButton label="Give now" amountCents={defaultGiftAmountCents} className="ffBtn ffBtn--primary" />
    </div>
  );
}

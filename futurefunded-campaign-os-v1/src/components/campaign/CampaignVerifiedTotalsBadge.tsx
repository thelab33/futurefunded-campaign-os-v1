import type { Campaign, MoneyCents } from "../../lib/campaign";
import { formatMoney } from "../../lib/campaign";

type VerifiedTotals = {
  mode: "local_verified_ledger";
  source: "stripe_webhook_local_json";
  baseRaisedCents: MoneyCents;
  baseSupporters: number;
  verifiedRaisedCents: MoneyCents;
  verifiedSupporters: number;
  displayRaisedCents: MoneyCents;
  displaySupporters: number;
  displayStillNeededCents: MoneyCents;
  displayPercentFunded: number;
  notAppliedToProductionDatabase: true;
};

type CampaignWithVerifiedTotals = Campaign & {
  verifiedTotals?: VerifiedTotals;
};

function getVerifiedTotals(campaign: Campaign) {
  return (campaign as CampaignWithVerifiedTotals).verifiedTotals;
}

export function CampaignVerifiedTotalsBadge({ campaign }: { campaign: Campaign }) {
  const totals = getVerifiedTotals(campaign);

  if (!totals) {
    return null;
  }

  const hasVerifiedSupport = totals.verifiedSupporters > 0 || totals.verifiedRaisedCents > 0;

  return (
    <section
      className={hasVerifiedSupport ? "ffVerifiedTotals ffShell is-live" : "ffVerifiedTotals ffShell"}
      aria-label="Verified local campaign totals"
    >
      <div className="ffVerifiedTotals__copy">
        <p className="ffKicker">Verified campaign totals</p>
        <h2>
          {hasVerifiedSupport
            ? "Stripe-verified support is now reflected in the campaign."
            : "Campaign totals are ready for confirmed support."}
        </h2>
        <p>
          {hasVerifiedSupport
            ? "These numbers combine the campaign baseline with locally verified Stripe webhook records. The production database layer comes later."
            : "When a donor completes Stripe Checkout, verified webhook records will lift the displayed raised total and supporter count."}
        </p>
      </div>

      <div className="ffVerifiedTotals__grid">
        <article>
          <span>Baseline raised</span>
          <strong>{formatMoney(totals.baseRaisedCents)}</strong>
        </article>
        <article className="is-accent">
          <span>Verified campaign ledger</span>
          <strong>+{formatMoney(totals.verifiedRaisedCents)}</strong>
        </article>
        <article>
          <span>Display raised</span>
          <strong>{formatMoney(totals.displayRaisedCents)}</strong>
        </article>
        <article>
          <span>Supporters shown</span>
          <strong>{totals.displaySupporters}</strong>
        </article>
      </div>

      <div className="ffVerifiedTotals__note">
        <span>{totals.displayPercentFunded}% funded display</span>
        <span>{formatMoney(totals.displayStillNeededCents)} still needed</span>
        <span>Local ledger only</span>
      </div>
    </section>
  );
}

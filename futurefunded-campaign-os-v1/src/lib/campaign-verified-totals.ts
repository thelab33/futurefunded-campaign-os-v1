import type { Campaign, MoneyCents } from "./campaign";
import { readDonationLedgerSummary } from "./donation-ledger";

export type CampaignVerifiedTotals = {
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

export type CampaignWithVerifiedTotals = Campaign & {
  verifiedTotals: CampaignVerifiedTotals;
};

function percentFunded(raisedCents: MoneyCents, goalCents: MoneyCents) {
  if (goalCents <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((raisedCents / goalCents) * 100)));
}

export async function withVerifiedLedgerTotals(
  campaign: Campaign,
): Promise<CampaignWithVerifiedTotals> {
  const summary = await readDonationLedgerSummary(campaign.slug);

  const verifiedRaisedCents = summary.verifiedTotalCents;
  const verifiedSupporters = summary.verifiedDonationCount;

  const displayRaisedCents = campaign.raisedCents + verifiedRaisedCents;
  const displaySupporters = campaign.supporters + verifiedSupporters;

  return {
    ...campaign,
    raisedCents: displayRaisedCents,
    supporters: displaySupporters,
    verifiedTotals: {
      mode: "local_verified_ledger",
      source: "stripe_webhook_local_json",
      baseRaisedCents: campaign.raisedCents,
      baseSupporters: campaign.supporters,
      verifiedRaisedCents,
      verifiedSupporters,
      displayRaisedCents,
      displaySupporters,
      displayStillNeededCents: Math.max(campaign.goalCents - displayRaisedCents, 0),
      displayPercentFunded: percentFunded(displayRaisedCents, campaign.goalCents),
      notAppliedToProductionDatabase: true,
    },
  };
}

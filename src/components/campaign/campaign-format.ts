export const formatCampaignMoney = (amount: number) => new Intl.NumberFormat("en-US", {
  style:"currency",currency:"USD",minimumFractionDigits:Number.isInteger(amount)?0:2,maximumFractionDigits:2,
}).format(amount);


/** Use the same ledger explanation wherever the public amount is displayed. */
export const recordedFundingBasis = "Refunds and open or lost disputes excluded · Before fees · Not payouts";
export function unavailableFundingLabel(source: string | undefined): string {
  return source === "test_payment_ledger"
    ? "Test gifts are excluded from public progress."
    : "Verified amount raised is unavailable.";
}
export function fundingBalanceLabel(remaining: number, exceeded: number): string {
  return remaining > 0 ? `${formatCampaignMoney(remaining)} remaining`
    : exceeded > 0 ? `${formatCampaignMoney(exceeded)} above goal` : "Goal reached";
}

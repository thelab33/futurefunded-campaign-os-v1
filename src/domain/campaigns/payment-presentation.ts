export type CheckoutMode = "preview" | "test" | "live";
export type FundingSource = "campaign_record_unreconciled" | "test_payment_ledger" | "live_payment_ledger";
export type PublicGivingDetails = {recipientName:string;supportEmail:string;privacyUrl:string;termsUrl:string};
export function givingState(mode:CheckoutMode|undefined,ready:boolean):CheckoutMode {
  return ready&&(mode==="live"||mode==="test")?mode:"preview";
}
export function hasVerifiedFunding(source:FundingSource|undefined,raised:number,gifts:number):boolean {
  return source==="live_payment_ledger"&&Number.isFinite(raised)&&raised>0&&Number.isSafeInteger(gifts)&&gifts>0;
}

/** Public funding is a ledger projection, not a checkout-readiness flag or a payout total. */
export function publicFundingSnapshot(funding: {source?: FundingSource; raised: number; goal: number; supporters: number}) {
  const {source, raised, goal, supporters} = funding;
  const raisedCents = Math.round(raised * 100);
  const goalCents = Math.round(goal * 100);
  if (source !== "live_payment_ledger" || !Number.isSafeInteger(raisedCents) ||
      !Number.isSafeInteger(goalCents) || raisedCents < 0 || goalCents <= 0 ||
      raisedCents / 100 !== raised || goalCents / 100 !== goal ||
      !Number.isSafeInteger(supporters) || supporters < 0 ||
      (raisedCents > 0) !== (supporters > 0)) return null;
  const percent = raisedCents / goalCents * 100;
  const percentLabel = percent > 0 && percent < 0.1 ? "<0.1" :
    percent < 100 && percent >= 99.9 ? "99.9" :
    new Intl.NumberFormat("en-US", {maximumFractionDigits: 1}).format(percent);
  return {raised, goal, gifts: supporters, percentLabel,
    remaining: Math.max(0, goalCents - raisedCents) / 100,
    exceeded: Math.max(0, raisedCents - goalCents) / 100,
    progressValue: Math.min(raised, goal)};
}

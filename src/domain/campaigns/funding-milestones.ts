import { publicFundingSnapshot } from "./payment-presentation";

/** Current progress only, not a historical achievement or settlement record. */
export function verifiedFundingMilestones(funding: Parameters<typeof publicFundingSnapshot>[0]) {
  const snapshot = publicFundingSnapshot(funding);
  if (!snapshot) return null;
  const goalCents = Math.round(snapshot.goal * 100);
  const raisedCents = Math.round(snapshot.raised * 100);
  const marks = [25, 50, 75, 100].map((percent, index) => {
    // Ceiling to the next cent: never claim a fractional-cent threshold early.
    // Divide first to keep integer arithmetic within the safe range.
    const quarters = index + 1;
    const targetCents = Math.floor(goalCents / 4) * quarters + Math.ceil((goalCents % 4) * quarters / 4);
    return { percent, reached: raisedCents >= targetCents, remainingCents: Math.max(0, targetCents - raisedCents) };
  });
  return { reached: marks.filter(mark => mark.reached).length, next: marks.find(mark => !mark.reached) ?? null };
}

export function fundingMilestoneLabel(funding: Parameters<typeof publicFundingSnapshot>[0]): string | null {
  const milestones = verifiedFundingMilestones(funding);
  if (!milestones) return null;
  if (!milestones.next) return "Funding milestones: 4 of 4 reached";
  const remaining = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(milestones.next.remainingCents / 100);
  return `Next milestone: ${milestones.next.percent}% · ${remaining} to reach it`;
}

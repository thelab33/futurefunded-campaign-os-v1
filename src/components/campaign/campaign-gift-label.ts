import { formatCampaignMoney } from "./campaign-format";

/** Display only. Never feeds a value into checkout or replaces its validation. */
export function displayedGiftAmount(amount: number, custom: string): number | null {
  const value = custom.trim();
  if (!value) return isGivingPreset(amount) ? amount : null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(value)) return null;
  const parsed = Number(value);
  return parsed >= 1 && parsed <= 10000 ? parsed : null;
}

export function giftReviewLabel(amount: number, custom: string, test = false, preview = false): string {
  const display = displayedGiftAmount(amount, custom);
  const kind = test && !preview ? "test gift" : "gift";
  return display === null ? `Review ${kind}` : `Review ${formatCampaignMoney(display)} ${kind}`;
}


/** A preset must be representable as an exact USD cent amount within the existing checkout bounds. */
export function isGivingPreset(amount: number): boolean {
  const cents = Math.round(amount * 100);
  return Number.isSafeInteger(cents) && cents >= 100 && cents <= 1000000 && cents / 100 === amount;
}
export function validGivingPresets<T extends { amount: number }>(options: readonly T[]): T[] {
  const seen = new Set<number>();
  return options.filter(option => {
    if (!isGivingPreset(option.amount) || seen.has(option.amount)) return false;
    seen.add(option.amount);
    return true;
  });
}
export function initialGiftAmount(options: readonly { amount: number; recommended?: boolean }[]): number {
  const valid = validGivingPresets(options);
  // No hidden $150 default for a tenant that has not configured any valid presets.
  return valid.find(option => option.recommended)?.amount ?? valid[0]?.amount ?? 0;
}

/** Entry actions open the drawer; they never initiate a payment. */
export function giftEntryLabel(mode: "live" | "test" | "preview"): string {
  return mode === "live" ? "Choose a gift" : mode === "test" ? "Choose a test gift" : "View giving options";
}

/** Availability describes runtime checkout readiness, never publication alone. */
export function giftAvailabilityLabel(mode: "live" | "test" | "preview"): string {
  return mode === "live" ? "Online giving is open · One-time gifts"
    : mode === "test" ? "Test mode · No real money collected."
    : "Online giving is currently unavailable. You can review gift options; no payment will be taken.";
}

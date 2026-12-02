import { verifyConnectedAccountForMode, type StripeConnectedAccount } from "../../connect-sandbox/policy";

/** Server-side persisted mapping only. Never construct these rows from a donor request. */
export type LiveConnectedMapping = Readonly<{
  tenant_id: string;
  campaign_slug: string;
  stripe_account: string;
  platform_account: string;
  reservation_id: string;
  launch_approved: boolean;
  recipient_label: string;
}>;
const accountId = /^acct_[A-Za-z0-9]+$/;
const slugId = /^[a-z0-9][a-z0-9-]{1,79}$/;
const reservationId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

/** Validate a row returned by the live ownership query, not by browser metadata. */
export function validateLiveConnectedMapping(rows: readonly LiveConnectedMapping[], expected: {
  slug: string; organization: string; platform: string; flagshipAccount: string;
}): LiveConnectedMapping | null {
  if (rows.length !== 1 || !slugId.test(expected.slug) || expected.slug === "connect-atx-elite" ||
      !expected.organization || !accountId.test(expected.platform) || !accountId.test(expected.flagshipAccount)) return null;
  const row = rows[0];
  if (row.campaign_slug !== expected.slug || row.tenant_id !== expected.organization ||
      row.platform_account !== expected.platform || !accountId.test(row.stripe_account) ||
      row.stripe_account === expected.platform || row.stripe_account === expected.flagshipAccount ||
      !reservationId.test(row.reservation_id) || row.launch_approved !== true ||
      typeof row.recipient_label !== "string" || row.recipient_label.trim().length < 2 ||
      row.recipient_label.length > 140 || /[\u0000-\u001f\u007f]/u.test(row.recipient_label)) return null;
  return Object.freeze({ ...row });
}

/** Only for new checkout readiness. Historical event processing must use stored attempt ownership. */
export function verifyLiveConnectedReadiness(mapping: LiveConnectedMapping, account: StripeConnectedAccount): boolean {
  try {
    return verifyConnectedAccountForMode(account, {
      id: mapping.stripe_account, organization: mapping.tenant_id,
      platform: mapping.platform_account, reservation: mapping.reservation_id,
    }, "live").ready;
  } catch { return false; }
}

/** Account header for an already validated mapping; no provider calls or credentials here. */
export function connectedAccountHeader(mapping: LiveConnectedMapping): Readonly<Record<string, string>> {
  if (!accountId.test(mapping.stripe_account) || !accountId.test(mapping.platform_account) ||
      mapping.stripe_account === mapping.platform_account) throw new Error("Invalid connected account scope");
  return Object.freeze({ "Stripe-Account": mapping.stripe_account });
}

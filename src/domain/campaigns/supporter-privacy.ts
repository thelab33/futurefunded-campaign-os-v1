/** Future recognition policy. This module does not read a ledger or publish a feed. */
export const DEFAULT_ANONYMOUS_GIVING = true;
export const SUPPORTER_CONSENT_VERSION = 1;
export const MAX_SUPPORTER_MESSAGE_LENGTH = 240;

type PrivateConsent = { version: 1; visibility: "private" };
type PublicConsent = {
  version: 1;
  visibility: "public";
  nameMode: "anonymous" | "display_name";
  displayName: string | null;
  showAmount: boolean;
  message: string | null;
};
export type SupporterConsent = PrivateConsent | PublicConsent;
const privateConsent = (): PrivateConsent => ({ version: 1, visibility: "private" });
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}
function exactKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}
function text(value: unknown, max: number): string | null {
  if (typeof value !== "string" || value.length > max || /[\p{Cc}\p{Cf}]/u.test(value)) return null;
  const normalized = value.trim();
  return normalized.length ? normalized : null;
}
/** Missing consent is private. Explicit malformed consent is rejected (null). */
export function parseSupporterConsent(value: unknown): SupporterConsent | null {
  if (value === undefined) return privateConsent();
  if (!record(value) || value.version !== SUPPORTER_CONSENT_VERSION) return null;
  if (value.visibility === "private") {
    return exactKeys(value, ["version", "visibility"]) ? privateConsent() : null;
  }
  if (value.visibility !== "public" || !exactKeys(value, ["version", "visibility", "nameMode", "displayName", "showAmount", "message"]) || typeof value.showAmount !== "boolean") return null;
  if (value.nameMode !== "anonymous" && value.nameMode !== "display_name") return null;
  const displayName = value.nameMode === "display_name" ? text(value.displayName, 100) : null;
  if (value.nameMode === "anonymous" ? value.displayName !== null : displayName === null) return null;
  const message = value.message === null ? null : text(value.message, MAX_SUPPORTER_MESSAGE_LENGTH);
  if (value.message !== null && message === null) return null;
  return { version: 1, visibility: "public", nameMode: value.nameMode, displayName, showAmount: value.showAmount, message };
}

/** These are internal adapter facts, not checkout input or an existing SQL row type. */
export type RecognitionScope = { tenantId: string; campaignSlug: string; attemptId: string };
export type VerifiedRecognitionGift = RecognitionScope & {
  source: "live_payment_ledger" | "test_payment_ledger" | "unverified";
  reconciled: boolean;
  status: "paid" | "partially_refunded" | "pending" | "failed" | "refunded";
  dispute: "none" | "won" | "open" | "lost";
  capturedCents: number;
  refundedCents: number;
  anonymous: boolean;
};
export type StoredRecognitionConsent = RecognitionScope & {
  revision: number;
  withdrawn: boolean;
  preferences: unknown;
  moderation: { revision: number; approvedMessage: string } | null;
};
export type PublicSupporterRecognition = { displayName: string; amountCents?: number; message?: string };

/** Future server-side projection: only supply authoritative, freshly read facts.
 * No private identifiers, donor account name, email or payment metadata are returned.
 * This is not a substitute for authorization, persistence, or moderator review.
 */
export function projectSupporterRecognition(input: {
  campaign: { tenantId: string; campaignSlug: string; feedEnabled: boolean };
  gift: VerifiedRecognitionGift;
  consent: StoredRecognitionConsent | null;
}): PublicSupporterRecognition | null {
  const { campaign, gift, consent } = input;
  if (campaign.feedEnabled !== true || !consent || consent.withdrawn !== false ||
      !Number.isSafeInteger(consent.revision) || consent.revision < 1 ||
      !campaign.tenantId || !campaign.campaignSlug || !gift.attemptId ||
      gift.tenantId !== campaign.tenantId || gift.campaignSlug !== campaign.campaignSlug ||
      consent.tenantId !== gift.tenantId || consent.campaignSlug !== gift.campaignSlug || consent.attemptId !== gift.attemptId ||
      gift.source !== "live_payment_ledger" || gift.reconciled !== true || typeof gift.anonymous !== "boolean" ||
      (gift.status !== "paid" && gift.status !== "partially_refunded") ||
      (gift.dispute !== "none" && gift.dispute !== "won") ||
      !Number.isSafeInteger(gift.capturedCents) || !Number.isSafeInteger(gift.refundedCents) ||
      gift.capturedCents <= 0 || gift.refundedCents < 0 || gift.refundedCents >= gift.capturedCents ||
      (gift.status === "paid" ? gift.refundedCents !== 0 : gift.refundedCents === 0)) return null;
  const preference = parseSupporterConsent(consent.preferences);
  if (!preference || preference.visibility !== "public") return null;
  const anonymous = gift.anonymous || preference.nameMode === "anonymous";
  const result: PublicSupporterRecognition = { displayName: anonymous ? "Anonymous supporter" : (preference.displayName ?? "Anonymous supporter") };
  if (preference.showAmount) result.amountCents = gift.capturedCents - gift.refundedCents;
  // Conservatively suppress free-text messages on anonymous records. Named messages
  // require the exact currently consented text and revision to have been moderated.
  if (!anonymous && preference.message && consent.moderation?.revision === consent.revision && consent.moderation.approvedMessage === preference.message) result.message = preference.message;
  return result;
}

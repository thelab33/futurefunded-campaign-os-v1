import { publicContactEmail, publicSponsorInquiryUrl } from "@/domain/campaigns/public-trust-links";

export type TrustFields = { supportEmail: string | null; inquiryUrl: string | null };
export type TrustSettings = { revision: number; draft: TrustFields; approved: TrustFields | null };
export type TrustMutation = { action: "save"; revision: number; draft: TrustFields } |
  { action: "approve" | "withdraw"; revision: number };
export const emptyTrust = (): TrustSettings => ({ revision: 0, draft: { supportEmail: null, inquiryUrl: null }, approved: null });

export function validateTrustMutation(input: Record<string, unknown>): TrustMutation | null {
  const { action, revision } = input;
  if (typeof revision !== "number" || !Number.isInteger(revision) || revision < 0 || revision >= 2147483647) return null;
  if (action === "approve" || action === "withdraw") {
    if (Object.keys(input).some(key => !["action", "revision"].includes(key)) || revision === 0) return null;
    return { action, revision };
  }
  if (action !== "save" || Object.keys(input).some(key => !["action", "revision", "supportEmail", "inquiryUrl"].includes(key))) return null;
  const rawEmail = input.supportEmail;
  const rawUrl = input.inquiryUrl;
  if (typeof rawEmail !== "string" || typeof rawUrl !== "string") return null;
  const email = rawEmail.trim(), url = rawUrl.trim();
  const supportEmail = email ? publicContactEmail(email) : null;
  const inquiryUrl = url ? publicSponsorInquiryUrl(url) : null;
  if ((email && !supportEmail) || (url && !inquiryUrl)) return null;
  // New owner-managed destinations must not embed query parameters or fragments.
  if (inquiryUrl && (new URL(inquiryUrl).search || new URL(inquiryUrl).hash)) return null;
  return { action, revision, draft: { supportEmail, inquiryUrl } };
}

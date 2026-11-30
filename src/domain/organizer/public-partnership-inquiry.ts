import { validatePartnershipMutation, type PartnershipTier } from "./partnerships";
import { publicContactEmail } from "@/domain/campaigns/public-trust-links";
export function validatePublicInquiry(value: unknown, tiers: readonly PartnershipTier[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some(k => !["business", "email", "tier", "note", "consent"].includes(k)) || v.consent !== true) return null;
  const email = publicContactEmail(v.email);
  if (!email || typeof v.note !== "string" || v.note.length > 500) return null;
  const input = validatePartnershipMutation({ action: "create", business: v.business, email: email.toLowerCase(), tier: v.tier, note: v.note.replace(/\r\n|\r|\n/g, " ") }, tiers);
  return input?.action === "create" ? input : null;
}

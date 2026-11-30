import { publicContactEmail } from "@/domain/campaigns/public-trust-links";
import type { Campaign } from "@/domain/campaigns/types";
import type { PublicGivingDetails } from "@/domain/campaigns/payment-presentation";
import type { PublicCampaignInformation } from "@/domain/campaigns/public-information";

const PLATFORM_ORIGIN = "https://getfuturefunded.com";


function publicEmail(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const email = input.trim();
  return publicContactEmail(email);
}

function approvedOrigins(canonicalUrl: string | null): Set<string> {
  const origins = new Set([PLATFORM_ORIGIN]);
  if (canonicalUrl) {
    try {
      const canonical = new URL(canonicalUrl);
      if (canonical.protocol === "https:" && !canonical.username && !canonical.password) origins.add(canonical.origin);
    } catch { /* fail closed */ }
  }
  return origins;
}

function publicHttpsUrl(input: unknown, origins: ReadonlySet<string>, allowQuery = false): string | null {
  if (typeof input !== "string" || !input.trim() || input.length > 2048) return null;
  try {
    const value = input.trim();
    const url = new URL(value);
    if (url.protocol !== "https:" || !origins.has(url.origin) || url.username || url.password || url.hash ||
        (!allowQuery && url.search) || url.pathname === "/") return null;
    return url.href;
  } catch { return null; }
}

/** Explicit operational allowlist for third-party sponsor inquiry forms.
 * No wildcard hosts and no derived trust from an arbitrary inquiry URL.
 */
function sponsorOrigins(config: string | undefined, origins: Set<string>): Set<string> {
  if (!config) return origins;
  for (const token of config.split(",").slice(0, 24)) {
    const item = token.trim();
    if (!item) continue;
    try {
      const url = new URL(item);
      if (url.protocol === "https:" && url.origin === item && !url.username && !url.password &&
          url.pathname === "/" && !url.search && !url.hash) origins.add(url.origin);
    } catch { /* malformed allowlist entries are ignored */ }
  }
  return origins;
}

export function publicCampaignInformation(
  campaign: Pick<Campaign, "publicInformation" | "sponsorship">,
  canonicalUrl: string | null,
  approvedSponsorOrigins?: string,
  legacyGivingDetails?: PublicGivingDetails | null,
): PublicCampaignInformation {
  const origins = approvedOrigins(canonicalUrl);
  const publicInfo = campaign.publicInformation;
  // Preserve already approved legacy links during migration without requiring live checkout.
  const privacyUrl = publicHttpsUrl(publicInfo?.privacyUrl, origins) ?? publicHttpsUrl(legacyGivingDetails?.privacyUrl, origins);
  const termsUrl = publicHttpsUrl(publicInfo?.termsUrl, origins) ?? publicHttpsUrl(legacyGivingDetails?.termsUrl, origins);
  const inquiry = campaign.sponsorship?.inquiryUrl;
  const sponsorInquiryUrl = publicHttpsUrl(inquiry, sponsorOrigins(approvedSponsorOrigins, new Set(origins)), true);
  return {
    supportEmail: publicEmail(publicInfo?.supportEmail) ?? publicEmail(legacyGivingDetails?.supportEmail),
    privacyUrl,
    termsUrl: termsUrl && termsUrl !== privacyUrl ? termsUrl : null,
    sponsorInquiryUrl,
  };
}

/** Both the flagship and the detail dialogs consume this same validated record.
 * Recognition is withheld until an explicit organizer approval contract exists.
 */
export function withPublicContactRecord(campaign: Campaign, info: PublicCampaignInformation): Campaign {
  const { publicInformation: _rawInformation, sponsorship, ...rest } = campaign;
  void _rawInformation;
  return {
    ...rest,
    publicInformation: {
      ...(info.supportEmail ? { supportEmail: info.supportEmail } : {}),
      ...(info.privacyUrl ? { privacyUrl: info.privacyUrl } : {}),
      ...(info.termsUrl ? { termsUrl: info.termsUrl } : {}),
    },
    ...(sponsorship ? { sponsorship: {
      tiers: sponsorship.tiers,
      recognizedSponsors: [],
      ...(info.sponsorInquiryUrl ? { inquiryUrl: info.sponsorInquiryUrl } : {}),
      ...(sponsorship.recognitionNote ? { recognitionNote: sponsorship.recognitionNote } : {}),
    } } : {}),
  };
}

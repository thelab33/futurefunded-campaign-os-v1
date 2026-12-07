import type { Campaign } from "@/domain/campaigns/types";

/** Describe the published page, never infer charitable status or financial proof. */
export function campaignSearchData(campaign: Campaign, canonical: string | null, indexable: boolean): string | null {
  if (!indexable || !canonical) return null;
  let url: URL;
  try { url = new URL(canonical); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
      url.pathname !== `/c/${encodeURIComponent(campaign.slug)}` ||
      /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(url.hostname)) return null;
  const organizationId = `${canonical}#organization`;
  const data = {
    "@context": "https://schema.org", "@type": "WebPage", "@id": `${canonical}#webpage`,
    url: canonical, name: `${campaign.headline} | ${campaign.organization}`,
    description: campaign.subhead, inLanguage: "en-US",
    about: { "@type": "Organization", "@id": organizationId, name: campaign.organization },
  };
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

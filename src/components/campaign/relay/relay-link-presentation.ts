/** Labels describe the link actually displayed; configuration alone cannot
 * turn a loopback URL into a published campaign. No actions live here. */
const presentations = {
  loading: {
    kind: "loading", badge: "Link unavailable", truth: "Campaign preview", status: "Campaign link unavailable",
    label: "Campaign link", share: "Share campaign", copied: "Link copied",
    intro: "A shareable campaign link is not available here.",
    note: "", qrKicker: "QR unavailable", qrTitle: "Campaign QR unavailable", qrCopy: "A campaign link is required to display a QR code.",
  },
  local: {
    kind: "local", badge: "Local preview", truth: "Campaign preview", status: "Preview link available",
    label: "Local preview link", share: "Share preview", copied: "Preview link copied",
    intro: "Review this campaign preview on your device. Publish a public campaign link before inviting others to share.",
    note: "This link and QR code open on this device only. Public sharing is disabled.", qrKicker: "Preview QR", qrTitle: "Open this local preview", qrCopy: "Scan to open the local link above on this device.",
  },
  published: {
    kind: "published", badge: "Published campaign", truth: "Published campaign", status: "Ready to share",
    label: "Public campaign link", share: "Share campaign", copied: "Campaign link copied",
    intro: "Help this campaign reach people who can give, sponsor, or spread the word.",
    note: "", qrKicker: "Campaign QR", qrTitle: "Open the campaign", qrCopy: "This QR code opens the public campaign link shown above.",
  },
  current: {
    kind: "current", badge: "Current page", truth: "Current page", status: "Page link available",
    label: "Current page link", share: "Share page link", copied: "Page link copied",
    intro: "Review the current page link and QR code. A published campaign link has not been configured.",
    note: "Confirm the public campaign address before sharing it widely.", qrKicker: "Page QR", qrTitle: "Open this page", qrCopy: "This QR code opens the current page link shown above.",
  },
} as const;

export function relayLinkPresentation(url: string, canonicalUrl: string | null) {
  if (!url) return presentations.loading;
  try {
    const value = new URL(url);
    if (!["http:", "https:"].includes(value.protocol) || value.username || value.password) return presentations.loading;
    if (["localhost", "127.0.0.1", "[::1]"].includes(value.hostname)) return presentations.local;
    if (canonicalUrl && isPublicCampaignUrl(value)) {
      try { if (value.href === new URL(canonicalUrl).href) return presentations.published; } catch { /* Review-only link. */ }
    }
    return presentations.current;
  } catch {
    return presentations.loading;
  }
}


function isPublicCampaignUrl(url: URL): boolean {
  return url.protocol === "https:" && !url.username && !url.password && !url.port && !url.search && !url.hash &&
    /^\/c\/[a-z0-9][a-z0-9-]{1,79}$/.test(url.pathname) &&
    /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(url.hostname) &&
    !/(?:^|\.)(?:localhost|local|internal|invalid|test|example|onion)$/.test(url.hostname);
}

/** Only configured public HTTPS URLs may be distributed. A private Studio
 * preview must never be converted into a public link by stripping its query. */
export function campaignShareUrl(current: string, canonical: string | null): string {
  try {
    const page = new URL(current);
    if (page.pathname.startsWith("/organizer/") || page.searchParams.has("studio") || !["http:", "https:"].includes(page.protocol) || page.username || page.password) return "";
    // An explicitly approved public URL is the distribution destination.
    // Private Studio previews remain blocked above; match the campaign path
    // so a canonical for another campaign can never be used here.
    page.search = ""; page.hash = "";
    if (["localhost", "127.0.0.1", "[::1]"].includes(page.hostname)) return page.href;
    if (canonical) {
      try {
        const approved = new URL(canonical);
        if (isPublicCampaignUrl(approved) && approved.pathname === page.pathname) return approved.href;
      } catch { /* A malformed canonical is not an approved destination. */ }
    }
    return page.href;
  } catch { return ""; }
}

export function campaignShareMessage(organization: string, headline: string): string {
  return `${organization} — ${headline}`;
}

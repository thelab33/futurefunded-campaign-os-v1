import "server-only";
import { getPublicOrigin } from "@/config/site";

const slugPattern = /^[a-z0-9][a-z0-9-]{1,79}$/;
const domainPattern = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** Only explicitly configured HTTPS origins qualify as public links. This is
 * NOT domain ownership verification, inbound host routing, or payment authority. */
export function approvedHttpsOrigin(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 300 || value.trim() !== value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.pathname !== "/" || url.search || url.hash ||
        !domainPattern.test(url.hostname) || /(?:^|\.)(?:localhost|local|internal|invalid|test|example|onion)$/.test(url.hostname) ||
        (value !== url.origin && value !== `${url.origin}/`)) return null;
    return url.origin;
  } catch { return null; }
}

/** Operator-managed deployment assertion, supplied only after independent DNS,
 * TLS and route verification. Reject the entire set if malformed or ambiguous. */
export function approvedCampaignOrigins(raw: string | undefined, platformOrigin: string | null): ReadonlyMap<string, string> | null {
  const mappings = new Map<string, string>();
  if (!raw) return mappings;
  if (raw.length > 32768) return null;
  const origins = new Set<string>(platformOrigin ? [platformOrigin] : []);
  try {
    const entries: unknown = JSON.parse(raw);
    if (!Array.isArray(entries) || entries.length > 100) return null;
    for (const entry of entries) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry) || Object.keys(entry).sort().join(",") !== "origin,slug") return null;
      const { slug, origin } = entry as { slug: unknown; origin: unknown };
      const approved = approvedHttpsOrigin(origin);
      if (typeof slug !== "string" || !slugPattern.test(slug) || !approved || mappings.has(slug) || origins.has(approved)) return null;
      mappings.set(slug, approved);
      origins.add(approved);
    }
    return mappings;
  } catch { return null; }
}

export function campaignPublicLink(slug: string, persisted: boolean, preview: boolean, options?: {
  platformOrigin: string | null; approvedOrigins?: string;
}): string | null {
  if (preview || !slugPattern.test(slug)) return null;
  const platform = approvedHttpsOrigin(options ? options.platformOrigin : getPublicOrigin());
  const mappings = approvedCampaignOrigins(options ? options.approvedOrigins : process.env.FF_APPROVED_CAMPAIGN_ORIGINS, platform);
  // Invalid custom configuration does not change the known platform destination.
  const origin = (persisted ? mappings?.get(slug) : undefined) ?? platform;
  return origin ? `${origin}/c/${slug}` : null;
}

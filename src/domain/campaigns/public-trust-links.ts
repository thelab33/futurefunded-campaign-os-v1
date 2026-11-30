/** Presentation-only validation. An upstream server must establish publication approval. */
export function publicContactEmail(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 254) return null;
  if (!/^[A-Za-z0-9_+.-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(value)) return null;
  const [local, host] = value.split("@");
  if (local.length > 64 || local.startsWith(".") || local.endsWith(".") || local.includes("..") ||
      host.split(".").some(label => label.startsWith("-") || label.endsWith("-"))) return null;
  return value;
}

export function publicSponsorInquiryUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048 || /[\s\u0000-\u001f\u007f\\]/u.test(value)) return null;
  if (!/^https:\/\//i.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || !url.hostname) return null;
    return url.href;
  } catch { return null; }
}

export function sponsorshipMailto(email: unknown, organization: string): string | null {
  const safe = publicContactEmail(email);
  if (!safe || /[\r\n]/.test(organization)) return null;
  return `mailto:${safe}?subject=${encodeURIComponent(`Sponsorship inquiry — ${organization}`)}`;
}

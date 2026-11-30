export type RecognitionFields = { name: string; url: string | null };
export type RecognitionSettings = {
  revision: number;
  draft: RecognitionFields | null;
  approved: RecognitionFields | null;
  eligible: boolean;
  draftLogo: string | null;
  approvedLogo: string | null;
};
export type RecognitionMutation =
  | { action: "save"; revision: number; draft: RecognitionFields }
  | { action: "approve"; revision: number; permission: true }
  | { action: "withdraw"; revision: number };
export function validRecognitionId(id: string): boolean {
  return /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id);
}
export function recognitionFields(input: unknown): RecognitionFields | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const v = input as Record<string, unknown>;
  if (Object.keys(v).some(k => k !== "name" && k !== "url")) return null;
  if (typeof v.name !== "string" || /[\u0000-\u001f\u007f@<>]/.test(v.name)) return null;
  const name = v.name.trim();
  if (!name || name.length > 120) return null;
  if (v.url === null || v.url === "") return { name, url: null };
  if (typeof v.url !== "string" || v.url.length > 1024 || /[\s\\\u0000-\u001f\u007f]/.test(v.url)) return null;
  try {
    const u = new URL(v.url);
    // A public website link, not a remote fetch or media upload.
    if (u.protocol !== "https:" || u.username || u.password || u.port || u.search || u.hash ||
        !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(u.hostname) ||
        /\.(?:local|localhost|internal|test|onion)$/i.test(u.hostname)) return null;
    return { name, url: u.href };
  } catch { return null; }
}
export function validateRecognitionMutation(v: Record<string, unknown>): RecognitionMutation | null {
  if (typeof v.revision !== "number" || !Number.isInteger(v.revision) || v.revision < 0 || v.revision >= 2147483647) return null;
  if (v.action === "save" && Object.keys(v).every(k => ["action","revision","draft"].includes(k))) {
    const draft = recognitionFields(v.draft);
    return draft ? {action:"save",revision:v.revision,draft} : null;
  }
  if (v.action === "approve" && v.permission === true && Object.keys(v).every(k => ["action","revision","permission"].includes(k))) return {action:"approve",revision:v.revision,permission:true};
  if (v.action === "withdraw" && Object.keys(v).every(k => ["action","revision"].includes(k))) return {action:"withdraw",revision:v.revision};
  return null;
}

/** Uploaded bytes are normalized server-side, never supplied through JSON recognition mutations. */
export const sponsorLogoLimit = 1024 * 1024;
export function logoRevision(value: string | null): number | null {
  if (value === null || !/^(0|[1-9]\d{0,9})$/.test(value)) return null;
  const revision = Number(value);
  return revision < 2147483647 ? revision : null;
}
export function sponsorLogoUrl(slug: string, key: string, asset: string) {
  return `/api/campaigns/${encodeURIComponent(slug)}/sponsor-logo/${encodeURIComponent(key)}/${encodeURIComponent(asset)}`;
}

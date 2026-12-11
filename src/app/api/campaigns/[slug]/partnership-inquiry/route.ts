import { canonicalInquiryRequestAllowed } from "@/server/organizer/publication-policy";
import { productionSponsorshipEnabled } from "@/server/organizer/production-sponsorship-policy";
import { authorizedOrganizerRuntime } from "@/server/organizer/authorized-runtime";
import { localInquiryConfigured, submitLocalInquiry } from "@/server/organizer/public-partnership-inquiry";
import { hostedPublicOperationsEnabled } from "@/server/organizer/hosted-public-policy";
import { hostedOrganizerPreviewConfig } from "@/server/organizer/hosted-preview-config";
export const runtime = "nodejs";

const limit = 8192;
class InquiryBodyTooLarge extends Error {}
function reply(status: number, ok = false) {
  return Response.json({ ok }, { status, headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "60" } : {}) } });
}
async function boundedJson(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("body");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let total = 0, body = "";
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > limit) { await reader.cancel().catch(() => undefined); throw new InquiryBodyTooLarge(); }
      body += decoder.decode(part.value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } finally { reader.releaseLock(); }
}
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!localInquiryConfigured(slug)) return reply(403);
  const production=productionSponsorshipEnabled(slug);
  const hosted=hostedPublicOperationsEnabled(slug);
  const localOrigin = canonicalInquiryRequestAllowed(slug, request.headers)
    ? "http://127.0.0.1:3400"
    : process.env.BETTER_AUTH_URL;
  const origin = production ? authorizedOrganizerRuntime()?.origin
    : hosted ? hostedOrganizerPreviewConfig()?.origin : localOrigin;
  if (!origin || request.headers.get("origin") !== origin || request.headers.get("host") !== new URL(origin).host ||
      (request.headers.has("x-forwarded-host") && request.headers.get("x-forwarded-host") !== new URL(origin).host) ||
      (request.headers.has("x-forwarded-proto") && request.headers.get("x-forwarded-proto") !== (hosted || production ? "https" : "http")) || request.headers.get("sec-fetch-site")==="cross-site") return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply(415);
  if (Number(request.headers.get("content-length") ?? 0) > limit) return reply(413);
  let value: unknown;
  try { value = await boundedJson(request); } catch (error) { return reply(error instanceof InquiryBodyTooLarge ? 413 : 400); }
  try {
    const result = await submitLocalInquiry(slug, value);
    return result === "saved" ? reply(200, true) : reply(result === "invalid" ? 422 : result === "limited" ? 429 : 403);
  } catch { return reply(503); }
}

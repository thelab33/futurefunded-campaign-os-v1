import { isMediaSlot } from "@/domain/organizer/campaign-media";
import { readApprovedCampaignMedia } from "@/server/campaigns/public-resolution";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string; slot: string }> }) {
  const { slug, slot } = await params;
  const revision = new URL(request.url).searchParams.get("revision") ?? "";
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  if (!isMediaSlot(slot) || !/^\d{1,10}$/.test(revision)) return new Response(null, { status: 404, headers });
  try {
    const bytes = await readApprovedCampaignMedia(slug, slot, Number(revision));
    if (!bytes) return new Response(null, { status: 404, headers });
    return new Response(new Uint8Array(bytes), { headers: { ...headers, "Content-Type": "image/webp" } });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}

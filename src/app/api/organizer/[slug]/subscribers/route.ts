import { authorizeStudio, studioResponse, studioError } from "@/server/organizer/studio-http";
import { privateTrustEnabled } from "@/server/organizer/campaign-trust";
import { readSubscriberSummary } from "@/server/organizer/subscriber-summary";
export async function GET(_request: Request, { params }: { params: Promise<{slug: string}> }) {
  try {
    const { slug } = await params;
    if (!privateTrustEnabled()) return studioResponse({ error: "Subscriber summary unavailable." }, 404);
    const { principal, error } = await authorizeStudio(slug);
    if (!principal) return error;
    if (principal.role !== "owner" || slug !== "connect-atx-elite") return studioResponse({ error: "Access denied." }, 403);
    return studioResponse(await readSubscriberSummary(slug, principal.actor));
  } catch (error) { return studioError(error); }
}

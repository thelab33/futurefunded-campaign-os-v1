import { productionInvitationDirectory } from "@/server/organizer/production-invitation-policy";
import { hostedPublicOperationsEnabled } from "@/server/organizer/hosted-public-policy";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { requireOrganizerPrincipal } from "@/server/organizer/studio-session";
import { parseMutation, studioResponse } from "@/server/organizer/studio-http";
import {
  revokeOrganizerInvitation,
  InvitationRevocationError,
} from "@/server/organizer/invitation-revocation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ slug: string; id: string }> };
const SLUG = /^[a-z0-9][a-z0-9-]{1,79}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Development-only revocation. Safe even when new issuance is disabled. */
export async function POST(request: Request, context: Context) {
  const scope=await context.params;
  if (!productionInvitationDirectory()&&!hostedPublicOperationsEnabled(scope.slug)&&(process.env.NODE_ENV !== "development" ||
      process.env.FF_DEVELOPMENT_STUDIO !== "1")) {
    return studioResponse({ error: "Invitation management unavailable." }, 503);
  }
  try {
    const { slug, id } = await context.params;
    if (!SLUG.test(slug) || !UUID.test(id)) {
      return studioResponse({ error: "Invalid invitation." }, 400);
    }
    const principal = await requireOrganizerPrincipal(slug);
    if (!principal || principal.role !== "owner") {
      return studioResponse({ error: "Owner access required." }, 403);
    }
    // Requires an exact same-origin JSON mutation; no client-supplied actors.
    const input = await parseMutation(request);
    if (!input || Object.keys(input).length !== 0) {
      return studioResponse({ error: "Invalid request." }, 400);
    }
    const result = await revokeOrganizerInvitation(
      getOrganizerDispatchDatabase(), slug, id, principal.actor.subject,
    );
    return studioResponse({ success: true, ...result });
  } catch (error) {
    if (error instanceof InvitationRevocationError) {
      return studioResponse({ error: "Invitation unavailable for revocation." }, 409);
    }
    console.error("Organizer invitation revocation unavailable.");
    return studioResponse({ error: "Invitation operation unavailable." }, 503);
  }
}

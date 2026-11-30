import { studioResponse } from "@/server/organizer/studio-http";
import { readMemberDirectory } from "@/server/organizer/owner-directory";
import { readVerifiedOrganizerIdentity } from "@/server/organizer/studio-session";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";

export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{ slug: string }>;
};

const VALID_SLUG = /^[a-z0-9][a-z0-9-]{1,79}$/;

export async function GET(_request: Request, context: Context) {
  const { slug } = await context.params;

  if (!VALID_SLUG.test(slug)) {
    return studioResponse({ error: "Invalid campaign." }, 400);
  }

  try {
    const identity = await readVerifiedOrganizerIdentity();
    if (!identity) return studioResponse({ error: "Access denied." }, 403);

    const { members, role } = await readMemberDirectory(getOrganizerDispatchDatabase(), slug, identity.actor);
    if (!role) return studioResponse({ error: "Access denied." }, 403);
    if (!members) return studioResponse({ error: "Owner permission required." }, 403);

    return studioResponse({ members, currentRole: role });
  } catch {
    return studioResponse({ error: "Organizer directory unavailable." }, 503);
  }
}

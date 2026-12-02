import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { OrganizerDispatchStore } from "@/server/organizer/dispatch-store";
import { authorizeStudio, parseMutation, studioError, studioResponse } from "@/server/organizer/studio-http";
import { localDispatchRequestAllowed, publicDispatchPublishingEnabled } from "@/server/organizer/publication-policy";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ slug: string; id: string }> };
export async function PATCH(request: Request, context: Context) {
  const { slug, id } = await context.params;
  const input = await parseMutation(request);
  if (!input) return studioResponse({ error: "Invalid or cross-origin request." }, 400);
  try {
    const { principal, error } = await authorizeStudio(slug);
    if (error || !principal) return error!;
    const store = new OrganizerDispatchStore(getOrganizerDispatchDatabase());
    const version = await store.editDraft(slug, id, principal.actor, input.version, input);
    return studioResponse({ version });
  } catch (error) { return studioError(error); }
}
export async function POST(request: Request, context: Context) {
  const { slug, id } = await context.params;
  const input = await parseMutation(request);
  if (!input || (input.action !== "publish" && input.action !== "unpublish" && input.action !== "approve_local"))
    return studioResponse({ error: "Invalid or cross-origin request." }, 400);
  try {
    const { principal, error } = await authorizeStudio(slug);
    if (error || !principal) return error!;
    if (principal.role === "editor") return studioResponse({ error: "Publisher permission is required." }, 403);
    if (input.action === "publish" && process.env.VERCEL_ENV === "production" && input.permission !== true)
      return studioResponse({ error: "Explicit public disclosure permission is required." }, 422);
    if (input.action === "publish" && !publicDispatchPublishingEnabled(slug))
      return studioResponse({ error: "Public publishing is disabled for this campaign." }, 403);
    const store = new OrganizerDispatchStore(getOrganizerDispatchDatabase());
    const local = localDispatchRequestAllowed(slug, request.headers);
    if (input.action === "approve_local" && (!local || input.permission !== true))
      return studioResponse({ error: "Explicit local publication permission is required." }, local ? 422 : 403);
    const version = local && input.action !== "publish"
      ? await store.setLocalPublication(slug, id, principal.actor, input.version, input.action === "approve_local")
      : await store.setPublication(slug, id, principal.actor, input.version, input.action === "publish", input.permission === true);
    return studioResponse({ version });
  } catch (error) { return studioError(error); }
}

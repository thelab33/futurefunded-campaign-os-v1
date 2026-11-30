import { isMediaSlot } from "@/domain/organizer/campaign-media";
import { cleanPrivateMedia, deliverPrivateMedia, mutatePrivateMedia, readPrivateMedia } from "@/server/organizer/campaign-media-draft";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { OrganizerAccessError } from "@/server/organizer/dispatch-store";
import { MediaInputError, normalizePrivateImage } from "@/server/organizer/media-image";
import { getPrivateMediaStorage, mediaIdPattern } from "@/server/organizer/media-storage";
import { authorizeStudio, requireSameOrigin, studioError, studioResponse } from "@/server/organizer/studio-http";

export const runtime = "nodejs";
type Context = { params: Promise<{ slug: string; slot: string }> };

async function scopeFor(context: Context) {
  const { slug, slot } = await context.params;
  if (!isMediaSlot(slot)) return { error: studioResponse({ error: "Unknown media slot." }, 404) };
  const { principal, error } = await authorizeStudio(slug);
  if (!principal) return { error };
  const storage = await getPrivateMediaStorage();
  if (!storage) return { error: studioResponse({ error: "Private media storage is unavailable." }, 503) };
  return { scope: { db: getOrganizerDispatchDatabase(), slug, slot, actor: principal.actor }, storage };
}

export async function GET(request: Request, context: Context) {
  try {
    const configured = await scopeFor(context);
    if (!configured.scope) return configured.error;
    const { scope, storage } = configured;
    const id = new URL(request.url).searchParams.get("asset");
    if (id === null) return studioResponse(await readPrivateMedia(scope));
    const bytes = mediaIdPattern.test(id) ? await deliverPrivateMedia(scope, storage, id) : null;
    if (!bytes) return studioResponse({ error: "Image unavailable." }, 404);
    return new Response(new Uint8Array(bytes), { headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    } });
  } catch (error) { return studioError(error); }
}

function description(request: Request, slot: string) {
  const encoded = request.headers.get("x-media-alt") ?? "";
  const alt = decodeURIComponent(encoded).trim().normalize("NFC");
  if (!alt || alt.length > 180 || /[\p{Cc}\p{Bidi_Control}]/u.test(alt)) {
    throw new MediaInputError("Enter an image description of 1–180 characters.", 422);
  }
  function coordinate(axis: string) {
    const raw = request.headers.get("x-media-focal-" + axis) ?? "50";
    if (!/^\d{1,3}$/.test(raw) || Number(raw) > 100) {
      throw new MediaInputError("Focal point values must be whole numbers from 0 to 100.", 422);
    }
    return Number(raw);
  }
  return { alt, focalX: slot === "hero" ? coordinate("x") : 50, focalY: slot === "hero" ? coordinate("y") : 50 };
}

async function mutate(request: Request, context: Context, action: "replace" | "describe" | "remove" | "cleanup") {
  try {
    const configured = await scopeFor(context);
    if (!configured.scope) return configured.error;
    const { scope, storage } = configured;
    if (!requireSameOrigin(request)) return studioResponse({ error: "Invalid request origin." }, 400);
    if (action === "cleanup") {
      const failed = await cleanPrivateMedia(scope, storage, scope.slot);
      return studioResponse({ cleanupPending: failed > 0 });
    }
    const rawRevision = request.headers.get("x-media-revision") ?? "";
    const saveId = request.headers.get("x-media-save-id") ?? "";
    const expected = Number(rawRevision);
    if (!/^\d{1,10}$/.test(rawRevision) || expected >= 2147483647 || !mediaIdPattern.test(saveId)) {
      return studioResponse({ error: "A valid media revision and save ID are required." }, 400);
    }
    const mediaDescription = action !== "remove" ? description(request, scope.slot) : undefined;
    const revision = await mutatePrivateMedia(scope, storage, action === "replace"
      ? { expected, saveId, action, description: mediaDescription!, image: await normalizePrivateImage(request, scope.slot) }
      : action === "describe" ? { expected, saveId, action, description: mediaDescription! }
      : { expected, saveId, action });
    const cleanupPending = await cleanPrivateMedia(scope, storage, scope.slot).then(
      failed => failed > 0,
      () => true,
    );
    return studioResponse({ revision, cleanupPending });
  } catch (error) {
    if (error instanceof URIError) return studioResponse({ error: "Invalid image description encoding." }, 422);
    if (error instanceof MediaInputError) return studioResponse({ error: error.message }, error.status);
    if (error instanceof OrganizerAccessError && error.code === "conflict") {
      return studioResponse({ error: "Media changed. Reload the current revision before retrying." }, 409);
    }
    return studioError(error);
  }
}

export const PUT = (request: Request, context: Context) => mutate(request, context, "replace");
export const PATCH = (request: Request, context: Context) => mutate(request, context, "describe");
export const DELETE = (request: Request, context: Context) => mutate(request, context, "remove");
export const POST = (request: Request, context: Context) => mutate(request, context, "cleanup");

import { authorizedOrganizerRuntime } from "@/server/organizer/authorized-runtime";
import { toNextJsHandler } from "better-auth/next-js";
import { getOrganizerAuth, organizerAuthConfigured } from "@/lib/organizer-auth";
import { studioResponse } from "@/server/organizer/studio-http";

import { hostedOrganizerRequestAllowed } from "@/server/organizer/hosted-preview-config";

function hostedRequestDenied(request: Request) {
  const config = authorizedOrganizerRuntime();
  return config !== null && !hostedOrganizerRequestAllowed(request.headers, config.origin);
}

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  if (!organizerAuthConfigured()) return studioResponse({ error: "Organizer sign-in is not enabled." }, 503);
  if (hostedRequestDenied(request)) return studioResponse({ error: "Organizer origin unavailable." }, 403);
  return toNextJsHandler(getOrganizerAuth()).GET(request);
}
export async function POST(request: Request) {
  if (!organizerAuthConfigured()) return studioResponse({ error: "Organizer sign-in is not enabled." }, 503);
  if (hostedRequestDenied(request)) return studioResponse({ error: "Organizer origin unavailable." }, 403);
  return toNextJsHandler(getOrganizerAuth()).POST(request);
}

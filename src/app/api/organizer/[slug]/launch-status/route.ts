import { authorizeStudio, studioResponse } from "@/server/organizer/studio-http";
import { productionOrganizerRuntimeConfig } from "@/server/organizer/production-config";
import { hostedOrganizerRequestAllowed } from "@/server/organizer/hosted-preview-config";
import { readProductionLaunchStatus } from "@/server/organizer/production-launch-status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const config = productionOrganizerRuntimeConfig();
    if (!config || !hostedOrganizerRequestAllowed(request.headers, config.origin)) return studioResponse({ error: "Unavailable." }, 404);
    const { slug } = await params;
    const access = await authorizeStudio(slug);
    if (access.error) return access.error;
    if (access.principal?.role !== "owner") return studioResponse({ error: "Access denied." }, 403);
    const report = await readProductionLaunchStatus(slug);
    return report ? studioResponse(report) : studioResponse({ error: "Unavailable." }, 404);
  } catch {
    return studioResponse({ error: "Launch status is temporarily unavailable." }, 503);
  }
}

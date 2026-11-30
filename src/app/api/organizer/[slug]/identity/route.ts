import { readStudioCampaign } from "@/server/campaigns/public-resolution";
import { campaignCopyDefaults } from "@/domain/organizer/campaign-copy";
import { OrganizerAccessError } from "@/server/organizer/dispatch-store";
import { readCampaignCopyDraft, saveCampaignCopyDraft, validateCampaignCopy } from "@/server/organizer/campaign-copy-draft";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { authorizeStudio, parseMutation, studioError, studioResponse } from "@/server/organizer/studio-http";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const { principal, error } = await authorizeStudio(slug);
    if (!principal) return error;
    const source = await readStudioCampaign(slug, principal.actor);
    if (!source) return studioResponse({ error: "Campaign unavailable." }, 404);
    const draft = await readCampaignCopyDraft(getOrganizerDispatchDatabase(), slug, principal.actor);
    return studioResponse(draft ?? { ...campaignCopyDefaults(source), revision: 0 });
  } catch (error) {
    return studioError(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const { principal, error } = await authorizeStudio(slug);
    if (!principal) return error;
    if (!await readStudioCampaign(slug, principal.actor)) return studioResponse({ error: "Campaign unavailable." }, 404);
    const input = await parseMutation(request);
    if (!input) return studioResponse({ error: "Invalid draft request." }, 400);
    const draft = validateCampaignCopy(input);
    if ("error" in draft) return studioResponse(draft, 422);
    return studioResponse(await saveCampaignCopyDraft(getOrganizerDispatchDatabase(), slug, principal.actor, draft));
  } catch (error) {
    if (error instanceof OrganizerAccessError && error.code === "conflict") {
      return studioResponse({ code: "revision_conflict", error: "The saved draft has changed." }, 409);
    }
    return studioError(error);
  }
}

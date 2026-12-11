import { readPrivateMedia } from "@/server/organizer/campaign-media-draft";
import { readStudioCampaign } from "@/server/campaigns/public-resolution";
import { campaignBrandDefaults } from "@/domain/organizer/campaign-brand";
import { OrganizerAccessError } from "@/server/organizer/dispatch-store";
import { readCampaignBrandDraft, saveCampaignBrandDraft, validateCampaignBrand } from "@/server/organizer/campaign-brand-draft";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { authorizeStudio, parseMutation, studioError, studioResponse } from "@/server/organizer/studio-http";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const { principal, error } = await authorizeStudio(slug);
    if (!principal) return error;
    const source = await readStudioCampaign(slug, principal.actor);
    if (!source) return studioResponse({ error: "Campaign unavailable." }, 404);
    const draft = await readCampaignBrandDraft(getOrganizerDispatchDatabase(), slug, principal.actor);
    return studioResponse(draft ?? { ...campaignBrandDefaults(source), revision: 0 });
  } catch (error) {
    return studioError(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const { principal, error } = await authorizeStudio(slug);
    if (!principal) return error;
    const source = await readStudioCampaign(slug, principal.actor);
    if (!source) return studioResponse({ error: "Campaign unavailable." }, 404);
    const input = await parseMutation(request);
    if (!input) return studioResponse({ error: "Invalid draft request." }, 400);
    const db = getOrganizerDispatchDatabase();
    const hasMark = Boolean(source.media?.logo) || (input.mark === "campaign" && slug !== "connect-atx-elite" && Boolean((await readPrivateMedia({ db, slug, actor: principal.actor })).logo.asset));
    const draft = validateCampaignBrand(input, hasMark);
    if ("error" in draft) return studioResponse(draft, 422);
    return studioResponse(await saveCampaignBrandDraft(getOrganizerDispatchDatabase(), slug, principal.actor, draft));
  } catch (error) {
    if (error instanceof OrganizerAccessError && error.code === "conflict") {
      return studioResponse({ code: "revision_conflict", error: "The saved draft has changed." }, 409);
    }
    return studioError(error);
  }
}

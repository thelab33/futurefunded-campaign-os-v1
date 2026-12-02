import { readStudioCampaign } from "@/server/campaigns/public-resolution";
import { validateTrustMutation } from "@/domain/organizer/campaign-trust";
import { campaignTrustEnabled, trustActionAllowed, readTrustSettings, mutateTrustSettings, TrustApprovalError } from "@/server/organizer/campaign-trust";
import { authorizeStudio, parseMutation, studioError, studioResponse } from "@/server/organizer/studio-http";
type Context = { params: Promise<{ slug: string }> };
export async function GET(_request: Request, { params }: Context) {
  const { slug } = await params;
  try {
    if (!campaignTrustEnabled(slug)) return studioResponse({ error: "Trust configuration unavailable." }, 404);
    const { principal, error } = await authorizeStudio(slug);
    if (!principal) return error;
    if (principal.role !== "owner" || !await readStudioCampaign(slug, principal.actor)) return studioResponse({ error: "Access denied." }, 403);
    return studioResponse(await readTrustSettings(slug, principal.actor));
  } catch (error) { return studioError(error); }
}
export async function PATCH(request: Request, { params }: Context) {
  const { slug } = await params;
  try {
    if (!campaignTrustEnabled(slug)) return studioResponse({ error: "Trust configuration unavailable." }, 404);
    const { principal, error } = await authorizeStudio(slug);
    if (!principal) return error;
    if (principal.role !== "owner" || !await readStudioCampaign(slug, principal.actor)) return studioResponse({ error: "Access denied." }, 403);
    const raw = await parseMutation(request);
    if (!raw) return studioResponse({ error: "Invalid request or origin." }, 400);
    const input = validateTrustMutation(raw);
    if (!input) return studioResponse({ error: "Check the contact, inquiry address and saved revision." }, 422);
    if (!trustActionAllowed(input.action, process.env, slug)) return studioResponse({ error: "Public disclosure is not enabled for this campaign." }, 403);
    return studioResponse(await mutateTrustSettings(slug, principal.actor, input));
  } catch (error) {
    if (error instanceof TrustApprovalError) return studioResponse({ error: "Save at least one valid contact. Inquiry URLs must use a configured, approved origin." }, 422);
    return studioError(error);
  }
}

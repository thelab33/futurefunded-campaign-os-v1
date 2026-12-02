import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { ConfigurationInputError, readPrivateConfiguration, saveConfiguration, setConfigurationVisibility } from "@/server/organizer/campaign-configuration";
import { authorizeStudio, parseMutation, studioError, studioResponse } from "@/server/organizer/studio-http";

import { productionCampaignOperationEnabled } from "@/server/organizer/production-publication-policy";
import { hostedOrganizerPreviewConfig } from "@/server/organizer/hosted-preview-config";
import { hostedPublicOperationsEnabled } from "@/server/organizer/hosted-public-policy";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const { principal, error } = await authorizeStudio(slug);
    if (!principal) return error;
    const result = await readPrivateConfiguration(getOrganizerDispatchDatabase(), slug, principal.actor);
    return result ? studioResponse(result) : studioResponse({ error: "Campaign unavailable." }, 404);
  } catch (error) { return studioError(error); }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const { principal, error } = await authorizeStudio(slug);
    if (!principal) return error;
    const input = await parseMutation(request);
    if (!input || !Number.isSafeInteger(input.revision) || (input.revision as number) < 1)
      return studioResponse({ error: "Invalid configuration request." }, 400);
    const revision = input.revision as number;
    if (input.action === "save") {
      const fields = input.fields;
      if (!fields || typeof fields !== "object" || Array.isArray(fields))
        return studioResponse({ error: "Invalid configuration request." }, 400);
      if (Object.keys(fields).some(key => !["campaignName", "headline", "summary", "goalCents"].includes(key)))
        return studioResponse({ error: "Unknown configuration field." }, 422);
      return studioResponse(await saveConfiguration(getOrganizerDispatchDatabase(), slug, principal.actor, revision, fields));
    }
    if (input.action === "publish" || input.action === "withdraw") {
      if (process.env.VERCEL_ENV === "production" && input.action === "publish" &&
          !productionCampaignOperationEnabled(slug, "publication"))
        return studioResponse({error:"Production publication is not enabled for this campaign."},403);
      if(hostedOrganizerPreviewConfig()&&!hostedPublicOperationsEnabled(slug))return studioResponse({error:"Publication is not enabled for this campaign in Preview."},403);
      if (input.action === "withdraw")
        return studioResponse(await setConfigurationVisibility(getOrganizerDispatchDatabase(), slug, principal.actor, revision, "private"));
      const { copyRevision, brandRevision } = input;
      if (typeof copyRevision !== "number" || !Number.isSafeInteger(copyRevision) || copyRevision < 0 ||
          typeof brandRevision !== "number" || !Number.isSafeInteger(brandRevision) || brandRevision < 0)
        return studioResponse({ error: "Review the saved story and brand before publishing." }, 400);
      const { logoRevision, heroRevision } = input;
      let media;
      if (logoRevision !== undefined || heroRevision !== undefined) {
        if (input.disclosureApproved !== true || typeof logoRevision !== "number" || !Number.isSafeInteger(logoRevision) || logoRevision < 0 ||
            typeof heroRevision !== "number" || !Number.isSafeInteger(heroRevision) || heroRevision < 0)
          return studioResponse({ error: "Review the saved images before publishing." }, 400);
        media = { logo: logoRevision, hero: heroRevision };
      }
      return studioResponse(await setConfigurationVisibility(getOrganizerDispatchDatabase(), slug, principal.actor, revision,
        "published", { copy: copyRevision, brand: brandRevision, media }));
    }
    return studioResponse({ error: "Invalid configuration request." }, 400);
  } catch (error) {
    if (error instanceof ConfigurationInputError) return studioResponse({ error: "Enter valid campaign details." }, 422);
    return studioError(error);
  }
}

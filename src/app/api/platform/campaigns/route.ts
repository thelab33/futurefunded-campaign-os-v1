import { parseNewOrganizationCampaign } from "@/domain/organizer/provisioning";
import { organizerSubject } from "@/lib/organizer-identity";
import { currentOperator } from "@/server/platform/operator-auth";
import { operatorEmail, operatorOrigin } from "@/server/platform/operator-config";
import { getProvisioningDatabase } from "@/server/organizer/provisioning-database";
import { provisionPrivateCampaign, ProvisioningInputError } from "@/server/organizer/provisioning";
import { parseMutation, studioError, studioResponse } from "@/server/organizer/studio-http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const operator = await currentOperator();
    if (!operator) return studioResponse({ error: "Access denied." }, 403);
    const input = await parseMutation(request, operatorOrigin);
    if (!input) return studioResponse({ error: "Invalid provisioning request." }, 400);
    const campaign = parseNewOrganizationCampaign(input);
    const owner = operatorEmail(input.ownerEmail);
    if (!campaign || !owner || Object.keys(input).some(key => key !== "ownerEmail" && !Object.hasOwn(campaign, key)))
      return studioResponse({ error: "Invalid campaign details." }, 422);
    return studioResponse(await provisionPrivateCampaign(getProvisioningDatabase(), campaign, owner, organizerSubject(operator.email)), 201);
  } catch (error) {
    if (error instanceof ProvisioningInputError) return studioResponse({ error: "The campaign could not be provisioned." }, 422);
    return studioError(error);
  }
}

import { acceptanceSlug, hostedInvitationsEnabled, hostedPublicOperationsEnabled } from "@/server/organizer/hosted-public-policy";
import { headers } from "next/headers";

import {
  getOrganizerAuth,
  organizerAuthConfigured,
} from "@/lib/organizer-auth";

import {
  getOrganizerDispatchDatabase,
} from "@/server/organizer/dispatch-database";

import {
  acceptOrganizerInvitation,
  InvitationAcceptanceError,
} from "@/server/organizer/invitation-acceptance";

import {
  parseMutation,
  studioResponse,
} from "@/server/organizer/studio-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  // Development-only until production authority is certified.
  if (
    (!hostedInvitationsEnabled(acceptanceSlug)&&(process.env.NODE_ENV !== "development" ||
    process.env.FF_DEVELOPMENT_STUDIO !== "1")) ||
    !organizerAuthConfigured()
  ) {
    return studioResponse(
      { error: "Invitation acceptance unavailable." },
      503
    );
  }

  // Existing parser enforces same-origin JSON mutations.
  const input = await parseMutation(request);

  if (
    !input ||
    Object.keys(input).length !== 1 ||
    typeof input.token !== "string"
  ) {
    return studioResponse(
      { error: "Invalid invitation request." },
      400
    );
  }

  try {
    const session = await getOrganizerAuth().api.getSession({
      headers: await headers(),
    });

    // Invited users are not members yet.
    // Require verified identity, not existing membership.
    if (
      !session?.user ||
      session.user.emailVerified !== true ||
      !session.user.email
    ) {
      return studioResponse(
        { error: "Verified sign-in required." },
        403
      );
    }

    const result = await acceptOrganizerInvitation(
      getOrganizerDispatchDatabase(),
      input.token,
      {
        email: session.user.email,
        emailVerified: true,
      },
      process.env.NODE_ENV === "production" ? hostedPublicOperationsEnabled : undefined
    );

    return studioResponse({
      success: true,
      campaignSlug: result.campaignSlug,
      role: result.role,
    });
  } catch (error) {
    if (error instanceof InvitationAcceptanceError) {
      return studioResponse(
        { error: "Invitation invalid or unavailable." },
        400
      );
    }

    // Never log invitation tokens or session details.
    console.error(
      "Organizer invitation acceptance failed."
    );

    return studioResponse(
      { error: "Invitation acceptance unavailable." },
      503
    );
  }
}

import { invitationEnabled, invitationRecipientAllowed, productionInvitationDirectory } from "@/server/organizer/production-invitation-policy";
import { hostedPrivateOperationsEnabled } from "@/server/organizer/commercial-preview-policy";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { readInvitationDirectory } from "@/server/organizer/owner-directory";
import { readVerifiedOrganizerIdentity, requireOrganizerPrincipal } from "@/server/organizer/studio-session";
import { parseMutation, studioResponse } from "@/server/organizer/studio-http";
import { normalizeInvitationEmail } from "@/server/organizer/invitation-token";
import {
  issueOrganizerInvitation,
  InvitationIssuanceError,
  type InvitationRole,
} from "@/server/organizer/invitation-issuance";

/**
 * V1.5D7 — OWNER invitation API, DEVELOPMENT ONLY.
 *
 * GET: owner-only invitation directory, no tokens or hashes.
 * POST: feature-flagged atomic issuance into the encrypted outbox.
 *
 * IMPORTANT: POST does not send mail. The delivery worker and operational
 * safeguards are a separately gated release. Do NOT enable the issuance
 * feature flags before that release is certified.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ slug: string }> };
const CAMPAIGN = /^[a-z0-9][a-z0-9-]{1,79}$/;
const ROLES: readonly InvitationRole[] = ["owner", "publisher", "editor"];

function developmentOnly(): boolean {
  return process.env.NODE_ENV === "development" &&
    process.env.FF_DEVELOPMENT_STUDIO === "1";
}

function issuanceEnabled(): boolean {
  // Default-closed until delivery, revoke, sign-in and browser gates pass.
  return process.env.FF_DEV_INVITATION_ISSUANCE === "1" &&
    process.env.FF_DEV_INVITED_SIGNIN === "1" &&
    /^[0-9a-fA-F]{64}$/.test(process.env.FF_DEV_INVITATION_SEAL_KEY_HEX ?? "");
}

export async function GET(_request: Request, context: Context) {
  if (!developmentOnly() && !hostedPrivateOperationsEnabled() && !productionInvitationDirectory()) {
    return studioResponse({ error: "Invitation management unavailable." }, 503);
  }
  try {
    const { slug } = await context.params;
    if (!CAMPAIGN.test(slug)) {
      return studioResponse({ error: "Invalid campaign." }, 400);
    }

    const identity = await readVerifiedOrganizerIdentity();
    if (!identity) return studioResponse({ error: "Owner access required." }, 403);

    const invitations = await readInvitationDirectory(getOrganizerDispatchDatabase(), slug, identity.actor);
    if (!invitations) return studioResponse({ error: "Owner access required." }, 403);

    return studioResponse({ invitations });
  } catch {
    // No SQL, recipient details or credential information in error logs.
    console.error("Organizer invitation directory unavailable.");
    return studioResponse({ error: "Invitation directory unavailable." }, 503);
  }
}

export async function POST(request: Request, context: Context) {
  const {slug:requested}=await context.params;
  const hosted=invitationEnabled(requested);
  if (!hosted && (!developmentOnly() || !issuanceEnabled())) {
    return studioResponse({ error: "Invitation issuance unavailable." }, 503);
  }

  try {
    const { slug } = await context.params;
    if (!CAMPAIGN.test(slug)) {
      return studioResponse({ error: "Invalid campaign." }, 400);
    }

    // Resolve campaign-specific owner authority from the trusted session.
    const principal = await requireOrganizerPrincipal(slug);
    if (!principal || principal.role !== "owner") {
      return studioResponse({ error: "Owner access required." }, 403);
    }

    // Existing parser enforces an exact configured origin and JSON body limit.
    const input = await parseMutation(request);
    if (!input) {
      return studioResponse({ error: "Invalid request." }, 400);
    }
    const keys = Object.keys(input);
    if (keys.length !== 2 || !keys.includes("email") || !keys.includes("role")) {
      return studioResponse({ error: "Invalid invitation request." }, 422);
    }
    const email = normalizeInvitationEmail(input.email);
    const role = input.role;
    if (!email || typeof role !== "string" ||
        !ROLES.includes(role as InvitationRole)) {
      return studioResponse({ error: "Invalid invitation request." }, 422);
    }

    if(hosted&&!invitationRecipientAllowed(email))return studioResponse({error:"Test recipient not approved."},403);
    const result = await issueOrganizerInvitation(
      getOrganizerDispatchDatabase(),
      {
        campaignSlug: slug,
        issuerSubject: principal.actor.subject,
        recipientEmail: email,
        role: role as InvitationRole,
      },
    );

    // Service return also includes a raw token. It must NEVER be serialized.
    return studioResponse({
      queued: true,
      invitationId: result.id,
      role: result.role,
      expiresAt: result.expiresAt,
    }, 202);
  } catch (error) {
    if (error instanceof InvitationIssuanceError) {
      return studioResponse({ error: "Invitation cannot be issued." }, 409);
    }
    console.error("Organizer invitation issuance unavailable.");
    return studioResponse({ error: "Invitation issuance unavailable." }, 503);
  }
}

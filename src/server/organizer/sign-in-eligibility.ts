import "server-only";
import { productionInvitationsEnabled } from "./production-invitation-policy";
import { pendingEnrollment } from "@/server/platform/enrollment";
import { acceptanceSlug, hostedInvitationsEnabled, acceptanceRecipient } from "./hosted-public-policy";

import { organizerSubject } from "@/lib/organizer-identity";
import { getOrganizerDispatchDatabase } from "./dispatch-database";
import { normalizeInvitationEmail } from "./invitation-token";
import { authorizedOrganizerRuntime } from "./authorized-runtime";

/**
 * Development-only sign-in eligibility.
 *
 * Authentication eligibility is NOT campaign authorization.
 * All Studio routes must still verify campaign membership.
 */
export async function canRequestOrganizerMagicLink(
  candidate: unknown,
): Promise<boolean> {
  const email = normalizeInvitationEmail(candidate);
  if (!email) return false;

  if (process.env.NODE_ENV === "production") {
    if (!authorizedOrganizerRuntime()?.deliveryReady) return false;
    try {
      const db = getOrganizerDispatchDatabase();
      const { rows } = await db.executor.query<{ allowed: boolean }>(
        `SELECT EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_organizer_members m
          JOIN ff_organizer_dispatch.ff_organization_campaigns c ON c.campaign_slug=m.campaign_slug
          JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id
          WHERE m.actor_subject=$1 AND m.role IN ('owner','publisher','editor') AND c.status='active' AND o.status='active') AS allowed`,
        [organizerSubject(email)]);
      if(rows.length===1&&rows[0].allowed===true)return true;
      const production=process.env.VERCEL_ENV === "production";
      if(production && await pendingEnrollment(email)) return true;
      if(production ? !productionInvitationsEnabled() : (!hostedInvitationsEnabled(acceptanceSlug)||email!==acceptanceRecipient))return false;
      const pending=await db.executor.query<{allowed:boolean}>(`SELECT EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_organizer_invitations i
       JOIN ff_organizer_dispatch.ff_organization_campaigns c ON c.campaign_slug=i.campaign_slug AND c.organization_id=i.organization_id
       JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id
       JOIN ff_organizer_dispatch.ff_campaign_organizer_members m ON m.campaign_slug=i.campaign_slug AND m.actor_subject=i.invited_by AND m.role='owner'
       WHERE ($1::text IS NULL OR i.campaign_slug=$1) AND lower(i.recipient_email)=$2 AND i.status='pending' AND i.expires_at>now() AND c.status='active' AND o.status='active') AS allowed`,[production ? null : acceptanceSlug,email]);
      return pending.rows.length===1&&pending.rows[0].allowed===true;
    } catch { return false; }
  }
  // Preserve the original approved development owner.
  const approved = normalizeInvitationEmail(
    process.env.FF_TEST_ORGANIZER_EMAIL
  );

  if (approved === email) return true;

  // Additional organizers are disabled by default.
  if (process.env.FF_DEV_INVITED_SIGNIN !== "1") {
    return false;
  }

  try {
    const actor = organizerSubject(email);
    const db = getOrganizerDispatchDatabase();

    const result = await db.executor.query<{
      allowed: boolean;
    }>(
      `SELECT (
        EXISTS (
          SELECT 1
          FROM ff_organizer_dispatch.ff_campaign_organizer_members m
          JOIN ff_organizer_dispatch.ff_organization_campaigns c
            ON c.campaign_slug = m.campaign_slug
          JOIN ff_organizer_dispatch.ff_organizations o
            ON o.id = c.organization_id
          WHERE m.actor_subject = $1
            AND m.role IN ('owner', 'publisher', 'editor')
            AND c.status = 'active'
            AND o.status = 'active'
        )
        OR EXISTS (
          SELECT 1
          FROM ff_organizer_dispatch.ff_organizer_invitations i
          JOIN ff_organizer_dispatch.ff_organization_campaigns c
            ON c.campaign_slug = i.campaign_slug
           AND c.organization_id = i.organization_id
          JOIN ff_organizer_dispatch.ff_organizations o
            ON o.id = i.organization_id
          JOIN ff_organizer_dispatch.ff_campaign_organizer_members issuer
            ON issuer.campaign_slug = i.campaign_slug
           AND issuer.actor_subject = i.invited_by
           AND issuer.role = 'owner'
          WHERE lower(i.recipient_email) = $2
            AND i.status = 'pending'
            AND i.expires_at > now()
            AND c.status = 'active'
            AND o.status = 'active'
        )
      ) AS allowed`,
      [actor, email],
    );

    return result.rows.length === 1 &&
      result.rows[0].allowed === true;
  } catch {
    // Connection or schema errors must never allow sign-in.
    return false;
  }
}

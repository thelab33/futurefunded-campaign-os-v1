import "server-only";

import { createHash } from "node:crypto";
import { organizerSubject } from "@/lib/organizer-identity";
import type { SqlTransactionRunner } from "@/server/database/sql-client";
import { lockActiveCampaignAuthority } from "./campaign-authority";
import { normalizeInvitationEmail } from "./invitation-token";

type VerifiedIdentity = Readonly<{
  email: string;
  emailVerified: true;
}>;

type InvitationRow = {
  id: string;
  campaign_slug: string;
  organization_id: string;
  recipient_email: string;
  role: string;
  status: string;
  expires_at: Date | string;
  invited_by: string;
  organization_status: string;
  campaign_status: string;
};

export class InvitationAcceptanceError extends Error {
  constructor() {
    super("Invitation is invalid or unavailable.");
    this.name = "InvitationAcceptanceError";
  }
}

/**
 * Internal service only.
 *
 * The caller MUST obtain identity from a verified server-side
 * authentication session, never from a request JSON body.
 *
 * Requires reviewed organizer migrations and database privileges.
 * Not exposed through an HTTP route in this pass.
 */
export async function acceptOrganizerInvitation(
  db: SqlTransactionRunner,
  token: unknown,
  identity: VerifiedIdentity,
  campaignAllowed:(slug:string)=>boolean=()=>true,
) {
  const email = normalizeInvitationEmail(identity.email);

  if (
    identity.emailVerified !== true ||
    !email ||
    typeof token !== "string" ||
    !/^[A-Za-z0-9_-]{43}$/.test(token)
  ) {
    throw new InvitationAcceptanceError();
  }

  const digest = createHash("sha256")
    .update(token, "utf8")
    .digest();

  const actor = organizerSubject(email);

  return db.transaction(async (tx) => {
    // Resolve the campaign without locking the invitation row.
    // This is only a routing hint, not authorization.
    const scope = await tx.query<{ campaign_slug: string }>(
      `SELECT campaign_slug
       FROM ff_organizer_dispatch.ff_organizer_invitations
       WHERE token_hash = $1`,
      [digest],
    );

    const campaignSlug = scope.rows[0]?.campaign_slug;
    if (!campaignSlug || !campaignAllowed(campaignSlug)) {
      throw new InvitationAcceptanceError();
    }

    if (!await lockActiveCampaignAuthority(tx, campaignSlug)) {
      throw new InvitationAcceptanceError();
    }

    const result = await tx.query<InvitationRow>(
      `SELECT i.id, i.campaign_slug, i.organization_id,
              i.recipient_email, i.role, i.status,
              i.expires_at, i.invited_by,
              o.status AS organization_status,
              c.status AS campaign_status
       FROM ff_organizer_dispatch.ff_organizer_invitations i
       JOIN ff_organizer_dispatch.ff_organizations o
         ON o.id = i.organization_id
       JOIN ff_organizer_dispatch.ff_organization_campaigns c
         ON c.campaign_slug = i.campaign_slug
        AND c.organization_id = i.organization_id
       WHERE i.token_hash = $1
       FOR UPDATE OF i`,
      [digest],
    );

    const invitation = result.rows[0];

    if (
      !invitation ||
      invitation.campaign_slug !== campaignSlug ||
      invitation.status !== "pending" ||
      invitation.organization_status !== "active" ||
      invitation.campaign_status !== "active" ||
      normalizeInvitationEmail(invitation.recipient_email) !== email ||
      !["owner", "publisher", "editor"].includes(invitation.role) ||
      !Number.isFinite(new Date(invitation.expires_at).valueOf()) ||
      new Date(invitation.expires_at).getTime() <= Date.now()
    ) {
      throw new InvitationAcceptanceError();
    }

    const verified = await tx.query<{ email: string }>(
      `SELECT email FROM ff_organizer_auth."user"
       WHERE lower(email) = $1 AND "emailVerified" = true
       LIMIT 2`,
      [email],
    );

    if (
      verified.rows.length !== 1 ||
      organizerSubject(verified.rows[0].email) !== actor
    ) {
      throw new InvitationAcceptanceError();
    }

    // The invitation issuer must retain owner authority.
    const issuer = await tx.query<{ role: string }>(
      `SELECT role
       FROM ff_organizer_dispatch.ff_campaign_organizer_members
       WHERE campaign_slug = $1 AND actor_subject = $2`,
      [invitation.campaign_slug, invitation.invited_by],
    );

    if (issuer.rows[0]?.role !== "owner") {
      throw new InvitationAcceptanceError();
    }

    const existing = await tx.query(
      `SELECT role
       FROM ff_organizer_dispatch.ff_campaign_organizer_members
       WHERE campaign_slug = $1 AND actor_subject = $2`,
      [invitation.campaign_slug, actor],
    );

    if (existing.rows.length !== 0) {
      throw new InvitationAcceptanceError();
    }

    // Recheck issuer and recipient membership under the
    // campaign lock before writing.
    const locked = await tx.query<{ issuer_ok: boolean; target_exists: boolean }>(
      `SELECT
         EXISTS (
           SELECT 1 FROM ff_organizer_dispatch.ff_campaign_organizer_members
           WHERE campaign_slug = $1
             AND actor_subject = $2
             AND role = 'owner'
         ) AS issuer_ok,
         EXISTS (
           SELECT 1 FROM ff_organizer_dispatch.ff_campaign_organizer_members
           WHERE campaign_slug = $1
             AND actor_subject = $3
         ) AS target_exists`,
      [invitation.campaign_slug, invitation.invited_by, actor],
    );

    if (
      locked.rows[0]?.issuer_ok !== true ||
      locked.rows[0]?.target_exists !== false
    ) {
      throw new InvitationAcceptanceError();
    }

    await tx.query(
      `INSERT INTO ff_organizer_dispatch.ff_campaign_organizer_members
       (campaign_slug, actor_subject, role, granted_by)
       VALUES ($1, $2, $3, $4)`,
      [
        invitation.campaign_slug,
        actor,
        invitation.role,
        invitation.invited_by,
      ],
    );

    await tx.query(
      `INSERT INTO ff_organizer_dispatch.ff_campaign_membership_audit
       (campaign_slug, actor_subject, target_subject,
        action, previous_role, new_role)
       VALUES ($1, $2, $3, 'grant', NULL, $4)`,
      [
        invitation.campaign_slug,
        invitation.invited_by,
        actor,
        invitation.role,
      ],
    );

    const consumed = await tx.query(
      `UPDATE ff_organizer_dispatch.ff_organizer_invitations
       SET status = 'accepted',
           accepted_at = now(),
           accepted_by = $2
       WHERE id = $1
         AND status = 'pending'
         AND expires_at > now()
       RETURNING id`,
      [invitation.id, actor],
    );

    if (consumed.rows.length !== 1) {
      throw new InvitationAcceptanceError();
    }

    return {
      organizationId: invitation.organization_id,
      campaignSlug: invitation.campaign_slug,
      role: invitation.role,
    };
  });
}

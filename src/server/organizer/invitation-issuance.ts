import "server-only";

import { randomUUID } from "node:crypto";
import { readCampaignAuthority } from "./campaign-authority";
import { organizerSubject } from "@/lib/organizer-identity";
import type {
  SqlTransactionRunner,
} from "@/server/database/sql-client";

import {
  createInvitationToken,
  normalizeInvitationEmail,
} from "./invitation-token";
import {
  sealInvitationToken,
  readInvitationSealingKey,
} from "./invitation-seal";

export type InvitationRole =
  | "owner"
  | "publisher"
  | "editor";

export type InvitationIssueInput = Readonly<{
  campaignSlug: string;
  issuerSubject: string;
  recipientEmail: string;
  role: InvitationRole;
}>;

export class InvitationIssuanceError extends Error {
  constructor() {
    super("Invitation cannot be issued.");
    this.name = "InvitationIssuanceError";
  }
}

/**
 * INTERNAL SERVICE ONLY.
 *
 * Must be called by an authenticated, owner-authorized
 * server endpoint.
 *
 * The returned raw token is confidential.
 * Never return it to an API client, log it, or persist it.
 *
 * Invitation delivery and HTTP integration are separate.
 */
export async function issueOrganizerInvitation(
  db: SqlTransactionRunner,
  input: InvitationIssueInput,
) {
  const {
    campaignSlug,
    issuerSubject,
    role,
  } = input;

  const recipientEmail = normalizeInvitationEmail(
    input.recipientEmail
  );

  if (
    !/^[a-z0-9][a-z0-9-]{1,79}$/.test(campaignSlug) ||
    !/^emailsha256:[a-f0-9]{64}$/.test(issuerSubject) ||
    !recipientEmail ||
    !["owner", "publisher", "editor"].includes(role)
  ) {
    throw new InvitationIssuanceError();
  }

  const recipientSubject = organizerSubject(recipientEmail);
  const invitation = createInvitationToken();
  const id = randomUUID();

  // Fail closed if encryption is not configured.
  // Never create an undeliverable invitation.
  const envelope = sealInvitationToken(
    invitation.token,
    id,
    readInvitationSealingKey(),
  );

  return db.transaction(async (tx) => {
    if (await readCampaignAuthority(tx, campaignSlug, { subject: issuerSubject }) !== "owner") {
      throw new InvitationIssuanceError();
    }

    const scope = await tx.query<{
      organization_id: string;
    }>(
      `SELECT c.organization_id
       FROM ff_organizer_dispatch.ff_organization_campaigns c
       JOIN ff_organizer_dispatch.ff_organizations o
         ON o.id = c.organization_id
       WHERE c.campaign_slug = $1
         AND c.status = 'active'
         AND o.status = 'active'`,
      [campaignSlug],
    );

    if (scope.rows.length !== 1) {
      throw new InvitationIssuanceError();
    }

    const existing = await tx.query<{
      already_member: boolean;
    }>(
      `SELECT EXISTS (
         SELECT 1
         FROM ff_organizer_dispatch.ff_campaign_organizer_members
         WHERE campaign_slug = $1
           AND actor_subject = $2
       ) AS already_member`,
      [campaignSlug, recipientSubject],
    );

    if (existing.rows[0]?.already_member !== false) {
      throw new InvitationIssuanceError();
    }

    const pending = await tx.query<{
      already_pending: boolean;
    }>(
      `SELECT EXISTS (
         SELECT 1
         FROM ff_organizer_dispatch.ff_organizer_invitations
         WHERE campaign_slug = $1
           AND lower(recipient_email) = $2
           AND status = 'pending'
           AND expires_at > now()
       ) AS already_pending`,
      [campaignSlug, recipientEmail],
    );

    if (pending.rows[0]?.already_pending !== false) {
      throw new InvitationIssuanceError();
    }

    const result = await tx.query<{
      expires_at: Date | string;
    }>(
      `INSERT INTO ff_organizer_dispatch.ff_organizer_invitations
       (
         id, organization_id, campaign_slug,
         recipient_email, role, token_hash,
         expires_at, invited_by
       )
       VALUES (
         $1, $2, $3, $4, $5, $6,
         now() + interval '7 days', $7
       )
       RETURNING expires_at`,
      [
        id,
        scope.rows[0].organization_id,
        campaignSlug,
        recipientEmail,
        role,
        invitation.tokenHash,
        issuerSubject,
      ],
    );

    if (result.rows.length !== 1) {
      throw new InvitationIssuanceError();
    }

    // Atomic delivery record: same transaction.
    await tx.query(
      `INSERT INTO
       ff_organizer_dispatch.ff_invitation_delivery_outbox
       (
         invitation_id,
         token_ciphertext,
         token_nonce,
         token_tag
       )
       VALUES ($1, $2, $3, $4)`,
      [
        id,
        envelope.ciphertext,
        envelope.nonce,
        envelope.tag,
      ],
    );

    // Atomic lifecycle audit.
    // Failure must roll back the entire transaction.
    await tx.query(
      `INSERT INTO
       ff_organizer_dispatch.ff_invitation_lifecycle_audit
       (
         id,
         invitation_id,
         event_type,
         actor_subject
       )
       VALUES ($1, $2, 'issued', $3)`,
      [
        randomUUID(),
        id,
        issuerSubject,
      ],
    );

    return {
      id,
      campaignSlug,
      recipientEmail,
      role,
      expiresAt: result.rows[0].expires_at,
      token: invitation.token,
    };
  });
}

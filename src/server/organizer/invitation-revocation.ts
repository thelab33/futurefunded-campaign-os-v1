import "server-only";

import { readCampaignAuthority } from "./campaign-authority";
import { randomUUID } from "node:crypto";
import type { SqlTransactionRunner } from "@/server/database/sql-client";

const SLUG = /^[a-z0-9][a-z0-9-]{1,79}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUBJECT = /^emailsha256:[a-f0-9]{64}$/;

export class InvitationRevocationError extends Error {
  constructor() {
    super("Invitation unavailable for revocation.");
    this.name = "InvitationRevocationError";
  }
}

/**
 * Atomically revoke a pending invitation, cancel any queued/sending delivery,
 * erase its encrypted token envelope, and record the security event.
 *
 * Caller must derive issuerSubject from a verified server-side session.
 * Sending already underway might have reached the provider; revocation still
 * prevents redeeming the token, and the delivery state remains auditable.
 */
export async function revokeOrganizerInvitation(
  db: SqlTransactionRunner,
  campaignSlug: string,
  invitationId: string,
  issuerSubject: string,
): Promise<{ invitationId: string; status: "revoked" }> {
  if (!SLUG.test(campaignSlug) || !UUID.test(invitationId) ||
      !SUBJECT.test(issuerSubject)) {
    throw new InvitationRevocationError();
  }

  return db.transaction(async (tx) => {
    if (await readCampaignAuthority(tx, campaignSlug, { subject: issuerSubject }) !== "owner") {
      throw new InvitationRevocationError();
    }

    const invite = await tx.query<{ status: string }>(
      `SELECT status
       FROM ff_organizer_dispatch.ff_organizer_invitations
       WHERE id = $1 AND campaign_slug = $2
       FOR UPDATE`,
      [invitationId, campaignSlug],
    );
    if (invite.rows.length !== 1 || invite.rows[0].status !== "pending") {
      throw new InvitationRevocationError();
    }

    // Atomic issuance guarantees a matching outbox record.
    const outbox = await tx.query<{ status: string }>(
      `SELECT status
       FROM ff_organizer_dispatch.ff_invitation_delivery_outbox
       WHERE invitation_id = $1
       FOR UPDATE`,
      [invitationId],
    );
    if (outbox.rows.length !== 1) throw new InvitationRevocationError();

    const result = await tx.query<{ id: string }>(
      `UPDATE ff_organizer_dispatch.ff_organizer_invitations
       SET status = 'revoked'
       WHERE id = $1 AND campaign_slug = $2 AND status = 'pending'
       RETURNING id`,
      [invitationId, campaignSlug],
    );
    if (result.rows.length !== 1) throw new InvitationRevocationError();

    // Only in-flight queue states are cancelled. Provider-accepted/delivered
    // history remains intact; the invite itself is unusable after revocation.
    const queueStates = ["queued", "retryable", "sending"];
    if (queueStates.includes(outbox.rows[0].status)) {
      const cancelled = await tx.query<{ invitation_id: string }>(
        `UPDATE ff_organizer_dispatch.ff_invitation_delivery_outbox
         SET status = 'cancelled',
             token_ciphertext = NULL,
             token_nonce = NULL,
             token_tag = NULL,
             next_attempt_at = NULL,
             leased_until = NULL,
             updated_at = now()
         WHERE invitation_id = $1
           AND status IN ('queued', 'retryable', 'sending')
         RETURNING invitation_id`,
        [invitationId],
      );
      if (cancelled.rows.length !== 1) throw new InvitationRevocationError();
    }

    await tx.query(
      `INSERT INTO ff_organizer_dispatch.ff_invitation_lifecycle_audit
       (id, invitation_id, event_type, actor_subject)
       VALUES ($1, $2, 'revoked', $3)`,
      [randomUUID(), invitationId, issuerSubject],
    );

    return { invitationId, status: "revoked" as const };
  });
}

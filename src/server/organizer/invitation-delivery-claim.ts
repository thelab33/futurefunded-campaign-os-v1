import "server-only";
import type { SqlTransactionRunner } from "@/server/database/sql-client";

export type DeliveryClaim = Readonly<{
  invitationId: string;
  attemptCount: number;
  leasedUntil: Date | string;
}>;

/**
 * Internal queue claim only. Does not decrypt or deliver email.
 * An expired sending lease MUST NOT automatically be reclaimed:
 * the previous provider request may have succeeded without an ACK.
 */
export async function claimNextInvitationDelivery(
  db: SqlTransactionRunner,
): Promise<DeliveryClaim | null> {
  return db.transaction(async (tx) => {
    const result = await tx.query<{
      invitation_id: string;
      attempt_count: number;
      leased_until: Date | string;
    }>(
      `WITH candidate AS (
         SELECT o.invitation_id
         FROM ff_organizer_dispatch.ff_invitation_delivery_outbox o
         JOIN ff_organizer_dispatch.ff_organizer_invitations i
           ON i.id = o.invitation_id
         JOIN ff_organizer_dispatch.ff_organization_campaigns c
           ON c.campaign_slug = i.campaign_slug
          AND c.organization_id = i.organization_id
         JOIN ff_organizer_dispatch.ff_organizations org
           ON org.id = i.organization_id
         JOIN ff_organizer_dispatch.ff_campaign_organizer_members owner
           ON owner.campaign_slug = i.campaign_slug
          AND owner.actor_subject = i.invited_by
          AND owner.role = 'owner'
         WHERE o.status IN ('queued', 'retryable')
           AND o.attempt_count < 10
           AND o.next_attempt_at <= now()
           AND i.status = 'pending'
           AND i.expires_at > now()
           AND c.status = 'active'
           AND org.status = 'active'
         ORDER BY o.next_attempt_at, o.created_at, o.invitation_id
         FOR UPDATE OF o SKIP LOCKED
         LIMIT 1
       )
       UPDATE ff_organizer_dispatch.ff_invitation_delivery_outbox o
       SET status = 'sending',
           attempt_count = o.attempt_count + 1,
           leased_until = now() + interval '2 minutes',
           updated_at = now()
       FROM candidate
       WHERE o.invitation_id = candidate.invitation_id
       RETURNING o.invitation_id, o.attempt_count, o.leased_until`,
    );

    if (result.rows.length === 0) return null;
    if (result.rows.length !== 1) {
      throw new Error("Delivery queue invariant violated.");
    }
    const row = result.rows[0];
    return {
      invitationId: row.invitation_id,
      attemptCount: row.attempt_count,
      leasedUntil: row.leased_until,
    };
  });
}

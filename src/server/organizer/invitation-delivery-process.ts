import "server-only";
import { hostedInvitationsEnabled, acceptanceRecipient } from "./hosted-public-policy";
import { hostedOrganizerPreviewConfig } from "./hosted-preview-config";

import { randomUUID } from "node:crypto";
import type { SqlTransactionRunner } from "@/server/database/sql-client";
import {
  claimNextInvitationDelivery,
  type DeliveryClaim,
} from "./invitation-delivery-claim";
import {
  openInvitationToken,
  readInvitationSealingKey,
} from "./invitation-seal";

/**
 * V1.5D5B — internal, development-only delivery orchestration.
 * NO Resend adapter or route is installed by this patch.
 * A deliberately injected transport enables deterministic mock testing.
 * Never log mail.text, the token, or its fragment URL.
 */
export type InvitationMail = Readonly<{
  to: string;
  subject: string;
  text: string;
  idempotencyKey: string;
}>;

export type InvitationMailTransport = Readonly<{
  send(message: InvitationMail): Promise<{ id: string }>;
}>;

export type InvitationDeliveryOutcome = Readonly<{
  outcome: "idle" | "provider_accepted" | "quarantined";
  invitationId?: string;
}>;

type ReadyRow = {
  invitation_id: string;
  campaign_slug: string;
  recipient_email: string;
  token_ciphertext: Buffer;
  token_nonce: Buffer;
  token_tag: Buffer;
};

const ID_PATTERN = /^[0-9a-f-]{36}$/i;
const PROVIDER_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const LOCAL_INVITE_PAGE =
  "http://127.0.0.1:3355/organizer/invitations/accept";

function assertDevelopmentOnly() {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.FF_DEVELOPMENT_STUDIO !== "1"
  ) {
    throw new Error("Invitation delivery processor is development-only.");
  }
}

async function loadEligibleClaim(
  db: SqlTransactionRunner,
  claim: DeliveryClaim,
): Promise<ReadyRow | null> {
  return db.transaction(async (tx) => {
    const { rows } = await tx.query<ReadyRow>(
      `SELECT o.invitation_id, i.campaign_slug, i.recipient_email,
              o.token_ciphertext, o.token_nonce, o.token_tag
       FROM ff_organizer_dispatch.ff_invitation_delivery_outbox o
       JOIN ff_organizer_dispatch.ff_organizer_invitations i
         ON i.id = o.invitation_id
       JOIN ff_organizer_dispatch.ff_organization_campaigns c
         ON c.campaign_slug = i.campaign_slug
        AND c.organization_id = i.organization_id
       JOIN ff_organizer_dispatch.ff_organizations org
         ON org.id = i.organization_id
       JOIN ff_organizer_dispatch.ff_campaign_organizer_members issuer
         ON issuer.campaign_slug = i.campaign_slug
        AND issuer.actor_subject = i.invited_by
        AND issuer.role = 'owner'
       WHERE o.invitation_id = $1
         AND o.status = 'sending'
         AND o.attempt_count = $2
         AND o.leased_until > now()
         AND i.status = 'pending'
         AND i.expires_at > now()
         AND c.status = 'active'
         AND org.status = 'active'`,
      [claim.invitationId, claim.attemptCount],
    );
    return rows.length === 1 ? rows[0] : null;
  });
}

/**
 * A claimed job is intentionally NEVER automatically retried once it reaches
 * `sending`: an unacknowledged provider request may have succeeded.
 * Even when this function returns `quarantined`, the row stays `sending` for
 * explicit operator reconciliation. The caller must not loop and re-send it.
 */
export async function sendClaimedInvitationDelivery(
  db: SqlTransactionRunner,
  claim: DeliveryClaim,
  transport: InvitationMailTransport,
  scope?:string,
): Promise<InvitationDeliveryOutcome> {
  if(!scope||!hostedInvitationsEnabled(scope))assertDevelopmentOnly();
  if (!claim || !ID_PATTERN.test(claim.invitationId) ||
      !Number.isSafeInteger(claim.attemptCount) ||
      claim.attemptCount < 1 || claim.attemptCount > 10 ||
      !transport || typeof transport.send !== "function") {
    throw new Error("Invalid delivery request.");
  }

  // Re-read recipient, issuer and campaign eligibility AFTER claiming, before
  // handing plaintext to the injected transport. Do not hold a DB transaction
  // across a network call.
  const row = await loadEligibleClaim(db, claim);
  if (!row || (scope&&(row.campaign_slug!==scope||row.recipient_email!==acceptanceRecipient))) return { outcome: "quarantined", invitationId: claim.invitationId };

  let token: string;
  try {
    token = openInvitationToken(
      {
        ciphertext: row.token_ciphertext,
        nonce: row.token_nonce,
        tag: row.token_tag,
      },
      row.invitation_id,
      readInvitationSealingKey(),
    );
  } catch {
    return { outcome: "quarantined", invitationId: claim.invitationId };
  }

  // A URL fragment is not included in the initial HTTP request, unlike a
  // token query parameter. The acceptance page still needs to be implemented
  // with fragment removal and a no-referrer policy before real sending.
  const message: InvitationMail = {
    to: row.recipient_email,
    subject: "Invitation to FutureFunded Organizer Studio",
    text: `You have been invited to help manage ${row.campaign_slug}.\n\n` +
      `Open this private invitation link:\n${scope ? hostedOrganizerPreviewConfig()!.origin+"/organizer/invitations/accept" : LOCAL_INVITE_PAGE}#token=${token}\n\n` +
      "If you did not expect this invitation, ignore this message.",
    idempotencyKey: `ff-organizer-invite/v1/${row.invitation_id}`,
  };

  let providerId: string;
  try {
    const response = await transport.send(message);
    if (!response || !PROVIDER_ID_PATTERN.test(response.id)) {
      return { outcome: "quarantined", invitationId: claim.invitationId };
    }
    providerId = response.id;
  } catch {
    // A timeout or thrown error is AMBIGUOUS; assume the provider might have
    // accepted the email. Leave the encrypted job quarantined for review.
    return { outcome: "quarantined", invitationId: claim.invitationId };
  }

  try {
    await db.transaction(async (tx) => {
      const { rows } = await tx.query<{ invitation_id: string }>(
        `UPDATE ff_organizer_dispatch.ff_invitation_delivery_outbox o
         SET status = 'provider_accepted',
             provider_email_id = $3,
             token_ciphertext = NULL,
             token_nonce = NULL,
             token_tag = NULL,
             leased_until = NULL,
             updated_at = now()
         WHERE o.invitation_id = $1
           AND o.status = 'sending'
           AND o.attempt_count = $2
           AND EXISTS (
             SELECT 1 FROM ff_organizer_dispatch.ff_organizer_invitations i
             JOIN ff_organizer_dispatch.ff_organization_campaigns c
               ON c.campaign_slug = i.campaign_slug
              AND c.organization_id = i.organization_id
             JOIN ff_organizer_dispatch.ff_organizations org
               ON org.id = i.organization_id
             JOIN ff_organizer_dispatch.ff_campaign_organizer_members issuer
               ON issuer.campaign_slug = i.campaign_slug
              AND issuer.actor_subject = i.invited_by
              AND issuer.role = 'owner'
             WHERE i.id = o.invitation_id
               AND i.status = 'pending'
               AND i.expires_at > now()
               AND c.status = 'active'
               AND org.status = 'active'
           )
         RETURNING o.invitation_id`,
        [claim.invitationId, claim.attemptCount, providerId],
      );
      if (rows.length !== 1) {
        throw new Error("Delivery state changed after provider acceptance.");
      }
      await tx.query(
        `INSERT INTO ff_organizer_dispatch.ff_invitation_lifecycle_audit
         (id, invitation_id, event_type)
         VALUES ($1, $2, 'provider_accepted')`,
        [randomUUID(), claim.invitationId],
      );
    });
  } catch {
    // Provider already accepted, but the acknowledgement might not be saved.
    // Preserve `sending` and DO NOT automatically retry the provider request.
    return { outcome: "quarantined", invitationId: claim.invitationId };
  }

  return { outcome: "provider_accepted", invitationId: claim.invitationId };
}

export async function processNextInvitationDelivery(
  db: SqlTransactionRunner,
  transport: InvitationMailTransport,
): Promise<InvitationDeliveryOutcome> {
  assertDevelopmentOnly();
  if (!transport || typeof transport.send !== "function") {
    throw new Error("A delivery transport is required.");
  }
  // Fail before claiming if there is no dedicated encryption key.
  readInvitationSealingKey();
  const claim = await claimNextInvitationDelivery(db);
  if (!claim) return { outcome: "idle" };
  return sendClaimedInvitationDelivery(db, claim, transport);
}

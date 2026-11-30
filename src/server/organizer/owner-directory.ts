import "server-only";
import { organizerSubject } from "@/lib/organizer-identity";
import type { SqlTransactionRunner } from "@/server/database/sql-client";
import { readCampaignAuthority, type OrganizerIdentity } from "./campaign-authority";

export function readMemberDirectory(db: SqlTransactionRunner, slug: string, actor: OrganizerIdentity) {
  return db.transaction(async tx => {
    const role = await readCampaignAuthority(tx, slug, actor);
    if (role !== "owner") return { role, members: null };

    const { rows } = await tx.query<{ actor_subject: string; role: string }>(
      `SELECT actor_subject, role
       FROM ff_organizer_dispatch.ff_campaign_organizer_members
       WHERE campaign_slug = $1
       ORDER BY granted_at ASC, actor_subject ASC`,
      [slug],
    );
    const { rows: users } = await tx.query<{ email: string }>(
      `SELECT email FROM ff_organizer_auth."user" WHERE "emailVerified" = true`,
    );
    const verified = new Map<string, string | null>();
    for (const user of users) {
      try {
        const subject = organizerSubject(user.email);
        verified.set(subject, verified.has(subject) ? null : user.email);
      } catch { /* A malformed external account never enters the directory. */ }
    }
    const members = rows.map((row, index) => {
      const email = verified.get(row.actor_subject) ?? null;
      const isCurrentUser = row.actor_subject === actor.subject;
      return {
        label: isCurrentUser ? "You" : email ?? `Unresolved organizer ${index + 1}`,
        email,
        role: row.role,
        isCurrentUser,
        access: "active",
        manageable: email !== null,
      };
    });
    return { role, members };
  });
}

export function readInvitationDirectory(db: SqlTransactionRunner, slug: string, actor: OrganizerIdentity) {
  return db.transaction(async tx => {
    if (await readCampaignAuthority(tx, slug, actor) !== "owner") return null;

    const { rows } = await tx.query<{
      id: string;
      recipient_email: string;
      role: string;
      status: string;
      created_at: Date | string;
      expires_at: Date | string;
      delivery_status: string | null;
    }>(
      `SELECT i.id, i.recipient_email, i.role, i.status, i.created_at, i.expires_at,
              o.status AS delivery_status
       FROM ff_organizer_dispatch.ff_organizer_invitations i
       LEFT JOIN ff_organizer_dispatch.ff_invitation_delivery_outbox o ON o.invitation_id = i.id
       WHERE i.campaign_slug = $1
       ORDER BY i.created_at DESC, i.id DESC
       LIMIT 50`,
      [slug],
    );
    return rows.map(row => ({
      id: row.id,
      email: row.recipient_email,
      role: row.role,
      status: row.status,
      deliveryStatus: row.delivery_status,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
    }));
  });
}

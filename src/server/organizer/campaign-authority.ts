import "server-only";
import type { SqlExecutor } from "@/server/database/sql-client";

export type OrganizerIdentity = Readonly<{ subject: string }>;
export type OrganizerRole = "owner" | "publisher" | "editor";

export const VALID_CAMPAIGN_SLUG = /^[a-z0-9][a-z0-9-]{1,79}$/;
const VALID_SUBJECT = /^[A-Za-z0-9_:@.\-|]{3,200}$/;

/** Call with a READ COMMITTED transaction executor and retain it through the protected operation. */
export async function lockActiveCampaignAuthority(tx: SqlExecutor, slug: string): Promise<boolean> {
  if (!VALID_CAMPAIGN_SLUG.test(slug)) return false;
  const { rows } = await tx.query<{ active: boolean }>(
    "SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation($1) AS active",
    [slug],
  );
  return rows[0]?.active === true;
}

export async function readCampaignAuthority(
  tx: SqlExecutor,
  slug: string,
  actor: OrganizerIdentity,
): Promise<OrganizerRole | null> {
  if (!VALID_SUBJECT.test(actor.subject) || !await lockActiveCampaignAuthority(tx, slug)) return null;

  // Use a separate statement so READ COMMITTED sees revocations committed while waiting.
  const { rows } = await tx.query<{ role: string }>(
    `SELECT role FROM ff_organizer_dispatch.ff_campaign_organizer_members
     WHERE campaign_slug = $1 AND actor_subject = $2`,
    [slug, actor.subject],
  );
  const role = rows[0]?.role;
  return role === "owner" || role === "publisher" || role === "editor" ? role : null;
}

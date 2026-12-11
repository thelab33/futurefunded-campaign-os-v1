import "server-only";
import { newsletterSettings } from "@/server/newsletter-config";
import { newsletterPool } from "@/server/newsletter-store";
import { getOrganizerDispatchDatabase } from "./dispatch-database";
import { readCampaignAuthority, type OrganizerIdentity } from "./campaign-authority";
import { OrganizerAccessError } from "./dispatch-store";
import { privateTrustEnabled } from "./campaign-trust";
import { parseSubscriberCounts, type SubscriberCounts } from "@/domain/organizer/subscriber-summary";
export async function readSubscriberSummary(slug: string, actor: OrganizerIdentity): Promise<SubscriberCounts> {
  const production = process.env.VERCEL_ENV === "production";
  if (!production && (!privateTrustEnabled() || slug !== "connect-atx-elite")) throw new OrganizerAccessError("forbidden");
  return getOrganizerDispatchDatabase().transaction(async tx => {
    if (await readCampaignAuthority(tx, slug, actor) !== "owner") throw new OrganizerAccessError("forbidden");
    if (production) {
      const settings = newsletterSettings();
      if (!settings || settings.origin !== "https://getfuturefunded.com" || !Object.hasOwn(settings.campaigns, slug)) throw new Error("Hosted newsletter configuration unavailable.");
      const db = await newsletterPool(settings).connect();
      let failed = false;
      const result = await (async () => {
      try {
        await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
        const result = await db.query(`SELECT s.active,s.suppressed,s.unsubscribed,r.pending_links FROM
          (SELECT count(*) FILTER (WHERE state='active')::text AS active,
                  count(*) FILTER (WHERE state='suppressed')::text AS suppressed,
                  count(*) FILTER (WHERE state='unsubscribed')::text AS unsubscribed
           FROM ff_newsletter.subscriptions WHERE campaign_slug=$1) s CROSS JOIN
          (SELECT count(*)::text AS pending_links FROM ff_newsletter.requests
           WHERE campaign_slug=$1 AND mail_accepted AND confirmed_at IS NULL AND expires_at>now()) r`, [slug]);
        const counts = parseSubscriberCounts(result.rows[0]);
        if (!counts) throw new Error("Invalid hosted subscriber projection.");
        return counts;
      } finally {
        try { await db.query("ROLLBACK"); } catch { failed = true; }
        finally { db.release(failed); }
      }
      })();
      if (failed) throw new Error("Subscriber report cleanup failed.");
      return result;
    }
    const { rows } = await tx.query("SELECT active, suppressed, unsubscribed, pending_links FROM ff_organizer_dispatch.ff_local_subscriber_summary WHERE campaign_slug=$1", [slug]);
    const counts = rows.length === 1 ? parseSubscriberCounts(rows[0]) : null;
    if (!counts) throw new Error("Subscriber summary unavailable.");
    return counts;
  });
}

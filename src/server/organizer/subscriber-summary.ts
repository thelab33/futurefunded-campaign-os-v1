import "server-only";
import { getOrganizerDispatchDatabase } from "./dispatch-database";
import { readCampaignAuthority, type OrganizerIdentity } from "./campaign-authority";
import { OrganizerAccessError } from "./dispatch-store";
import { privateTrustEnabled } from "./campaign-trust";
import { parseSubscriberCounts, type SubscriberCounts } from "@/domain/organizer/subscriber-summary";
export async function readSubscriberSummary(slug: string, actor: OrganizerIdentity): Promise<SubscriberCounts> {
  if (!privateTrustEnabled() || slug !== "connect-atx-elite") throw new OrganizerAccessError("forbidden");
  return getOrganizerDispatchDatabase().transaction(async tx => {
    if (await readCampaignAuthority(tx, slug, actor) !== "owner") throw new OrganizerAccessError("forbidden");
    const { rows } = await tx.query("SELECT active, suppressed, unsubscribed, pending_links FROM ff_organizer_dispatch.ff_local_subscriber_summary WHERE campaign_slug=$1", [slug]);
    const counts = rows.length === 1 ? parseSubscriberCounts(rows[0]) : null;
    if (!counts) throw new Error("Subscriber summary unavailable.");
    return counts;
  });
}

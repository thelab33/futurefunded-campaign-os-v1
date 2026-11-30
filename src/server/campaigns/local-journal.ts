import "server-only";
import { isOrganizerDevelopmentOrigin } from "@/lib/organizer-auth";
import { headers } from "next/headers";
import type { Campaign } from "@/domain/campaigns/types";
import { publishedSeasonUpdates } from "@/domain/campaigns/season-dispatch";
import { readVerifiedOrganizerIdentity } from "@/server/organizer/studio-session";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { OrganizerAccessError, readPrivateJournal } from "@/server/organizer/dispatch-store";

/** A private development preview, never a production publication switch. */
export function localJournalConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV === "development" && !env.VERCEL && !env.VERCEL_ENV &&
    env.FF_DEVELOPMENT_STUDIO === "1" && env.FF_DEV_JOURNAL_PREVIEW === "1" &&
    isOrganizerDevelopmentOrigin(env.BETTER_AUTH_URL);
}

export async function localJournalPreview(source: Campaign, requested: unknown): Promise<{
  campaign: Campaign; state: "off" | "ready" | "unavailable";
}> {
  const off = { campaign: source, state: "off" as const };
  if (requested !== "journal" || source.slug !== "connect-atx-elite" || !localJournalConfigured()) return off;
  const host = new URL(process.env.BETTER_AUTH_URL!).host;
  const request = await headers();
  if (request.get("host") !== host ||
      (request.has("x-forwarded-host") && request.get("x-forwarded-host") !== host) ||
      (request.has("x-forwarded-proto") && request.get("x-forwarded-proto") !== "http")) return off;
  let principal;
  try { principal = await readVerifiedOrganizerIdentity(); }
  catch { return off; }
  if (!principal) return off;
  const empty = { ...source, community: { ...source.community, support: source.community?.support ?? [], updates: [] } };
  try {
    const now = new Date();
    const records = await readPrivateJournal(getOrganizerDispatchDatabase(), source.slug, principal.actor, now);
    // Whitelist fields before serialization; never pass DB rows or actor identities to the browser.
    const updates = publishedSeasonUpdates(records, now.toISOString()).map(update => ({
      id: update.id, title: update.title, summary: update.summary, category: update.category,
      status: "published" as const, publishedAt: update.publishedAt,
    }));
    return { campaign: { ...empty, community: { ...empty.community, updates } }, state: "ready" };
  } catch (error) {
    if (error instanceof OrganizerAccessError && error.code === "forbidden") return off;
    console.error("Local journal preview unavailable; private details withheld.");
    return { campaign: empty, state: "unavailable" };
  }
}

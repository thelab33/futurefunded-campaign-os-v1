import "server-only";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { readPublishedConfiguration } from "@/server/organizer/campaign-configuration";

/** An isolated, explicitly enabled development preview. Never routes payments. */
export function localPersistentPreviewEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV === "development" && !env.VERCEL && !env.VERCEL_ENV &&
    env.FF_DEVELOPMENT_STUDIO === "1" && env.FF_V743_LOCAL_STUDIO === "1" &&
    env.FF_PERSISTENT_CAMPAIGN_LOCAL_PREVIEW === "1" &&
    env.BETTER_AUTH_URL === "http://127.0.0.1:3386" &&
    env.FF_LIVE_CHECKOUT_ENABLED === "0" && env.FF_TEST_CHECKOUT_ENABLED === "0" &&
    env.FF_CONNECT_PAYMENTS_SANDBOX_ENABLED === "0" && env.FF_CONNECT_SANDBOX_ENABLED === "0";
}

export async function readLocalPublishedCampaign(slug: string) {
  if (!localPersistentPreviewEnabled() || slug === "connect-atx-elite") return null;
  try {
    const record = await readPublishedConfiguration(getOrganizerDispatchDatabase(), slug);
    if (!record) return null;
    const goal = Number(record.goal_cents);
    if (!Number.isSafeInteger(goal) || goal < 100 || goal > 100000000000) return null;
    return { name: record.display_name, headline: record.headline, summary: record.summary, goalCents: goal };
  } catch { return null; }
}

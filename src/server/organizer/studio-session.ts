import { authorizedOrganizerRuntime } from "@/server/organizer/authorized-runtime";
import "server-only";
import { hostedOrganizerRequestAllowed } from "./hosted-preview-config";
import { headers } from "next/headers";
import { getOrganizerAuth, organizerAuthConfigured, organizerSubject } from "@/lib/organizer-auth";
import { getOrganizerDispatchDatabase } from "./dispatch-database";
import { readCampaignAuthority, VALID_CAMPAIGN_SLUG, type OrganizerIdentity, type OrganizerRole } from "./campaign-authority";

export type StudioPrincipal = { actor: OrganizerIdentity; role: OrganizerRole; email: string };

export async function readVerifiedOrganizerIdentity(): Promise<Omit<StudioPrincipal, "role"> | null> {
  if (!organizerAuthConfigured()) return null;
  const requestHeaders = await headers();
  const hosted = authorizedOrganizerRuntime();
  if (hosted && !hostedOrganizerRequestAllowed(requestHeaders, hosted.origin)) return null;
  const session = await getOrganizerAuth().api.getSession({ headers: requestHeaders });
  if (!session?.user || session.user.emailVerified !== true) return null;
  const email = session.user.email.trim().toLowerCase();
  return { actor: { subject: organizerSubject(email) }, email };
}

export async function requireOrganizerPrincipal(slug: string): Promise<StudioPrincipal | null> {
  if (!VALID_CAMPAIGN_SLUG.test(slug)) return null;
  const identity = await readVerifiedOrganizerIdentity();
  if (!identity) return null;

  const db = getOrganizerDispatchDatabase();
  const role = await db.transaction(tx => readCampaignAuthority(tx, slug, identity.actor));
  return role ? { ...identity, role } : null;
}

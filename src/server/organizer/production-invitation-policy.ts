import "server-only";
import { authorizedOrganizerRuntime } from "./authorized-runtime";
import { productionOrganizerMail } from "./production-mail-config";
import { hostedInvitationsEnabled, acceptanceRecipient, acceptanceSlug } from "./hosted-public-policy";
export function productionInvitationDirectory() {
 return process.env.VERCEL_ENV === "production" && authorizedOrganizerRuntime() !== null;
}
export function productionInvitationsEnabled() {
 const key = process.env.FF_PRODUCTION_INVITATION_SEAL_KEY_HEX ?? "";
 return productionInvitationDirectory() && process.env.FF_PRODUCTION_INVITATIONS_ENABLED === "1" && /^[a-f0-9]{64}$/.test(key) && key !== process.env.BETTER_AUTH_SECRET && productionOrganizerMail() !== null;
}
export function invitationEnabled(slug: string): boolean {
 return process.env.VERCEL_ENV === "production" ? productionInvitationsEnabled() && /^[a-z0-9][a-z0-9-]{1,79}$/.test(slug) : hostedInvitationsEnabled(slug);
}
export function invitationAcceptanceEnabled() { return process.env.VERCEL_ENV === "production" ? productionInvitationsEnabled() : hostedInvitationsEnabled(acceptanceSlug); }
export function invitationRecipientAllowed(email: string) { return process.env.VERCEL_ENV === "production" ? productionInvitationsEnabled() : email === acceptanceRecipient; }
export function invitationOrigin() { return authorizedOrganizerRuntime()?.origin; }

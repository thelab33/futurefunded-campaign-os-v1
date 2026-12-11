import "server-only";
import { commercialV3Approved } from "./commercial-v3-policy";
import { productionOrganizerRuntimeConfig } from "./production-config";

/** Deployment approval is separate from membership and persisted content approval. */
export function productionCampaignOperationEnabled(slug: string, operation: "publication" | "contact" | "updates", env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.VERCEL_ENV !== "production" || env.FF_PRODUCTION_ORGANIZER_SESSION_ENABLED !== "1" || !productionOrganizerRuntimeConfig(env)) return false;
  if (operation === "publication" && env.FF_PRODUCTION_CAMPAIGN_PUBLICATION_ENABLED === "1" && commercialV3Approved(slug, env)) return true;
  const raw = env.FF_PRODUCTION_CAMPAIGN_SLUGS ?? "";
  if (!raw || raw.length > 8192) return false;
  const slugs = raw.split(",");
  if (slugs.length > 100 || new Set(slugs).size !== slugs.length || slugs.some(value => !/^[a-z0-9][a-z0-9-]{1,79}$/.test(value) || /^(ff(?:[a-z0-9]{1,12})?-qa-|qa-|synthetic-|test-)/.test(value))) return false;
  const flag = { publication: "FF_PRODUCTION_CAMPAIGN_PUBLICATION_ENABLED", contact: "FF_PRODUCTION_CAMPAIGN_CONTACT_ENABLED", updates: "FF_PRODUCTION_CAMPAIGN_UPDATES_ENABLED" }[operation];
  return slugs.includes(slug) && env[flag] === "1";
}

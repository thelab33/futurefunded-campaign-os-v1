import "server-only";
import { productionOrganizerRuntimeConfig } from "./production-config";
/** This release qualifies explicitly approved independent campaigns in sandbox only. */
export function commercialV3Approved(slug: string, env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.FF_PAYMENT_MODE !== "test" || env.FF_LIVE_CHECKOUT_ENABLED !== "0" || env.FF_PRODUCTION_ORGANIZER_SESSION_ENABLED !== "1" || !productionOrganizerRuntimeConfig(env)) return false;
  const raw = env.FF_COMMERCIAL_V3_SANDBOX_SLUGS ?? "";
  if (!raw || raw.length > 8192) return false;
  const slugs = raw.split(",");
  if (slugs.length > 100 || new Set(slugs).size !== slugs.length || slugs.some(s => !/^[a-z0-9][a-z0-9-]{1,79}$/.test(s) || s === "connect-atx-elite" || /^(ff(?:[a-z0-9]{1,12})?-qa-|qa-|synthetic-|test-)/.test(s))) return false;
  return slugs.includes(slug);
}

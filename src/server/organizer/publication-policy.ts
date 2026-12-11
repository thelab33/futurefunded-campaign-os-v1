import "server-only";
import { productionCampaignOperationEnabled } from "@/server/organizer/production-publication-policy";

import { hostedPublicOperationsEnabled } from "./hosted-public-policy";

/**
 * Public publication is restricted to the explicitly enabled synthetic staging tenant.
 */
export function publicDispatchPublishingEnabled(_slug: string): boolean {
  return process.env.VERCEL_ENV === "production" ? productionCampaignOperationEnabled(_slug, "updates") : hostedPublicOperationsEnabled(_slug);
}

/** A separate local-only approval channel. Never enables the legacy production policy. */
export function localDispatchPublishingEnabled(slug: string, env: NodeJS.ProcessEnv = process.env): boolean {
  return (slug === "connect-atx-elite" || env.FF_PERSISTENT_CAMPAIGN_LOCAL_PREVIEW === "1") && env.NODE_ENV === "development" && !env.VERCEL && !env.VERCEL_ENV &&
    env.FF_V743_LOCAL_STUDIO === "1" && env.FF_DEVELOPMENT_STUDIO === "1" &&
    env.BETTER_AUTH_URL === "http://127.0.0.1:3386" &&
    env.FF_LIVE_CHECKOUT_ENABLED === "0" && env.FF_TEST_CHECKOUT_ENABLED === "0";
}
export function localDispatchRequestAllowed(slug: string, request: Pick<Headers, "get" | "has">, env: NodeJS.ProcessEnv = process.env): boolean {
  const host = "127.0.0.1:3386";
  return localDispatchPublishingEnabled(slug, env) && request.get("host") === host &&
    (!request.has("x-forwarded-host") || request.get("x-forwarded-host") === host) &&
    (!request.has("x-forwarded-proto") || request.get("x-forwarded-proto") === "http");
}

/** Public sponsorship intake on the canonical loopback test campaign. */
export function canonicalInquiryRequestAllowed(
  slug: string,
  headers: Pick<Headers, "get" | "has">,
  env: NodeJS.ProcessEnv = process.env
): boolean {
  const host = "127.0.0.1:3400";
  return slug === "connect-atx-elite" &&
    localDispatchPublishingEnabled(slug, env) &&
    env.FF_PAYMENT_MODE === "test" &&
    env.FF_PRODUCTION_TEST_CHECKOUT_ENABLED === "1" &&
    env.FF_LOCAL_TEST_ORIGIN === `http://${host}` &&
    headers.get("host") === host &&
    (!headers.has("x-forwarded-host") || headers.get("x-forwarded-host") === host) &&
    (!headers.has("x-forwarded-proto") || headers.get("x-forwarded-proto") === "http");
}

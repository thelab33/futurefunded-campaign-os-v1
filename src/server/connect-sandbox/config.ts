import "server-only";
import { hostedFinancialReportingSettings } from "@/server/organizer/financial-report";
import { combinedTenantActivationAllowed, hostedConnectSettings } from "@/server/donations/runtime-policy";
import { hostedOrganizerRequestAllowed } from "@/server/organizer/hosted-preview-config";
import { organizerAuthConfigured } from "@/lib/organizer-auth";
export type ConnectSandboxSettings = { key: string; platform: string; origin: string; databaseUrl?: string; hostedSlug?: string };
/** Separate opt-in for writes: read-only reporting qualification alone is insufficient. */
export function hostedConnectOnboardingSettings(slug: string): ConnectSandboxSettings | null {
  if (process.env.FF_HOSTED_CONNECT_ONBOARDING !== "1" || process.env.FF_HOSTED_CONNECT_ONBOARDING_DB_VERIFIED !== "1") return null;
  if (process.env.FF_HOSTED_COMBINED_TEST === "1" && !combinedTenantActivationAllowed(slug)) return null;
  const report = hostedFinancialReportingSettings(slug), payment = hostedConnectSettings();
  if (!report || !payment || report.origin !== payment.origin || report.platform !== payment.platform || !organizerAuthConfigured()) return null;
  return { key: payment.key, platform: payment.platform, origin: payment.origin, databaseUrl: report.ownershipUrl, hostedSlug: slug };
}
export function connectOnboardingRequestAllowed(settings: ConnectSandboxSettings, headers: Pick<Headers,"get"|"has">): boolean {
  return headers.get("sec-fetch-site") !== "cross-site" && (!settings.hostedSlug || hostedOrganizerRequestAllowed(headers, settings.origin));
}
export function connectSandboxSettings(slug?: string): ConnectSandboxSettings | null {
  if (process.env.NODE_ENV === "production" || process.env.FF_HOSTED_CONNECT_ONBOARDING === "1" || process.env.FF_HOSTED_COMBINED_TEST === "1") return slug ? hostedConnectOnboardingSettings(slug) : null;
  if (process.env.NODE_ENV !== "development" || process.env.VERCEL_ENV === "production" || process.env.FF_CONNECT_SANDBOX_ENABLED !== "1" || !organizerAuthConfigured()) return null;
  const key = process.env.FF_TEST_STRIPE_KEY?.trim() ?? "", platform = process.env.FF_TEST_STRIPE_ACCOUNT ?? "";
  if (!/^sk_test_[A-Za-z0-9]+$/.test(key) || !/^acct_[A-Za-z0-9]+$/.test(platform)) return null;
  const local = process.env.FF_V743_LOCAL_STUDIO === "1" || process.env.BETTER_AUTH_URL === "http://127.0.0.1:3386" || process.env.FF_CONNECT_ONBOARDING_LOCAL_RUNTIME !== undefined || process.env.FF_CONNECT_ONBOARDING_DATABASE_URL !== undefined;
  if (local) {
    if (process.env.VERCEL || process.env.VERCEL_ENV || process.env.FF_V743_LOCAL_STUDIO !== "1" || process.env.FF_DEVELOPMENT_STUDIO !== "1" || process.env.FF_CONNECT_ONBOARDING_LOCAL_RUNTIME !== "1" || process.env.BETTER_AUTH_URL !== "http://127.0.0.1:3386" || process.env.FF_LIVE_CHECKOUT_ENABLED !== "0" || process.env.FF_TEST_CHECKOUT_ENABLED !== "0" || process.env.FF_CONNECT_PAYMENTS_SANDBOX_ENABLED !== "0") return null;
    const databaseUrl = process.env.FF_CONNECT_ONBOARDING_DATABASE_URL ?? "";
    if (!/^postgresql:\/\/ff_connect_onboarding_runtime:[a-f0-9]{64}@127\.0\.0\.1:55473\/futurefunded_v743_studio$/.test(databaseUrl)) return null;
    return { key, platform, origin: "http://127.0.0.1:3386", databaseUrl };
  }
  if (process.env.BETTER_AUTH_URL !== "http://127.0.0.1:3355") return null;
  return { key, platform, origin: "http://127.0.0.1:3355" };
}

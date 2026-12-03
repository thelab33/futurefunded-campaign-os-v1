import "server-only";
import { qualificationSettings } from "@/server/qualification/config";

/** Engine selection is not authorization. Existing engine settings remain mandatory. */

// Pinned by the installer to the retained, previously linked staging project.
const stagingProjectId = "prj_VaCcpRhkoyjlCEd6J3iSShK2kou7";
/** Optional, separately qualified integration of Owner operations and sandbox checkout.
 * Never a live-mode switch. Campaigns must be explicitly selected synthetic fixtures. */
export function combinedTestCampaignAllowed(slug: string, env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.FF_HOSTED_COMBINED_TEST !== "1") return false;
  const slugs = (env.FF_HOSTED_COMBINED_TEST_CAMPAIGNS ?? "").split(",");
  return slugs.length >= 1 && slugs.length <= 2 && new Set(slugs).size === slugs.length &&
    slugs.every(s => /^ff(?:[a-z0-9]{1,12})?-qa-[a-z0-9][a-z0-9-]{2,60}$/.test(s)) && slugs.includes(slug);
}
/** Independent tenant activation is a separate opt-in from the retained guarded Preview. */
export function combinedTenantActivationAllowed(slug: string, env: NodeJS.ProcessEnv = process.env): boolean {
  return env.FF_HOSTED_TENANT_ACTIVATION === "1" &&
    (env.FF_HOSTED_COMBINED_TEST_CAMPAIGNS ?? "").split(",").length === 2 &&
    combinedTestCampaignAllowed(slug, env) && hostedConnectSettings(env) !== null;
}
/** null preserves non-combined behavior; an empty array fails closed in combined mode. */
export function combinedLedgerSlugs(env: NodeJS.ProcessEnv = process.env): string[] | null {
  if(env.FF_QUALIFICATION_ENABLED==="1"){const q=qualificationSettings(env);return q?Object.values(q.campaigns):[];}
  if (env.FF_HOSTED_COMBINED_TEST !== "1") return null;
  const slugs = (env.FF_HOSTED_COMBINED_TEST_CAMPAIGNS ?? "").split(",");
  return slugs.every(slug => combinedTestCampaignAllowed(slug, env)) ? slugs : [];
}
export function combinedLedgerRowAllowed(origin: string, slug: string, rowOrigin: string, env: NodeJS.ProcessEnv = process.env): boolean {
  const slugs = combinedLedgerSlugs(env);
  return slugs === null || (origin === rowOrigin && slugs.includes(slug));
}
export function hostedConnectSettings(env: NodeJS.ProcessEnv = process.env) {
  if (env.NODE_ENV !== "production" || env.VERCEL !== "1" || env.VERCEL_ENV !== "preview" ||
      env.VERCEL_PROJECT_ID !== stagingProjectId || env.FF_PAYMENT_RUNTIME !== "hosted-connect" ||
      env.FF_HOSTED_CONNECT_ENABLED !== "1" || env.FF_LIVE_CHECKOUT_ENABLED !== "0" ||
      env.FF_TEST_CHECKOUT_ENABLED !== "0" || env.FF_CONNECT_PAYMENTS_SANDBOX_ENABLED !== "0" ||
      env.FF_CONNECT_PAYMENTS_LOCAL_RUNTIME || env.FF_V743_LOCAL_STUDIO === "1" ||
      env.FF_DEVELOPMENT_STUDIO === "1" || env.FF_CONNECT_PAYMENTS_TEST_FIXTURE === "1") return null;
  const combined = env.FF_HOSTED_COMBINED_TEST === "1";
  // Separate opt-in: preserve the existing mail-disabled financial preview.
  const approvedCombinedMail =
    combined &&
    env.FF_HOSTED_TENANT_ACTIVATION === "1" &&
    env.FF_HOSTED_COMBINED_AUTH_ENABLED === "1" &&
    env.FF_HOSTED_ORGANIZER_MAIL_APPROVED === "1" &&
    /^re_[A-Za-z0-9_-]+$/.test(env.RESEND_API_KEY ?? "") &&
    /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(env.FF_M3_FROM_EMAIL ?? "");
  if (env.FF_HOSTED_COMBINED_AUTH_ENABLED === "1" && !approvedCombinedMail) return null;
  if (env.FF_HOSTED_TENANT_ACTIVATION === "1" && (!combined || (env.FF_HOSTED_COMBINED_TEST_CAMPAIGNS ?? "").split(",").length !== 2)) return null;
  const origin = combined && !env.FF_HOSTED_CONNECT_ORIGIN ? `https://${env.VERCEL_URL ?? ""}` : env.FF_HOSTED_CONNECT_ORIGIN ?? "";
  const key = env.FF_HOSTED_CONNECT_STRIPE_KEY ?? "", platform = env.FF_HOSTED_CONNECT_PLATFORM ?? "";
  const secret = env.FF_HOSTED_CONNECT_SECRET ?? "", webhookSecret = env.FF_HOSTED_CONNECT_WEBHOOK_SECRET ?? "";
  const databaseUrl = env.FF_HOSTED_CONNECT_DATABASE_URL ?? "", host = env.FF_HOSTED_CONNECT_DB_HOST ?? "";
  try {
    const o = new URL(origin), u = new URL(databaseUrl);
    if (o.protocol !== "https:" || o.origin !== origin || o.username || o.password || o.port ||
        !o.hostname.endsWith(".vercel.app") || ![env.VERCEL_URL,env.VERCEL_BRANCH_URL].includes(o.hostname)) return null;
    if (!/^sk_test_[A-Za-z0-9]+$/.test(key) || !/^acct_[A-Za-z0-9]+$/.test(platform) ||
        !/^[a-f0-9]{64}$/.test(secret) || !/^whsec_[A-Za-z0-9]+$/.test(webhookSecret)) return null;
    if (u.protocol !== "postgresql:" || !/^ep-[a-z0-9-]+(?:\.[a-z0-9-]+)+\.neon\.tech$/.test(host) ||
        host === "ep-shy-mode-atp5qqux.c-9.us-east-1.aws.neon.tech" || u.hostname !== host ||
        (u.port && u.port !== "5432") || u.pathname !== "/futurefunded_staging" ||
        u.username !== "ff_connect_payment_runtime" || !u.password || u.hash ||
        u.search !== "?sslmode=verify-full") return null;
    if (env.FF_HOSTED_ORGANIZER_PREVIEW === "1" || env.FF_HOSTED_COMBINED_TEST === "1") {
      const first = (env.FF_HOSTED_COMBINED_TEST_CAMPAIGNS ?? "").split(",")[0];
      if (env.FF_HOSTED_ORGANIZER_PREVIEW !== "1" || env.FF_HOSTED_COMMERCIAL_PREVIEW !== "1" ||
          env.FF_HOSTED_ORGANIZER_DB_VERIFIED !== "1" || env.FF_HOSTED_CONNECT_DB_VERIFIED !== "1" ||
          env.FF_HOSTED_PUBLIC_OPERATIONS !== "0" || (env.FF_HOSTED_ORGANIZER_MAIL_APPROVED !== "0" && !approvedCombinedMail) ||
          !combinedTestCampaignAllowed(first, env) || host !== env.FF_HOSTED_ORGANIZER_DB_HOST ||
          env.FF_HOSTED_ORGANIZER_ORIGIN_MODE !== "deployment" || origin !== `https://${env.VERCEL_URL}` ||
          !/^[a-f0-9]{64}$/.test(env.BETTER_AUTH_SECRET ?? "") || secret === env.BETTER_AUTH_SECRET ||
          host.includes("-pooler.") || !/^futurefunded-staging-[a-z0-9-]+\.vercel\.app$/.test(env.VERCEL_URL ?? "") ||
          env.FF_HOSTED_ORGANIZER_ORIGIN || env.BETTER_AUTH_URL || env.FF_ORGANIZER_ENABLED !== "0" ||
          ["FF_CONNECT_SANDBOX_ENABLED","FF_DEVELOPMENT_STUDIO","FF_V743_LOCAL_STUDIO","FF_PLATFORM_OPERATORS_ENABLED","FF_NEWSLETTER_ENABLED","FF_PLATFORM_INQUIRIES_ENABLED","FF_PLATFORM_NOTIFICATIONS_ENABLED"].some(k=>env[k]!=="0") ||
          ["FF_BROWSER_FIXTURE","FF_CONNECT_PAYMENTS_TEST_FIXTURE","FF_DEV_INVITED_SIGNIN","FF_DEV_INVITATION_ISSUANCE","FF_DEV_INVITATION_DELIVERY","FF_DEV_JOURNAL_PREVIEW","FF_PERSISTENT_CAMPAIGN_LOCAL_PREVIEW"].some(k=>env[k]&&env[k]!=="0") ||
          env.FF_PRIVATE_MEDIA_FIXTURE_DIR || env.FF_CONNECT_ONBOARDING_LOCAL_RUNTIME || env.DATABASE_URL || env.FF_ORGANIZER_DATABASE_URL || env.FF_LIVE_CHECKOUT_DATABASE_URL || env.FF_TEST_CHECKOUT_DATABASE_URL) return null;
      const urls = [env.FF_M3_AUTH_DATABASE_URL, env.FF_M3_DISPATCH_DATABASE_URL, env.FF_CAMPAIGN_PUBLIC_DATABASE_URL];
      const roles = ["ff_org_auth_runtime", "ff_org_dispatch_runtime", "ff_campaign_public_reader"];
      const passwords = new Set([decodeURIComponent(u.password)]);
      for (let i = 0; i < urls.length; i++) {
        const db = new URL(urls[i] ?? "");
        if (db.protocol !== "postgresql:" || db.hostname !== host || (db.port && db.port !== "5432") ||
            db.pathname !== "/futurefunded_staging" || db.username !== roles[i] || !db.password ||
            db.hash || db.search !== "?sslmode=verify-full") return null;
        passwords.add(decodeURIComponent(db.password));
      }
      if (passwords.size !== 4) return null;
    }
    return {key,platform,secret,webhookSecret,databaseUrl,origin};
  } catch { return null; }
}

/** Private hosted financial reporting is not permission to initiate or resume a gift. */
export function hostedSandboxCheckoutAllowed(slug: string, env: NodeJS.ProcessEnv = process.env): boolean {
  return combinedTestCampaignAllowed(slug, env) && hostedConnectSettings(env) !== null &&
    (env.FF_HOSTED_TENANT_ACTIVATION !== "1" || combinedTenantActivationAllowed(slug, env));
}

export type DonationRuntime = "preview" | "local-connect" | "local-legacy-test" | "hosted-connect" | "live";
export function donationRuntime(env: NodeJS.ProcessEnv = process.env): DonationRuntime {
  if (env.FF_HOSTED_COMBINED_TEST === "1" || env.FF_PAYMENT_RUNTIME === "hosted-connect" || env.FF_HOSTED_CONNECT_ENABLED === "1") return hostedConnectSettings(env) ? "hosted-connect" : "preview";
  if (env.NODE_ENV === "production") {
    // Keep existing live read/webhook continuity even when new checkout is disabled.
    return env.VERCEL_ENV === "production" ? "live" : "preview";
  }
  if (env.VERCEL || env.VERCEL_ENV || env.FF_LIVE_CHECKOUT_ENABLED === "1") return "preview";
  if (env.NODE_ENV !== "development" && env.NODE_ENV !== "test") return "preview";
  return env.FF_CONNECT_PAYMENTS_SANDBOX_ENABLED === "1" ? "local-connect" : "local-legacy-test";
}
export function previewDonationDenied(): Response {
  return Response.json({ok:false,error:{code:"checkout_disabled",message:"Online giving is not available for this campaign yet."}},
    {status:503,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}

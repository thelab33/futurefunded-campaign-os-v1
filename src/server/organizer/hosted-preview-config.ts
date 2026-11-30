import "server-only";
import { hostedConnectSettings } from "@/server/donations/runtime-policy";

const projectId = "prj_VaCcpRhkoyjlCEd6J3iSShK2kou7";
const blockedHost = "ep-shy-mode-atp5qqux.c-9.us-east-1.aws.neon.tech";
const roles = { auth: "ff_org_auth_runtime", dispatch: "ff_org_dispatch_runtime", public: "ff_campaign_public_reader" } as const;
type Role = keyof typeof roles;

/** Staging only. No production, development fixture, or live payment authority. */
export function hostedOrganizerPreviewConfig(env: NodeJS.ProcessEnv = process.env) {
  const reject = (code: string): null => {
    // Server logs only, no connection strings, keys, hosts, emails or request data.
    if (env === process.env && env.VERCEL_ENV === "preview" && env.FF_HOSTED_ORGANIZER_PREVIEW === "1") {
      console.warn(`FF_COMMERCIAL_CONFIG_${code}`);
    }
    return null;
  };
  if (env.NODE_ENV !== "production" || env.VERCEL !== "1" || env.VERCEL_ENV !== "preview" ||
      env.VERCEL_PROJECT_ID !== projectId || env.FF_HOSTED_ORGANIZER_PREVIEW !== "1") return reject("STAGING_IDENTITY");
  if (env.FF_HOSTED_ORGANIZER_DB_VERIFIED !== "1") return reject("DB_VERIFICATION_REQUIRED");
  const combined = env.FF_HOSTED_COMBINED_TEST === "1";
  const sandbox = combined ? hostedConnectSettings(env) : null;
  if (combined && !sandbox) return reject("COMBINED_TEST_POLICY");
  if (
      (!combined && (env.FF_PAYMENT_RUNTIME !== "preview" || env.FF_HOSTED_CONNECT_ENABLED !== "0")) || env.FF_ORGANIZER_ENABLED !== "0" ||
      ["FF_LIVE_CHECKOUT_ENABLED", "FF_TEST_CHECKOUT_ENABLED", "FF_CONNECT_PAYMENTS_SANDBOX_ENABLED", "FF_CONNECT_SANDBOX_ENABLED", "FF_DEVELOPMENT_STUDIO", "FF_V743_LOCAL_STUDIO", "FF_PLATFORM_OPERATORS_ENABLED", "FF_NEWSLETTER_ENABLED", "FF_PLATFORM_INQUIRIES_ENABLED", "FF_PLATFORM_NOTIFICATIONS_ENABLED"].some(key => env[key] !== "0") ||
      ["FF_BROWSER_FIXTURE", "FF_CONNECT_PAYMENTS_TEST_FIXTURE", "FF_DEV_INVITED_SIGNIN", "FF_DEV_INVITATION_ISSUANCE", "FF_DEV_INVITATION_DELIVERY", "FF_DEV_JOURNAL_PREVIEW", "FF_PERSISTENT_CAMPAIGN_LOCAL_PREVIEW"].some(key => env[key] && env[key] !== "0") ||
      env.FF_PRIVATE_MEDIA_FIXTURE_DIR || env.FF_CONNECT_PAYMENTS_LOCAL_RUNTIME || env.FF_CONNECT_ONBOARDING_LOCAL_RUNTIME) return reject("RESTRICTED_FLAGS");
  const deploymentMode = env.FF_HOSTED_ORGANIZER_ORIGIN_MODE === "deployment";
  if (deploymentMode && (env.FF_HOSTED_ORGANIZER_ORIGIN || env.BETTER_AUTH_URL || !env.VERCEL_URL || !/^futurefunded-staging-[a-z0-9-]+\.vercel\.app$/.test(env.VERCEL_URL))) return reject("DEPLOYMENT_ORIGIN");
  const origin = deploymentMode ? `https://${env.VERCEL_URL}` : env.FF_HOSTED_ORGANIZER_ORIGIN ?? "";
  const host = env.FF_HOSTED_ORGANIZER_DB_HOST ?? "";
  const authSecret = env.BETTER_AUTH_SECRET ?? "";
  const apiKey = env.RESEND_API_KEY ?? "";
  const fromEmail = env.FF_M3_FROM_EMAIL ?? "";
  let stage = "ORIGIN_INVALID";
  try {
    const o = new URL(origin);
    if (o.protocol !== "https:" || o.origin !== origin || o.username || o.password || o.port ||
        !o.hostname.startsWith("futurefunded-staging-") || !o.hostname.endsWith(".vercel.app") ||
        ![env.VERCEL_URL, env.VERCEL_BRANCH_URL].includes(o.hostname) || (!deploymentMode && env.BETTER_AUTH_URL !== origin)) return reject("ORIGIN_INVALID");
    if (!/^ep-[a-z0-9-]+(?:\.[a-z0-9-]+)+\.neon\.tech$/.test(host) || host === blockedHost || host.includes("-pooler.")) return reject("DB_HOST_POLICY");
    if (!/^[a-f0-9]{64}$/.test(authSecret)) return reject("AUTH_SECRET_FORMAT");
    const read = (raw: string | undefined, role: Role): string => {
      const u = new URL(raw ?? "");
      if (u.protocol !== "postgresql:" || u.hostname !== host || (u.port && u.port !== "5432") ||
          u.pathname !== "/futurefunded_staging" || u.username !== roles[role] || !u.password || u.hash ||
          u.search !== "?sslmode=verify-full") throw new Error("Unapproved staging connection");
      return raw!;
    };
    stage = "AUTH_CONNECTION_POLICY";
    const authUrl = read(env.FF_M3_AUTH_DATABASE_URL, "auth");
    stage = "DISPATCH_CONNECTION_POLICY";
    const dispatchUrl = read(env.FF_M3_DISPATCH_DATABASE_URL, "dispatch");
    stage = "PUBLIC_CONNECTION_POLICY";
    const publicUrl = read(env.FF_CAMPAIGN_PUBLIC_DATABASE_URL, "public");
    if (new Set([authUrl, dispatchUrl, publicUrl].map(url => new URL(url).password)).size !== 3) return reject("ROLE_SEPARATION");
    if (env.DATABASE_URL || env.FF_ORGANIZER_DATABASE_URL || env.FF_LIVE_CHECKOUT_DATABASE_URL || env.FF_TEST_CHECKOUT_DATABASE_URL) return reject("CONFLICTING_DATABASE_SETTINGS");
    // Existing verified mail adapter only. Missing delivery must not create a bypass.
    const deliveryReady = env.FF_HOSTED_ORGANIZER_MAIL_APPROVED === "1" && Boolean(apiKey.trim()) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);
    return { origin, authUrl, dispatchUrl, publicUrl, deliveryReady };
  } catch { return reject(stage); }
}

/** Match the exact approved host, never wildcard or caller-selected origins. */
export function hostedOrganizerRequestAllowed(headers: Pick<Headers, "get">, origin: string): boolean {
  const host = new URL(origin).host;
  return headers.get("host") === host &&
    (!headers.get("x-forwarded-host") || headers.get("x-forwarded-host") === host) &&
    (!headers.get("x-forwarded-proto") || headers.get("x-forwarded-proto") === "https") &&
    (!headers.get("origin") || headers.get("origin") === origin);
}

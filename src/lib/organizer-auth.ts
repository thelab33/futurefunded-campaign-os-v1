import "server-only";
import { productionOrganizerMail } from "@/server/organizer/production-mail-config";
import { betterAuth } from "better-auth";
import { magicLink } from "better-auth/plugins";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { canRequestOrganizerMagicLink } from "@/server/organizer/sign-in-eligibility";
import { Pool } from "pg";
import { Resend } from "resend";
import { organizerRuntimeConnection } from "@/server/database/organizer-runtime";
import { authorizedOrganizerRuntime } from "@/server/organizer/authorized-runtime";

export { organizerSubject } from "./organizer-identity";
export function isOrganizerDevelopmentOrigin(url: string | undefined): url is string {
  if (process.env.FF_V743_LOCAL_STUDIO === "1") {
    return url === "http://127.0.0.1:3386" && process.env.NODE_ENV === "development" &&
      !process.env.VERCEL && !process.env.VERCEL_ENV;
  }
  return url === "http://127.0.0.1:3355" || url === "http://127.0.0.1:3372";
}
export function organizerAuthConfigured(): boolean {
  if (process.env.NODE_ENV === "production") return authorizedOrganizerRuntime() != null;
  if (process.env.FF_DEVELOPMENT_STUDIO !== "1") return false;
  const url = process.env.BETTER_AUTH_URL;
  if (!isOrganizerDevelopmentOrigin(url)) return false;
  if (process.env.FF_TEST_ORGANIZER_EMAIL?.trim().toLowerCase() !== "arodgps@gmail.com") return false;
  if (!process.env.RESEND_API_KEY || !process.env.FF_M3_FROM_EMAIL || !process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.length < 32) return false;
  try { organizerRuntimeConnection("FF_M3_AUTH_DATABASE_URL"); organizerRuntimeConnection("FF_M3_DISPATCH_DATABASE_URL"); return true; }
  catch { return false; }
}
const cache = globalThis as typeof globalThis & { ffDevAuth?: ReturnType<typeof createAuth> };
function createAuth() {
  const baseURL = authorizedOrganizerRuntime()?.origin ?? process.env.BETTER_AUTH_URL!;
  const authPool = new Pool({connectionString: organizerRuntimeConnection("FF_M3_AUTH_DATABASE_URL"), max: 3, connectionTimeoutMillis: 5000, options: "-c search_path=ff_organizer_auth"});
  authPool.on("error", () => console.error("Organizer auth pool connection failed."));
  return betterAuth({
    appName: "FutureFunded Organizer Studio",
    baseURL,
    secret: process.env.BETTER_AUTH_SECRET!,
    database: authPool,
    ...(process.env.NODE_ENV === "production" && authorizedOrganizerRuntime() ? {
      trustedOrigins: [baseURL],
      advanced: { useSecureCookies: true },
      rateLimit: { enabled: true, storage: "database" as const },
    } : {}),
    emailAndPassword: {enabled: false},
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (process.env.NODE_ENV === "production" &&
            (ctx.path === "/sign-in/magic-link" || ctx.path === "/magic-link/verify") &&
            authorizedOrganizerRuntime()?.deliveryReady !== true) {
          throw new APIError("FORBIDDEN", { message: "Organizer sign-in unavailable." });
        }
        if (ctx.path !== "/sign-in/magic-link") return;

        const email = ctx.body?.email;

        if (!(await canRequestOrganizerMagicLink(email))) {
          throw new APIError("FORBIDDEN", {
            message: "Organizer sign-in unavailable.",
          });
        }
      }),
    },
    plugins: [magicLink({
      expiresIn: 300,
      storeToken: "hashed",
      disableSignUp: false,
      sendMagicLink: async ({email,url}) => {
        // Email allowlist is for account creation; it never grants campaign membership.
        if (!(await canRequestOrganizerMagicLink(email))) {
          throw new Error(
            "Organizer sign-in unavailable."
          );
        }
        const mail = process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview"
          ? productionOrganizerMail()
          : {
              apiKey: process.env.RESEND_API_KEY!,
              from: process.env.FF_M3_FROM_EMAIL!,
            };
        if (!mail?.apiKey || !mail.from) {
          throw new Error(
            "Organizer sign-in delivery unavailable."
          );
        }
        const resend = new Resend(mail.apiKey);
        const hosted = authorizedOrganizerRuntime();
        if (process.env.NODE_ENV === "production" && (!hosted?.deliveryReady || new URL(url).origin !== hosted.origin)) throw new Error("Hosted sign-in delivery unavailable.");
        const response = await resend.emails.send({
          from: mail.from, to: [email],
          subject: "Sign in to FutureFunded Organizer Studio",
          text: `Use this secure sign-in link within five minutes: ${url}\nIf you did not request this, ignore it.`,
        });
        if (response.error || !response.data?.id) throw new Error("Organizer sign-in delivery was not accepted.");
      },
    })],
  });
}
export function getOrganizerAuth(): ReturnType<typeof createAuth> {
  if (!organizerAuthConfigured()) throw new Error("Organizer authentication is not configured.");
  return cache.ffDevAuth ?? (cache.ffDevAuth = createAuth());
}

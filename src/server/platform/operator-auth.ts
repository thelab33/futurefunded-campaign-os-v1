import "server-only";
import { betterAuth } from "better-auth";
import { PostgresDialect } from "kysely";
import { magicLink } from "better-auth/plugins";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { createHash } from "node:crypto";
import { Resend } from "resend";
import { headers } from "next/headers";
import { operatorSettings, operatorEmail } from "./operator-config";
import { operatorDatabase } from "./operator-db";
let instance: ReturnType<typeof makeAuth> | undefined;
function makeAuth() {
  const settings = operatorSettings();
  if (!settings) throw new Error("Operator access unavailable.");
  return betterAuth({
    appName: "FutureFunded Platform Operations", baseURL: settings.origin, basePath: "/api/platform/auth", secret: settings.secret,
    database: { dialect: new PostgresDialect({ pool: operatorDatabase() }), type: "postgres", schemaName: "ff_platform_auth", transaction: true }, trustedOrigins: [settings.origin],
    advanced: { cookiePrefix: "ff-platform-operator", useSecureCookies: true },
    session: { expiresIn: 28800, updateAge: 3600, cookieCache: { enabled: false } },
    emailAndPassword: { enabled: false },
    rateLimit: { enabled: true, storage: "database", window: 60, max: 30 },
    hooks: { before: createAuthMiddleware(async ctx => {
      if (ctx.path !== "/sign-in/magic-link") return;
      const email = operatorEmail(ctx.body?.email);
      if (!email || !settings.emails.includes(email)) throw new APIError("FORBIDDEN", { message: "Operator sign-in unavailable." });
      const key = createHash("sha256").update(email).digest("hex");
      const result = await operatorDatabase().query<{ hits: number }>(`INSERT INTO ff_platform.operator_login_limits(key, starts_at, hits) VALUES($1,date_trunc('hour',now()),1) ON CONFLICT(key) DO UPDATE SET starts_at=EXCLUDED.starts_at,hits=CASE WHEN ff_platform.operator_login_limits.starts_at=EXCLUDED.starts_at THEN ff_platform.operator_login_limits.hits+1 ELSE 1 END RETURNING hits`, [key]);
      if (result.rows[0].hits > 5) throw new APIError("TOO_MANY_REQUESTS", { message: "Try signing in later." });
    }) },
    plugins: [magicLink({ expiresIn: 300, storeToken: "hashed", disableSignUp: false,
      sendMagicLink: async ({ email, url }) => {
        if (!settings.emails.includes(operatorEmail(email) ?? "")) throw new Error("Operator sign-in unavailable.");
        const result = await new Resend(settings.apiKey).emails.send({ from: settings.from, to: [email], subject: "Sign in to FutureFunded Operations", text: `Use this private sign-in link within five minutes: ${url}\nIf you did not request this, ignore it.` }, { signal: AbortSignal.timeout(10000) });
        if (result.error || !result.data?.id) throw new Error("Sign-in email was not accepted.");
      }
    })]
  });
}
export function operatorAuth() { return instance ??= makeAuth(); }
export async function currentOperator() {
  const settings = operatorSettings();
  if (!settings) return null;
  const session = await operatorAuth().api.getSession({ headers: await headers() });
  const email = operatorEmail(session?.user?.email);
  return session?.user.emailVerified === true && email && settings.emails.includes(email) ? { email, id: session.user.id } : null;
}

import "server-only";
/** Fail closed: never connect the new application to the operational Neon endpoint. */
export function developmentConnection(name: "FF_M3_AUTH_DATABASE_URL" | "FF_M3_DISPATCH_DATABASE_URL"): string {
  if (process.env.NODE_ENV === "production" || process.env.FF_DEVELOPMENT_STUDIO !== "1") throw new Error("Development access disabled");
  const raw = process.env[name];
  if (!raw) throw new Error(`${name} is missing`);
  const parsed = new URL(raw);
  if (process.env.FF_V743_LOCAL_STUDIO === "1") {
    const role = name === "FF_M3_AUTH_DATABASE_URL" ? "ff_org_auth_runtime" : "ff_org_dispatch_runtime";
    if (process.env.NODE_ENV !== "development" || process.env.VERCEL || process.env.VERCEL_ENV ||
        process.env.BETTER_AUTH_URL !== "http://127.0.0.1:3386" ||
        parsed.protocol !== "postgresql:" || parsed.hostname !== "127.0.0.1" || parsed.port !== "55473" ||
        parsed.pathname !== "/futurefunded_v743_studio" || parsed.username !== role ||
        !/^[0-9a-f]{64}$/.test(parsed.password) || parsed.search || parsed.hash) {
      throw new Error("Unapproved isolated Studio database connection");
    }
    return raw;
  }
  if (!["postgres:","postgresql:"].includes(parsed.protocol) || parsed.hostname !== "ep-shy-mode-atp5qqux.c-9.us-east-1.aws.neon.tech" || parsed.pathname !== "/neondb" || parsed.searchParams.get("sslmode") !== "verify-full") throw new Error("Unapproved development database connection");
  return raw;
}

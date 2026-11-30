import "server-only";
export const operatorOrigin = "https://getfuturefunded.com";
export const operatorEmail = (value: unknown): string | null => typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.length <= 254 ? value.trim().toLowerCase() : null;
export function operatorSettings() {
  const env = process.env;
  if (env.NODE_ENV !== "production" || env.FF_PLATFORM_OPERATORS_ENABLED !== "1") return null;
  try {
    const url = new URL(env.FF_PLATFORM_DATABASE_URL ?? "");
    if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || !url.pathname.slice(1) || url.searchParams.get("sslmode") !== "verify-full") return null;
    const origin = env.FF_PLATFORM_ORIGIN;
    const secret = env.FF_PLATFORM_OPERATOR_SECRET ?? "";
    const apiKey = env.FF_PLATFORM_MAIL_KEY ?? "";
    const from = operatorEmail(env.FF_PLATFORM_MAIL_FROM);
    const raw = (env.FF_PLATFORM_OPERATOR_EMAILS ?? "").split(",");
    const emails = raw.map(operatorEmail);
    if (origin !== operatorOrigin || secret.length < 32 || !apiKey || !from || !emails.length || emails.length > 10 || emails.some(email => !email)) return null;
    url.searchParams.delete("options");
    return { databaseUrl: url.href, origin, secret, apiKey, from, emails: emails as string[] };
  } catch { return null; }
}
export function notificationSettings() {
  const settings = operatorSettings();
  const recipient = operatorEmail(process.env.FF_PLATFORM_NOTIFY_EMAIL);
  if (!settings || process.env.FF_PLATFORM_NOTIFICATIONS_ENABLED !== "1" || !recipient || !settings.emails.includes(recipient)) return null;
  return { ...settings, recipient };
}

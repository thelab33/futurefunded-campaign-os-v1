export type SubscriberCounts = { active: number; suppressed: number; unsubscribed: number; pendingLinks: number };
export function parseSubscriberCounts(value: unknown): SubscriberCounts | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const count = (v: unknown) => typeof v === "string" && /^(0|[1-9][0-9]*)$/.test(v) && Number.isSafeInteger(Number(v)) ? Number(v) : null;
  const active = count(row.active), suppressed = count(row.suppressed), unsubscribed = count(row.unsubscribed), pendingLinks = count(row.pending_links);
  if (active === null || suppressed === null || unsubscribed === null || pendingLinks === null) return null;
  return { active, suppressed, unsubscribed, pendingLinks };
}

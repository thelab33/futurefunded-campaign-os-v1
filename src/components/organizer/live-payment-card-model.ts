export type LivePaymentCardState = {
  kind: "loading" | "ready" | "handoff" | "blocked" | "unavailable" | "denied";
  detail: string;
};
export const checkingLivePayment: LivePaymentCardState = { kind: "loading", detail: "Checking the production payment service." };
export const unavailableLivePayment: LivePaymentCardState = { kind: "unavailable", detail: "Live payment status could not be confirmed. Refresh or review Launch status." };

/** The owner-only production endpoint is the authority; a sandbox response is never accepted. */
export function parseLivePaymentCard(data: unknown, slug: string): LivePaymentCardState {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid live status");
  const report = data as Record<string, unknown>;
  if (report.campaignSlug !== slug || !Array.isArray(report.checks)) throw new Error("Invalid live scope");
  const giving = report.checks.filter(row => row && typeof row === "object" && row.id === "giving");
  if (giving.length !== 1) throw new Error("Ambiguous live status");
  const row = giving[0] as Record<string, unknown>;
  if (row.status === "PASS" && row.detail === null) {
    return { kind: "ready", detail: "The recipient and provider checks passed for new live checkout. This is not proof of received donations or payout settlement." };
  }
  if (row.status === "UNAVAILABLE") return unavailableLivePayment;
  if (row.status !== "BLOCKED" || typeof row.detail !== "string" || !row.detail.trim() || row.detail.length > 600) throw new Error("Invalid live status");
  return { kind: /approved live payment account, webhook and ledger configuration/i.test(row.detail) ? "handoff" : "blocked", detail: row.detail };
}
export async function readLivePaymentCard(slug: string, signal: AbortSignal, fetcher: typeof fetch = fetch): Promise<LivePaymentCardState> {
  if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug)) throw new Error("Invalid campaign");
  const response = await fetcher(`/api/organizer/${encodeURIComponent(slug)}/launch-status`, {
    method: "GET", cache: "no-store", credentials: "same-origin", signal,
  });
  if (response.status === 401 || response.status === 403) return { kind: "denied", detail: "Owner access is required to view live payment status." };
  if (!response.ok) throw new Error("Live status unavailable");
  return parseLivePaymentCard(await response.json(), slug);
}

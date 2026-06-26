import type { FutureFundedDonationLedgerRecord } from "./donation-ledger";
import type { InternalLedgerSearchParams } from "./internal-ledger-access";

export type InternalLedgerFilters = {
  campaignSlug: string;
  limit: number;
  q: string;
  impactId: string;
  eventType: string;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function clampLimit(value?: string | string[], fallback = 25, max = 1000) {
  const raw = firstValue(value);
  const parsed = Number(raw || fallback);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(max, Math.floor(parsed)));
}

export function filtersFromSearchParams(
  searchParams?: InternalLedgerSearchParams,
): InternalLedgerFilters {
  const campaignSlug =
    firstValue(searchParams?.slug) ||
    firstValue(searchParams?.campaign) ||
    "connect-atx-elite";

  return {
    campaignSlug,
    limit: clampLimit(searchParams?.limit, 25, 1000),
    q: (firstValue(searchParams?.q) || "").trim(),
    impactId: (firstValue(searchParams?.impactId) || firstValue(searchParams?.impact) || "all").trim(),
    eventType: (firstValue(searchParams?.eventType) || firstValue(searchParams?.event) || "all").trim(),
  };
}

function searchable(record: FutureFundedDonationLedgerRecord) {
  return [
    record.id,
    record.campaignSlug,
    record.campaignName,
    record.donorDisplayName,
    record.supportFocus,
    record.impactId,
    record.stripeSessionId,
    record.paymentIntentId,
    ...record.stripeEventIds,
    ...record.stripeEventTypes,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function filterLedgerRecords(
  records: FutureFundedDonationLedgerRecord[],
  filters: InternalLedgerFilters,
) {
  const query = filters.q.toLowerCase();

  return records.filter((record) => {
    const matchesQuery = query ? searchable(record).includes(query) : true;
    const matchesImpact =
      !filters.impactId || filters.impactId === "all"
        ? true
        : record.impactId === filters.impactId;
    const matchesEvent =
      !filters.eventType || filters.eventType === "all"
        ? true
        : record.stripeEventTypes.includes(filters.eventType);

    return matchesQuery && matchesImpact && matchesEvent;
  });
}

export function uniqueImpactIds(records: FutureFundedDonationLedgerRecord[]) {
  return [...new Set(records.map((record) => record.impactId).filter(Boolean))].sort();
}

export function uniqueEventTypes(records: FutureFundedDonationLedgerRecord[]) {
  return [
    ...new Set(records.flatMap((record) => record.stripeEventTypes).filter(Boolean)),
  ].sort();
}

export function impactTotals(records: FutureFundedDonationLedgerRecord[]) {
  const totals = new Map<string, { impactId: string; count: number; amountCents: number }>();

  for (const record of records) {
    const key = record.impactId || "custom";
    const current = totals.get(key) || {
      impactId: key,
      count: 0,
      amountCents: 0,
    };

    current.count += 1;
    current.amountCents += record.amountCents;
    totals.set(key, current);
  }

  return [...totals.values()].sort((a, b) => b.amountCents - a.amountCents);
}

export function filteredQueryString(
  filters: InternalLedgerFilters,
  tokenQuery: string,
  options?: { limit?: number },
) {
  const params = new URLSearchParams();

  params.set("slug", filters.campaignSlug);
  params.set("limit", String(options?.limit ?? filters.limit));

  if (filters.q) params.set("q", filters.q);
  if (filters.impactId && filters.impactId !== "all") {
    params.set("impactId", filters.impactId);
  }
  if (filters.eventType && filters.eventType !== "all") {
    params.set("eventType", filters.eventType);
  }

  const token = tokenQuery.startsWith("&") ? tokenQuery.slice(1) : tokenQuery;
  if (token) {
    const tokenParams = new URLSearchParams(token);
    const tokenValue = tokenParams.get("token");
    if (tokenValue) params.set("token", tokenValue);
  }

  return params.toString();
}

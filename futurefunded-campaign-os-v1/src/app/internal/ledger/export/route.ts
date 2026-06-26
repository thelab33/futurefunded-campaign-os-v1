import type { NextRequest } from "next/server";
import {
  getInternalLedgerAccess,
  type InternalLedgerSearchParams,
} from "../../../../lib/internal-ledger-access";
import { readVerifiedDonationsForCampaign } from "../../../../lib/donation-ledger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

function paramsObject(request: NextRequest): InternalLedgerSearchParams {
  const entries: InternalLedgerSearchParams = {};
  request.nextUrl.searchParams.forEach((value, key) => {
    entries[key] = value;
  });
  return entries;
}

function clampLimit(value: string | null) {
  const parsed = Number(value || "500");
  if (!Number.isFinite(parsed)) return 500;
  return Math.max(1, Math.min(1000, Math.floor(parsed)));
}

function csvCell(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  const access = getInternalLedgerAccess(paramsObject(request));

  if (!access.allowed) {
    return new Response(access.reason, {
      status: 403,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "x-robots-tag": "noindex, nofollow",
      },
    });
  }

  const campaignSlug =
    request.nextUrl.searchParams.get("slug") ||
    request.nextUrl.searchParams.get("campaign") ||
    "connect-atx-elite";

  const limit = clampLimit(request.nextUrl.searchParams.get("limit"));
  const records = await readVerifiedDonationsForCampaign(campaignSlug, limit);

  const header = [
    "id",
    "createdAt",
    "updatedAt",
    "campaignSlug",
    "campaignName",
    "amountCents",
    "donorDisplayName",
    "anonymous",
    "supportFocus",
    "impactId",
    "stripeSessionId",
    "paymentIntentId",
    "stripeEventTypes",
    "stripeEventIds",
  ];

  const rows = records.map((record) => [
    record.id,
    record.createdAt,
    record.updatedAt,
    record.campaignSlug,
    record.campaignName,
    record.amountCents,
    record.donorDisplayName,
    record.anonymous,
    record.supportFocus,
    record.impactId,
    record.stripeSessionId || "",
    record.paymentIntentId || "",
    record.stripeEventTypes.join("|"),
    record.stripeEventIds.join("|"),
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\n");

  const filename = `futurefunded-${campaignSlug}-verified-ledger.csv`;

  return new Response(csv + "\n", {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}

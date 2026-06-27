import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import {
  getInternalLedgerAccess,
  type InternalLedgerSearchParams,
} from "../../../../lib/internal-ledger-access";
import { readVerifiedDonationsForCampaign } from "../../../../lib/donation-ledger";
import {
  filterLedgerRecords,
  filtersFromSearchParams,
} from "../../../../lib/internal-ledger-filters";

function safeInternalExportTokenMatches(candidate: string | null) {
  const expected = process.env.FUTUREFUNDED_INTERNAL_LEDGER_TOKEN || "";

  if (!candidate || !expected) {
    return false;
  }

  const candidateBuffer = Buffer.from(candidate);
  const expectedBuffer = Buffer.from(expected);

  if (candidateBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(candidateBuffer, expectedBuffer);
}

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

function csvCell(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  
  // V1.3S.1 tokenized export access
  const exportUrl = new URL(request.url);
  const exportQuery = Object.fromEntries(exportUrl.searchParams.entries()) as Parameters<typeof getInternalLedgerAccess>[0];
  const exportTokenAllowed = safeInternalExportTokenMatches(exportUrl.searchParams.get("token"));
const params = paramsObject(request);
  const access = getInternalLedgerAccess(exportQuery);

  if (!access.allowed && !exportTokenAllowed) {
    return new Response(access.reason, {
      status: 403,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "x-robots-tag": "noindex, nofollow",
      },
    });
  }

  const filters = filtersFromSearchParams(params);
  const records = await readVerifiedDonationsForCampaign(filters.campaignSlug, 1000);
  const filteredRecords = filterLedgerRecords(records, filters).slice(0, filters.limit);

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

  const rows = filteredRecords.map((record) => [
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

  const filename = `futurefunded-${filters.campaignSlug}-verified-ledger.csv`;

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

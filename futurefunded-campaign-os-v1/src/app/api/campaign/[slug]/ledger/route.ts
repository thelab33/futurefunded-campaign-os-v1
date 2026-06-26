import { NextResponse } from "next/server";
import {
  getDonationLedgerStorageStatus,
  readDonationLedgerSummary,
  readVerifiedDonationsForCampaign,
} from "../../../../../lib/donation-ledger";

export const runtime = "nodejs";

type LedgerRouteContext = {
  params: Promise<{ slug: string }> | { slug: string };
};

export async function GET(request: Request, context: LedgerRouteContext) {
  const { slug } = await context.params;
  const url = new URL(request.url);
  const limitParam = Number(url.searchParams.get("limit") || "12");
  const limit = Number.isFinite(limitParam)
    ? Math.max(1, Math.min(50, Math.floor(limitParam)))
    : 12;

  const records = await readVerifiedDonationsForCampaign(slug, limit);
  const summary = await readDonationLedgerSummary(slug);

  return NextResponse.json({
    ok: true,
    campaignSlug: slug,
    records,
    summary: {
      ...summary,
      notAppliedToCampaignTotals: summary.notAppliedToCampaignTotals,
    },
    notAppliedToCampaignTotals: summary.notAppliedToCampaignTotals,
    storage: getDonationLedgerStorageStatus(),
  });
}

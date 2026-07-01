"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  Campaign,
  CampaignRecentSupportItem,
  MoneyCents,
} from "../../lib/campaign";
import { formatMoney } from "../../lib/campaign";

const ledgerLimit = 6;

type VerifiedLedgerRecord = {
  id: string;
  status: "verified";
  createdAt: string;
  campaignSlug: string;
  amountCents: MoneyCents;
  donorDisplayName: string;
  anonymous: boolean;
  supportFocus: string;
  impactId: string;
  stripeEventTypes: string[];
};

type LedgerApiResponse = {
  ok?: boolean;
  records?: VerifiedLedgerRecord[];
  summary?: {
    verifiedDonationCount: number;
    verifiedTotalCents: MoneyCents;
    notAppliedToCampaignTotals: boolean;
  };
};

type LedgerLoadState = "loading" | "loaded" | "error";

type VisibleLedgerItem = {
  id: string;
  displayName: string;
  amountCents: MoneyCents;
  focus: string;
  when: string;
  note: string;
  verified: boolean;
};

function fallbackItemToVisible(item: CampaignRecentSupportItem): VisibleLedgerItem {
  return {
    id: item.id,
    displayName: item.anonymous ? "Anonymous supporter" : item.displayName,
    amountCents: item.amountCents,
    focus: item.focus,
    when: item.when,
    note: item.note,
    verified: false,
  };
}

function verifiedRecordToVisible(record: VerifiedLedgerRecord): VisibleLedgerItem {
  return {
    id: record.id,
    displayName: record.anonymous ? "Anonymous supporter" : record.donorDisplayName,
    amountCents: record.amountCents,
    focus: record.supportFocus || "season",
    when: "Verified by Stripe",
    note: `Stored from ${
      record.stripeEventTypes.join(" + ") || "webhook"
    } for ${record.impactId}.`,
    verified: true,
  };
}

function ledgerEndpointFor(slug: string) {
  return `/api/campaign/${slug}/ledger?limit=${ledgerLimit}`;
}

function ledgerStatusLabel({
  loadState,
  verifiedCount,
}: {
  loadState: LedgerLoadState;
  verifiedCount: number;
}) {
  if (verifiedCount > 0) {
    return `${verifiedCount} verified local record${verifiedCount === 1 ? "" : "s"}`;
  }

  if (loadState === "loading") {
    return "Checking local ledger";
  }

  if (loadState === "error") {
    return "Ledger preview fallback active";
  }

  return "Awaiting verified test donations";
}

export function CampaignLedger({ campaign }: { campaign: Campaign }) {
  const fallbackItems = useMemo(
    () => campaign.recentSupport.map(fallbackItemToVisible),
    [campaign.recentSupport],
  );

  const [records, setRecords] = useState<VerifiedLedgerRecord[]>([]);
  const [loadState, setLoadState] = useState<LedgerLoadState>("loading");

  useEffect(() => {
    const controller = new AbortController();

    async function loadLedger() {
      setLoadState("loading");

      try {
        const response = await fetch(ledgerEndpointFor(campaign.slug), {
          cache: "no-store",
          signal: controller.signal,
        });

        const data = (await response.json().catch(() => ({}))) as LedgerApiResponse;

        if (!response.ok || !data.ok || !Array.isArray(data.records)) {
          throw new Error("Ledger response was not ready.");
        }

        setRecords(data.records);
        setLoadState("loaded");
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setRecords([]);
        setLoadState("error");
      }
    }

    void loadLedger();

    return () => {
      controller.abort();
    };
  }, [campaign.slug]);

  const visibleItems = useMemo(() => {
    return records.length > 0 ? records.map(verifiedRecordToVisible) : fallbackItems;
  }, [fallbackItems, records]);

  const hasVerifiedRecords = records.length > 0;
  const statusLabel = ledgerStatusLabel({
    loadState,
    verifiedCount: records.length,
  });

  return (
    <section className="ffLedger ffShell" aria-labelledby="ledger-title">
      <div className="ffSectionHead">
        <p className="ffKicker">Verified support ledger</p>
        <h2 id="ledger-title">
          {hasVerifiedRecords
            ? "Recent support verified by Stripe webhooks."
            : "Recent support, ready for verified webhooks."}
        </h2>
        <p>
          {hasVerifiedRecords
            ? "These local test donations were written only after Stripe sent a verified webhook. Campaign totals stay unchanged until the totals layer is ready."
            : "FutureFunded keeps recent support visible while the verified ledger checks for Stripe-confirmed donations."}
        </p>

        <span
          className={hasVerifiedRecords ? "ffLedgerStatus is-live" : "ffLedgerStatus"}
          aria-live="polite"
        >
          {statusLabel}
        </span>
      </div>

      <div className="ffLedgerGrid" role="list" aria-label="Recent support ledger">
        {visibleItems.map((item) => (
          <article
            key={item.id}
            className={item.verified ? "is-verified" : ""}
            role="listitem"
          >
            <div>
              <strong>{item.displayName}</strong>
              <span>
                {item.when} · {item.focus}
              </span>
            </div>
            <b>{formatMoney(item.amountCents)}</b>
            <p>{item.note}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

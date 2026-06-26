"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  Campaign,
  CampaignRecentSupportItem,
  MoneyCents,
} from "../../lib/campaign";
import { formatMoney } from "../../lib/campaign";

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
    focus: record.supportFocus,
    when: "Verified by Stripe",
    note: `Stored from ${record.stripeEventTypes.join(" + ") || "webhook"} for ${record.impactId}.`,
    verified: true,
  };
}

export function CampaignLedger({ campaign }: { campaign: Campaign }) {
  const fallbackItems = useMemo(
    () => campaign.recentSupport.map(fallbackItemToVisible),
    [campaign.recentSupport],
  );

  const [records, setRecords] = useState<VerifiedLedgerRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;

    async function loadLedger() {
      try {
        const response = await fetch(`/api/campaign/${campaign.slug}/ledger?limit=6`, {
          cache: "no-store",
        });

        const data = (await response.json().catch(() => ({}))) as LedgerApiResponse;

        if (alive && response.ok && data.ok && Array.isArray(data.records)) {
          setRecords(data.records);
        }
      } catch {
        if (alive) {
          setRecords([]);
        }
      } finally {
        if (alive) {
          setLoaded(true);
        }
      }
    }

    void loadLedger();

    return () => {
      alive = false;
    };
  }, [campaign.slug]);

  const visibleItems = records.length > 0
    ? records.map(verifiedRecordToVisible)
    : fallbackItems;

  const hasVerifiedRecords = records.length > 0;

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
            ? "These local test donations were written only after Stripe sent a verified webhook. Campaign totals stay unchanged until V1.3D."
            : "V1.3C stores verified webhook donations locally first. Campaign totals stay unchanged until the totals layer is ready."}
        </p>

        <span className={hasVerifiedRecords ? "ffLedgerStatus is-live" : "ffLedgerStatus"}>
          {hasVerifiedRecords
            ? `${records.length} verified local record${records.length === 1 ? "" : "s"}`
            : loaded
              ? "Awaiting verified test donations"
              : "Checking local ledger"}
        </span>
      </div>

      <div className="ffLedgerGrid">
        {visibleItems.map((item) => (
          <article key={item.id} className={item.verified ? "is-verified" : ""}>
            <div>
              <strong>{item.displayName}</strong>
              <span>{item.when} · {item.focus}</span>
            </div>
            <b>{formatMoney(item.amountCents)}</b>
            <p>{item.note}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

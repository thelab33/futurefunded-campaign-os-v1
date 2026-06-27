import type { Metadata } from "next";
import Link from "next/link";
import {
  getDonationLedgerStorageStatus,
  readVerifiedDonationsForCampaign,
} from "../../../lib/donation-ledger";
import {
  getInternalLedgerAccess,
  internalLedgerTokenQuery,
  type InternalLedgerSearchParams,
} from "../../../lib/internal-ledger-access";
import {
  InternalAdminRail,
  InternalProductionBanner,
} from "../../../components/internal/InternalAdminShell";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Donor Insights · FutureFunded Campaign OS",
  robots: {
    index: false,
    follow: false,
  },
};

type InsightsPageProps = {
  searchParams?: Promise<
    InternalLedgerSearchParams & { slug?: string; campaign?: string; limit?: string }
  >;
};

type LedgerRecordLike = Record<string, unknown>;

type GiftInsight = {
  id: string;
  donor: string;
  amountCents: number;
  supportFocus: string;
  paymentIntentId: string;
  stripeSessionId: string;
  timestamp: string;
};

type FocusInsight = {
  focus: string;
  amountCents: number;
  count: number;
  percent: number;
};

const DEFAULT_CAMPAIGN_SLUG = "connect-atx-elite";

function normalizeSlug(value: unknown) {
  if (typeof value !== "string") return DEFAULT_CAMPAIGN_SLUG;
  const trimmed = value.trim();
  return trimmed || DEFAULT_CAMPAIGN_SLUG;
}

function normalizeLimit(value: unknown) {
  const parsed = typeof value === "string" ? Number(value) : 10;

  if (!Number.isFinite(parsed)) return 10;
  return Math.min(Math.max(Math.floor(parsed), 5), 25);
}

function asNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function asString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function firstString(record: LedgerRecordLike, keys: string[]) {
  for (const key of keys) {
    const value = asString(record[key]);
    if (value) return value;
  }

  return "";
}

function amountFromRecord(record: LedgerRecordLike) {
  return (
    asNumber(record.amountCents) ||
    asNumber(record.amount_cents) ||
    Math.round(asNumber(record.amount) * 100)
  );
}

function dollars(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function percent(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(value);
}

function donorName(record: LedgerRecordLike) {
  return (
    firstString(record, [
      "donorDisplayName",
      "donorName",
      "customerName",
      "name",
      "displayName",
    ]) || "Private supporter"
  );
}

function supportFocus(record: LedgerRecordLike) {
  return (
    firstString(record, ["supportFocus", "teamFocus", "impactArea", "focus"]) ||
    "General campaign support"
  );
}

function timestamp(record: LedgerRecordLike) {
  return firstString(record, [
    "createdAt",
    "receivedAt",
    "updatedAt",
    "timestamp",
    "eventCreatedAt",
  ]);
}

function dateValue(value: string) {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function giftFromRecord(record: LedgerRecordLike, index: number): GiftInsight {
  const paymentIntentId = firstString(record, ["paymentIntentId", "payment_intent"]);
  const stripeSessionId = firstString(record, [
    "stripeSessionId",
    "checkoutSessionId",
    "sessionId",
  ]);
  const id =
    paymentIntentId ||
    stripeSessionId ||
    firstString(record, ["id", "ledgerId", "eventId"]) ||
    `gift-${index}`;

  return {
    id,
    donor: donorName(record),
    amountCents: amountFromRecord(record),
    supportFocus: supportFocus(record),
    paymentIntentId,
    stripeSessionId,
    timestamp: timestamp(record),
  };
}

function focusInsights(gifts: GiftInsight[], totalCents: number): FocusInsight[] {
  const grouped = new Map<string, { amountCents: number; count: number }>();

  for (const gift of gifts) {
    const current = grouped.get(gift.supportFocus) ?? {
      amountCents: 0,
      count: 0,
    };

    current.amountCents += gift.amountCents;
    current.count += 1;
    grouped.set(gift.supportFocus, current);
  }

  return Array.from(grouped.entries())
    .map(([focus, value]) => ({
      focus,
      amountCents: value.amountCents,
      count: value.count,
      percent: totalCents > 0 ? value.amountCents / totalCents : 0,
    }))
    .sort((a, b) => b.amountCents - a.amountCents);
}

function donorCounts(gifts: GiftInsight[]) {
  const known = gifts.filter((gift) => gift.donor !== "Private supporter");
  const privateCount = gifts.length - known.length;
  const uniqueKnown = new Set(known.map((gift) => gift.donor)).size;

  return {
    knownCount: known.length,
    privateCount,
    uniqueKnown,
  };
}

export default async function InternalInsightsPage({
  searchParams,
}: InsightsPageProps) {
  const query = (await searchParams) ?? {};
  const access = getInternalLedgerAccess(query);
  const tokenQuery = internalLedgerTokenQuery(query);
  const tokenSuffix = tokenQuery ? `?${tokenQuery.slice(1)}` : "";
  const storage = getDonationLedgerStorageStatus();
  const campaignSlug = normalizeSlug(query.slug || query.campaign);
  const limit = normalizeLimit(query.limit);

  if (!access.allowed) {
    return (
      <main className="ffInternalLedger">
        <section className="ffInternalLedger__locked">
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Donor insights access is protected.</h1>
          <p>{access.reason}</p>
          <code>FUTUREFUNDED_INTERNAL_LEDGER_TOKEN=&lt;long-random-token&gt;</code>
          <Link href={`/c/${campaignSlug}`}>Back to campaign</Link>
        </section>
      </main>
    );
  }

  const verifiedRecords = (await readVerifiedDonationsForCampaign(
    campaignSlug,
    1000,
  )) as LedgerRecordLike[];

  const gifts = verifiedRecords
    .map(giftFromRecord)
    .filter((gift) => gift.amountCents > 0);

  const verifiedCents = gifts.reduce((sum, gift) => sum + gift.amountCents, 0);
  const averageGiftCents = gifts.length ? Math.round(verifiedCents / gifts.length) : 0;
  const topGifts = [...gifts]
    .sort((a, b) => b.amountCents - a.amountCents)
    .slice(0, limit);
  const focusRows = focusInsights(gifts, verifiedCents);
  const donorSummary = donorCounts(gifts);
  const paymentIntentCovered = gifts.filter((gift) => gift.paymentIntentId).length;
  const checkoutSessionCovered = gifts.filter((gift) => gift.stripeSessionId).length;
  const latestGift = [...gifts].sort(
    (a, b) => dateValue(b.timestamp) - dateValue(a.timestamp),
  )[0];

  const campaignHref = `/internal/campaign?slug=${encodeURIComponent(campaignSlug)}${tokenQuery ? `&${tokenQuery.slice(1)}` : ""}`;
  const activityHref = `/internal/activity?slug=${encodeURIComponent(campaignSlug)}&limit=25${tokenQuery ? `&${tokenQuery.slice(1)}` : ""}`;
  const ledgerHref = `/internal/ledger?slug=${encodeURIComponent(campaignSlug)}${tokenQuery}`;
  const exportHref = `/internal/ledger/export?slug=${encodeURIComponent(
    campaignSlug,
  )}&limit=1000${tokenQuery ? `&${tokenQuery.slice(1)}` : ""}`;

  return (
    <main className="ffInternalLedger ffInternalInsights">
      <InternalAdminRail
        active="insights"
        tokenSuffix={tokenSuffix}
        campaignSlug={campaignSlug}
        csvHref={exportHref}
      />
      <InternalProductionBanner access={access} storage={storage} />

      <section className="ffInternalLedger__hero">
        <div>
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Donor insights</h1>
          <p>
            Verified-giving intelligence for average gift size, top gifts,
            support-focus totals, donor recognition, and Stripe coverage.
          </p>
        </div>

        <div className="ffInternalLedger__actions">
          <Link href={campaignHref}>Campaign snapshot</Link>
          <Link href={activityHref}>Activity timeline</Link>
        </div>
      </section>

      <section className="ffInternalLedger__stats" aria-label="Donor insight summary">
        <article>
          <span>Verified raised</span>
          <strong>{dollars(verifiedCents)}</strong>
        </article>
        <article>
          <span>Average gift</span>
          <strong>{dollars(averageGiftCents)}</strong>
        </article>
        <article>
          <span>Verified gifts</span>
          <strong>{gifts.length}</strong>
        </article>
        <article>
          <span>Latest gift</span>
          <strong>{latestGift ? dollars(latestGift.amountCents) : "$0"}</strong>
        </article>
      </section>

      <section className="ffInternalInsightsGrid" aria-label="Donor recognition and coverage">
        <article>
          <span>Known donor gifts</span>
          <strong>{donorSummary.knownCount}</strong>
          <em>{donorSummary.uniqueKnown} unique named supporters.</em>
        </article>
        <article>
          <span>Private gifts</span>
          <strong>{donorSummary.privateCount}</strong>
          <em>Privacy-preserving gifts in verified ledger records.</em>
        </article>
        <article>
          <span>Payment intent coverage</span>
          <strong>{percent(gifts.length ? paymentIntentCovered / gifts.length : 0)}</strong>
          <em>{paymentIntentCovered}/{gifts.length} gifts include payment intent IDs.</em>
        </article>
        <article>
          <span>Checkout session coverage</span>
          <strong>{percent(gifts.length ? checkoutSessionCovered / gifts.length : 0)}</strong>
          <em>{checkoutSessionCovered}/{gifts.length} gifts include checkout session IDs.</em>
        </article>
      </section>

      <section className="ffInternalInsightsPanel" aria-label="Support focus totals">
        <div>
          <p className="ffKicker">Support-focus totals</p>
          <h2>Where verified support is going</h2>
          <p>
            Totals are computed from verified ledger records only. This does not
            mutate payment data or webhook behavior.
          </p>
        </div>

        <div className="ffInternalInsightsBars">
          {focusRows.length ? (
            focusRows.map((row) => (
              <article key={row.focus}>
                <div>
                  <span>{row.focus}</span>
                  <strong>{dollars(row.amountCents)}</strong>
                  <em>{row.count} gift{row.count === 1 ? "" : "s"} · {percent(row.percent)}</em>
                </div>
                <div aria-hidden="true">
                  <i style={{ width: `${Math.max(row.percent * 100, 4)}%` }} />
                </div>
              </article>
            ))
          ) : (
            <p>No support-focus totals yet.</p>
          )}
        </div>
      </section>

      <section className="ffInternalInsightsPanel" aria-label="Top verified gifts">
        <div>
          <p className="ffKicker">Top verified gifts</p>
          <h2>Largest confirmed support</h2>
          <p>
            Ranked by verified amount from the ledger. Donor names respect the
            display values already stored in Campaign OS.
          </p>
        </div>

        <div className="ffInternalInsightsTable" role="table" aria-label="Top gifts table">
          <div role="row">
            <span role="columnheader">Donor</span>
            <span role="columnheader">Amount</span>
            <span role="columnheader">Focus</span>
            <span role="columnheader">Coverage</span>
          </div>

          {topGifts.length ? (
            topGifts.map((gift) => (
              <div role="row" key={gift.id}>
                <span role="cell">{gift.donor}</span>
                <strong role="cell">{dollars(gift.amountCents)}</strong>
                <span role="cell">{gift.supportFocus}</span>
                <em role="cell">
                  {gift.paymentIntentId ? "PI" : "No PI"} ·{" "}
                  {gift.stripeSessionId ? "Session" : "No session"}
                </em>
              </div>
            ))
          ) : (
            <div role="row">
              <span role="cell">No verified gifts yet</span>
              <strong role="cell">$0</strong>
              <span role="cell">—</span>
              <em role="cell">—</em>
            </div>
          )}
        </div>
      </section>

      <section className="ffInternalCampaignLinks" aria-label="Insights operations links">
        <Link href={campaignHref}>
          <span>Campaign snapshot</span>
          <strong>/internal/campaign</strong>
        </Link>
        <Link href={activityHref}>
          <span>Activity timeline</span>
          <strong>/internal/activity</strong>
        </Link>
        <Link href={ledgerHref}>
          <span>Verified ledger</span>
          <strong>/internal/ledger</strong>
        </Link>
        <Link href={`/internal/readiness${tokenSuffix}`}>
          <span>Readiness</span>
          <strong>/internal/readiness</strong>
        </Link>
        <Link href={`/internal/health${tokenSuffix}`}>
          <span>Health</span>
          <strong>/internal/health</strong>
        </Link>
        <Link href={exportHref}>
          <span>CSV export</span>
          <strong>/internal/ledger/export</strong>
        </Link>
      </section>
    </main>
  );
}

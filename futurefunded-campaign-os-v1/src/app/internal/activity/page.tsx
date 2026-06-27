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
  title: "Activity Timeline · FutureFunded Campaign OS",
  robots: {
    index: false,
    follow: false,
  },
};

type ActivityPageProps = {
  searchParams?: Promise<InternalLedgerSearchParams & { slug?: string; campaign?: string; limit?: string }>;
};

type LedgerRecordLike = Record<string, unknown>;

type ActivityItem = {
  id: string;
  dateKey: string;
  sortValue: number;
  displayDate: string;
  donor: string;
  amountCents: number;
  supportFocus: string;
  paymentIntentId: string;
  stripeSessionId: string;
  eventType: string;
};

const DEFAULT_CAMPAIGN_SLUG = "connect-atx-elite";

function normalizeSlug(value: unknown) {
  if (typeof value !== "string") return DEFAULT_CAMPAIGN_SLUG;
  const trimmed = value.trim();
  return trimmed || DEFAULT_CAMPAIGN_SLUG;
}

function normalizeLimit(value: unknown) {
  const parsed = typeof value === "string" ? Number(value) : 25;

  if (!Number.isFinite(parsed)) return 25;
  return Math.min(Math.max(Math.floor(parsed), 5), 100);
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

function dollars(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function firstString(record: LedgerRecordLike, keys: string[]) {
  for (const key of keys) {
    const value = asString(record[key]);
    if (value) return value;
  }

  return "";
}

function firstDate(record: LedgerRecordLike) {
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

function dateKey(value: string) {
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return "Undated activity";
  return parsed.toISOString().slice(0, 10);
}

function displayDate(value: string) {
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return "No timestamp";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function eventType(record: LedgerRecordLike) {
  return (
    firstString(record, ["eventType", "stripeEventType", "type"]) ||
    "verified donation"
  );
}

function toActivityItem(record: LedgerRecordLike, index: number): ActivityItem {
  const timestamp = firstDate(record);
  const paymentIntentId = firstString(record, ["paymentIntentId", "payment_intent"]);
  const stripeSessionId = firstString(record, ["stripeSessionId", "checkoutSessionId", "sessionId"]);
  const donor =
    firstString(record, ["donorDisplayName", "donorName", "customerName", "name"]) ||
    "Private supporter";
  const supportFocus =
    firstString(record, ["supportFocus", "teamFocus", "impactArea"]) ||
    "General campaign support";

  return {
    id:
      paymentIntentId ||
      stripeSessionId ||
      firstString(record, ["id", "ledgerId", "eventId"]) ||
      `activity-${index}`,
    dateKey: dateKey(timestamp),
    sortValue: dateValue(timestamp),
    displayDate: displayDate(timestamp),
    donor,
    amountCents: asNumber(record.amountCents),
    supportFocus,
    paymentIntentId,
    stripeSessionId,
    eventType: eventType(record),
  };
}

function groupByDate(items: ActivityItem[]) {
  const grouped = new Map<string, ActivityItem[]>();

  for (const item of items) {
    const list = grouped.get(item.dateKey) ?? [];
    list.push(item);
    grouped.set(item.dateKey, list);
  }

  return Array.from(grouped.entries()).map(([date, records]) => ({
    date,
    records,
  }));
}

export default async function InternalActivityPage({
  searchParams,
}: ActivityPageProps) {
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
          <h1>Activity timeline access is protected.</h1>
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

  const activity = verifiedRecords
    .map(toActivityItem)
    .sort((a, b) => b.sortValue - a.sortValue)
    .slice(0, limit);

  const groupedActivity = groupByDate(activity);
  const verifiedCents = verifiedRecords.reduce(
    (sum, record) => sum + asNumber(record.amountCents),
    0,
  );
  const newestActivity = activity[0]?.displayDate || "No verified activity yet";
  const ledgerHref = `/internal/ledger?slug=${encodeURIComponent(campaignSlug)}${tokenQuery}`;
  const campaignHref = `/internal/campaign?slug=${encodeURIComponent(campaignSlug)}${tokenQuery ? `&${tokenQuery.slice(1)}` : ""}`;
  const exportHref = `/internal/ledger/export?slug=${encodeURIComponent(
    campaignSlug,
  )}&limit=1000${tokenQuery ? `&${tokenQuery.slice(1)}` : ""}`;

  return (
    <main className="ffInternalLedger ffInternalActivity">
      <InternalAdminRail
        active="activity"
        tokenSuffix={tokenSuffix}
        campaignSlug={campaignSlug}
        csvHref={exportHref}
      />
      <InternalProductionBanner access={access} storage={storage} />

      <section className="ffInternalLedger__hero">
        <div>
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Activity timeline</h1>
          <p>
            Recent verified donation activity from webhook-backed ledger records,
            grouped newest first for operations review.
          </p>
        </div>

        <div className="ffInternalLedger__actions">
          <Link href={campaignHref}>Campaign snapshot</Link>
          <Link href={ledgerHref}>View ledger</Link>
        </div>
      </section>

      <section className="ffInternalLedger__stats" aria-label="Activity summary">
        <article>
          <span>Verified raised</span>
          <strong>{dollars(verifiedCents)}</strong>
        </article>
        <article>
          <span>Ledger records</span>
          <strong>{verifiedRecords.length}</strong>
        </article>
        <article>
          <span>Shown now</span>
          <strong>{activity.length}</strong>
        </article>
        <article>
          <span>Latest activity</span>
          <strong>{newestActivity}</strong>
        </article>
      </section>

      <section className="ffInternalActivityTimeline" aria-label="Recent activity timeline">
        {groupedActivity.length ? (
          groupedActivity.map((group) => (
            <section key={group.date} className="ffInternalActivityDay">
              <div className="ffInternalActivityDay__header">
                <span>{group.date}</span>
                <strong>{group.records.length} event{group.records.length === 1 ? "" : "s"}</strong>
              </div>

              <div className="ffInternalActivityDay__items">
                {group.records.map((item) => (
                  <article key={item.id}>
                    <div>
                      <span>{item.eventType}</span>
                      <strong>{item.donor}</strong>
                      <em>{item.displayDate}</em>
                    </div>

                    <dl>
                      <div>
                        <dt>Amount</dt>
                        <dd>{dollars(item.amountCents)}</dd>
                      </div>
                      <div>
                        <dt>Focus</dt>
                        <dd>{item.supportFocus}</dd>
                      </div>
                      <div>
                        <dt>Payment intent</dt>
                        <dd>{item.paymentIntentId || "Not captured"}</dd>
                      </div>
                      <div>
                        <dt>Checkout session</dt>
                        <dd>{item.stripeSessionId || "Not captured"}</dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
            </section>
          ))
        ) : (
          <section className="ffInternalActivityEmpty">
            <p className="ffKicker">No recent activity</p>
            <h2>No verified ledger records yet.</h2>
            <p>
              When Stripe webhook-backed donations are verified, they will appear
              here in newest-first order.
            </p>
          </section>
        )}
      </section>

      <section className="ffInternalCampaignLinks" aria-label="Activity operations links">
        <Link href={campaignHref}>
          <span>Campaign snapshot</span>
          <strong>/internal/campaign</strong>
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
        <Link href={`/api/campaign/${campaignSlug}/ledger`} target="_blank">
          <span>Ledger JSON</span>
          <strong>/api/campaign/{campaignSlug}/ledger</strong>
        </Link>
        <Link href={exportHref}>
          <span>CSV export</span>
          <strong>/internal/ledger/export</strong>
        </Link>
      </section>
    </main>
  );
}

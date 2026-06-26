import type { Metadata } from "next";
import Link from "next/link";
import {
  getDonationLedgerStorageStatus,
  readDonationLedgerSummary,
  readVerifiedDonationsForCampaign,
} from "../../../lib/donation-ledger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Internal Ledger · FutureFunded Campaign OS",
  robots: {
    index: false,
    follow: false,
  },
};

type LedgerSearchParams = {
  slug?: string;
  campaign?: string;
  limit?: string;
};

type LedgerPageProps = {
  searchParams?: Promise<LedgerSearchParams>;
};

function internalLedgerEnabled() {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.FUTUREFUNDED_INTERNAL_LEDGER_ENABLED === "1"
  );
}

function formatCurrency(amountCents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amountCents / 100);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function maskStripeId(value?: string) {
  if (!value) return "—";
  if (value.length <= 14) return value;
  return `${value.slice(0, 10)}…${value.slice(-6)}`;
}

function clampLimit(value?: string) {
  const parsed = Number(value || "25");
  if (!Number.isFinite(parsed)) return 25;
  return Math.max(1, Math.min(50, Math.floor(parsed)));
}

export default async function InternalLedgerPage({ searchParams }: LedgerPageProps) {
  const query = (await searchParams) ?? {};
  const campaignSlug = query.slug || query.campaign || "connect-atx-elite";
  const limit = clampLimit(query.limit);

  const storage = getDonationLedgerStorageStatus();

  if (!internalLedgerEnabled()) {
    return (
      <main className="ffInternalLedger">
        <section className="ffInternalLedger__locked">
          <p className="ffKicker">Internal ledger locked</p>
          <h1>Production access is disabled.</h1>
          <p>
            This internal view is available automatically in local development. For
            production, enable it only after access is protected.
          </p>
          <code>FUTUREFUNDED_INTERNAL_LEDGER_ENABLED=1</code>
          <Link href={`/c/${campaignSlug}`}>Back to campaign</Link>
        </section>
      </main>
    );
  }

  const [summary, records] = await Promise.all([
    readDonationLedgerSummary(campaignSlug),
    readVerifiedDonationsForCampaign(campaignSlug, limit),
  ]);

  return (
    <main className="ffInternalLedger">
      <section className="ffInternalLedger__hero">
        <div>
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Verified donation ledger</h1>
          <p>
            Inspect Stripe-verified campaign donations, dedupe behavior, storage
            driver status, and campaign totals without using curl.
          </p>
        </div>

        <div className="ffInternalLedger__actions">
          <Link href={`/c/${campaignSlug}`}>Open campaign</Link>
          <Link href={`/api/campaign/${campaignSlug}/ledger`} target="_blank">
            View JSON
          </Link>
        </div>
      </section>

      <section className="ffInternalLedger__stats" aria-label="Verified ledger stats">
        <article>
          <span>Verified total</span>
          <strong>{formatCurrency(summary.verifiedTotalCents)}</strong>
        </article>
        <article>
          <span>Verified gifts</span>
          <strong>{summary.verifiedDonationCount}</strong>
        </article>
        <article>
          <span>Campaign</span>
          <strong>{campaignSlug}</strong>
        </article>
        <article>
          <span>Active driver</span>
          <strong>{storage.activeDriver}</strong>
        </article>
      </section>

      <section className="ffInternalLedger__storage" aria-label="Ledger storage status">
        <div>
          <p className="ffKicker">Storage status</p>
          <h2>{storage.storageKind.replace("_", " ")}</h2>
        </div>

        <dl>
          <div>
            <dt>Configured</dt>
            <dd>{storage.configuredDriver}</dd>
          </div>
          <div>
            <dt>Active</dt>
            <dd>{storage.activeDriver}</dd>
          </div>
          <div>
            <dt>Production ready</dt>
            <dd>{storage.productionReady ? "Yes" : "No"}</dd>
          </div>
          <div>
            <dt>Database URL</dt>
            <dd>{storage.databaseUrlConfigured ? "Configured" : "Missing"}</dd>
          </div>
        </dl>

        {storage.fallbackReason ? (
          <p className="ffInternalLedger__warning">{storage.fallbackReason}</p>
        ) : null}
      </section>

      <section className="ffInternalLedger__tableWrap" aria-label="Verified donations">
        <div className="ffInternalLedger__tableHead">
          <div>
            <p className="ffKicker">Records</p>
            <h2>Latest verified donations</h2>
          </div>
          <p>Showing up to {limit} records.</p>
        </div>

        {records.length ? (
          <div className="ffInternalLedger__tableScroller">
            <table className="ffInternalLedger__table">
              <thead>
                <tr>
                  <th>Created</th>
                  <th>Donor</th>
                  <th>Amount</th>
                  <th>Impact</th>
                  <th>Events</th>
                  <th>Stripe refs</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{formatDate(record.createdAt)}</td>
                    <td>
                      <strong>{record.donorDisplayName}</strong>
                      <span>{record.anonymous ? "Anonymous" : record.campaignName}</span>
                    </td>
                    <td>{formatCurrency(record.amountCents)}</td>
                    <td>
                      <strong>{record.impactId}</strong>
                      <span>{record.supportFocus}</span>
                    </td>
                    <td>
                      <strong>{record.stripeEventTypes.length}</strong>
                      <span>{record.stripeEventTypes.join(", ")}</span>
                    </td>
                    <td>
                      <span>Session: {maskStripeId(record.stripeSessionId)}</span>
                      <span>Intent: {maskStripeId(record.paymentIntentId)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="ffInternalLedger__empty">
            <h3>No verified donations yet.</h3>
            <p>
              Complete a Stripe Checkout test donation and return here to inspect
              the verified ledger record.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}

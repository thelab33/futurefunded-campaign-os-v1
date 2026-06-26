import type { Metadata } from "next";
import Link from "next/link";
import {
  getDonationLedgerStorageStatus,
  readDonationLedgerSummary,
  readVerifiedDonationsForCampaign,
} from "../../../lib/donation-ledger";
import {
  getInternalLedgerAccess,
  internalLedgerTokenQuery,
  type InternalLedgerSearchParams,
} from "../../../lib/internal-ledger-access";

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

type LedgerSearchParams = InternalLedgerSearchParams & {
  slug?: string;
  campaign?: string;
  limit?: string;
  token?: string;
};

type LedgerPageProps = {
  searchParams?: Promise<LedgerSearchParams>;
};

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

function clampLimit(value?: string | string[]) {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw || "25");
  if (!Number.isFinite(parsed)) return 25;
  return Math.max(1, Math.min(50, Math.floor(parsed)));
}

export default async function InternalLedgerPage({
  searchParams,
}: LedgerPageProps) {
  const query = (await searchParams) ?? {};
  const campaignSlug =
    (Array.isArray(query.slug) ? query.slug[0] : query.slug) ||
    (Array.isArray(query.campaign) ? query.campaign[0] : query.campaign) ||
    "connect-atx-elite";
  const limit = clampLimit(query.limit);
  const tokenQuery = internalLedgerTokenQuery(query);
  const access = getInternalLedgerAccess(query);
  const storage = getDonationLedgerStorageStatus();

  if (!access.allowed) {
    return (
      <main className="ffInternalLedger">
        <section className="ffInternalLedger__locked">
          <p className="ffKicker">Internal ledger locked</p>
          <h1>Access is protected.</h1>
          <p>{access.reason}</p>

          <div className="ffInternalLedger__lockGrid">
            <article>
              <span>Production</span>
              <strong>{access.isProduction ? "Yes" : "No"}</strong>
            </article>
            <article>
              <span>Enabled flag</span>
              <strong>{access.enabledInProduction ? "On" : "Off"}</strong>
            </article>
            <article>
              <span>Token configured</span>
              <strong>{access.tokenConfigured ? "Yes" : "No"}</strong>
            </article>
          </div>

          <code>FUTUREFUNDED_INTERNAL_LEDGER_TOKEN=&lt;long-random-token&gt;</code>
          <Link href={`/c/${campaignSlug}`}>Back to campaign</Link>
        </section>
      </main>
    );
  }

  const [summary, records] = await Promise.all([
    readDonationLedgerSummary(campaignSlug),
    readVerifiedDonationsForCampaign(campaignSlug, limit),
  ]);

  const jsonHref = `/api/campaign/${campaignSlug}/ledger`;
  const csvHref = `/internal/ledger/export?slug=${encodeURIComponent(
    campaignSlug,
  )}&limit=1000${tokenQuery}`;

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
          <Link href={jsonHref} target="_blank">
            View JSON
          </Link>
          <Link href={csvHref}>Export CSV</Link>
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

      <section className="ffInternalLedger__storage" aria-label="Internal access status">
        <div>
          <p className="ffKicker">Access status</p>
          <h2>{access.tokenRequired ? "Token protected" : "Local dev open"}</h2>
        </div>

        <dl>
          <div>
            <dt>Allowed</dt>
            <dd>{access.allowed ? "Yes" : "No"}</dd>
          </div>
          <div>
            <dt>Production</dt>
            <dd>{access.isProduction ? "Yes" : "No"}</dd>
          </div>
          <div>
            <dt>Token required</dt>
            <dd>{access.tokenRequired ? "Yes" : "No"}</dd>
          </div>
          <div>
            <dt>Token configured</dt>
            <dd>{access.tokenConfigured ? "Yes" : "No"}</dd>
          </div>
        </dl>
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

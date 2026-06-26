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
import {
  filteredQueryString,
  filterLedgerRecords,
  filtersFromSearchParams,
  impactTotals,
  uniqueEventTypes,
  uniqueImpactIds,
} from "../../../lib/internal-ledger-filters";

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
  q?: string;
  impactId?: string;
  impact?: string;
  eventType?: string;
  event?: string;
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

export default async function InternalLedgerPage({
  searchParams,
}: LedgerPageProps) {
  const query = (await searchParams) ?? {};
  const filters = filtersFromSearchParams(query);
  const campaignSlug = filters.campaignSlug;
  const limit = Math.min(filters.limit, 50);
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

  const [summary, allRecords] = await Promise.all([
    readDonationLedgerSummary(campaignSlug),
    readVerifiedDonationsForCampaign(campaignSlug, 1000),
  ]);

  const filteredRecords = filterLedgerRecords(allRecords, filters);
  const records = filteredRecords.slice(0, limit);
  const impacts = uniqueImpactIds(allRecords);
  const events = uniqueEventTypes(allRecords);
  const totalsByImpact = impactTotals(filteredRecords);
  const filteredTotalCents = filteredRecords.reduce(
    (sum, record) => sum + record.amountCents,
    0,
  );

  const jsonHref = `/api/campaign/${campaignSlug}/ledger`;
  const healthHref = `/internal/health${tokenQuery ? `?${tokenQuery.slice(1)}` : ""}`;
  const adminHref = `/internal${tokenQuery ? `?${tokenQuery.slice(1)}` : ""}`;
  const csvHref = `/internal/ledger/export?${filteredQueryString(filters, tokenQuery, {
    limit: 1000,
  })}`;
  const resetHref = `/internal/ledger?slug=${encodeURIComponent(campaignSlug)}${tokenQuery}`;

  return (
    <main className="ffInternalLedger">
      <aside className="ffInternalAdminRail" aria-label="Internal admin navigation">
        <Link href={adminHref}>Control room</Link>
        <Link href={`/internal/ledger?slug=${encodeURIComponent(campaignSlug)}${tokenQuery}`}>
          Ledger
        </Link>
        <Link href={healthHref}>
          Health
        </Link>
        <Link href={jsonHref} target="_blank">
          JSON
        </Link>
        <Link href={csvHref}>CSV</Link>
        <Link href={`/c/${campaignSlug}`}>Campaign</Link>
      </aside>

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

      <section className="ffInternalLedger__filters" aria-label="Ledger filters">
        <form action="/internal/ledger">
          <input type="hidden" name="slug" value={campaignSlug} />
          {tokenQuery ? (
            <input type="hidden" name="token" value={tokenQuery.replace("&token=", "")} />
          ) : null}

          <label>
            <span>Search</span>
            <input
              name="q"
              type="search"
              placeholder="Donor, Stripe ID, campaign..."
              defaultValue={filters.q}
            />
          </label>

          <label>
            <span>Impact</span>
            <select name="impactId" defaultValue={filters.impactId || "all"}>
              <option value="all">All impacts</option>
              {impacts.map((impact) => (
                <option key={impact} value={impact}>
                  {impact}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Event</span>
            <select name="eventType" defaultValue={filters.eventType || "all"}>
              <option value="all">All events</option>
              {events.map((event) => (
                <option key={event} value={event}>
                  {event}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Limit</span>
            <select name="limit" defaultValue={String(limit)}>
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
          </label>

          <div className="ffInternalLedger__filterActions">
            <button type="submit">Apply filters</button>
            <Link href={resetHref}>Reset</Link>
          </div>
        </form>
      </section>

      <section className="ffInternalLedger__stats" aria-label="Verified ledger stats">
        <article>
          <span>Verified total</span>
          <strong>{formatCurrency(summary.verifiedTotalCents)}</strong>
        </article>
        <article>
          <span>Filtered total</span>
          <strong>{formatCurrency(filteredTotalCents)}</strong>
        </article>
        <article>
          <span>Filtered gifts</span>
          <strong>{filteredRecords.length}</strong>
        </article>
        <article>
          <span>Active driver</span>
          <strong>{storage.activeDriver}</strong>
        </article>
      </section>

      <section className="ffInternalLedger__impactTotals" aria-label="Totals by impact">
        <div className="ffInternalLedger__tableHead">
          <div>
            <p className="ffKicker">Impact totals</p>
            <h2>Filtered support by impact</h2>
          </div>
          <p>{totalsByImpact.length || 0} impact groups.</p>
        </div>

        {totalsByImpact.length ? (
          <div className="ffInternalLedger__impactGrid">
            {totalsByImpact.map((item) => (
              <article key={item.impactId}>
                <span>{item.impactId}</span>
                <strong>{formatCurrency(item.amountCents)}</strong>
                <em>{item.count} gift{item.count === 1 ? "" : "s"}</em>
              </article>
            ))}
          </div>
        ) : (
          <div className="ffInternalLedger__empty is-compact">
            <h3>No matching impact totals.</h3>
            <p>Try clearing the search or selecting all impacts.</p>
          </div>
        )}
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
          <p>
            Showing {records.length} of {filteredRecords.length} matching records.
          </p>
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
            <h3>No verified donations match these filters.</h3>
            <p>
              Clear filters, complete a Stripe Checkout test donation, or inspect
              the raw ledger JSON.
            </p>
            <div className="ffInternalLedger__emptyActions">
              <Link href={resetHref}>Clear filters</Link>
              <Link href={jsonHref} target="_blank">
                View JSON
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

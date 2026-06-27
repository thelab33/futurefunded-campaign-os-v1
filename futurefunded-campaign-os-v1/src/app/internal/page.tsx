import type { Metadata } from "next";
import Link from "next/link";
import { getDonationLedgerStorageStatus } from "../../lib/donation-ledger";
import { InternalAdminRail, InternalProductionBanner } from "../../components/internal/InternalAdminShell";
import {
  getInternalLedgerAccess,
  type InternalLedgerSearchParams,
} from "../../lib/internal-ledger-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Internal Admin · FutureFunded Campaign OS",
  robots: {
    index: false,
    follow: false,
  },
};

type InternalPageProps = {
  searchParams?: Promise<InternalLedgerSearchParams>;
};

export default async function InternalAdminPage({
  searchParams,
}: InternalPageProps) {
  const query = (await searchParams) ?? {};
  const access = getInternalLedgerAccess(query);
  const storage = getDonationLedgerStorageStatus();
  const token =
    typeof query.token === "string"
      ? `?token=${encodeURIComponent(query.token)}`
      : "";

  if (!access.allowed) {
    return (
      <main className="ffInternalLedger">
        <section className="ffInternalLedger__locked">
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Admin access is protected.</h1>
          <p>{access.reason}</p>
          <code>FUTUREFUNDED_INTERNAL_LEDGER_TOKEN=&lt;long-random-token&gt;</code>
          <Link href="/c/connect-atx-elite">Back to campaign</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="ffInternalLedger ffInternalHome">
      <InternalAdminRail active="home" tokenSuffix={token} campaignSlug="connect-atx-elite" />
      <InternalProductionBanner access={access} storage={storage} />
      <section className="ffInternalLedger__hero">
        <div>
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Campaign OS control room</h1>
          <p>
            Internal operations hub for verified donations, Stripe health,
            campaign diagnostics, and ledger exports.
          </p>
        </div>
        <div className="ffInternalLedger__actions">
          <Link href={`/internal/ledger${token}`}>Open ledger</Link>
          <Link href="/c/connect-atx-elite">Open campaign</Link>
        </div>
      </section>

      <section className="ffInternalAdminCards" aria-label="Internal admin navigation">
        <Link href={`/internal/ledger${token}`}>
          <span>Ledger</span>
          <strong>Verified donations</strong>
          <em>Filters, impact totals, CSV export</em>
        </Link>

        <Link href={`/internal/health${token}`}>
          <span>Health</span>
          <strong>System dashboard</strong>
          <em>Stripe, webhook, storage, access</em>
        </Link>

        <Link href={`/internal/readiness${token}`}>
          <span>Readiness</span>
          <strong>Launch snapshot</strong>
          <em>Safe-to-go-live checklist</em>
        </Link>

        <Link href={`/internal/campaign?slug=connect-atx-elite${token ? `&${token.slice(1)}` : ""}`}>
          <span>Campaign</span>
          <strong>Live snapshot</strong>
          <em>Identity, totals, ledger summary</em>
        </Link>

        <Link href={`/internal/activity?slug=connect-atx-elite${token ? `&${token.slice(1)}` : ""}`}>
          <span>Activity</span>
          <strong>Timeline</strong>
          <em>Newest verified ledger events</em>
        </Link>

        <Link href={`/internal/insights?slug=connect-atx-elite${token ? `&${token.slice(1)}` : ""}`}>
          <span>Insights</span>
          <strong>Donor intelligence</strong>
          <em>Average gift, top gifts, focus totals</em>
        </Link>

        <Link href="/api/stripe/webhook/health" target="_blank">
          <span>JSON</span>
          <strong>Webhook health</strong>
          <em>Raw Stripe + storage diagnostics</em>
        </Link>

        <Link href="/api/campaign/connect-atx-elite/ledger" target="_blank">
          <span>JSON</span>
          <strong>Raw ledger API</strong>
          <em>Machine-readable verified records</em>
        </Link>

        <Link href="/c/connect-atx-elite">
          <span>Campaign</span>
          <strong>Public page</strong>
          <em>Live donor-facing campaign view</em>
        </Link>
      </section>

      <section className="ffInternalLedger__stats" aria-label="Internal admin status">
        <article>
          <span>Active driver</span>
          <strong>{storage.activeDriver}</strong>
        </article>
        <article>
          <span>Storage</span>
          <strong>{storage.storageKind.replace("_", " ")}</strong>
        </article>
        <article>
          <span>Production ready</span>
          <strong>{storage.productionReady ? "Yes" : "No"}</strong>
        </article>
        <article>
          <span>Database URL</span>
          <strong>{storage.databaseUrlConfigured ? "Set" : "Missing"}</strong>
        </article>
      </section>
    </main>
  );
}

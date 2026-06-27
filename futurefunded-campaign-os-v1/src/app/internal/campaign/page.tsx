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
  title: "Campaign Snapshot · FutureFunded Campaign OS",
  robots: {
    index: false,
    follow: false,
  },
};

type CampaignPageProps = {
  searchParams?: Promise<InternalLedgerSearchParams & { slug?: string; campaign?: string }>;
};

type LedgerRecordLike = Record<string, unknown>;

const DEFAULT_CAMPAIGN_SLUG = "connect-atx-elite";
const DEFAULT_CAMPAIGN_NAME = "Connect ATX Elite";
const DEFAULT_TEAM_NAME = "Connect ATX Elite Basketball";
const DEFAULT_LOCATION = "Austin, TX";

function normalizeSlug(value: unknown) {
  if (typeof value !== "string") return DEFAULT_CAMPAIGN_SLUG;
  const trimmed = value.trim();
  return trimmed || DEFAULT_CAMPAIGN_SLUG;
}

function dollars(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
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

function uniqueCount(values: string[]) {
  return new Set(values.filter(Boolean)).size;
}

function campaignNameFromRecords(records: LedgerRecordLike[]) {
  for (const record of records) {
    const name = asString(record.campaignName);
    if (name) return name;
  }

  return DEFAULT_CAMPAIGN_NAME;
}

function latestDateFromRecords(records: LedgerRecordLike[]) {
  const dates = records
    .map((record) =>
      asString(record.createdAt) ||
      asString(record.receivedAt) ||
      asString(record.updatedAt) ||
      asString(record.timestamp),
    )
    .filter(Boolean)
    .sort();

  return dates.at(-1) || "No verified activity yet";
}

export default async function InternalCampaignPage({
  searchParams,
}: CampaignPageProps) {
  const query = (await searchParams) ?? {};
  const access = getInternalLedgerAccess(query);
  const tokenQuery = internalLedgerTokenQuery(query);
  const tokenSuffix = tokenQuery ? `?${tokenQuery.slice(1)}` : "";
  const storage = getDonationLedgerStorageStatus();
  const campaignSlug = normalizeSlug(query.slug || query.campaign);

  if (!access.allowed) {
    return (
      <main className="ffInternalLedger">
        <section className="ffInternalLedger__locked">
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Campaign snapshot access is protected.</h1>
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

  const campaignName = campaignNameFromRecords(verifiedRecords);
  const verifiedCents = verifiedRecords.reduce(
    (sum, record) => sum + asNumber(record.amountCents),
    0,
  );
  const donorCount = uniqueCount(
    verifiedRecords.map((record) => asString(record.donorDisplayName)),
  );
  const paymentIntentCount = uniqueCount(
    verifiedRecords.map((record) => asString(record.paymentIntentId)),
  );
  const checkoutSessionCount = uniqueCount(
    verifiedRecords.map((record) => asString(record.stripeSessionId)),
  );
  const supportFocusCount = uniqueCount(
    verifiedRecords.map((record) => asString(record.supportFocus)),
  );
  const latestActivity = latestDateFromRecords(verifiedRecords);

  const ledgerHref = `/internal/ledger?slug=${encodeURIComponent(campaignSlug)}${tokenQuery}`;
  const exportHref = `/internal/ledger/export?slug=${encodeURIComponent(
    campaignSlug,
  )}&limit=1000${tokenQuery ? `&${tokenQuery.slice(1)}` : ""}`;

  return (
    <main className="ffInternalLedger ffInternalCampaign">
      <InternalAdminRail
        active="campaign"
        tokenSuffix={tokenSuffix}
        campaignSlug={campaignSlug}
        csvHref={exportHref}
      />
      <InternalProductionBanner access={access} storage={storage} />

      <section className="ffInternalLedger__hero">
        <div>
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Campaign snapshot</h1>
          <p>
            Operational view of the live campaign identity, public route,
            verified totals, ledger coverage, and admin quick links.
          </p>
        </div>

        <div className="ffInternalLedger__actions">
          <Link href={`/c/${campaignSlug}`}>Open public campaign</Link>
          <Link href={ledgerHref}>View ledger</Link>
        </div>
      </section>

      <section className="ffInternalLedger__stats" aria-label="Campaign totals">
        <article>
          <span>Verified raised</span>
          <strong>{dollars(verifiedCents)}</strong>
        </article>
        <article>
          <span>Verified records</span>
          <strong>{verifiedRecords.length}</strong>
        </article>
        <article>
          <span>Known donors</span>
          <strong>{donorCount}</strong>
        </article>
        <article>
          <span>Payment intents</span>
          <strong>{paymentIntentCount}</strong>
        </article>
      </section>

      <section className="ffInternalCampaignHeroCard" aria-label="Campaign identity">
        <div>
          <p className="ffKicker">Campaign identity</p>
          <h2>{campaignName}</h2>
          <p>
            {DEFAULT_TEAM_NAME} · {DEFAULT_LOCATION}
          </p>
        </div>

        <dl>
          <div>
            <dt>Slug</dt>
            <dd>{campaignSlug}</dd>
          </div>
          <div>
            <dt>Public route</dt>
            <dd>/c/{campaignSlug}</dd>
          </div>
          <div>
            <dt>Storage</dt>
            <dd>{storage.activeDriver}</dd>
          </div>
          <div>
            <dt>Latest activity</dt>
            <dd>{latestActivity}</dd>
          </div>
        </dl>
      </section>

      <section className="ffInternalCampaignGrid" aria-label="Campaign ledger summary">
        <article>
          <span>Checkout sessions</span>
          <strong>{checkoutSessionCount}</strong>
          <em>Unique Stripe checkout sessions represented in the verified ledger.</em>
        </article>
        <article>
          <span>Support focus coverage</span>
          <strong>{supportFocusCount}</strong>
          <em>Distinct support focus values captured from donor metadata.</em>
        </article>
        <article>
          <span>Ledger source</span>
          <strong>{storage.storageKind.replace("_", " ")}</strong>
          <em>
            Active driver: {storage.activeDriver}. Production ready:{" "}
            {storage.productionReady ? "yes" : "review"}.
          </em>
        </article>
      </section>

      <section className="ffInternalCampaignLinks" aria-label="Campaign operations links">
        <Link href={`/c/${campaignSlug}`}>
          <span>Public campaign</span>
          <strong>/c/{campaignSlug}</strong>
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

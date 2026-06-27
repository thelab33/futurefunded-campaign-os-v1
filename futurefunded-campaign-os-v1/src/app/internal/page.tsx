import type { Metadata } from "next";
import Link from "next/link";
import {
  getDonationLedgerStorageStatus,
  readVerifiedDonationsForCampaign,
} from "../../lib/donation-ledger";
import {
  getInternalLedgerAccess,
  internalLedgerTokenQuery,
  type InternalLedgerSearchParams,
} from "../../lib/internal-ledger-access";
import {
  InternalAdminRail,
  InternalProductionBanner,
} from "../../components/internal/InternalAdminShell";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Internal Command Center · FutureFunded Campaign OS",
  robots: {
    index: false,
    follow: false,
  },
};

type InternalHomeProps = {
  searchParams?: Promise<InternalLedgerSearchParams & { slug?: string; campaign?: string }>;
};

type LedgerRecordLike = Record<string, unknown>;

const DEFAULT_CAMPAIGN_SLUG = "connect-atx-elite";

function normalizeSlug(value: unknown) {
  if (typeof value !== "string") return DEFAULT_CAMPAIGN_SLUG;
  const trimmed = value.trim();
  return trimmed || DEFAULT_CAMPAIGN_SLUG;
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

function displayDate(value: string) {
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return "No verified activity yet";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function stripeMode() {
  const secret = process.env.STRIPE_SECRET_KEY || "";

  if (secret.startsWith("sk_live_")) return "live";
  if (secret.startsWith("sk_test_")) return "test";
  if (secret) return "configured";
  return "missing";
}

function statusWord(value: boolean) {
  return value ? "Ready" : "Review";
}

function statusClass(value: boolean) {
  return value ? "is-ready" : "is-review";
}

export default async function InternalHomePage({ searchParams }: InternalHomeProps) {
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
          <h1>Internal command center is protected.</h1>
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
    .map((record) => ({
      amountCents: amountFromRecord(record),
      timestamp: timestamp(record),
    }))
    .filter((gift) => gift.amountCents > 0);

  const verifiedCents = gifts.reduce((sum, gift) => sum + gift.amountCents, 0);
  const averageGiftCents = gifts.length ? Math.round(verifiedCents / gifts.length) : 0;
  const latestGift = [...gifts].sort(
    (a, b) => dateValue(b.timestamp) - dateValue(a.timestamp),
  )[0];

  const stripeSecretReady = Boolean(process.env.STRIPE_SECRET_KEY);
  const stripePublishableReady = Boolean(
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ||
      process.env.STRIPE_PUBLISHABLE_KEY,
  );
  const webhookReady = Boolean(process.env.STRIPE_WEBHOOK_SECRET);
  const adminProtected =
    !access.isProduction || (access.enabledInProduction && access.tokenConfigured);

  const blockedCount = [
    stripeSecretReady,
    stripePublishableReady,
    webhookReady,
    adminProtected,
  ].filter((value) => !value).length;

  const reviewCount = [
    storage.productionReady,
    storage.databaseUrlConfigured,
  ].filter((value) => !value).length;

  const readinessState =
    blockedCount > 0 ? "Blocked" : reviewCount > 0 ? "Review needed" : "Ready";

  const encodedSlug = encodeURIComponent(campaignSlug);
  const campaignHref = `/internal/campaign?slug=${encodedSlug}${tokenQuery ? `&${tokenQuery.slice(1)}` : ""}`;
  const activityHref = `/internal/activity?slug=${encodedSlug}&limit=25${tokenQuery ? `&${tokenQuery.slice(1)}` : ""}`;
  const insightsHref = `/internal/insights?slug=${encodedSlug}&limit=10${tokenQuery ? `&${tokenQuery.slice(1)}` : ""}`;
  const ledgerHref = `/internal/ledger?slug=${encodedSlug}${tokenQuery}`;
  const exportHref = `/internal/ledger/export?slug=${encodedSlug}&limit=1000${tokenQuery ? `&${tokenQuery.slice(1)}` : ""}`;

  return (
    <main className="ffInternalLedger ffInternalExecutive">
      <InternalAdminRail
        active="home"
        tokenSuffix={tokenSuffix}
        campaignSlug={campaignSlug}
        csvHref={exportHref}
      />
      <InternalProductionBanner access={access} storage={storage} />

      <section className="ffInternalExecutiveHero" aria-label="Executive command overview">
        <div>
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Executive command center</h1>
          <p>
            Live operating overview for campaign performance, verified giving,
            readiness, storage, Stripe, webhook health, and admin navigation.
          </p>
        </div>

        <div className="ffInternalExecutiveHero__status">
          <span>Launch readiness</span>
          <strong>{readinessState}</strong>
          <em>
            Stripe mode: {stripeMode()} · Storage: {storage.activeDriver}
          </em>
        </div>
      </section>

      <section className="ffInternalLedger__stats" aria-label="Executive metrics">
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
          <span>Latest activity</span>
          <strong>{latestGift ? displayDate(latestGift.timestamp) : "None yet"}</strong>
        </article>
      </section>

      <section className="ffInternalExecutiveGrid" aria-label="System readiness cards">
        <article className={statusClass(stripeSecretReady && stripePublishableReady)}>
          <span>Stripe checkout</span>
          <strong>{statusWord(stripeSecretReady && stripePublishableReady)}</strong>
          <em>
            Secret key: {stripeSecretReady ? "configured" : "missing"} · Publishable key:{" "}
            {stripePublishableReady ? "configured" : "missing"}
          </em>
        </article>

        <article className={statusClass(webhookReady)}>
          <span>Webhook verification</span>
          <strong>{statusWord(webhookReady)}</strong>
          <em>
            {webhookReady
              ? "Webhook signing secret is configured."
              : "Webhook signing secret is missing."}
          </em>
        </article>

        <article className={statusClass(storage.productionReady)}>
          <span>Ledger storage</span>
          <strong>{storage.productionReady ? "Ready" : "Review"}</strong>
          <em>
            Driver: {storage.activeDriver} · Kind: {storage.storageKind}
          </em>
        </article>

        <article className={statusClass(adminProtected)}>
          <span>Internal protection</span>
          <strong>{statusWord(adminProtected)}</strong>
          <em>
            {access.tokenRequired
              ? "Internal routes require token access."
              : "Local development access is open."}
          </em>
        </article>
      </section>

      <section className="ffInternalExecutivePanel" aria-label="Operational command paths">
        <div>
          <p className="ffKicker">Command paths</p>
          <h2>Run the campaign from one place</h2>
          <p>
            Use the internal admin stack to review live performance, recent activity,
            donor intelligence, readiness, storage status, and ledger records.
          </p>
        </div>

        <div className="ffInternalExecutiveLinks">
          <Link href={campaignHref}>
            <span>Campaign</span>
            <strong>Live snapshot</strong>
            <em>Identity, public route, verified totals</em>
          </Link>

          <Link href={activityHref}>
            <span>Activity</span>
            <strong>Timeline</strong>
            <em>Newest verified ledger events</em>
          </Link>

          <Link href={insightsHref}>
            <span>Insights</span>
            <strong>Donor intelligence</strong>
            <em>Average gift, top gifts, focus totals</em>
          </Link>

          <Link href={ledgerHref}>
            <span>Ledger</span>
            <strong>Verified records</strong>
            <em>Search, filters, impact totals</em>
          </Link>

          <Link href={`/internal/readiness${tokenSuffix}`}>
            <span>Readiness</span>
            <strong>{readinessState}</strong>
            <em>Launch checklist and safety review</em>
          </Link>

          <Link href={`/internal/health${tokenSuffix}`}>
            <span>Health</span>
            <strong>System dashboard</strong>
            <em>Stripe, webhook, storage, access</em>
          </Link>
        </div>
      </section>

      <section className="ffInternalCampaignLinks" aria-label="Executive quick links">
        <Link href={`/c/${campaignSlug}`}>
          <span>Public campaign</span>
          <strong>/c/{campaignSlug}</strong>
        </Link>
        <Link href={`/api/stripe/webhook/health`} target="_blank">
          <span>Webhook JSON</span>
          <strong>/api/stripe/webhook/health</strong>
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

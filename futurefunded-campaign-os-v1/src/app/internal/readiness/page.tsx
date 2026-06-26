import type { Metadata } from "next";
import Link from "next/link";
import { getDonationLedgerStorageStatus } from "../../../lib/donation-ledger";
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
  title: "Readiness Snapshot · FutureFunded Campaign OS",
  robots: {
    index: false,
    follow: false,
  },
};

type ReadinessPageProps = {
  searchParams?: Promise<InternalLedgerSearchParams>;
};

type ReadinessCheck = {
  label: string;
  status: "ready" | "review" | "blocked";
  detail: string;
};

function stripeMode() {
  const secret = process.env.STRIPE_SECRET_KEY || "";

  if (secret.startsWith("sk_live_")) return "live";
  if (secret.startsWith("sk_test_")) return "test";
  if (secret) return "configured";
  return "missing";
}

function statusLabel(status: ReadinessCheck["status"]) {
  if (status === "ready") return "Ready";
  if (status === "blocked") return "Blocked";
  return "Review";
}

function readyStatus(value: boolean): ReadinessCheck["status"] {
  return value ? "ready" : "blocked";
}

export default async function InternalReadinessPage({
  searchParams,
}: ReadinessPageProps) {
  const query = (await searchParams) ?? {};
  const access = getInternalLedgerAccess(query);
  const tokenQuery = internalLedgerTokenQuery(query);
  const tokenSuffix = tokenQuery ? `?${tokenQuery.slice(1)}` : "";
  const storage = getDonationLedgerStorageStatus();

  if (!access.allowed) {
    return (
      <main className="ffInternalLedger">
        <section className="ffInternalLedger__locked">
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Readiness access is protected.</h1>
          <p>{access.reason}</p>
          <code>FUTUREFUNDED_INTERNAL_LEDGER_TOKEN=&lt;long-random-token&gt;</code>
          <Link href="/c/connect-atx-elite">Back to campaign</Link>
        </section>
      </main>
    );
  }

  const appEnv = process.env.NODE_ENV || "development";
  const stripeSecretConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  const stripePublishableConfigured = Boolean(
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ||
      process.env.STRIPE_PUBLISHABLE_KEY,
  );
  const webhookConfigured = Boolean(process.env.STRIPE_WEBHOOK_SECRET);

  const adminProtected =
    !access.isProduction || (access.enabledInProduction && access.tokenConfigured);

  const checks: ReadinessCheck[] = [
    {
      label: "Stripe secret key",
      status: readyStatus(stripeSecretConfigured),
      detail: `Server key is ${stripeSecretConfigured ? "configured" : "missing"} · mode: ${stripeMode()}`,
    },
    {
      label: "Stripe publishable key",
      status: readyStatus(stripePublishableConfigured),
      detail: stripePublishableConfigured
        ? "Checkout UI can initialize Stripe."
        : "Checkout UI is missing a publishable key.",
    },
    {
      label: "Webhook signing secret",
      status: readyStatus(webhookConfigured),
      detail: webhookConfigured
        ? "Webhook signature verification can run."
        : "Stripe webhook signing secret is missing.",
    },
    {
      label: "Ledger storage",
      status: storage.productionReady ? "ready" : "review",
      detail: `${storage.activeDriver} · ${storage.storageKind}`,
    },
    {
      label: "Database URL",
      status: storage.databaseUrlConfigured ? "ready" : "review",
      detail: storage.databaseUrlConfigured
        ? "Database connection string is configured."
        : "Database URL is missing; local_json may be acceptable only for local testing.",
    },
    {
      label: "Internal admin protection",
      status: adminProtected ? "ready" : "blocked",
      detail: access.tokenRequired
        ? "Internal routes require a token."
        : "Local development access is open.",
    },
  ];

  const readyCount = checks.filter((check) => check.status === "ready").length;
  const blockedCount = checks.filter((check) => check.status === "blocked").length;
  const reviewCount = checks.filter((check) => check.status === "review").length;
  const launchState =
    blockedCount > 0 ? "Blocked" : reviewCount > 0 ? "Review needed" : "Ready";

  return (
    <main className="ffInternalLedger ffInternalReadiness">
      <InternalAdminRail
        active="readiness"
        tokenSuffix={tokenSuffix}
        campaignSlug="connect-atx-elite"
      />
      <InternalProductionBanner access={access} storage={storage} />

      <section className="ffInternalLedger__hero">
        <div>
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Readiness snapshot</h1>
          <p>
            A launch-readiness view for Stripe, webhook safety, ledger storage,
            internal protection, and operational confidence before going live.
          </p>
        </div>

        <div className="ffInternalLedger__actions">
          <Link href={`/internal/health${tokenSuffix}`}>Health dashboard</Link>
          <Link href={`/internal/ledger${tokenSuffix}`}>Ledger</Link>
        </div>
      </section>

      <section className="ffInternalLedger__stats" aria-label="Readiness summary">
        <article>
          <span>Launch state</span>
          <strong>{launchState}</strong>
        </article>
        <article>
          <span>Ready checks</span>
          <strong>{readyCount}/{checks.length}</strong>
        </article>
        <article>
          <span>Needs review</span>
          <strong>{reviewCount}</strong>
        </article>
        <article>
          <span>Blocked</span>
          <strong>{blockedCount}</strong>
        </article>
      </section>

      <section className="ffInternalReadinessGrid" aria-label="Launch readiness checklist">
        {checks.map((check) => (
          <article key={check.label} className={`is-${check.status}`}>
            <span>{check.label}</span>
            <strong>{statusLabel(check.status)}</strong>
            <em>{check.detail}</em>
          </article>
        ))}
      </section>

      <section className="ffInternalReadinessPanel" aria-label="Safe to go live checklist">
        <div>
          <p className="ffKicker">Safe to go live</p>
          <h2>{launchState}</h2>
          <p>
            This snapshot does not change payment behavior. It only summarizes
            configuration and operational readiness signals already available to
            Campaign OS.
          </p>
        </div>

        <dl>
          <div>
            <dt>Environment</dt>
            <dd>{appEnv}</dd>
          </div>
          <div>
            <dt>Stripe mode</dt>
            <dd>{stripeMode()}</dd>
          </div>
          <div>
            <dt>Storage driver</dt>
            <dd>{storage.activeDriver}</dd>
          </div>
          <div>
            <dt>Admin token</dt>
            <dd>{access.tokenConfigured ? "Configured" : "Not configured"}</dd>
          </div>
          <div>
            <dt>Webhook secret</dt>
            <dd>{webhookConfigured ? "Configured" : "Missing"}</dd>
          </div>
          <div>
            <dt>Checked at</dt>
            <dd>{new Date().toISOString()}</dd>
          </div>
        </dl>

        {storage.fallbackReason ? (
          <p className="ffInternalLedger__warning">{storage.fallbackReason}</p>
        ) : null}
      </section>

      <section className="ffInternalHealthLinks" aria-label="Related internal links">
        <Link href={`/internal${tokenSuffix}`}>
          <span>Control room</span>
          <strong>/internal</strong>
        </Link>
        <Link href={`/internal/health${tokenSuffix}`}>
          <span>Health dashboard</span>
          <strong>/internal/health</strong>
        </Link>
        <Link href="/api/stripe/webhook/health" target="_blank">
          <span>Webhook JSON</span>
          <strong>/api/stripe/webhook/health</strong>
        </Link>
      </section>
    </main>
  );
}

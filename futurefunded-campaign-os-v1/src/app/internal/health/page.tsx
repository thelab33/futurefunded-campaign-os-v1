import type { Metadata } from "next";
import Link from "next/link";
import { getDonationLedgerStorageStatus } from "../../../lib/donation-ledger";
import {
  getInternalLedgerAccess,
  internalLedgerTokenQuery,
  type InternalLedgerSearchParams,
} from "../../../lib/internal-ledger-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Internal Health · FutureFunded Campaign OS",
  robots: {
    index: false,
    follow: false,
  },
};

type HealthPageProps = {
  searchParams?: Promise<InternalLedgerSearchParams>;
};

function stripeMode() {
  const secret = process.env.STRIPE_SECRET_KEY || "";

  if (secret.startsWith("sk_live_")) return "live";
  if (secret.startsWith("sk_test_")) return "test";
  if (secret) return "configured";
  return "missing";
}

function statusLabel(value: boolean) {
  return value ? "Ready" : "Missing";
}

function statusClass(value: boolean) {
  return value ? "is-good" : "is-warn";
}

export default async function InternalHealthPage({
  searchParams,
}: HealthPageProps) {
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
          <h1>Health access is protected.</h1>
          <p>{access.reason}</p>
          <code>FUTUREFUNDED_INTERNAL_LEDGER_TOKEN=&lt;long-random-token&gt;</code>
          <Link href="/c/connect-atx-elite">Back to campaign</Link>
        </section>
      </main>
    );
  }

  const stripeSecretConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  const stripePublishableConfigured = Boolean(
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ||
      process.env.STRIPE_PUBLISHABLE_KEY,
  );
  const webhookConfigured = Boolean(process.env.STRIPE_WEBHOOK_SECRET);
  const appEnv = process.env.NODE_ENV || "development";

  const checks = [
    {
      label: "Stripe secret key",
      value: stripeSecretConfigured,
      detail: `Mode: ${stripeMode()}`,
    },
    {
      label: "Stripe publishable key",
      value: stripePublishableConfigured,
      detail: "Used by checkout UI",
    },
    {
      label: "Webhook secret",
      value: webhookConfigured,
      detail: "Required for signed Stripe events",
    },
    {
      label: "Ledger storage",
      value: Boolean(storage.activeDriver),
      detail: `${storage.activeDriver} · ${storage.storageKind}`,
    },
    {
      label: "Database URL",
      value: storage.databaseUrlConfigured,
      detail: storage.databaseUrlConfigured
        ? "Configured"
        : "Not required for local_json",
    },
    {
      label: "Internal access",
      value: access.allowed,
      detail: access.tokenRequired ? "Token protected" : "Local dev open",
    },
  ];

  return (
    <main className="ffInternalLedger">
      <aside className="ffInternalAdminRail" aria-label="Internal admin navigation">
        <Link href={`/internal${tokenSuffix}`}>Control room</Link>
        <Link href={`/internal/ledger${tokenSuffix}`}>Ledger</Link>
        <Link href={`/internal/health${tokenSuffix}`}>Health</Link>
        <Link href="/api/stripe/webhook/health" target="_blank">
          Health JSON
        </Link>
        <Link href="/api/checkout/health" target="_blank">
          Checkout JSON
        </Link>
        <Link href="/c/connect-atx-elite">Campaign</Link>
      </aside>

      <section className="ffInternalLedger__hero">
        <div>
          <p className="ffKicker">FutureFunded internal</p>
          <h1>Health dashboard</h1>
          <p>
            Review Stripe configuration, webhook readiness, storage driver status,
            environment state, and internal access safety from one control page.
          </p>
        </div>

        <div className="ffInternalLedger__actions">
          <Link href="/api/stripe/webhook/health" target="_blank">
            Webhook JSON
          </Link>
          <Link href="/api/checkout/health" target="_blank">
            Checkout JSON
          </Link>
        </div>
      </section>

      <section className="ffInternalLedger__stats" aria-label="Health summary">
        <article>
          <span>App env</span>
          <strong>{appEnv}</strong>
        </article>
        <article>
          <span>Stripe mode</span>
          <strong>{stripeMode()}</strong>
        </article>
        <article>
          <span>Storage</span>
          <strong>{storage.activeDriver}</strong>
        </article>
        <article>
          <span>Production ready</span>
          <strong>{storage.productionReady ? "Yes" : "No"}</strong>
        </article>
      </section>

      <section className="ffInternalHealthGrid" aria-label="Configuration checks">
        {checks.map((check) => (
          <article key={check.label} className={statusClass(check.value)}>
            <span>{check.label}</span>
            <strong>{statusLabel(check.value)}</strong>
            <em>{check.detail}</em>
          </article>
        ))}
      </section>

      <section className="ffInternalLedger__storage" aria-label="Ledger storage status">
        <div>
          <p className="ffKicker">Storage driver</p>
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
            <dt>Database URL</dt>
            <dd>{storage.databaseUrlConfigured ? "Configured" : "Missing"}</dd>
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

      <section className="ffInternalHealthLinks" aria-label="Health links">
        <Link href="/api/stripe/webhook/health" target="_blank">
          <span>Webhook health</span>
          <strong>/api/stripe/webhook/health</strong>
        </Link>
        <Link href="/api/checkout/health" target="_blank">
          <span>Checkout health</span>
          <strong>/api/checkout/health</strong>
        </Link>
        <Link href="/api/campaign/connect-atx-elite/ledger" target="_blank">
          <span>Ledger JSON</span>
          <strong>/api/campaign/connect-atx-elite/ledger</strong>
        </Link>
      </section>
    </main>
  );
}

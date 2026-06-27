import Link from "next/link";

type InternalAdminActivePage = "home" | "campaign" | "activity" | "insights" | "ledger" | "health" | "readiness";

type InternalStorageStatus = {
  activeDriver: string;
  storageKind: string;
  productionReady: boolean;
  databaseUrlConfigured: boolean;
  fallbackReason?: string;
};

type InternalAccessStatus = {
  allowed: boolean;
  reason: string;
  isProduction: boolean;
  enabledInProduction: boolean;
  tokenConfigured: boolean;
  tokenRequired: boolean;
};

type InternalAdminRailProps = {
  active: InternalAdminActivePage;
  tokenSuffix?: string;
  campaignSlug?: string;
  csvHref?: string;
};

type InternalProductionBannerProps = {
  access: InternalAccessStatus;
  storage: InternalStorageStatus;
};

function tokenJoin(tokenSuffix = "") {
  return tokenSuffix ? `&${tokenSuffix.replace(/^\?/, "")}` : "";
}

function activeClass(active: InternalAdminActivePage, current: InternalAdminActivePage) {
  return active === current ? "is-active" : undefined;
}

export function InternalAdminRail({
  active,
  tokenSuffix = "",
  campaignSlug = "connect-atx-elite",
  csvHref,
}: InternalAdminRailProps) {
  const encodedSlug = encodeURIComponent(campaignSlug);
  const ledgerHref = `/internal/ledger?slug=${encodedSlug}${tokenJoin(tokenSuffix)}`;
  const ledgerJsonHref = `/api/campaign/${encodedSlug}/ledger`;
  const exportHref =
    csvHref || `/internal/ledger/export?slug=${encodedSlug}${tokenJoin(tokenSuffix)}`;

  return (
    <aside className="ffInternalAdminRail" aria-label="Internal admin navigation">
      <Link href={`/internal${tokenSuffix}`} className={activeClass(active, "home")}>
        Control room
      </Link>
      <Link
        href={`/internal/campaign?slug=${encodedSlug}${tokenJoin(tokenSuffix)}`}
        className={activeClass(active, "campaign")}
      >
        Campaign
      </Link>
      <Link
        href={`/internal/activity?slug=${encodedSlug}${tokenJoin(tokenSuffix)}`}
        className={activeClass(active, "activity")}
      >
        Activity
      </Link>
      <Link
        href={`/internal/insights?slug=${encodedSlug}${tokenJoin(tokenSuffix)}`}
        className={activeClass(active, "insights")}
      >
        Insights
      </Link>
      <Link href={ledgerHref} className={activeClass(active, "ledger")}>
        Ledger
      </Link>
      <Link href={`/internal/health${tokenSuffix}`} className={activeClass(active, "health")}>
        Health
      </Link>
      <Link
        href={`/internal/readiness${tokenSuffix}`}
        className={activeClass(active, "readiness")}
      >
        Readiness
      </Link>
      <Link href="/api/stripe/webhook/health" target="_blank">
        Health JSON
      </Link>
      <Link href={ledgerJsonHref} target="_blank">
        Ledger JSON
      </Link>
      <Link href={exportHref}>CSV</Link>
      <Link href={`/c/${encodedSlug}`}>Campaign</Link>
    </aside>
  );
}

export function InternalProductionBanner({
  access,
  storage,
}: InternalProductionBannerProps) {
  const warnings: string[] = [];

  if (access.isProduction && !access.enabledInProduction) {
    warnings.push("Production internal access is disabled.");
  }

  if (access.isProduction && !access.tokenConfigured) {
    warnings.push("Production internal token is not configured.");
  }

  if (!storage.productionReady) {
    warnings.push(`Storage is currently ${storage.activeDriver}, not production-ready.`);
  }

  if (storage.fallbackReason) {
    warnings.push(storage.fallbackReason);
  }

  if (!warnings.length) {
    return null;
  }

  return (
    <section className="ffInternalProductionBanner" aria-label="Production readiness warning">
      <div>
        <span>Production readiness</span>
        <strong>Review before launch</strong>
      </div>
      <ul>
        {warnings.map((warning) => (
          <li key={warning}>{warning}</li>
        ))}
      </ul>
    </section>
  );
}

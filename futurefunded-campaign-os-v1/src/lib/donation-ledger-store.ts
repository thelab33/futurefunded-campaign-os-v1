import type { DonationLedgerStorageStatus, DonationLedgerStore } from "./donation-ledger";
import { createLocalJsonDonationLedgerStore } from "./donation-ledger-local-store";
import { createPostgresDonationLedgerStore } from "./donation-ledger-postgres-store";

let cachedStore: DonationLedgerStore | null = null;

function configuredDriver() {
  return (process.env.FUTUREFUNDED_LEDGER_DRIVER || "local_json")
    .trim()
    .toLowerCase()
    .replace("-", "_");
}

function databaseUrlConfigured() {
  return Boolean(process.env.FUTUREFUNDED_DATABASE_URL || process.env.DATABASE_URL);
}

function isSupportedLocalDriver(driver: string) {
  return driver === "local" || driver === "local_json" || driver === "json";
}

function isPostgresDriver(driver: string) {
  return driver === "postgres" || driver === "postgresql" || driver === "neon" || driver === "supabase";
}

export function getDonationLedgerStore(): DonationLedgerStore {
  if (cachedStore) {
    return cachedStore;
  }

  const driver = configuredDriver();

  if (isSupportedLocalDriver(driver)) {
    cachedStore = createLocalJsonDonationLedgerStore();
    return cachedStore;
  }

  if (isPostgresDriver(driver)) {
    if (!databaseUrlConfigured()) {
      console.warn(
        "[FutureFunded ledger] Postgres driver requested but no database URL is configured. Falling back to local_json.",
      );

      cachedStore = createLocalJsonDonationLedgerStore();
      return cachedStore;
    }

    cachedStore = createPostgresDonationLedgerStore();
    return cachedStore;
  }

  console.warn(
    `[FutureFunded ledger] Unsupported ledger driver "${driver}". Falling back to local_json.`,
  );

  cachedStore = createLocalJsonDonationLedgerStore();
  return cachedStore;
}

export function getDonationLedgerStorageStatus(): DonationLedgerStorageStatus {
  const configured = configuredDriver();
  const store = getDonationLedgerStore();
  const hasDatabaseUrl = databaseUrlConfigured();

  const fallbackReason =
    store.driver !== configured && !isSupportedLocalDriver(configured)
      ? isPostgresDriver(configured)
        ? "Postgres-compatible driver requested, but no FUTUREFUNDED_DATABASE_URL or DATABASE_URL is configured."
        : `Unsupported driver "${configured}" requested.`
      : undefined;

  return {
    configuredDriver: configured,
    activeDriver: store.driver,
    storageKind: store.storageKind,
    productionReady: store.productionReady,
    databaseUrlConfigured: hasDatabaseUrl,
    fallbackReason,
    notes: [
      store.description,
      "Webhook, ledger API, and verified totals use this storage seam.",
      store.driver === "postgres"
        ? "Postgres adapter is active. Local JSON is no longer the write target for this process."
        : "Set FUTUREFUNDED_LEDGER_DRIVER=postgres with FUTUREFUNDED_DATABASE_URL to activate the database adapter.",
    ],
  };
}

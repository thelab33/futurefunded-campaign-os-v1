import type { DonationLedgerStorageStatus, DonationLedgerStore } from "./donation-ledger";
import { createLocalJsonDonationLedgerStore } from "./donation-ledger-local-store";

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
    console.warn(
      "[FutureFunded ledger] Postgres driver requested but adapter is not installed yet. Falling back to local_json.",
    );

    cachedStore = createLocalJsonDonationLedgerStore();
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

  const fallbackReason =
    store.driver !== configured && !isSupportedLocalDriver(configured)
      ? isPostgresDriver(configured)
        ? "Postgres-compatible driver requested, but the database adapter has not been installed yet."
        : `Unsupported driver "${configured}" requested.`
      : undefined;

  return {
    configuredDriver: configured,
    activeDriver: store.driver,
    storageKind: store.storageKind,
    productionReady: store.productionReady,
    databaseUrlConfigured: databaseUrlConfigured(),
    fallbackReason,
    notes: [
      store.description,
      "Webhook, ledger API, and verified totals use this storage seam.",
      "Production database adapter can replace local_json without changing Stripe webhook flow.",
    ],
  };
}

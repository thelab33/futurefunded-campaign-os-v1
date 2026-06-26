import { promises as fs } from "node:fs";
import path from "node:path";
import type {
  DonationLedgerStore,
  DonationLedgerSummary,
  FutureFundedDonationLedgerRecord,
  VerifiedDonationUpsertResult,
} from "./donation-ledger";
import type { FutureFundedWebhookDonationPreview } from "./stripe-webhook-events";

type FutureFundedDonationLedgerFile = {
  version: 1;
  updatedAt: string;
  records: FutureFundedDonationLedgerRecord[];
};

const LEDGER_PATH = path.join(
  process.cwd(),
  "data",
  "futurefunded-donation-ledger.local.json",
);

let ledgerWriteQueue: Promise<unknown> = Promise.resolve();

function withLedgerWriteLock<T>(operation: () => Promise<T>): Promise<T> {
  const run = ledgerWriteQueue.then(operation, operation);
  ledgerWriteQueue = run.catch(() => undefined);
  return run;
}

function safeId(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "_");
}

function recordIdFromPreview(preview: FutureFundedWebhookDonationPreview) {
  return safeId(
    `don_${preview.paymentIntentId || preview.stripeSessionId || preview.eventId}`,
  );
}

async function ensureLedgerDir() {
  await fs.mkdir(path.dirname(LEDGER_PATH), { recursive: true });
}

async function quarantineCorruptLedger(error: unknown) {
  try {
    await ensureLedgerDir();

    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const corruptPath = path.join(
      path.dirname(LEDGER_PATH),
      `futurefunded-donation-ledger.corrupt-${stamp}.local.json`,
    );

    await fs.rename(LEDGER_PATH, corruptPath);

    console.warn("[FutureFunded ledger] corrupt local ledger quarantined", {
      corruptPath,
      error,
    });
  } catch (quarantineError) {
    console.warn("[FutureFunded ledger] unable to quarantine corrupt ledger", {
      error,
      quarantineError,
    });
  }
}

async function readLedgerFile(): Promise<FutureFundedDonationLedgerFile> {
  try {
    const raw = await fs.readFile(LEDGER_PATH, "utf-8");
    const parsed = JSON.parse(raw) as FutureFundedDonationLedgerFile;

    return {
      version: 1,
      updatedAt: parsed.updatedAt || new Date(0).toISOString(),
      records: Array.isArray(parsed.records) ? parsed.records : [],
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;

    if (code !== "ENOENT") {
      console.warn("[FutureFunded ledger] unable to read local ledger", error);
      await quarantineCorruptLedger(error);
    }

    return {
      version: 1,
      updatedAt: new Date(0).toISOString(),
      records: [],
    };
  }
}

async function writeLedgerFile(file: FutureFundedDonationLedgerFile) {
  await ensureLedgerDir();

  const nextFile: FutureFundedDonationLedgerFile = {
    version: 1,
    updatedAt: new Date().toISOString(),
    records: file.records,
  };

  const uniquePart = `${process.pid}-${Date.now()}-${Math.random()
    .toString(16)
    .slice(2)}`;

  const tmpPath = `${LEDGER_PATH}.${uniquePart}.tmp`;

  await fs.writeFile(tmpPath, JSON.stringify(nextFile, null, 2) + "\n", "utf-8");
  await fs.rename(tmpPath, LEDGER_PATH);
}

function matchesPreview(
  record: FutureFundedDonationLedgerRecord,
  preview: FutureFundedWebhookDonationPreview,
) {
  const eventAlreadySeen = record.stripeEventIds.includes(preview.eventId);

  const samePaymentIntent =
    Boolean(record.paymentIntentId) &&
    Boolean(preview.paymentIntentId) &&
    record.paymentIntentId === preview.paymentIntentId;

  const sameSession =
    Boolean(record.stripeSessionId) &&
    Boolean(preview.stripeSessionId) &&
    record.stripeSessionId === preview.stripeSessionId;

  return eventAlreadySeen || samePaymentIntent || sameSession;
}

function unique(values: Array<string | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}

function donorDisplayNameScore(value: string) {
  const normalized = value.trim();

  if (!normalized || normalized === "Campaign supporter" || normalized === "Supporter") {
    return 0;
  }

  if (normalized === "Anonymous supporter") {
    return 1;
  }

  let score = 2;

  if (/\s/.test(normalized)) {
    score += 3;
  }

  if (/[A-Z]{2,}/.test(normalized)) {
    score += 2;
  }

  if (/family|sponsor|foundation|alumni|booster|business/i.test(normalized)) {
    score += 1;
  }

  return score;
}

function shouldUseIncomingDisplayName(existing: string, incoming: string) {
  const existingScore = donorDisplayNameScore(existing);
  const incomingScore = donorDisplayNameScore(incoming);

  if (incomingScore === 0) {
    return false;
  }

  if (existingScore === 0) {
    return true;
  }

  return incomingScore > existingScore;
}

async function upsertVerifiedDonationFromWebhook(
  preview: FutureFundedWebhookDonationPreview,
): Promise<VerifiedDonationUpsertResult> {
  return withLedgerWriteLock(async () => {
    const file = await readLedgerFile();
    const now = new Date().toISOString();

    const existingIndex = file.records.findIndex((record) =>
      matchesPreview(record, preview),
    );

    if (existingIndex >= 0) {
      const existing = file.records[existingIndex];

      const nextAnonymous = existing.anonymous || preview.anonymous;
      const nextDonorDisplayName = nextAnonymous
        ? "Anonymous supporter"
        : shouldUseIncomingDisplayName(existing.donorDisplayName, preview.donorDisplayName)
          ? preview.donorDisplayName
          : existing.donorDisplayName;

      const nextRecord: FutureFundedDonationLedgerRecord = {
        ...existing,
        campaignSlug: preview.campaignSlug || existing.campaignSlug,
        campaignName: preview.campaignName || existing.campaignName,
        amountCents: preview.amountCents || existing.amountCents,
        donorDisplayName: nextDonorDisplayName,
        anonymous: nextAnonymous,
        supportFocus: preview.supportFocus || existing.supportFocus,
        impactId: preview.impactId || existing.impactId,
        stripeSessionId: preview.stripeSessionId || existing.stripeSessionId,
        paymentIntentId: preview.paymentIntentId || existing.paymentIntentId,
        stripeEventIds: unique([...existing.stripeEventIds, preview.eventId]),
        stripeEventTypes: unique([...existing.stripeEventTypes, preview.eventType]),
        updatedAt: now,
      };

      file.records[existingIndex] = nextRecord;
      await writeLedgerFile(file);

      return {
        created: false,
        duplicate: true,
        record: nextRecord,
        totalRecords: file.records.length,
      };
    }

    const record: FutureFundedDonationLedgerRecord = {
      id: recordIdFromPreview(preview),
      status: "verified",
      createdAt: now,
      updatedAt: now,
      source: "stripe_webhook",
      campaignSlug: preview.campaignSlug,
      campaignName: preview.campaignName,
      amountCents: preview.amountCents,
      donorDisplayName: preview.donorDisplayName,
      anonymous: preview.anonymous,
      supportFocus: preview.supportFocus,
      impactId: preview.impactId,
      stripeSessionId: preview.stripeSessionId,
      paymentIntentId: preview.paymentIntentId,
      stripeEventIds: [preview.eventId],
      stripeEventTypes: [preview.eventType],
    };

    file.records.unshift(record);
    await writeLedgerFile(file);

    return {
      created: true,
      duplicate: false,
      record,
      totalRecords: file.records.length,
    };
  });
}

async function readVerifiedDonationsForCampaign(
  campaignSlug: string,
  limit = 20,
) {
  const file = await readLedgerFile();

  return file.records
    .filter((record) => record.campaignSlug === campaignSlug)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

async function readDonationLedgerSummary(
  campaignSlug: string,
): Promise<DonationLedgerSummary> {
  const records = await readVerifiedDonationsForCampaign(campaignSlug, 500);

  return {
    campaignSlug,
    verifiedDonationCount: records.length,
    verifiedTotalCents: records.reduce((sum, record) => sum + record.amountCents, 0),
    notAppliedToCampaignTotals: true,
  };
}

export function createLocalJsonDonationLedgerStore(): DonationLedgerStore {
  return {
    driver: "local_json",
    storageKind: "local_filesystem",
    productionReady: false,
    description:
      "Using local JSON ledger storage for development. This is intentionally replaceable by the production database adapter.",
    upsertVerifiedDonationFromWebhook,
    readVerifiedDonationsForCampaign,
    readDonationLedgerSummary,
  };
}

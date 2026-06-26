import type { FutureFundedWebhookDonationPreview } from "./stripe-webhook-events";
import {
  getDonationLedgerStorageStatus as readDonationLedgerStorageStatus,
  getDonationLedgerStore,
} from "./donation-ledger-store";

export type FutureFundedDonationLedgerRecord = {
  id: string;
  status: "verified";
  createdAt: string;
  updatedAt: string;
  source: "stripe_webhook";
  campaignSlug: string;
  campaignName: string;
  amountCents: number;
  donorDisplayName: string;
  anonymous: boolean;
  supportFocus: string;
  impactId: string;
  stripeSessionId?: string;
  paymentIntentId?: string;
  stripeEventIds: string[];
  stripeEventTypes: string[];
};

export type VerifiedDonationUpsertResult = {
  created: boolean;
  duplicate: boolean;
  record: FutureFundedDonationLedgerRecord;
  totalRecords: number;
};

export type DonationLedgerSummary = {
  campaignSlug: string;
  verifiedDonationCount: number;
  verifiedTotalCents: number;
  notAppliedToCampaignTotals: true;
};

export type DonationLedgerStorageStatus = {
  configuredDriver: string;
  activeDriver: string;
  storageKind: "local_filesystem" | "postgres_database";
  productionReady: boolean;
  databaseUrlConfigured: boolean;
  fallbackReason?: string;
  notes: string[];
};

export type DonationLedgerStore = {
  driver: "local_json" | "postgres";
  storageKind: "local_filesystem" | "postgres_database";
  productionReady: boolean;
  description: string;
  upsertVerifiedDonationFromWebhook(
    preview: FutureFundedWebhookDonationPreview,
  ): Promise<VerifiedDonationUpsertResult>;
  readVerifiedDonationsForCampaign(
    campaignSlug: string,
    limit?: number,
  ): Promise<FutureFundedDonationLedgerRecord[]>;
  readDonationLedgerSummary(campaignSlug: string): Promise<DonationLedgerSummary>;
};

export async function upsertVerifiedDonationFromWebhook(
  preview: FutureFundedWebhookDonationPreview,
) {
  return getDonationLedgerStore().upsertVerifiedDonationFromWebhook(preview);
}

export async function readVerifiedDonationsForCampaign(
  campaignSlug: string,
  limit = 20,
) {
  return getDonationLedgerStore().readVerifiedDonationsForCampaign(campaignSlug, limit);
}

export async function readDonationLedgerSummary(campaignSlug: string) {
  return getDonationLedgerStore().readDonationLedgerSummary(campaignSlug);
}

export function getDonationLedgerStorageStatus() {
  return readDonationLedgerStorageStatus();
}

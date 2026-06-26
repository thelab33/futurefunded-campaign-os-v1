import postgres from "postgres";
import type {
  DonationLedgerStore,
  DonationLedgerSummary,
  FutureFundedDonationLedgerRecord,
  VerifiedDonationUpsertResult,
} from "./donation-ledger";
import type { FutureFundedWebhookDonationPreview } from "./stripe-webhook-events";

type DbDonationRecord = {
  id: string;
  status: "verified";
  created_at: Date | string;
  updated_at: Date | string;
  source: "stripe_webhook";
  campaign_slug: string;
  campaign_name: string;
  amount_cents: number;
  donor_display_name: string;
  anonymous: boolean;
  support_focus: string;
  impact_id: string;
  stripe_session_id: string | null;
  payment_intent_id: string | null;
  stripe_event_ids: string[];
  stripe_event_types: string[];
};

let cachedSql: ReturnType<typeof postgres> | null = null;
let schemaEnsured = false;

function databaseUrl() {
  return process.env.FUTUREFUNDED_DATABASE_URL || process.env.DATABASE_URL || "";
}

function maxConnections() {
  const parsed = Number(process.env.FUTUREFUNDED_POSTGRES_MAX_CONNECTIONS || "3");
  return Number.isFinite(parsed) ? Math.max(1, Math.min(10, Math.floor(parsed))) : 3;
}

function autoMigrateEnabled() {
  return process.env.FUTUREFUNDED_DATABASE_AUTO_MIGRATE === "1";
}

function sqlClient() {
  if (cachedSql) {
    return cachedSql;
  }

  const url = databaseUrl();

  if (!url) {
    throw new Error("FUTUREFUNDED_DATABASE_URL or DATABASE_URL is required for postgres ledger storage.");
  }

  cachedSql = postgres(url, {
    max: maxConnections(),
  });

  return cachedSql;
}

function safeId(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "_");
}

function recordIdFromPreview(preview: FutureFundedWebhookDonationPreview) {
  return safeId(
    `don_${preview.paymentIntentId || preview.stripeSessionId || preview.eventId}`,
  );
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

function toRecord(row: DbDonationRecord): FutureFundedDonationLedgerRecord {
  return {
    id: row.id,
    status: "verified",
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    source: "stripe_webhook",
    campaignSlug: row.campaign_slug,
    campaignName: row.campaign_name,
    amountCents: row.amount_cents,
    donorDisplayName: row.donor_display_name,
    anonymous: row.anonymous,
    supportFocus: row.support_focus,
    impactId: row.impact_id,
    stripeSessionId: row.stripe_session_id || undefined,
    paymentIntentId: row.payment_intent_id || undefined,
    stripeEventIds: row.stripe_event_ids || [],
    stripeEventTypes: row.stripe_event_types || [],
  };
}

async function ensureSchemaIfEnabled() {
  if (schemaEnsured || !autoMigrateEnabled()) {
    return;
  }

  const sql = sqlClient();

  await sql`
    create table if not exists ff_donation_ledger (
      id text primary key,
      status text not null default 'verified',
      created_at timestamptz not null,
      updated_at timestamptz not null,
      source text not null default 'stripe_webhook',
      campaign_slug text not null,
      campaign_name text not null,
      amount_cents integer not null check (amount_cents >= 0),
      donor_display_name text not null,
      anonymous boolean not null default false,
      support_focus text not null default 'season',
      impact_id text not null default 'custom',
      stripe_session_id text,
      payment_intent_id text,
      stripe_event_ids text[] not null default array[]::text[],
      stripe_event_types text[] not null default array[]::text[]
    )
  `;

  await sql`
    create unique index if not exists ff_donation_ledger_stripe_session_uidx
    on ff_donation_ledger (stripe_session_id)
    where stripe_session_id is not null
  `;

  await sql`
    create unique index if not exists ff_donation_ledger_payment_intent_uidx
    on ff_donation_ledger (payment_intent_id)
    where payment_intent_id is not null
  `;

  await sql`
    create index if not exists ff_donation_ledger_campaign_created_idx
    on ff_donation_ledger (campaign_slug, created_at desc)
  `;

  schemaEnsured = true;
}

async function findExisting(preview: FutureFundedWebhookDonationPreview) {
  await ensureSchemaIfEnabled();

  const sql = sqlClient();
  const paymentIntentId = preview.paymentIntentId || null;
  const stripeSessionId = preview.stripeSessionId || null;

  const rows = (await sql`
    select *
    from ff_donation_ledger
    where ${preview.eventId} = any(stripe_event_ids)
       or (${paymentIntentId}::text is not null and payment_intent_id = ${paymentIntentId})
       or (${stripeSessionId}::text is not null and stripe_session_id = ${stripeSessionId})
    order by created_at desc
    limit 1
  `) as unknown as DbDonationRecord[];

  return rows[0] ? toRecord(rows[0]) : null;
}

async function updateExisting(
  existing: FutureFundedDonationLedgerRecord,
  preview: FutureFundedWebhookDonationPreview,
): Promise<FutureFundedDonationLedgerRecord> {
  const sql = sqlClient();
  const now = new Date();

  const nextAnonymous = existing.anonymous || preview.anonymous;
  const nextDonorDisplayName = nextAnonymous
    ? "Anonymous supporter"
    : shouldUseIncomingDisplayName(existing.donorDisplayName, preview.donorDisplayName)
      ? preview.donorDisplayName
      : existing.donorDisplayName;

  const stripeEventIds = unique([...existing.stripeEventIds, preview.eventId]);
  const stripeEventTypes = unique([...existing.stripeEventTypes, preview.eventType]);

  const rows = (await sql`
    update ff_donation_ledger
    set
      updated_at = ${now},
      campaign_slug = ${preview.campaignSlug || existing.campaignSlug},
      campaign_name = ${preview.campaignName || existing.campaignName},
      amount_cents = ${preview.amountCents || existing.amountCents},
      donor_display_name = ${nextDonorDisplayName},
      anonymous = ${nextAnonymous},
      support_focus = ${preview.supportFocus || existing.supportFocus},
      impact_id = ${preview.impactId || existing.impactId},
      stripe_session_id = ${preview.stripeSessionId || existing.stripeSessionId || null},
      payment_intent_id = ${preview.paymentIntentId || existing.paymentIntentId || null},
      stripe_event_ids = ${stripeEventIds},
      stripe_event_types = ${stripeEventTypes}
    where id = ${existing.id}
    returning *
  `) as unknown as DbDonationRecord[];

  return toRecord(rows[0]);
}

async function insertRecord(
  preview: FutureFundedWebhookDonationPreview,
): Promise<FutureFundedDonationLedgerRecord> {
  const sql = sqlClient();
  const now = new Date();
  const id = recordIdFromPreview(preview);

  const rows = (await sql`
    insert into ff_donation_ledger (
      id,
      status,
      created_at,
      updated_at,
      source,
      campaign_slug,
      campaign_name,
      amount_cents,
      donor_display_name,
      anonymous,
      support_focus,
      impact_id,
      stripe_session_id,
      payment_intent_id,
      stripe_event_ids,
      stripe_event_types
    )
    values (
      ${id},
      'verified',
      ${now},
      ${now},
      'stripe_webhook',
      ${preview.campaignSlug},
      ${preview.campaignName},
      ${preview.amountCents},
      ${preview.donorDisplayName},
      ${preview.anonymous},
      ${preview.supportFocus},
      ${preview.impactId},
      ${preview.stripeSessionId || null},
      ${preview.paymentIntentId || null},
      ${[preview.eventId]},
      ${[preview.eventType]}
    )
    on conflict (id) do nothing
    returning *
  `) as unknown as DbDonationRecord[];

  if (rows[0]) {
    return toRecord(rows[0]);
  }

  const existing = await findExisting(preview);

  if (!existing) {
    throw new Error("Postgres ledger insert conflict occurred but no existing record was found.");
  }

  return updateExisting(existing, preview);
}

async function upsertVerifiedDonationFromWebhook(
  preview: FutureFundedWebhookDonationPreview,
): Promise<VerifiedDonationUpsertResult> {
  await ensureSchemaIfEnabled();

  const existing = await findExisting(preview);

  if (existing) {
    const record = await updateExisting(existing, preview);
    const count = await readDonationLedgerSummary(record.campaignSlug);

    return {
      created: false,
      duplicate: true,
      record,
      totalRecords: count.verifiedDonationCount,
    };
  }

  const record = await insertRecord(preview);
  const count = await readDonationLedgerSummary(record.campaignSlug);

  return {
    created: true,
    duplicate: false,
    record,
    totalRecords: count.verifiedDonationCount,
  };
}

async function readVerifiedDonationsForCampaign(
  campaignSlug: string,
  limit = 20,
) {
  await ensureSchemaIfEnabled();

  const sql = sqlClient();

  const rows = (await sql`
    select *
    from ff_donation_ledger
    where campaign_slug = ${campaignSlug}
    order by created_at desc
    limit ${Math.max(1, Math.min(50, Math.floor(limit)))}
  `) as unknown as DbDonationRecord[];

  return rows.map(toRecord);
}

async function readDonationLedgerSummary(
  campaignSlug: string,
): Promise<DonationLedgerSummary> {
  await ensureSchemaIfEnabled();

  const sql = sqlClient();

  const rows = (await sql`
    select
      count(*)::int as verified_donation_count,
      coalesce(sum(amount_cents), 0)::int as verified_total_cents
    from ff_donation_ledger
    where campaign_slug = ${campaignSlug}
  `) as unknown as Array<{
    verified_donation_count: number;
    verified_total_cents: number;
  }>;

  return {
    campaignSlug,
    verifiedDonationCount: rows[0]?.verified_donation_count || 0,
    verifiedTotalCents: rows[0]?.verified_total_cents || 0,
    notAppliedToCampaignTotals: true,
  };
}

export function createPostgresDonationLedgerStore(): DonationLedgerStore {
  return {
    driver: "postgres",
    storageKind: "postgres_database",
    productionReady: true,
    description:
      "Using Postgres-compatible donation ledger storage through FUTUREFUNDED_DATABASE_URL or DATABASE_URL.",
    upsertVerifiedDonationFromWebhook,
    readVerifiedDonationsForCampaign,
    readDonationLedgerSummary,
  };
}

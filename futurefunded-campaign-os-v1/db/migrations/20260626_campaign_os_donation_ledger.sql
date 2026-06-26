-- FutureFunded Campaign OS V1.3F
-- Verified donation ledger table for Postgres / Neon / Supabase.
-- Apply this before setting FUTUREFUNDED_LEDGER_DRIVER=postgres in production.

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
);

create unique index if not exists ff_donation_ledger_stripe_session_uidx
  on ff_donation_ledger (stripe_session_id)
  where stripe_session_id is not null;

create unique index if not exists ff_donation_ledger_payment_intent_uidx
  on ff_donation_ledger (payment_intent_id)
  where payment_intent_id is not null;

create index if not exists ff_donation_ledger_campaign_created_idx
  on ff_donation_ledger (campaign_slug, created_at desc);

create index if not exists ff_donation_ledger_events_gin_idx
  on ff_donation_ledger using gin (stripe_event_ids);

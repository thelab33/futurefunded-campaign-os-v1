BEGIN;
-- Prerequisite: a dedicated LOGIN role ff_live_financial_reader with no inherited elevated privileges.
-- Apply only to the verified production ledger database, using an authorized migration principal.
GRANT USAGE ON SCHEMA ff_donations_live TO ff_live_financial_reader;
GRANT SELECT (campaign_slug,tenant_id,stripe_account,launch_approved) ON ff_donations_live.campaigns TO ff_live_financial_reader;
GRANT SELECT (campaign_slug,tenant_id,stripe_account,id,state,amount_cents,gross_cents,refunded_cents,disputed_cents,verified_at,created_at) ON ff_donations_live.attempts TO ff_live_financial_reader;
COMMIT;

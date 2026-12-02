-- Review and apply as a privileged migration only after validating existing live ledger rows.
-- Does not enable checkout, grant runtime privileges, or create provider accounts.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
ALTER TABLE ff_donations_live.campaigns
  ADD CONSTRAINT ff_live_campaign_account_identity UNIQUE (tenant_id, campaign_slug, stripe_account);
ALTER TABLE ff_donations_live.attempts
  ADD CONSTRAINT ff_live_attempt_account_identity UNIQUE (id, stripe_account);
ALTER TABLE ff_donations_live.attempts
  ADD CONSTRAINT ff_live_attempt_campaign_account_fk FOREIGN KEY (tenant_id, campaign_slug, stripe_account)
  REFERENCES ff_donations_live.campaigns (tenant_id, campaign_slug, stripe_account);
ALTER TABLE ff_donations_live.events
  ADD CONSTRAINT ff_live_event_attempt_account_fk FOREIGN KEY (attempt_id, stripe_account)
  REFERENCES ff_donations_live.attempts (id, stripe_account);
-- A separate live mapping; never reuse ff_connect_sandbox connections.
CREATE TABLE ff_donations_live.connected_ownership (
  tenant_id text PRIMARY KEY,
  platform_account text NOT NULL CHECK (platform_account ~ '^acct_[A-Za-z0-9]+$'),
  connected_account text NOT NULL UNIQUE CHECK (connected_account ~ '^acct_[A-Za-z0-9]+$'),
  reservation_id uuid NOT NULL UNIQUE,
  approved_at timestamptz NOT NULL DEFAULT now(),
  approved_by text NOT NULL CHECK (length(approved_by) > 0),
  CHECK (connected_account <> platform_account),
  UNIQUE (tenant_id, connected_account)
);
REVOKE ALL ON ff_donations_live.connected_ownership FROM PUBLIC;
COMMIT;

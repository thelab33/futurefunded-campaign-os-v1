-- Apply only in futurefunded_hosted_test. No live financial objects.
CREATE TABLE IF NOT EXISTS ff_donations_production_test.commercial_connections (
 tenant_id text NOT NULL UNIQUE, campaign_slug text PRIMARY KEY CHECK(campaign_slug <> 'connect-atx-elite'),
 stripe_account text NOT NULL UNIQUE CHECK(stripe_account ~ '^acct_[A-Za-z0-9]+$'),
 platform_account text NOT NULL CHECK(platform_account ~ '^acct_[A-Za-z0-9]+$' AND platform_account <> stripe_account),
 reservation_id uuid NOT NULL UNIQUE, support_email text NOT NULL,
 FOREIGN KEY(tenant_id,campaign_slug) REFERENCES ff_donations_production_test.campaigns(tenant_id,campaign_slug)
);
CREATE OR REPLACE VIEW ff_donations_production_test.connected_history_scope AS
 SELECT x.tenant_id,x.campaign_slug,x.stripe_account,x.platform_account,x.reservation_id
 FROM ff_donations_production_test.commercial_connections x JOIN ff_donations_production_test.campaigns c
 ON (c.tenant_id,c.campaign_slug,c.stripe_account)=(x.tenant_id,x.campaign_slug,x.stripe_account);
CREATE OR REPLACE VIEW ff_donations_production_test.connected_checkout_scope AS
 SELECT h.*,h.tenant_id AS organization_id,c.launch_approved,c.recipient_label,x.support_email
 FROM ff_donations_production_test.connected_history_scope h JOIN ff_donations_production_test.campaigns c USING(tenant_id,campaign_slug,stripe_account)
 JOIN ff_donations_production_test.commercial_connections x USING(tenant_id,campaign_slug,stripe_account)
 WHERE c.launch_approved;
REVOKE ALL ON ff_donations_production_test.commercial_connections,ff_donations_production_test.connected_history_scope,ff_donations_production_test.connected_checkout_scope FROM PUBLIC;

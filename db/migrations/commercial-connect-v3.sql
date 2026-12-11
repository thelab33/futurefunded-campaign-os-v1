BEGIN;
CREATE SCHEMA ff_commercial_connect;
REVOKE ALL ON SCHEMA ff_commercial_connect FROM PUBLIC;
CREATE TABLE ff_commercial_connect.connections (
 organization_id text PRIMARY KEY REFERENCES ff_organizer_dispatch.ff_organizations(id),
 reservation_id uuid NOT NULL UNIQUE,
 platform_account text NOT NULL CHECK(platform_account ~ '^acct_[A-Za-z0-9]+$'),
 connected_account text UNIQUE CHECK(connected_account IS NULL OR connected_account ~ '^acct_[A-Za-z0-9]+$'),
 created_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), linked_at timestamptz, v2_started_at timestamptz,
 CHECK(connected_account IS NULL OR connected_account <> platform_account)
);
CREATE TABLE ff_commercial_connect.link_limits(organization_id text PRIMARY KEY REFERENCES ff_organizer_dispatch.ff_organizations(id),window_start timestamptz NOT NULL,hits integer NOT NULL CHECK(hits>0));
CREATE TABLE ff_commercial_connect.audit(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,organization_id text NOT NULL REFERENCES ff_organizer_dispatch.ff_organizations(id),actor_subject text NOT NULL,action text NOT NULL CHECK(action IN ('account_bound','onboarding_link')),created_at timestamptz NOT NULL DEFAULT now());
REVOKE ALL ON ALL TABLES IN SCHEMA ff_commercial_connect FROM PUBLIC;
GRANT USAGE ON SCHEMA ff_commercial_connect TO ff_campaign_provisioner;
GRANT SELECT, INSERT ON ff_commercial_connect.connections TO ff_campaign_provisioner;
GRANT UPDATE (connected_account,linked_at,v2_started_at) ON ff_commercial_connect.connections TO ff_campaign_provisioner;
GRANT SELECT, INSERT ON ff_commercial_connect.link_limits TO ff_campaign_provisioner;
GRANT UPDATE (window_start,hits) ON ff_commercial_connect.link_limits TO ff_campaign_provisioner;
GRANT INSERT ON ff_commercial_connect.audit TO ff_campaign_provisioner;
GRANT USAGE ON SEQUENCE ff_commercial_connect.audit_id_seq TO ff_campaign_provisioner;
COMMIT;

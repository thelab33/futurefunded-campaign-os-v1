-- New sandbox mapping/authority only. Existing organizer/payment tables are not altered.
CREATE SCHEMA IF NOT EXISTS ff_connect_sandbox;
REVOKE ALL ON SCHEMA ff_connect_sandbox FROM PUBLIC;
CREATE TABLE IF NOT EXISTS ff_connect_sandbox.schema_version(version integer PRIMARY KEY CHECK(version=1),migration_sha256 char(64) NOT NULL);
CREATE TABLE IF NOT EXISTS ff_connect_sandbox.organization_owners(
 organization_id text NOT NULL REFERENCES ff_organizer_dispatch.ff_organizations(id),
 actor_subject text NOT NULL CHECK(actor_subject ~ '^emailsha256:[a-f0-9]{64}$'),
 granted_by text NOT NULL,granted_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(organization_id,actor_subject)
);
CREATE TABLE IF NOT EXISTS ff_connect_sandbox.connections(
 organization_id text PRIMARY KEY REFERENCES ff_organizer_dispatch.ff_organizations(id),
 reservation_id uuid NOT NULL UNIQUE, platform_account text NOT NULL CHECK(platform_account ~ '^acct_[A-Za-z0-9]+$'),
 connected_account text UNIQUE CHECK(connected_account IS NULL OR connected_account ~ '^acct_[A-Za-z0-9]+$'),
 created_by text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),linked_at timestamptz,
 CHECK(connected_account IS NULL OR connected_account<>platform_account)
);
CREATE TABLE IF NOT EXISTS ff_connect_sandbox.link_limits(organization_id text PRIMARY KEY REFERENCES ff_organizer_dispatch.ff_organizations(id),window_start timestamptz NOT NULL,hits integer NOT NULL CHECK(hits>0));
CREATE TABLE IF NOT EXISTS ff_connect_sandbox.audit(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,organization_id text NOT NULL REFERENCES ff_organizer_dispatch.ff_organizations(id),actor_subject text NOT NULL,action text NOT NULL CHECK(action IN ('account_bound','onboarding_link')),created_at timestamptz NOT NULL DEFAULT now());
REVOKE ALL ON ALL TABLES IN SCHEMA ff_connect_sandbox FROM PUBLIC;

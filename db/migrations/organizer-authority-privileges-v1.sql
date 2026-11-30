-- FutureFunded Organizer Authority V1
-- DATABASE PRIVILEGE CONTRACT — REVIEW ONLY
--
-- DO NOT EXECUTE against development or production.
--
-- Prerequisites:
-- 1. A dedicated organizer PostgreSQL database.
-- 2. Separately provisioned migration/runtime roles.
-- 3. Reviewed Better Auth schema migration.
-- 4. Reviewed organization and dispatch migrations.
-- 5. Verified table ownership and schema privileges.
--
-- This draft intentionally does not create roles,
-- passwords, accounts, invitations or memberships.
--
-- The migration role must own the relevant objects
-- or have permission to grant access to them.

BEGIN;

-- Public must not receive application schema access.
REVOKE ALL ON SCHEMA ff_organizer_auth FROM PUBLIC;
REVOKE ALL ON SCHEMA ff_organizer_dispatch FROM PUBLIC;

-- Runtime roles can access only their required schemas.
GRANT USAGE ON SCHEMA ff_organizer_auth
    TO ff_org_auth_runtime;

GRANT USAGE ON SCHEMA ff_organizer_dispatch
    TO ff_org_dispatch_runtime;

-- Existing membership provisioning requires a
-- narrowly scoped verified-account lookup.
GRANT USAGE ON SCHEMA ff_organizer_auth
    TO ff_org_dispatch_runtime;

GRANT SELECT (email, "emailVerified")
    ON TABLE ff_organizer_auth."user"
    TO ff_org_dispatch_runtime;

-- Better Auth runtime needs CRUD access to its own
-- generated authentication tables.
-- Exact privileges must be reviewed against the
-- installed Better Auth schema and plugins.
GRANT SELECT, INSERT, UPDATE, DELETE
    ON ALL TABLES IN SCHEMA ff_organizer_auth
    TO ff_org_auth_runtime;

GRANT USAGE, SELECT
    ON ALL SEQUENCES IN SCHEMA ff_organizer_auth
    TO ff_org_auth_runtime;

-- Organization registry: read-only at runtime V1.
GRANT SELECT
    ON TABLE ff_organizer_dispatch.ff_organizations,
             ff_organizer_dispatch.ff_organization_campaigns
    TO ff_org_dispatch_runtime;

-- Existing campaign-scoped membership operations.
GRANT SELECT, INSERT, UPDATE, DELETE
    ON TABLE
        ff_organizer_dispatch.ff_campaign_organizer_members
    TO ff_org_dispatch_runtime;

-- Versioned private updates.
GRANT SELECT, INSERT, UPDATE
    ON TABLE
        ff_organizer_dispatch.ff_campaign_dispatch_updates
    TO ff_org_dispatch_runtime;

-- Audit records are append-only through the app.
GRANT INSERT
    ON TABLE
        ff_organizer_dispatch.ff_campaign_dispatch_audit,
        ff_organizer_dispatch.ff_campaign_membership_audit
    TO ff_org_dispatch_runtime;

GRANT USAGE
    ON ALL SEQUENCES IN SCHEMA ff_organizer_dispatch
    TO ff_org_dispatch_runtime;

COMMIT;

-- IMPORTANT:
-- Existing/default privileges must be audited
-- separately. These statements do not revoke
-- privileges previously granted to other roles.
--
-- Default privileges for future tables and
-- sequences must be defined for the actual object
-- creating role after migration ownership is fixed.
--
-- The dispatch runtime role must not inherit auth
-- runtime privileges through role membership.
--
-- No executable provisioning approval is implied.

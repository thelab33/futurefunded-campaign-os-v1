-- FutureFunded Organizer Authority V1
-- REVIEW DRAFT: DO NOT APPLY TO ANY DATABASE.
--
-- Intended for a newly provisioned, dedicated organizer DB.
-- Does not migrate Better Auth or existing M3 data.
-- Does not grant production login or publish permissions.
--
-- Approval required before execution.

BEGIN;

CREATE SCHEMA IF NOT EXISTS ff_organizer_auth;
CREATE SCHEMA IF NOT EXISTS ff_organizer_dispatch;

REVOKE ALL ON SCHEMA ff_organizer_auth FROM PUBLIC;
REVOKE ALL ON SCHEMA ff_organizer_dispatch FROM PUBLIC;

-- Organization registry: reusable across campaigns.
CREATE TABLE ff_organizer_dispatch.ff_organizations (
    id text PRIMARY KEY,
    slug text NOT NULL UNIQUE,
    display_name text NOT NULL,
    status text NOT NULL DEFAULT 'active',
    created_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT ff_org_id_format CHECK (
        id ~ '^[a-z0-9][a-z0-9-]{1,79}$'
    ),
    CONSTRAINT ff_org_slug_format CHECK (
        slug ~ '^[a-z0-9][a-z0-9-]{1,79}$'
    ),
    CONSTRAINT ff_org_name_length CHECK (
        char_length(display_name) BETWEEN 1 AND 160
    ),
    CONSTRAINT ff_org_status_valid CHECK (
        status IN ('active', 'suspended')
    )
);

-- Campaigns belong to one organization in V1.
-- This is the organization-to-campaign routing authority.
CREATE TABLE ff_organizer_dispatch.ff_organization_campaigns (
    campaign_slug text PRIMARY KEY,
    organization_id text NOT NULL
        REFERENCES ff_organizer_dispatch.ff_organizations(id)
        ON DELETE RESTRICT,
    CONSTRAINT ff_org_campaign_owner_unique
        UNIQUE (campaign_slug, organization_id),
    status text NOT NULL DEFAULT 'active',
    created_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT ff_org_campaign_slug_format CHECK (
        campaign_slug ~ '^[a-z0-9][a-z0-9-]{1,79}$'
    ),
    CONSTRAINT ff_org_campaign_status_valid CHECK (
        status IN ('active', 'suspended')
    )
);

CREATE INDEX ff_org_campaigns_by_organization
    ON ff_organizer_dispatch.ff_organization_campaigns
    (organization_id, campaign_slug);

-- Existing M3 membership, dispatch and audit tables
-- are deliberately not created or altered here.
--
-- Better Auth tables must come from a reviewed,
-- version-matched Better Auth migration.
--
-- Runtime and migration database roles, explicit GRANT
-- statements, default privileges, and seed records
-- require a separate reviewed provisioning plan.
--
-- No initial organization or owner is provisioned here.

COMMIT;

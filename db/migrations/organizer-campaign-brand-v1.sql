BEGIN;

CREATE TABLE ff_organizer_dispatch.ff_campaign_brand_drafts (
    campaign_slug text PRIMARY KEY
        REFERENCES ff_organizer_dispatch.ff_organization_campaigns(campaign_slug),
    primary_color text NOT NULL CHECK (primary_color ~ '^#[0-9a-f]{6}$'),
    accent_color text NOT NULL CHECK (accent_color ~ '^#[0-9a-f]{6}$'),
    mark text NOT NULL CHECK (mark IN ('none', 'campaign')),
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0)
);

REVOKE ALL ON ff_organizer_dispatch.ff_campaign_brand_drafts FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE
    ON ff_organizer_dispatch.ff_campaign_brand_drafts TO ff_org_dispatch_runtime;

CREATE TABLE ff_organizer_dispatch.ff_campaign_brand_audit (
    campaign_slug text NOT NULL REFERENCES ff_organizer_dispatch.ff_campaign_brand_drafts(campaign_slug),
    revision integer NOT NULL CHECK (revision > 0),
    actor_subject text NOT NULL,
    save_id uuid NOT NULL,
    fingerprint text NOT NULL CHECK (length(fingerprint) = 64),
    saved_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (campaign_slug, revision),
    UNIQUE (campaign_slug, actor_subject, save_id)
);
REVOKE ALL ON ff_organizer_dispatch.ff_campaign_brand_audit FROM PUBLIC;
GRANT SELECT (campaign_slug, revision, actor_subject, save_id, fingerprint), INSERT
    ON ff_organizer_dispatch.ff_campaign_brand_audit TO ff_org_dispatch_runtime;
COMMIT;

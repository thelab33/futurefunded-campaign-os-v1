BEGIN;

CREATE TABLE ff_organizer_dispatch.ff_campaign_media_assets (
    id uuid PRIMARY KEY,
    campaign_slug text NOT NULL REFERENCES ff_organizer_dispatch.ff_organization_campaigns(campaign_slug),
    slot text NOT NULL CHECK (slot IN ('logo', 'hero')),
    state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'active', 'retired', 'cleaned')),
    alt text NOT NULL CHECK (char_length(alt) BETWEEN 1 AND 180),
    focal_x integer NOT NULL CHECK (focal_x BETWEEN 0 AND 100),
    focal_y integer NOT NULL CHECK (focal_y BETWEEN 0 AND 100),
    width integer NOT NULL CHECK (width BETWEEN 1 AND 2000),
    height integer NOT NULL CHECK (height BETWEEN 1 AND 2000),
    byte_size integer NOT NULL CHECK (byte_size BETWEEN 1 AND 5242880),
    content_type text GENERATED ALWAYS AS ('image/webp'::text) STORED,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (campaign_slug, slot, id)
);
CREATE INDEX ff_campaign_media_cleanup
    ON ff_organizer_dispatch.ff_campaign_media_assets (campaign_slug, slot, state, created_at)
    WHERE state IN ('pending', 'retired');

CREATE TABLE ff_organizer_dispatch.ff_campaign_media_slots (
    campaign_slug text NOT NULL REFERENCES ff_organizer_dispatch.ff_organization_campaigns(campaign_slug),
    slot text NOT NULL CHECK (slot IN ('logo', 'hero')),
    revision integer NOT NULL CHECK (revision > 0),
    asset_id uuid,
    PRIMARY KEY (campaign_slug, slot),
    FOREIGN KEY (campaign_slug, slot, asset_id)
        REFERENCES ff_organizer_dispatch.ff_campaign_media_assets(campaign_slug, slot, id)
);

CREATE TABLE ff_organizer_dispatch.ff_campaign_media_audit (
    campaign_slug text NOT NULL,
    slot text NOT NULL,
    revision integer NOT NULL CHECK (revision > 0),
    actor_subject text NOT NULL,
    action text NOT NULL CHECK (action IN ('replace', 'describe', 'remove')),
    save_id uuid NOT NULL,
    fingerprint text NOT NULL CHECK (length(fingerprint) = 64),
    asset_id uuid,
    saved_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (campaign_slug, slot, revision),
    UNIQUE (campaign_slug, slot, actor_subject, save_id),
    FOREIGN KEY (campaign_slug, slot)
        REFERENCES ff_organizer_dispatch.ff_campaign_media_slots(campaign_slug, slot),
    FOREIGN KEY (campaign_slug, slot, asset_id)
        REFERENCES ff_organizer_dispatch.ff_campaign_media_assets(campaign_slug, slot, id)
);

REVOKE ALL ON ff_organizer_dispatch.ff_campaign_media_assets,
    ff_organizer_dispatch.ff_campaign_media_slots, ff_organizer_dispatch.ff_campaign_media_audit FROM PUBLIC;
GRANT SELECT, INSERT ON ff_organizer_dispatch.ff_campaign_media_assets,
    ff_organizer_dispatch.ff_campaign_media_slots TO ff_org_dispatch_runtime;
GRANT UPDATE (state, alt, focal_x, focal_y) ON ff_organizer_dispatch.ff_campaign_media_assets TO ff_org_dispatch_runtime;
GRANT UPDATE (asset_id, revision) ON ff_organizer_dispatch.ff_campaign_media_slots TO ff_org_dispatch_runtime;
GRANT SELECT (campaign_slug, slot, actor_subject, save_id, revision, fingerprint), INSERT
    ON ff_organizer_dispatch.ff_campaign_media_audit TO ff_org_dispatch_runtime;
COMMIT;

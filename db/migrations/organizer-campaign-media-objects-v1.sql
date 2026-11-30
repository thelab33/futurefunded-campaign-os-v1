-- Additive; apply after organizer-campaign-media-v1.sql in an approved database.
BEGIN;
CREATE TABLE ff_organizer_dispatch.ff_campaign_media_objects (
    asset_id uuid PRIMARY KEY REFERENCES ff_organizer_dispatch.ff_campaign_media_assets(id),
    bytes bytea NOT NULL CHECK (octet_length(bytes) BETWEEN 1 AND 5242880)
);
REVOKE ALL ON ff_organizer_dispatch.ff_campaign_media_objects FROM PUBLIC;
GRANT SELECT, INSERT, DELETE ON ff_organizer_dispatch.ff_campaign_media_objects TO ff_org_dispatch_runtime;
COMMIT;

BEGIN;
CREATE TABLE ff_organizer_dispatch.ff_campaign_copy_audit (
    campaign_slug text NOT NULL REFERENCES ff_organizer_dispatch.ff_campaign_copy_drafts(campaign_slug),
    revision integer NOT NULL CHECK (revision > 0),
    actor_subject text NOT NULL,
    save_id uuid NOT NULL,
    fingerprint text NOT NULL CHECK (length(fingerprint) = 64),
    saved_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (campaign_slug, revision),
    UNIQUE (campaign_slug, actor_subject, save_id)
);
REVOKE ALL ON ff_organizer_dispatch.ff_campaign_copy_audit FROM PUBLIC;
GRANT SELECT (campaign_slug, revision, actor_subject, save_id, fingerprint), INSERT
    ON ff_organizer_dispatch.ff_campaign_copy_audit TO ff_org_dispatch_runtime;
COMMIT;

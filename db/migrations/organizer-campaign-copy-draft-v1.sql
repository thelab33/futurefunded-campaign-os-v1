BEGIN;

CREATE TABLE ff_organizer_dispatch.ff_campaign_copy_drafts (
    campaign_slug text PRIMARY KEY
        REFERENCES ff_organizer_dispatch.ff_organization_campaigns(campaign_slug),
    headline text NOT NULL CHECK (char_length(headline) BETWEEN 1 AND 120),
    subhead text NOT NULL CHECK (char_length(subhead) BETWEEN 1 AND 240),
    story_summary text NOT NULL CHECK (char_length(story_summary) BETWEEN 1 AND 600),
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0)
);

REVOKE ALL ON ff_organizer_dispatch.ff_campaign_copy_drafts FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE
    ON ff_organizer_dispatch.ff_campaign_copy_drafts TO ff_org_dispatch_runtime;

COMMIT;

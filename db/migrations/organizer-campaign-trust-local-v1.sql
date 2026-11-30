-- Isolated development only. Executed by the guarded local migration runner.
-- Outer transaction supplied by runner. No seed rows, no email or payment data.
CREATE TABLE ff_organizer_dispatch.ff_campaign_trust_settings (
 campaign_slug text PRIMARY KEY REFERENCES ff_organizer_dispatch.ff_organization_campaigns(campaign_slug),
 revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
 draft_email text CHECK (char_length(draft_email) BETWEEN 1 AND 254),
 draft_url text CHECK (char_length(draft_url) BETWEEN 1 AND 2048),
 approved boolean NOT NULL DEFAULT false,
 approved_email text CHECK (char_length(approved_email) BETWEEN 1 AND 254),
 approved_url text CHECK (char_length(approved_url) BETWEEN 1 AND 2048),
 CHECK (approved OR (approved_email IS NULL AND approved_url IS NULL)),
 CHECK (NOT approved OR (approved_email IS NOT NULL OR approved_url IS NOT NULL))
);
CREATE TABLE ff_organizer_dispatch.ff_campaign_trust_audit (
 campaign_slug text NOT NULL REFERENCES ff_organizer_dispatch.ff_organization_campaigns(campaign_slug),
 revision integer NOT NULL CHECK (revision > 0),
 actor_subject text NOT NULL CHECK (char_length(actor_subject) BETWEEN 3 AND 200),
 action text NOT NULL CHECK (action IN ('save','approve','withdraw')),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(campaign_slug, revision)
);
CREATE TRIGGER ff_trust_authority_lock BEFORE INSERT OR UPDATE OR DELETE ON ff_organizer_dispatch.ff_campaign_trust_settings
 FOR EACH ROW EXECUTE FUNCTION ff_organizer_dispatch.require_campaign_authority_lock();
CREATE TRIGGER ff_trust_audit_authority_lock BEFORE INSERT ON ff_organizer_dispatch.ff_campaign_trust_audit
 FOR EACH ROW EXECUTE FUNCTION ff_organizer_dispatch.require_campaign_authority_lock();
REVOKE ALL ON ff_organizer_dispatch.ff_campaign_trust_settings, ff_organizer_dispatch.ff_campaign_trust_audit FROM PUBLIC, ff_org_auth_runtime, ff_org_dispatch_runtime;
GRANT SELECT, INSERT, UPDATE ON ff_organizer_dispatch.ff_campaign_trust_settings TO ff_org_dispatch_runtime;
GRANT INSERT ON ff_organizer_dispatch.ff_campaign_trust_audit TO ff_org_dispatch_runtime;

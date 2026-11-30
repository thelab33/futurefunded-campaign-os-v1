-- Isolated development only; guarded runner provides the transaction.
CREATE TABLE ff_organizer_dispatch.ff_campaign_sponsor_recognition (
 campaign_slug text NOT NULL, partnership_id uuid NOT NULL, public_key uuid NOT NULL UNIQUE,
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 draft_name text NOT NULL CHECK(char_length(draft_name) BETWEEN 1 AND 120),
 draft_url text CHECK(char_length(draft_url)<=1024),
 approved_name text CHECK(char_length(approved_name) BETWEEN 1 AND 120),
 approved_url text CHECK(char_length(approved_url)<=1024),
 CHECK(approved_name IS NOT NULL OR approved_url IS NULL),
 PRIMARY KEY(campaign_slug,partnership_id),
 FOREIGN KEY(campaign_slug,partnership_id) REFERENCES ff_organizer_dispatch.ff_campaign_partnerships(campaign_slug,id)
);
CREATE TABLE ff_organizer_dispatch.ff_campaign_sponsor_recognition_audit (
 campaign_slug text NOT NULL, partnership_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
 actor_subject text NOT NULL CHECK(char_length(actor_subject) BETWEEN 3 AND 200),
 action text NOT NULL CHECK(action IN ('save','approve','withdraw')),
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(campaign_slug,partnership_id,revision),
 FOREIGN KEY(campaign_slug,partnership_id) REFERENCES ff_organizer_dispatch.ff_campaign_sponsor_recognition(campaign_slug,partnership_id)
);
CREATE TRIGGER ff_recognition_authority_lock BEFORE INSERT OR UPDATE OR DELETE ON ff_organizer_dispatch.ff_campaign_sponsor_recognition FOR EACH ROW EXECUTE FUNCTION ff_organizer_dispatch.require_campaign_authority_lock();
CREATE TRIGGER ff_recognition_audit_authority_lock BEFORE INSERT ON ff_organizer_dispatch.ff_campaign_sponsor_recognition_audit FOR EACH ROW EXECUTE FUNCTION ff_organizer_dispatch.require_campaign_authority_lock();
REVOKE ALL ON ff_organizer_dispatch.ff_campaign_sponsor_recognition,ff_organizer_dispatch.ff_campaign_sponsor_recognition_audit FROM PUBLIC,ff_org_auth_runtime,ff_org_dispatch_runtime;
GRANT SELECT,INSERT ON ff_organizer_dispatch.ff_campaign_sponsor_recognition TO ff_org_dispatch_runtime;
GRANT UPDATE(revision,draft_name,draft_url,approved_name,approved_url) ON ff_organizer_dispatch.ff_campaign_sponsor_recognition TO ff_org_dispatch_runtime;
GRANT INSERT ON ff_organizer_dispatch.ff_campaign_sponsor_recognition_audit TO ff_org_dispatch_runtime;

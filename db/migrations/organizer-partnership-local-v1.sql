-- Local-only migration. Outer transaction is provided by the guarded runner.
CREATE TABLE ff_organizer_dispatch.ff_campaign_partnerships (
 campaign_slug text NOT NULL REFERENCES ff_organizer_dispatch.ff_organization_campaigns(campaign_slug),
 id uuid NOT NULL, business text NOT NULL CHECK(char_length(business) BETWEEN 1 AND 120),
 email text NOT NULL CHECK(char_length(email) BETWEEN 1 AND 254), tier text NOT NULL CHECK(char_length(tier) BETWEEN 1 AND 80),
 note text NOT NULL DEFAULT '' CHECK(char_length(note)<=500), status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','confirmed','declined','closed')),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0), created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(campaign_slug,id)
);
CREATE TABLE ff_organizer_dispatch.ff_campaign_partnership_audit (
 campaign_slug text NOT NULL, partnership_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0), actor_subject text NOT NULL CHECK(char_length(actor_subject) BETWEEN 3 AND 200),
 status text NOT NULL CHECK(status IN ('new','contacted','confirmed','declined','closed')), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(campaign_slug,partnership_id,revision), FOREIGN KEY(campaign_slug,partnership_id) REFERENCES ff_organizer_dispatch.ff_campaign_partnerships(campaign_slug,id)
);
CREATE TRIGGER ff_partnership_authority_lock BEFORE INSERT OR UPDATE OR DELETE ON ff_organizer_dispatch.ff_campaign_partnerships FOR EACH ROW EXECUTE FUNCTION ff_organizer_dispatch.require_campaign_authority_lock();
CREATE TRIGGER ff_partnership_audit_authority_lock BEFORE INSERT ON ff_organizer_dispatch.ff_campaign_partnership_audit FOR EACH ROW EXECUTE FUNCTION ff_organizer_dispatch.require_campaign_authority_lock();
REVOKE ALL ON ff_organizer_dispatch.ff_campaign_partnerships,ff_organizer_dispatch.ff_campaign_partnership_audit FROM PUBLIC,ff_org_auth_runtime,ff_org_dispatch_runtime;
GRANT SELECT,INSERT ON ff_organizer_dispatch.ff_campaign_partnerships TO ff_org_dispatch_runtime;
GRANT UPDATE(status,revision) ON ff_organizer_dispatch.ff_campaign_partnerships TO ff_org_dispatch_runtime;
GRANT INSERT ON ff_organizer_dispatch.ff_campaign_partnership_audit TO ff_org_dispatch_runtime;

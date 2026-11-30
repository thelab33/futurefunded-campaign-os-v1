-- Additive local-only snapshot columns. No existing recognition records replaced.
ALTER TABLE ff_organizer_dispatch.ff_campaign_sponsor_recognition
 ADD COLUMN draft_logo_key uuid,
 ADD COLUMN draft_logo bytea,
 ADD COLUMN approved_logo_key uuid,
 ADD COLUMN approved_logo bytea,
 ADD CONSTRAINT ff_recognition_draft_logo_pair CHECK ((draft_logo_key IS NULL) = (draft_logo IS NULL)),
 ADD CONSTRAINT ff_recognition_approved_logo_pair CHECK ((approved_logo_key IS NULL) = (approved_logo IS NULL)),
 ADD CONSTRAINT ff_recognition_logo_bounds CHECK ((draft_logo IS NULL OR octet_length(draft_logo) BETWEEN 1 AND 1048576) AND (approved_logo IS NULL OR octet_length(approved_logo) BETWEEN 1 AND 1048576)),
 ADD CONSTRAINT ff_recognition_logo_approval CHECK (approved_logo IS NULL OR approved_name IS NOT NULL);
ALTER TABLE ff_organizer_dispatch.ff_campaign_sponsor_recognition_audit
 DROP CONSTRAINT ff_campaign_sponsor_recognition_audit_action_check,
 ADD CONSTRAINT ff_campaign_sponsor_recognition_audit_action_check CHECK(action IN ('save','approve','withdraw','logo_upload','logo_remove'));
GRANT UPDATE(draft_logo_key,draft_logo,approved_logo_key,approved_logo) ON ff_organizer_dispatch.ff_campaign_sponsor_recognition TO ff_org_dispatch_runtime;

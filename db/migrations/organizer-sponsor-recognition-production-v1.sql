-- Additive production approval marker. Existing approvals do not become public automatically.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
ALTER TABLE ff_organizer_dispatch.ff_campaign_sponsor_recognition
 ADD COLUMN approved_for_production boolean NOT NULL DEFAULT false,
 ADD CONSTRAINT ff_recognition_production_approval CHECK (NOT approved_for_production OR approved_name IS NOT NULL);
ALTER TABLE ff_organizer_dispatch.ff_campaign_sponsor_recognition_audit
 DROP CONSTRAINT ff_campaign_sponsor_recognition_audit_action_check,
 ADD CONSTRAINT ff_campaign_sponsor_recognition_audit_action_check CHECK(action IN ('save','approve','withdraw','logo_upload','logo_remove','approve_production','withdraw_production'));
GRANT UPDATE(approved_for_production) ON ff_organizer_dispatch.ff_campaign_sponsor_recognition TO ff_org_dispatch_runtime;
COMMIT;

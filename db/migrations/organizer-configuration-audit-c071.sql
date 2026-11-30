-- C07.1 configuration lifecycle proposal. Not executed by the package installer.
-- Depends on organizer-provisioning-c071.sql and existing authority invariants.
BEGIN;
CREATE TABLE ff_organizer_dispatch.ff_campaign_configuration_audit (
  audit_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  campaign_slug text NOT NULL REFERENCES ff_organizer_dispatch.ff_campaign_configuration(campaign_slug),
  actor_subject text NOT NULL CHECK (actor_subject ~ '^emailsha256:[0-9a-f]{64}$'),
  action text NOT NULL CHECK (action IN ('create','save','publish','withdraw')),
  revision integer NOT NULL CHECK (revision > 0),
  happened_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_slug, revision)
);
REVOKE ALL ON TABLE ff_organizer_dispatch.ff_campaign_configuration_audit FROM PUBLIC;
CREATE TRIGGER ff_configuration_authority_lock BEFORE INSERT OR UPDATE OR DELETE
  ON ff_organizer_dispatch.ff_campaign_configuration FOR EACH ROW
  EXECUTE FUNCTION ff_organizer_dispatch.require_campaign_authority_lock();
CREATE TRIGGER ff_configuration_audit_authority_lock BEFORE INSERT OR UPDATE OR DELETE
  ON ff_organizer_dispatch.ff_campaign_configuration_audit FOR EACH ROW
  EXECUTE FUNCTION ff_organizer_dispatch.require_campaign_authority_lock();
-- Runtime privilege changes require separate review. No registry writes are granted here.
COMMIT;

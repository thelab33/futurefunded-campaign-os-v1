-- C07.1 proposal. Apply only to the isolated organizer database after ACL review.
-- This file is intentionally not executed by the installer.
BEGIN;

CREATE TABLE ff_organizer_dispatch.ff_campaign_configuration (
  campaign_slug text PRIMARY KEY REFERENCES ff_organizer_dispatch.ff_organization_campaigns(campaign_slug) ON DELETE RESTRICT,
  organization_id text NOT NULL,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 160),
  headline text NOT NULL CHECK (char_length(headline) BETWEEN 2 AND 180),
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 2 AND 600),
  goal_cents bigint NOT NULL CHECK (goal_cents BETWEEN 100 AND 100000000000),
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','published')),
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ff_config_tenant_fk FOREIGN KEY (campaign_slug, organization_id)
    REFERENCES ff_organizer_dispatch.ff_organization_campaigns(campaign_slug, organization_id)
    ON DELETE RESTRICT
);

CREATE FUNCTION ff_organizer_dispatch.protect_campaign_configuration()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp AS $body$
BEGIN
  IF TG_OP = 'DELETE' OR NEW.campaign_slug IS DISTINCT FROM OLD.campaign_slug
    OR NEW.organization_id IS DISTINCT FROM OLD.organization_id THEN
    RAISE EXCEPTION 'Campaign configuration tenant is immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$body$;
CREATE TRIGGER ff_campaign_configuration_tenant BEFORE UPDATE OR DELETE
  ON ff_organizer_dispatch.ff_campaign_configuration FOR EACH ROW
  EXECUTE FUNCTION ff_organizer_dispatch.protect_campaign_configuration();
REVOKE ALL ON TABLE ff_organizer_dispatch.ff_campaign_configuration FROM PUBLIC;
REVOKE ALL ON FUNCTION ff_organizer_dispatch.protect_campaign_configuration() FROM PUBLIC;
COMMIT;

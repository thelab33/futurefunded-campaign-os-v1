-- Apply after C07.1 and the copy, brand and media draft migrations.
BEGIN;
ALTER TABLE ff_organizer_dispatch.ff_campaign_configuration_audit ADD COLUMN reviewed_revisions jsonb;
ALTER TABLE ff_organizer_dispatch.ff_campaign_configuration ADD COLUMN approved_copy jsonb;
ALTER TABLE ff_organizer_dispatch.ff_campaign_configuration ADD COLUMN approved_brand jsonb;
ALTER TABLE ff_organizer_dispatch.ff_campaign_configuration ADD COLUMN approved_media jsonb;
ALTER TABLE ff_organizer_dispatch.ff_campaign_configuration ADD COLUMN approved_logo bytea CHECK (octet_length(approved_logo) BETWEEN 1 AND 5242880);
ALTER TABLE ff_organizer_dispatch.ff_campaign_configuration ADD COLUMN approved_hero bytea CHECK (octet_length(approved_hero) BETWEEN 1 AND 5242880);
GRANT UPDATE (approved_copy, approved_brand, approved_media, approved_logo, approved_hero)
  ON ff_organizer_dispatch.ff_campaign_configuration TO ff_org_dispatch_runtime;
CREATE ROLE ff_campaign_public_reader NOLOGIN NOINHERIT;
CREATE ROLE ff_campaign_provisioner NOLOGIN NOINHERIT;

CREATE VIEW ff_organizer_dispatch.ff_public_campaign_resolution AS
SELECT c.campaign_slug, CASE WHEN v.visibility IS NOT NULL THEN o.display_name END AS organization_name,
       c.status='active' AND o.status='active' AS active,
       EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_configuration cfg
               WHERE cfg.campaign_slug=c.campaign_slug) AS configured,
       v.display_name, v.headline, v.summary, v.goal_cents::text, v.visibility, v.approved_copy, v.approved_brand, v.approved_media, v.revision
FROM ff_organizer_dispatch.ff_organization_campaigns c
JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id
LEFT JOIN ff_organizer_dispatch.ff_campaign_configuration v
  ON v.campaign_slug=c.campaign_slug AND v.organization_id=c.organization_id AND v.visibility='published'
  AND c.status='active' AND o.status='active';

CREATE VIEW ff_organizer_dispatch.ff_public_campaign_media AS
SELECT r.campaign_slug, r.revision, v.approved_logo, v.approved_hero
FROM ff_organizer_dispatch.ff_public_campaign_resolution r
JOIN ff_organizer_dispatch.ff_campaign_configuration v USING (campaign_slug)
WHERE r.visibility='published';

REVOKE ALL ON ff_organizer_dispatch.ff_public_campaign_resolution, ff_organizer_dispatch.ff_public_campaign_media FROM PUBLIC;
GRANT USAGE ON SCHEMA ff_organizer_dispatch TO ff_campaign_public_reader, ff_campaign_provisioner;
GRANT SELECT ON ff_organizer_dispatch.ff_public_campaign_resolution, ff_organizer_dispatch.ff_public_campaign_media TO ff_campaign_public_reader, ff_org_dispatch_runtime;
GRANT USAGE ON SCHEMA ff_organizer_auth TO ff_campaign_provisioner;
GRANT SELECT (email, "emailVerified") ON ff_organizer_auth."user" TO ff_campaign_provisioner;
GRANT SELECT, INSERT ON ff_organizer_dispatch.ff_organizations, ff_organizer_dispatch.ff_organization_campaigns,
  ff_organizer_dispatch.ff_campaign_configuration, ff_organizer_dispatch.ff_campaign_organizer_members TO ff_campaign_provisioner;
GRANT INSERT ON ff_organizer_dispatch.ff_campaign_membership_audit,
  ff_organizer_dispatch.ff_campaign_configuration_audit TO ff_campaign_provisioner;
GRANT SELECT ON ff_organizer_dispatch.ff_campaign_configuration TO ff_org_dispatch_runtime;
GRANT UPDATE (display_name, headline, summary, goal_cents, visibility, revision, updated_at)
  ON ff_organizer_dispatch.ff_campaign_configuration TO ff_org_dispatch_runtime;
GRANT INSERT ON ff_organizer_dispatch.ff_campaign_configuration_audit TO ff_org_dispatch_runtime;
GRANT SELECT (campaign_slug) ON ff_organizer_dispatch.ff_campaign_dispatch_updates,
  ff_organizer_dispatch.ff_campaign_dispatch_audit, ff_organizer_dispatch.ff_campaign_membership_audit TO ff_campaign_provisioner;
GRANT EXECUTE ON FUNCTION ff_organizer_dispatch.lock_campaign_authority_for_operation(text),
  ff_organizer_dispatch.lock_active_campaign_authority(text) TO ff_campaign_provisioner;
COMMIT;

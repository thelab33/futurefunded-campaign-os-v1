-- Prerequisites: production organizer, publication, trust, live ledger and live-connected-ownership-v1.sql.
-- Apply only after disposable database rehearsal. No grants to payment runtime are made implicitly.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
-- Connected account ownership cannot be deleted or reassigned after it is recorded.
CREATE FUNCTION ff_donations_live.protect_connected_ownership_identity() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp AS $body$
BEGIN
  IF TG_OP='DELETE' THEN
    RAISE EXCEPTION 'Live connected ownership cannot be deleted' USING ERRCODE='23514';
  END IF;
  IF NEW.tenant_id IS DISTINCT FROM OLD.tenant_id OR
    NEW.connected_account IS DISTINCT FROM OLD.connected_account OR NEW.platform_account IS DISTINCT FROM OLD.platform_account OR
    NEW.reservation_id IS DISTINCT FROM OLD.reservation_id THEN
    RAISE EXCEPTION 'Live connected ownership is immutable' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$body$;
CREATE TRIGGER ff_live_connected_identity_guard BEFORE UPDATE OR DELETE ON ff_donations_live.connected_ownership
FOR EACH ROW EXECUTE FUNCTION ff_donations_live.protect_connected_ownership_identity();
REVOKE ALL ON FUNCTION ff_donations_live.protect_connected_ownership_identity() FROM PUBLIC;
CREATE VIEW ff_donations_live.connected_history_scope WITH (security_barrier=true) AS
SELECT c.tenant_id,c.campaign_slug,c.stripe_account,x.platform_account,x.reservation_id::text
FROM ff_donations_live.campaigns c JOIN ff_donations_live.connected_ownership x
  ON x.tenant_id=c.tenant_id AND x.connected_account=c.stripe_account
WHERE c.campaign_slug<>'connect-atx-elite';
CREATE VIEW ff_donations_live.connected_checkout_scope WITH (security_barrier=true) AS
SELECT h.*,c.launch_approved,c.recipient_label,o.id AS organization_id,t.approved_email AS support_email
FROM ff_donations_live.connected_history_scope h
JOIN ff_donations_live.campaigns c USING (tenant_id,campaign_slug,stripe_account)
JOIN ff_organizer_dispatch.ff_organization_campaigns oc ON oc.campaign_slug=h.campaign_slug AND oc.organization_id=h.tenant_id AND oc.status='active'
JOIN ff_organizer_dispatch.ff_organizations o ON o.id=oc.organization_id AND o.status='active'
JOIN ff_organizer_dispatch.ff_campaign_configuration cfg ON cfg.campaign_slug=oc.campaign_slug AND cfg.organization_id=o.id AND cfg.visibility='published'
JOIN ff_organizer_dispatch.ff_campaign_trust_settings t ON t.campaign_slug=oc.campaign_slug AND t.approved AND t.approved_email IS NOT NULL
WHERE c.launch_approved AND length(c.recipient_label)>=2;
REVOKE ALL ON ff_donations_live.connected_history_scope,ff_donations_live.connected_checkout_scope FROM PUBLIC;
GRANT SELECT ON ff_donations_live.connected_history_scope TO ff_live_financial_reader;
-- After verifying the existing live payment runtime's identity and privileges, grant SELECT on ONLY these two views to that role.
-- The runtime must never receive INSERT/UPDATE/DELETE on connected_ownership or write access to these views.
COMMIT;

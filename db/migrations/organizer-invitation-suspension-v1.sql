-- Apply after the invitation, outbox, and lifecycle audit tables exist.
-- Quiesce invitation writers, delivery workers, and registry updates during cutover.
-- Use a trusted non-runtime owner with registry TRIGGER and the DML below.
BEGIN;

CREATE FUNCTION ff_organizer_dispatch.invalidate_pending_invitations(
    p_organization_id text, p_campaign_slug text
)
RETURNS void
LANGUAGE sql
SET search_path = pg_catalog, pg_temp
AS $function$
    WITH revoked AS (
        UPDATE ff_organizer_dispatch.ff_organizer_invitations
           SET status = 'revoked'
         WHERE status = 'pending'
           AND (p_organization_id IS NULL OR organization_id = p_organization_id)
           AND (p_campaign_slug IS NULL OR campaign_slug = p_campaign_slug)
        RETURNING id
    ), cancelled AS (
        UPDATE ff_organizer_dispatch.ff_invitation_delivery_outbox AS delivery
           SET status = 'cancelled',
               token_ciphertext = NULL,
               token_nonce = NULL,
               token_tag = NULL,
               next_attempt_at = NULL,
               leased_until = NULL,
               updated_at = now()
          FROM revoked
         WHERE delivery.invitation_id = revoked.id
           AND delivery.status IN ('queued', 'retryable', 'sending')
    )
    INSERT INTO ff_organizer_dispatch.ff_invitation_lifecycle_audit
        (id, invitation_id, event_type, actor_subject)
    SELECT gen_random_uuid(), id, 'revoked', NULL FROM revoked;
$function$;

CREATE FUNCTION ff_organizer_dispatch.invalidate_invitations_on_suspension()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $function$
BEGIN
    IF TG_TABLE_NAME = 'ff_organizations' THEN
        PERFORM ff_organizer_dispatch.invalidate_pending_invitations(NEW.id, NULL);
    ELSE
        PERFORM ff_organizer_dispatch.invalidate_pending_invitations(NEW.organization_id, NEW.campaign_slug);
    END IF;
    RETURN NULL;
END;
$function$;

REVOKE ALL ON FUNCTION ff_organizer_dispatch.invalidate_pending_invitations(text, text),
    ff_organizer_dispatch.invalidate_invitations_on_suspension() FROM PUBLIC;

CREATE TRIGGER ff_organization_suspension_revokes_invitations
AFTER UPDATE OF status ON ff_organizer_dispatch.ff_organizations
FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'suspended')
EXECUTE FUNCTION ff_organizer_dispatch.invalidate_invitations_on_suspension();

CREATE TRIGGER ff_campaign_suspension_revokes_invitations
AFTER UPDATE OF status ON ff_organizer_dispatch.ff_organization_campaigns
FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'suspended')
EXECUTE FUNCTION ff_organizer_dispatch.invalidate_invitations_on_suspension();

-- Prior suspension history is unavailable. Require reissuance for all legacy pending links.
SELECT ff_organizer_dispatch.invalidate_pending_invitations(NULL, NULL);

COMMIT;

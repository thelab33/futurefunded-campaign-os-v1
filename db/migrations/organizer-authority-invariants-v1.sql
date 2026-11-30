-- Apply as the trusted registry/function owner with TRIGGER privilege on protected tables.
-- Drain legacy application instances before enabling these triggers.
BEGIN;

CREATE FUNCTION ff_organizer_dispatch.lock_campaign_authority_for_operation(p_campaign_slug text)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
SET search_path = pg_catalog, pg_temp
AS $function$
BEGIN
    IF NOT ff_organizer_dispatch.lock_active_campaign_authority(p_campaign_slug) THEN
        RETURN false;
    END IF;
    -- Distinguish the status-aware protocol from legacy callers of the original lock.
    PERFORM pg_catalog.pg_advisory_xact_lock(72402, pg_catalog.hashtext(p_campaign_slug));
    RETURN true;
END;
$function$;

CREATE FUNCTION ff_organizer_dispatch.require_campaign_authority_lock()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, pg_temp
AS $function$
DECLARE
    slug text;
    lock_key bigint;
BEGIN
    IF TG_OP = 'UPDATE' AND NEW.campaign_slug IS DISTINCT FROM OLD.campaign_slug THEN
        RAISE EXCEPTION 'Campaign-scoped records cannot change campaign' USING ERRCODE = '23514';
    END IF;
    slug := CASE WHEN TG_OP = 'DELETE' THEN OLD.campaign_slug ELSE NEW.campaign_slug END;
    lock_key := pg_catalog.hashtext(slug)::bigint & 4294967295::bigint;
    IF NOT EXISTS (
        SELECT 1 FROM pg_catalog.pg_locks
         WHERE locktype = 'advisory'
           AND database = (SELECT oid FROM pg_catalog.pg_database WHERE datname = current_database())
           AND pid = pg_catalog.pg_backend_pid()
           AND classid = 72402 AND objid = lock_key::oid AND objsubid = 2
           AND mode = 'ExclusiveLock' AND granted
    ) THEN
        RAISE EXCEPTION 'Campaign authority lock is required' USING ERRCODE = '42501';
    END IF;
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END;
$function$;

CREATE TRIGGER ff_membership_authority_lock
BEFORE INSERT OR UPDATE OR DELETE ON ff_organizer_dispatch.ff_campaign_organizer_members
FOR EACH ROW EXECUTE FUNCTION ff_organizer_dispatch.require_campaign_authority_lock();

CREATE TRIGGER ff_dispatch_authority_lock
BEFORE INSERT OR UPDATE OR DELETE ON ff_organizer_dispatch.ff_campaign_dispatch_updates
FOR EACH ROW EXECUTE FUNCTION ff_organizer_dispatch.require_campaign_authority_lock();

CREATE FUNCTION ff_organizer_dispatch.protect_campaign_mapping()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, pg_temp
AS $function$
BEGIN
    IF TG_OP IN ('DELETE', 'TRUNCATE') THEN
        RAISE EXCEPTION 'Campaign mappings are permanent. Suspend the campaign instead.' USING ERRCODE = '23514';
    END IF;
    IF TG_OP = 'UPDATE' THEN
        IF NEW.campaign_slug IS DISTINCT FROM OLD.campaign_slug
            OR NEW.organization_id IS DISTINCT FROM OLD.organization_id THEN
            RAISE EXCEPTION 'Campaign tenant ownership is immutable' USING ERRCODE = '23514';
        END IF;
    ELSIF NOT EXISTS (
        SELECT 1 FROM ff_organizer_dispatch.ff_organization_campaigns WHERE campaign_slug = NEW.campaign_slug
    ) AND (
        EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_organizer_members WHERE campaign_slug = NEW.campaign_slug)
        OR EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_dispatch_updates WHERE campaign_slug = NEW.campaign_slug)
        OR EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_dispatch_audit WHERE campaign_slug = NEW.campaign_slug)
        OR EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_membership_audit WHERE campaign_slug = NEW.campaign_slug)
    ) THEN
        RAISE EXCEPTION 'Campaign has unmapped historical records' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END;
$function$;

CREATE TRIGGER ff_campaign_mapping_immutable
BEFORE INSERT OR UPDATE OF campaign_slug, organization_id OR DELETE
ON ff_organizer_dispatch.ff_organization_campaigns
FOR EACH ROW EXECUTE FUNCTION ff_organizer_dispatch.protect_campaign_mapping();

CREATE TRIGGER ff_campaign_mapping_no_truncate
BEFORE TRUNCATE ON ff_organizer_dispatch.ff_organization_campaigns
FOR EACH STATEMENT EXECUTE FUNCTION ff_organizer_dispatch.protect_campaign_mapping();

REVOKE ALL ON FUNCTION ff_organizer_dispatch.lock_campaign_authority_for_operation(text),
    ff_organizer_dispatch.require_campaign_authority_lock(),
    ff_organizer_dispatch.protect_campaign_mapping() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ff_organizer_dispatch.lock_campaign_authority_for_operation(text)
    TO ff_org_dispatch_runtime;

COMMIT;

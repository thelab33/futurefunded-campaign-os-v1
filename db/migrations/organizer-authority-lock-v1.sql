-- Additive. Requires organizer-authority-v1.sql and the provisioned dispatch runtime role.
-- Execute as the trusted owner of the authority registry tables.
BEGIN;

CREATE FUNCTION ff_organizer_dispatch.lock_active_campaign_authority(p_campaign_slug text)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $function$
BEGIN
    IF p_campaign_slug IS NULL OR p_campaign_slug !~ '^[a-z0-9][a-z0-9-]{1,79}$' THEN
        RETURN false;
    END IF;

    -- Keep the existing key so invitation and membership transactions interoperate.
    PERFORM pg_catalog.pg_advisory_xact_lock(72401, pg_catalog.hashtext(p_campaign_slug));

    -- SHARE conflicts with status updates, remapping, and deletion. The function
    -- owner supplies the row-lock privilege while runtime keeps read-only access.
    PERFORM 1
      FROM ff_organizer_dispatch.ff_organization_campaigns AS c
      JOIN ff_organizer_dispatch.ff_organizations AS o ON o.id = c.organization_id
     WHERE c.campaign_slug = p_campaign_slug
       AND c.status = 'active'
       AND o.status = 'active'
     FOR SHARE OF c, o;

    RETURN FOUND;
END;
$function$;

REVOKE ALL ON FUNCTION ff_organizer_dispatch.lock_active_campaign_authority(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ff_organizer_dispatch.lock_active_campaign_authority(text)
    TO ff_org_dispatch_runtime;

COMMIT;

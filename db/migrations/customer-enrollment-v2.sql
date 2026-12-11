BEGIN;
CREATE TABLE IF NOT EXISTS ff_organizer_dispatch.ff_customer_enrollment (
 id uuid PRIMARY KEY, owner_email text NOT NULL, campaign_slug text NOT NULL UNIQUE,
 organization_slug text NOT NULL UNIQUE, payload jsonb NOT NULL, operator_subject text NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','invited','active','revoked')),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours', provider_id text, accepted_at timestamptz
);
REVOKE ALL ON ff_organizer_dispatch.ff_customer_enrollment FROM PUBLIC;
GRANT SELECT, INSERT ON ff_organizer_dispatch.ff_customer_enrollment TO ff_campaign_provisioner;
GRANT UPDATE(status,provider_id,accepted_at) ON ff_organizer_dispatch.ff_customer_enrollment TO ff_campaign_provisioner;
COMMIT;

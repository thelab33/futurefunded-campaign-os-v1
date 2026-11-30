-- FutureFunded Organizer Invitations V1
-- REVIEW ONLY. DO NOT EXECUTE.
--
-- Requires organization registry and campaign mapping.
-- No account creation, email sending, or role assignment.
-- Better Auth schema is managed separately.

BEGIN;

CREATE TABLE ff_organizer_dispatch.ff_organizer_invitations (
    id uuid PRIMARY KEY,

    organization_id text NOT NULL
        REFERENCES ff_organizer_dispatch.ff_organizations(id)
        ON DELETE RESTRICT,

    campaign_slug text NOT NULL
        REFERENCES ff_organizer_dispatch.ff_organization_campaigns(
            campaign_slug
        )
        ON DELETE RESTRICT,

    recipient_email text NOT NULL
        CHECK (
            char_length(recipient_email) BETWEEN 3 AND 254
        ),

    role text NOT NULL
        CHECK (role IN ('owner', 'publisher', 'editor')),

    -- Store only a SHA-256 digest, never the raw token.
    token_hash bytea NOT NULL UNIQUE
        CHECK (octet_length(token_hash) = 32),

    status text NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending', 'accepted', 'revoked', 'expired'
            )
        ),

    invited_by text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,

    accepted_at timestamptz,
    accepted_by text,

    CONSTRAINT ff_invitation_expiry CHECK (
        expires_at > created_at
    ),

    CONSTRAINT ff_invitation_acceptance CHECK (
        (
            status = 'accepted'
            AND accepted_at IS NOT NULL
            AND accepted_by IS NOT NULL
        )
        OR
        (
            status <> 'accepted'
            AND accepted_at IS NULL
            AND accepted_by IS NULL
        )
    ),

    -- Verify mapping exists for this organization.
    CONSTRAINT ff_invitation_campaign_owner
        FOREIGN KEY (campaign_slug, organization_id)
        REFERENCES
        ff_organizer_dispatch.ff_organization_campaigns
        (campaign_slug, organization_id)
);

CREATE INDEX ff_invitation_pending_lookup
    ON ff_organizer_dispatch.ff_organizer_invitations
    (campaign_slug, recipient_email, expires_at)
    WHERE status = 'pending';

CREATE INDEX ff_invitation_by_organization
    ON ff_organizer_dispatch.ff_organizer_invitations
    (organization_id, created_at DESC);

COMMIT;

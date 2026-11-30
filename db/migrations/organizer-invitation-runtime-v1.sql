-- Requires organizer-invitations-v1 and the invitation outbox/lifecycle tables.
-- Apply as their trusted owner after reviewing existing and inherited grants.
BEGIN;

GRANT SELECT (id, organization_id, campaign_slug, recipient_email, role, token_hash,
              invited_by, status, created_at, expires_at),
      INSERT (id, organization_id, campaign_slug, recipient_email, role, token_hash,
              invited_by, expires_at),
      UPDATE (status, accepted_at, accepted_by)
ON ff_organizer_dispatch.ff_organizer_invitations TO ff_org_dispatch_runtime;

GRANT SELECT (invitation_id, status),
      INSERT (invitation_id, token_ciphertext, token_nonce, token_tag),
      UPDATE (status, token_ciphertext, token_nonce, token_tag, next_attempt_at, leased_until, updated_at)
ON ff_organizer_dispatch.ff_invitation_delivery_outbox TO ff_org_dispatch_runtime;

GRANT INSERT (id, invitation_id, event_type, actor_subject)
ON ff_organizer_dispatch.ff_invitation_lifecycle_audit TO ff_org_dispatch_runtime;

COMMIT;

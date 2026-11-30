-- Apply only to the verified isolated development database, inside a transaction.
ALTER TABLE ff_organizer_dispatch.ff_campaign_dispatch_updates
  ADD COLUMN local_public_approved boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT ff_dispatch_local_approval CHECK (NOT local_public_approved OR status = 'published');
GRANT UPDATE (local_public_approved) ON ff_organizer_dispatch.ff_campaign_dispatch_updates TO ff_org_dispatch_runtime;

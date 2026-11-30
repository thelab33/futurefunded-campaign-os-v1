-- Local pilot only: no historical provider topic binding may be guessed.
LOCK TABLE ff_newsletter.subscriptions IN ACCESS EXCLUSIVE MODE;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM ff_newsletter.subscriptions) THEN
    RAISE EXCEPTION 'Existing subscriptions require explicit topic reconciliation';
  END IF;
END $$;
ALTER TABLE ff_newsletter.subscriptions
  ADD COLUMN provider_topic uuid NOT NULL,
  ADD COLUMN provider_optout_pending boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT ff_newsletter_optout_state CHECK (NOT provider_optout_pending OR state='unsubscribed');

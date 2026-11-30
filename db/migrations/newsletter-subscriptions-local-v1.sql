-- Additive local subscription state. Apply after newsletter.sql, with service disabled.
-- No implicit migration of historical confirmations: fresh explicit confirmation is required.
CREATE TABLE ff_newsletter.subscriptions (
  campaign_slug text NOT NULL,
  email text NOT NULL,
  state text NOT NULL CHECK (state IN ('active','suppressed','unsubscribed')),
  anchor_request uuid NOT NULL REFERENCES ff_newsletter.requests(id),
  last_request uuid NOT NULL REFERENCES ff_newsletter.requests(id),
  unsubscribe_hash char(64) NOT NULL UNIQUE CHECK (unsubscribe_hash ~ '^[a-f0-9]{64}$'),
  changed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (campaign_slug,email)
);
CREATE TABLE ff_newsletter.subscription_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  campaign_slug text NOT NULL,
  email text NOT NULL,
  state text NOT NULL CHECK (state IN ('active','suppressed','unsubscribed')),
  request_id uuid NOT NULL REFERENCES ff_newsletter.requests(id),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (campaign_slug,email) REFERENCES ff_newsletter.subscriptions(campaign_slug,email)
);
REVOKE ALL ON ALL TABLES IN SCHEMA ff_newsletter FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA ff_newsletter FROM PUBLIC;

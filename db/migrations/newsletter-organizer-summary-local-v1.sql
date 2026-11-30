-- Local single-campaign projection. No access to raw newsletter rows or tokens.
CREATE VIEW ff_organizer_dispatch.ff_local_subscriber_summary
WITH (security_barrier = true) AS
SELECT 'connect-atx-elite'::text AS campaign_slug,
       s.active, s.suppressed, s.unsubscribed, r.pending_links
FROM (
  SELECT count(*) FILTER (WHERE state = 'active')::text AS active,
         count(*) FILTER (WHERE state = 'suppressed')::text AS suppressed,
         count(*) FILTER (WHERE state = 'unsubscribed')::text AS unsubscribed
  FROM ff_newsletter.subscriptions WHERE campaign_slug = 'connect-atx-elite'
) s CROSS JOIN (
  SELECT count(*)::text AS pending_links FROM ff_newsletter.requests
  WHERE campaign_slug = 'connect-atx-elite' AND mail_accepted
    AND confirmed_at IS NULL AND expires_at > now()
) r;
REVOKE ALL ON ff_organizer_dispatch.ff_local_subscriber_summary FROM PUBLIC;
GRANT SELECT ON ff_organizer_dispatch.ff_local_subscriber_summary TO ff_org_dispatch_runtime;

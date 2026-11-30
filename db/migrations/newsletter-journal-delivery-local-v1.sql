-- Local pilot only. Private planning ledger; NOT a sender or runtime grant.
CREATE TABLE ff_newsletter.journal_delivery_intents (
  campaign_slug text NOT NULL CHECK (campaign_slug='connect-atx-elite'),
  update_id text NOT NULL,
  update_version bigint NOT NULL CHECK (update_version > 0),
  email text NOT NULL,
  anchor_request uuid NOT NULL,
  provider_topic uuid NOT NULL,
  authorized_by text NOT NULL,
  authorized_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (campaign_slug,update_id,update_version,email)
);
REVOKE ALL ON ff_newsletter.journal_delivery_intents FROM PUBLIC;
-- Invoke only from trusted local maintenance; actor is not an authentication token.
CREATE FUNCTION ff_newsletter.plan_local_journal_delivery(p_slug text,p_id text,p_version bigint,p_actor text,p_topic uuid,p_permission boolean)
RETURNS bigint LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $$
DECLARE inserted bigint;
BEGIN
  IF p_slug IS DISTINCT FROM 'connect-atx-elite' OR p_permission IS DISTINCT FROM true OR p_topic IS NULL OR p_version IS NULL OR p_version < 1 THEN
    RAISE EXCEPTION 'Delivery planning denied' USING ERRCODE='42501';
  END IF;
  IF NOT ff_organizer_dispatch.lock_campaign_authority_for_operation(p_slug) THEN
    RAISE EXCEPTION 'Campaign unavailable' USING ERRCODE='42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_organizer_members m WHERE m.campaign_slug=p_slug AND m.actor_subject=p_actor AND m.role IN ('owner','publisher')) THEN
    RAISE EXCEPTION 'Delivery planning denied' USING ERRCODE='42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_dispatch_updates u WHERE u.campaign_slug=p_slug AND u.id=p_id AND u.version=p_version AND u.status='published' AND u.local_public_approved AND u.published_at<=now()) THEN
    RAISE EXCEPTION 'Approved revision unavailable' USING ERRCODE='22023';
  END IF;
  INSERT INTO ff_newsletter.journal_delivery_intents(campaign_slug,update_id,update_version,email,anchor_request,provider_topic,authorized_by)
    SELECT p_slug,p_id,p_version,s.email,s.anchor_request,s.provider_topic,p_actor
    FROM ff_newsletter.subscriptions s
    JOIN ff_newsletter.requests r ON r.id=s.anchor_request AND r.campaign_slug=s.campaign_slug AND r.email=s.email
    WHERE s.campaign_slug=p_slug AND s.state='active' AND NOT s.provider_optout_pending AND s.provider_topic=p_topic
      AND r.confirmed_at IS NOT NULL AND r.outcome='subscribed'
    ON CONFLICT (campaign_slug,update_id,update_version,email) DO NOTHING;
  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted;
END; $$;
REVOKE ALL ON FUNCTION ff_newsletter.plan_local_journal_delivery(text,text,bigint,text,uuid,boolean) FROM PUBLIC;
-- Read-only eligibility projection; not proof of current provider eligibility.
CREATE VIEW ff_newsletter.local_journal_delivery_eligible WITH (security_barrier=true) AS
 SELECT d.campaign_slug,d.update_id,d.update_version,d.email,d.anchor_request,d.provider_topic
 FROM ff_newsletter.journal_delivery_intents d
 JOIN ff_organizer_dispatch.ff_campaign_dispatch_updates u ON u.campaign_slug=d.campaign_slug AND u.id=d.update_id AND u.version=d.update_version
 JOIN ff_organizer_dispatch.ff_organization_campaigns c ON c.campaign_slug=d.campaign_slug
 JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id
 JOIN ff_newsletter.subscriptions s ON s.campaign_slug=d.campaign_slug AND s.email=d.email AND s.anchor_request=d.anchor_request AND s.provider_topic=d.provider_topic
 JOIN ff_newsletter.requests r ON r.id=s.anchor_request AND r.campaign_slug=s.campaign_slug AND r.email=s.email
 WHERE c.status='active' AND o.status='active' AND u.status='published' AND u.local_public_approved AND u.published_at<=now()
 AND s.state='active' AND NOT s.provider_optout_pending AND r.confirmed_at IS NOT NULL AND r.outcome='subscribed'
 AND EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_organizer_members m WHERE m.campaign_slug=d.campaign_slug AND m.actor_subject=d.authorized_by AND m.role IN ('owner','publisher'));
REVOKE ALL ON ff_newsletter.local_journal_delivery_eligible FROM PUBLIC;

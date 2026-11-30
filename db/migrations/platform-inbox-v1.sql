-- Platform operator inbox V1. Separate from campaign organizer access.
-- Auth columns derived from installed Better Auth 1.7.7 getAuthTables.
BEGIN;
SET LOCAL lock_timeout='5s';
CREATE SCHEMA IF NOT EXISTS ff_platform_auth;
REVOKE ALL ON SCHEMA ff_platform_auth FROM PUBLIC;
CREATE TABLE IF NOT EXISTS ff_platform_auth."user" (
  id text PRIMARY KEY,
  "name" text NOT NULL,
  "email" text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL,
  "image" text,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS ff_platform_auth."session" (
  id text PRIMARY KEY,
  "expiresAt" timestamptz NOT NULL,
  "token" text NOT NULL UNIQUE,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL,
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES ff_platform_auth."user"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "operator_session_userId" ON ff_platform_auth."session"("userId");
CREATE TABLE IF NOT EXISTS ff_platform_auth."account" (
  id text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES ff_platform_auth."user"("id") ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  "scope" text,
  "password" text,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS "operator_account_userId" ON ff_platform_auth."account"("userId");
CREATE TABLE IF NOT EXISTS ff_platform_auth."verification" (
  id text PRIMARY KEY,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz NOT NULL,
  "updatedAt" timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS "operator_verification_identifier" ON ff_platform_auth."verification"("identifier");
CREATE TABLE IF NOT EXISTS ff_platform_auth."rateLimit" (
  id text PRIMARY KEY,
  "key" text NOT NULL UNIQUE,
  "count" integer NOT NULL,
  "lastRequest" bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS ff_platform.operator_login_limits(key text PRIMARY KEY,starts_at timestamptz NOT NULL,hits integer NOT NULL);
CREATE TABLE IF NOT EXISTS ff_platform.inquiry_work(
 inquiry_id uuid PRIMARY KEY REFERENCES ff_platform.inquiries(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','in_progress','closed')),
 revision integer NOT NULL DEFAULT 0,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ff_platform.inquiry_audit(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 inquiry_id uuid NOT NULL REFERENCES ff_platform.inquiries(id) ON DELETE CASCADE,
 actor_subject text NOT NULL,
 status text NOT NULL CHECK(status IN ('new','in_progress','closed')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ff_platform.inquiry_notifications(
 inquiry_id uuid PRIMARY KEY REFERENCES ff_platform.inquiries(id) ON DELETE CASCADE,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','processing','accepted','needs_review')),
 attempts integer NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(),
 first_attempt_at timestamptz,
 lease uuid,
 lease_until timestamptz,
 from_email text,
 to_email text,
 origin text,
 provider_id text,
 accepted_at timestamptz
);
CREATE INDEX IF NOT EXISTS inquiry_notifications_due ON ff_platform.inquiry_notifications(state,next_attempt_at);
CREATE OR REPLACE FUNCTION ff_platform.queue_inquiry_notification() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 INSERT INTO ff_platform.inquiry_work(inquiry_id) VALUES(NEW.id) ON CONFLICT DO NOTHING;
 INSERT INTO ff_platform.inquiry_notifications(inquiry_id) VALUES(NEW.id) ON CONFLICT DO NOTHING;
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS ff_platform_inquiry_notification ON ff_platform.inquiries;
CREATE TRIGGER ff_platform_inquiry_notification AFTER INSERT ON ff_platform.inquiries
 FOR EACH ROW EXECUTE FUNCTION ff_platform.queue_inquiry_notification();
INSERT INTO ff_platform.inquiry_work(inquiry_id) SELECT id FROM ff_platform.inquiries ON CONFLICT DO NOTHING;
REVOKE ALL ON ALL TABLES IN SCHEMA ff_platform_auth FROM PUBLIC;
-- No historical alerts: existing inquiries receive work state only.
COMMIT;

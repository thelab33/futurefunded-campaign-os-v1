BEGIN;
CREATE SCHEMA IF NOT EXISTS ff_platform;
CREATE TABLE IF NOT EXISTS ff_platform.schema_version(version integer PRIMARY KEY CHECK(version=1));
CREATE TABLE IF NOT EXISTS ff_platform.inquiries(
 id uuid PRIMARY KEY,name text NOT NULL,email text NOT NULL,organization text NOT NULL,
 organization_type text NOT NULL,purpose text NOT NULL,message text NOT NULL DEFAULT '',
 fingerprint text NOT NULL,notice_version text NOT NULL,contact_notice text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS platform_inquiries_created ON ff_platform.inquiries(created_at);
CREATE TABLE IF NOT EXISTS ff_platform.rate_limits(key text PRIMARY KEY,starts_at timestamptz NOT NULL,hits integer NOT NULL CHECK(hits>=0));
INSERT INTO ff_platform.schema_version(version) VALUES(1) ON CONFLICT DO NOTHING;
COMMIT;

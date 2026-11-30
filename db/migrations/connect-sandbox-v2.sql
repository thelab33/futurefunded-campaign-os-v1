-- Preserve the existing reservation/owner/account mapping. Track the v2 request window separately.
ALTER TABLE ff_connect_sandbox.connections ADD COLUMN IF NOT EXISTS v2_started_at timestamptz;
CREATE TABLE IF NOT EXISTS ff_connect_sandbox.protocol_versions(version integer PRIMARY KEY CHECK(version=2),migration_sha256 char(64) NOT NULL);
REVOKE ALL ON ff_connect_sandbox.protocol_versions FROM PUBLIC;

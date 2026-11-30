const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

async function withDisposablePostgres(work) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "ff-authority-"));
  const data = path.join(directory, "data");
  const bin = process.env.FF_TEST_PG_BIN;
  const pg = (name, args) => execFileSync(bin ? path.join(bin, name) : name, args, {
    stdio: "pipe", cwd: directory,
    env: { PATH: process.env.PATH, LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH ?? "" },
  });
  let started = false;
  try {
    pg("initdb", ["-D", data, "-U", "fixture_admin", "-A", "trust", "--no-locale", "-E", "UTF8"]);
    pg("pg_ctl", ["-D", data, "-l", path.join(directory, "postgres.log"), "-o",
      `-c listen_addresses='' -c unix_socket_directories="${directory}" -p 55411`, "-w", "start"]);
    started = true;
    return await work({ host: directory, port: 55411, database: "postgres",
      user: "fixture_admin", password: "synthetic-unused", statement_timeout: 10000,
      connectionTimeoutMillis: 5000 });
  } finally {
    if (started) pg("pg_ctl", ["-D", data, "-w", "stop", "-m", "fast"]);
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

async function provisionAuthority(admin) {
  const root = path.resolve(__dirname, "../..");
  await admin.query(`
    CREATE ROLE ff_org_auth_runtime;
    CREATE ROLE ff_org_dispatch_runtime LOGIN;
    CREATE ROLE unrelated;
    CREATE ROLE fixture_registry_owner;
    CREATE ROLE fixture_lifecycle_operator;
    SET search_path TO ff_organizer_dispatch;
    CREATE SCHEMA ff_organizer_auth;
    CREATE TABLE ff_organizer_auth."user" (email text PRIMARY KEY, "emailVerified" boolean, private_field text);
  `);
  const files = [
    "db/migrations/organizer-authority-v1.sql",
    "db/migrations/organizer-dispatch.sql",
    "db/migrations/organizer-permissions.sql",
    "db/migrations/organizer-invitations-v1.sql",
    "docs/organizer/invitation-delivery-outbox-v1.review.sql",
    "db/migrations/organizer-authority-privileges-v1.sql",
    "db/migrations/organizer-invitation-runtime-v1.sql",
    "db/migrations/organizer-authority-lock-v1.sql",
    "db/migrations/organizer-authority-invariants-v1.sql",
  ];
  for (const file of files) {
    if (file.endsWith("authority-lock-v1.sql")) {
      await admin.query(`
        ALTER SCHEMA ff_organizer_dispatch OWNER TO fixture_registry_owner;
        ALTER TABLE ff_organizations OWNER TO fixture_registry_owner;
        ALTER TABLE ff_organization_campaigns OWNER TO fixture_registry_owner;
        GRANT TRIGGER ON ff_campaign_organizer_members, ff_campaign_dispatch_updates TO fixture_registry_owner;
        SET ROLE fixture_registry_owner;
      `);
    }
    await admin.query(fs.readFileSync(path.join(root, file), "utf8"));
  }
  await admin.query(`
    RESET ROLE;
    GRANT SELECT (id), UPDATE (status) ON ff_organizations TO fixture_lifecycle_operator;
    GRANT SELECT (campaign_slug), UPDATE (status) ON ff_organization_campaigns TO fixture_lifecycle_operator;
    GRANT USAGE ON SCHEMA ff_organizer_dispatch TO fixture_lifecycle_operator;
    GRANT SELECT (id, organization_id, campaign_slug, status), UPDATE (status)
      ON ff_organizer_invitations TO fixture_registry_owner;
    GRANT SELECT (invitation_id, status),
      UPDATE (status, token_ciphertext, token_nonce, token_tag, next_attempt_at, leased_until, updated_at)
      ON ff_invitation_delivery_outbox TO fixture_registry_owner;
    GRANT INSERT (id, invitation_id, event_type, actor_subject)
      ON ff_invitation_lifecycle_audit TO fixture_registry_owner;
    SET ROLE fixture_registry_owner;
  `);
  await admin.query(fs.readFileSync(path.join(root, "db/migrations/organizer-invitation-suspension-v1.sql"), "utf8"));
  await admin.query("RESET ROLE");
}

module.exports = { withDisposablePostgres, provisionAuthority };

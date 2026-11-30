const fs = require("node:fs");
const path = require("node:path");
const { Client } = require("pg");
const { loadEnvConfig } = require("@next/env");

loadEnvConfig(process.cwd(), true);

const args = process.argv.slice(2);
const apply = args.length === 1 && args[0] === "--apply";

const DEV_HOST =
  "ep-shy-mode-atp5qqux.c-9.us-east-1.aws.neon.tech";

const MAIN_HOST =
  "ep-misty-salad-atd7ib0w.c-9.us-east-1.aws.neon.tech";

const schema = "ff_organizer_dispatch";

const dependencies = [
  "ff_organizations",
  "ff_organization_campaigns",
  "ff_organizer_invitations",
  "ff_campaign_organizer_members",
];

const newObjects = [
  "ff_invitation_delivery_outbox",
  "ff_invitation_delivery_ready",
  "ff_invitation_lifecycle_audit",
  "ff_invitation_audit_history",
];

function assert(ok, message) {
  if (!ok) throw new Error(message);
}

function directHost(hostname) {
  return hostname.toLowerCase().replace(
    /-pooler(?=\.)/,
    ""
  );
}

async function main() {
  console.log(
    "\nFUTUREFUNDED — OUTBOX BOOTSTRAP V1.5D3\n"
  );

  assert(
    args.length === 0 || apply,
    "Unknown installer argument."
  );

  assert(
    process.env.NODE_ENV !== "production" &&
    process.env.FF_DEVELOPMENT_STUDIO === "1",
    "Development-only safety gate closed."
  );

  const raw = process.env.FF_M3_DISPATCH_DATABASE_URL;
  const authRaw = process.env.FF_M3_AUTH_DATABASE_URL;

  assert(raw && authRaw, "Database configuration missing.");

  const url = new URL(raw);
  const auth = new URL(authRaw);

  assert(
    ["postgres:", "postgresql:"].includes(url.protocol),
    "Invalid database protocol."
  );

  assert(
    directHost(url.hostname) === DEV_HOST &&
    directHost(url.hostname) !== MAIN_HOST,
    "STOP: Database is not verified development."
  );

  assert(
    directHost(auth.hostname) === DEV_HOST &&
    auth.pathname === url.pathname &&
    (auth.port || "5432") === (url.port || "5432"),
    "Auth and dispatch database targets differ."
  );

  url.hostname = directHost(url.hostname);

  const file = path.join(
    process.cwd(),
    "docs/organizer/invitation-delivery-outbox-v1.review.sql"
  );

  const rawSQL = fs.readFileSync(file, "utf8");

  const normalized = rawSQL
    .replace(/^\s*--.*$/gm, "")
    .trim();

  assert(
    /^BEGIN\s*;/i.test(normalized) &&
    /COMMIT\s*;\s*$/i.test(normalized),
    "Unexpected transaction wrapper."
  );

  const ddl = normalized
    .replace(/^BEGIN\s*;\s*/i, "")
    .replace(/\s*COMMIT\s*;\s*$/i, "");

  const statements = ddl.split(";")
    .map(s => s.trim())
    .filter(Boolean);

  const expected = [
    /^CREATE TABLE\s+ff_organizer_dispatch\.ff_invitation_delivery_outbox\s*\(/i,
    /^CREATE INDEX\s+ff_invitation_delivery_ready\s+/i,
    /^CREATE TABLE\s+ff_organizer_dispatch\.ff_invitation_lifecycle_audit\s*\(/i,
    /^CREATE INDEX\s+ff_invitation_audit_history\s+/i,
  ];

  assert(
    statements.length === expected.length &&
    statements.every(
      (statement, index) => expected[index].test(statement)
    ),
    "SQL differs from reviewed outbox structure."
  );

  const db = new Client({
    connectionString: url.toString(),
    connectionTimeoutMillis: 8000,
    statement_timeout: 30000,
  });

  let transaction = false;

  try {
    await db.connect();

    console.log("PASS: Direct development connection.");

    await db.query("BEGIN READ ONLY");
    transaction = true;

    const privileges = await db.query(`
      SELECT
        has_schema_privilege(
          current_user, $1, 'USAGE'
        ) AS can_use,
        has_schema_privilege(
          current_user, $1, 'CREATE'
        ) AS can_create
    `, [schema]);

    assert(
      privileges.rows[0]?.can_use === true &&
      privileges.rows[0]?.can_create === true,
      "Database role lacks migration privileges."
    );

    for (const name of dependencies) {
      const result = await db.query(
        "SELECT to_regclass($1) IS NOT NULL AS present",
        [`${schema}.${name}`]
      );

      assert(
        result.rows[0]?.present === true,
        `Missing prerequisite: ${name}`
      );
    }

    for (const name of newObjects) {
      const result = await db.query(
        "SELECT to_regclass($1) IS NULL AS absent",
        [`${schema}.${name}`]
      );

      assert(
        result.rows[0]?.absent === true,
        `Outbox object already exists: ${name}`
      );
    }

    await db.query("ROLLBACK");
    transaction = false;

    console.log("PASS: Existing dependencies.");
    console.log("PASS: Four new objects absent.");
    console.log("PASS: Reviewed SQL structure.");
    console.log("PASS: Development migration privileges.");

    if (!apply) {
      console.log("\nDRY RUN PASSED.");
      console.log("No database changes performed.");
      return;
    }

    console.log("\n=== APPLY OUTBOX SCHEMA ===");

    await db.query("BEGIN");
    transaction = true;

    await db.query("SET LOCAL lock_timeout = '5s'");
    await db.query("SET LOCAL statement_timeout = '30s'");

    for (const statement of statements) {
      await db.query(statement);
    }

    for (const name of newObjects) {
      const result = await db.query(
        "SELECT to_regclass($1) IS NOT NULL AS present",
        [`${schema}.${name}`]
      );

      assert(
        result.rows[0]?.present === true,
        `Post-install verification failed: ${name}`
      );
    }

    await db.query("COMMIT");
    transaction = false;

    console.log("\nPASS: Two outbox tables created.");
    console.log("PASS: Two indexes verified.");
    console.log("PASS: Transaction committed.");
    console.log("PASS: Neon development outbox installed.");
    console.log("No invitations or emails generated.");
    console.log("No existing memberships changed.");
  } catch (error) {
    if (transaction) {
      await db.query("ROLLBACK").catch(() => {});
    }
    throw error;
  } finally {
    await db.end().catch(() => {});
  }
}

main().catch(error => {
  console.error(
    "\nSTOP:",
    error.code
      ? `PostgreSQL ${error.code}`
      : error.message
  );
  process.exitCode = 1;
});

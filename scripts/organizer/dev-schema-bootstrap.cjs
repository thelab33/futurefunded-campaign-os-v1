const fs = require("node:fs");
const path = require("node:path");
const { Client } = require("pg");
const { loadEnvConfig } = require("@next/env");

loadEnvConfig(process.cwd(), true);

const apply = process.argv.includes("--apply");

const EXPECTED_DEV =
  "ep-shy-mode-atp5qqux.c-9.us-east-1.aws.neon.tech";

const EXPECTED_MAIN =
  "ep-misty-salad-atd7ib0w.c-9.us-east-1.aws.neon.tech";

const schema = "ff_organizer_dispatch";

const tables = [
  "ff_organizations",
  "ff_organization_campaigns",
  "ff_organizer_invitations",
];

const indexes = [
  "ff_org_campaigns_by_organization",
  "ff_invitation_pending_lookup",
  "ff_invitation_by_organization",
];

function directHost(host) {
  return host.toLowerCase().replace(
    /-pooler(?=\.)/,
    ""
  );
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  console.log(
    "\nFUTUREFUNDED — DEVELOPMENT SCHEMA V1.3\n"
  );

  assert(
    process.env.NODE_ENV !== "production" &&
    process.env.FF_DEVELOPMENT_STUDIO === "1",
    "Development Studio safety gate closed."
  );

  const raw = process.env.FF_M3_DISPATCH_DATABASE_URL;
  const authRaw = process.env.FF_M3_AUTH_DATABASE_URL;

  assert(raw && authRaw, "Database URLs missing.");

  const app = new URL(raw);
  const auth = new URL(authRaw);

  assert(
    ["postgres:", "postgresql:"].includes(app.protocol),
    "Invalid PostgreSQL connection URL."
  );

  assert(
    directHost(app.hostname) === EXPECTED_DEV &&
    directHost(app.hostname) !== EXPECTED_MAIN,
    "Database does not match verified development endpoint."
  );

  assert(
    directHost(auth.hostname) === EXPECTED_DEV &&
    auth.pathname === app.pathname &&
    (auth.port || "5432") === (app.port || "5432"),
    "Authentication and dispatch database targets differ."
  );

  // Neon recommends direct connections for migrations.
  const direct = new URL(app.toString());
  direct.hostname = directHost(app.hostname);

  const migrationFile = path.join(
    process.cwd(),
    "docs/organizer/organizer-dev-bootstrap-v1.review.sql"
  );

  const rawSQL = fs.readFileSync(
    migrationFile,
    "utf8"
  );

  // This reviewed file contains only the expected
  // additive schema statements.
  const normalized = rawSQL
    .replace(/^\s*--.*$/gm, "")
    .trim();

  assert(
    /^BEGIN\s*;/i.test(normalized) &&
    /COMMIT\s*;\s*$/i.test(normalized),
    "Unexpected transaction structure."
  );

  const ddl = normalized
    .replace(/^BEGIN\s*;\s*/i, "")
    .replace(/\s*COMMIT\s*;\s*$/i, "");

  const statements = ddl.split(";")
    .map(s => s.trim())
    .filter(Boolean);

  const expected = [
    /^SET LOCAL lock_timeout\s*=\s*'5s'$/i,
    /^SET LOCAL statement_timeout\s*=\s*'30s'$/i,
    /^CREATE TABLE ff_organizer_dispatch\.ff_organizations\s*\(/i,
    /^CREATE TABLE ff_organizer_dispatch\.ff_organization_campaigns\s*\(/i,
    /^CREATE INDEX ff_org_campaigns_by_organization\s+/i,
    /^CREATE TABLE ff_organizer_dispatch\.ff_organizer_invitations\s*\(/i,
    /^CREATE INDEX ff_invitation_pending_lookup\s+/i,
    /^CREATE INDEX ff_invitation_by_organization\s+/i,
  ];

  assert(
    statements.length === expected.length &&
    statements.every((s, i) => expected[i].test(s)),
    "Migration content differs from reviewed structure."
  );

  const db = new Client({
    connectionString: direct.toString(),
    connectionTimeoutMillis: 8000,
    statement_timeout: 30000,
  });

  let transaction = false;

  try {
    await db.connect();

    console.log("PASS: Direct development connection.");

    await db.query("BEGIN READ ONLY");
    transaction = true;

    const access = await db.query(`
      SELECT has_schema_privilege(
        current_user,
        'ff_organizer_dispatch',
        'CREATE'
      ) AS allowed
    `);

    assert(
      access.rows[0]?.allowed === true,
      "Database role lacks schema CREATE privilege."
    );

    // Existing membership infrastructure must survive.
    for (const name of [
      'ff_organizer_auth."user"',
      `${schema}.ff_campaign_organizer_members`,
      `${schema}.ff_campaign_membership_audit`,
    ]) {
      const result = await db.query(
        "SELECT to_regclass($1) IS NOT NULL AS present",
        [name]
      );

      assert(
        result.rows[0]?.present === true,
        `Existing dependency unavailable: ${name}`
      );
    }

    // Never overwrite or partially merge existing tables.
    for (const name of tables) {
      const result = await db.query(
        "SELECT to_regclass($1) IS NULL AS absent",
        [`${schema}.${name}`]
      );

      assert(
        result.rows[0]?.absent === true,
        `STOP: Table already exists: ${name}`
      );
    }

    await db.query("ROLLBACK");
    transaction = false;

    console.log("PASS: Existing dependencies present.");
    console.log("PASS: Three target tables absent.");
    console.log("PASS: Reviewed SQL structure.");

    if (!apply) {
      console.log("\nDRY RUN PASSED.");
      console.log("No schema changes performed.");
      console.log(
        "Run with --apply for explicit installation."
      );
      return;
    }

    console.log("\n=== APPLYING DEVELOPMENT SCHEMA ===");

    await db.query("BEGIN");
    transaction = true;

    await db.query("SET LOCAL lock_timeout = '5s'");
    await db.query("SET LOCAL statement_timeout = '30s'");

    for (const statement of statements) {
      await db.query(statement);
    }

    for (const name of [...tables, ...indexes]) {
      const result = await db.query(
        "SELECT to_regclass($1) IS NOT NULL AS present",
        [`${schema}.${name}`]
      );

      assert(
        result.rows[0]?.present === true,
        `Verification failed: ${name}`
      );
    }

    await db.query("COMMIT");
    transaction = false;

    console.log("\nPASS: Three tables created.");
    console.log("PASS: Three indexes verified.");
    console.log("PASS: Transaction committed.");
    console.log("PASS: Development schema installed.");
    console.log("No organizer memberships changed.");
    console.log("No invitation records created.");
    console.log("No publication settings changed.");
  } catch (error) {
    if (transaction) {
      try {
        await db.query("ROLLBACK");
      } catch {}
    }

    throw error;
  } finally {
    await db.end().catch(() => {});
  }
}

main().catch(error => {
  console.error(
    "\nSTOP:",
    error.message.replace(
      /postgres(?:ql)?:\/\/\S+/gi,
      "[database URL redacted]"
    )
  );
  process.exitCode = 1;
});

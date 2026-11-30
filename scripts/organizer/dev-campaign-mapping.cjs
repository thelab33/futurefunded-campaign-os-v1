const { loadEnvConfig } = require("@next/env");
const { Client } = require("pg");

loadEnvConfig(process.cwd(), true);

const apply = process.argv.includes("--apply");
const slug = "connect-atx-elite";
const organizationId = "connect-atx-elite";
const displayName = "Connect ATX Elite";

const expectedDev =
  "ep-shy-mode-atp5qqux.c-9.us-east-1.aws.neon.tech";

const expectedMain =
  "ep-misty-salad-atd7ib0w.c-9.us-east-1.aws.neon.tech";

const normalizeHost = host =>
  host.toLowerCase().replace(/-pooler(?=\.)/, "");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  console.log(
    "\nFUTUREFUNDED — CAMPAIGN MAPPING V1.4\n"
  );

  assert(
    process.argv.slice(2).every(x => x === "--apply"),
    "Unknown command argument."
  );

  assert(
    process.env.NODE_ENV !== "production" &&
    process.env.FF_DEVELOPMENT_STUDIO === "1",
    "Development safety gate closed."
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
    normalizeHost(url.hostname) === expectedDev &&
    normalizeHost(url.hostname) !== expectedMain,
    "STOP: Not the verified development endpoint."
  );

  assert(
    normalizeHost(auth.hostname) === expectedDev &&
    auth.pathname === url.pathname &&
    (auth.port || "5432") === (url.port || "5432"),
    "Authentication database target differs."
  );

  // Use the direct Neon endpoint for setup operations.
  url.hostname = normalizeHost(url.hostname);

  const db = new Client({
    connectionString: url.toString(),
    connectionTimeoutMillis: 8000,
    statement_timeout: 10000,
  });

  let transaction = false;

  try {
    await db.connect();
    await db.query("BEGIN READ ONLY");
    transaction = true;

    const tables = [
      'ff_organizer_auth."user"',
      'ff_organizer_dispatch.ff_campaign_organizer_members',
      'ff_organizer_dispatch.ff_campaign_membership_audit',
      'ff_organizer_dispatch.ff_organizations',
      'ff_organizer_dispatch.ff_organization_campaigns',
      'ff_organizer_dispatch.ff_organizer_invitations',
    ];

    for (const name of tables) {
      const result = await db.query(
        "SELECT to_regclass($1) IS NOT NULL AS present",
        [name]
      );

      assert(
        result.rows[0]?.present === true,
        `Required table missing: ${name}`
      );
    }

    console.log("PASS: All six required tables exist.");

    const indexes = [
      "ff_org_campaigns_by_organization",
      "ff_invitation_pending_lookup",
      "ff_invitation_by_organization",
    ];

    for (const name of indexes) {
      const result = await db.query(
        "SELECT to_regclass($1) IS NOT NULL AS present",
        [`ff_organizer_dispatch.${name}`]
      );

      assert(
        result.rows[0]?.present === true,
        `Required index missing: ${name}`
      );
    }

    console.log("PASS: Three indexes found.");

    const member = await db.query(
      `SELECT EXISTS (
         SELECT 1
         FROM ff_organizer_dispatch.ff_campaign_organizer_members
         WHERE campaign_slug = $1 AND role = 'owner'
       ) AS present`,
      [slug]
    );

    assert(
      member.rows[0]?.present === true,
      "Existing campaign owner missing."
    );

    console.log("PASS: Existing campaign owner present.");

    const org = await db.query(
      `SELECT id, slug, display_name, status
       FROM ff_organizer_dispatch.ff_organizations
       WHERE id = $1 OR slug = $2`,
      [organizationId, slug]
    );

    assert(
      org.rows.length === 0 ||
      (
        org.rows.length === 1 &&
        org.rows[0].id === organizationId &&
        org.rows[0].slug === slug &&
        org.rows[0].display_name === displayName &&
        org.rows[0].status === "active"
      ),
      "Conflicting organization identity."
    );

    const mapping = await db.query(
      `SELECT organization_id, status
       FROM ff_organizer_dispatch.ff_organization_campaigns
       WHERE campaign_slug = $1`,
      [slug]
    );

    assert(
      mapping.rows.length === 0 ||
      (
        mapping.rows.length === 1 &&
        mapping.rows[0].organization_id === organizationId &&
        mapping.rows[0].status === "active"
      ),
      "Conflicting campaign mapping."
    );

    await db.query("ROLLBACK");
    transaction = false;

    console.log("PASS: Organization identity is compatible.");
    console.log("PASS: Campaign mapping is compatible.");
    console.log("PASS: Verified development database.");

    if (!apply) {
      console.log("\nDRY RUN PASSED.");
      console.log("No database records changed.");
      return;
    }

    console.log("\n=== APPLY ORGANIZATION MAPPING ===");

    await db.query("BEGIN");
    transaction = true;

    await db.query("SET LOCAL lock_timeout = '5s'");

    await db.query(
      `INSERT INTO ff_organizer_dispatch.ff_organizations
       (id, slug, display_name, status)
       VALUES ($1, $2, $3, 'active')
       ON CONFLICT (id) DO NOTHING`,
      [organizationId, slug, displayName]
    );

    await db.query(
      `INSERT INTO ff_organizer_dispatch.ff_organization_campaigns
       (campaign_slug, organization_id, status)
       VALUES ($1, $2, 'active')
       ON CONFLICT (campaign_slug) DO NOTHING`,
      [slug, organizationId]
    );

    const verified = await db.query(
      `SELECT
         o.id,
         o.slug,
         o.display_name,
         o.status AS org_status,
         c.status AS campaign_status
       FROM ff_organizer_dispatch.ff_organizations o
       JOIN ff_organizer_dispatch.ff_organization_campaigns c
         ON c.organization_id = o.id
       WHERE c.campaign_slug = $1`,
      [slug]
    );

    const row = verified.rows[0];

    assert(
      verified.rows.length === 1 &&
      row.id === organizationId &&
      row.slug === slug &&
      row.display_name === displayName &&
      row.org_status === "active" &&
      row.campaign_status === "active",
      "Mapping verification failed."
    );

    await db.query("COMMIT");
    transaction = false;

    console.log("PASS: Organization registered.");
    console.log("PASS: Campaign mapping verified.");
    console.log("PASS: Transaction committed.");
    console.log("Existing memberships unchanged.");
    console.log("No invitations issued.");
    console.log("No publication or payment changes.");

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
    "STOP:",
    error.code ? `PostgreSQL ${error.code}` : error.message
  );
  process.exitCode = 1;
});

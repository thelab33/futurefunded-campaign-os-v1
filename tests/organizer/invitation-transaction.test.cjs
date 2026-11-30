const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const crypto = require("node:crypto");
const ts = require("typescript");
const { Pool } = require("pg");

function loadTS(file) {
  const source = fs.readFileSync(file, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022
    }
  }).outputText;

  const mod = { exports: {} };

  const dependencies = {
    "server-only": () => ({}),
    "node:crypto": () => crypto,
    "@/lib/organizer-identity": () =>
      loadTS("src/lib/organizer-identity.ts"),
    "./campaign-authority": () =>
      loadTS("src/server/organizer/campaign-authority.ts"),
    "./invitation-token": () =>
      loadTS("src/server/organizer/invitation-token.ts")
  };

  const localRequire = name => {
    if (!dependencies[name]) {
      throw new Error("Unexpected dependency: " + name);
    }
    return dependencies[name]();
  };

  const execute = vm.runInNewContext(
    "(function(require,module,exports,Buffer) {\n" +
      output + "\n})",
    { Buffer, URL },
    { filename: file, timeout: 1000 }
  );

  execute(localRequire, mod, mod.exports, Buffer);
  return mod.exports;
}

const { organizerSubject } = loadTS(
  "src/lib/organizer-identity.ts"
);

const { createInvitationToken } = loadTS(
  "src/server/organizer/invitation-token.ts"
);

const { acceptOrganizerInvitation } = loadTS(
  "src/server/organizer/invitation-acceptance.ts"
);

const fixtureSocket = process.env.FF_ISOLATED_PG_SOCKET;
if (!fixtureSocket) throw new Error("Run through the disposable authority PostgreSQL suite.");
const connection = {
  host: fixtureSocket,
  port: Number(process.env.FF_ISOLATED_PG_PORT),
  password: "synthetic-local-only",
  database: "postgres",
  max: 2,
  connectionTimeoutMillis: 5000,
  statement_timeout: 10000
};
const pool = new Pool({ ...connection, user: "fixture_admin" });
const runtime = new Pool({ ...connection, user: "ff_org_dispatch_runtime" });

async function setIssuerRole(role) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation($1)", [slug]);
    await client.query(
      `UPDATE ff_organizer_dispatch.ff_campaign_organizer_members
       SET role=$3 WHERE campaign_slug=$1 AND actor_subject=$2`, [slug, owner, role]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}

function runner(failAudit = false) {
  return {
    async transaction(fn) {
      const client = await runtime.connect();

      try {
        await client.query("BEGIN");
        await client.query(
          "SET LOCAL lock_timeout = '5s'"
        );

        const tx = {
          query(sql, params) {
            if (
              failAudit &&
              sql.includes(
                "INSERT INTO ff_organizer_dispatch.ff_campaign_membership_audit"
              )
            ) {
              throw new Error("Synthetic audit failure");
            }

            return client.query(sql, params);
          }
        };

        const result = await fn(tx);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }
  };
}

const owner = organizerSubject("owner@example.invalid");
const slug = "test-campaign";

async function seed(email, options = {}) {
  await pool.query(
    `INSERT INTO ff_organizer_auth."user"
     (email, "emailVerified")
     VALUES ($1, true)
     ON CONFLICT (email) DO NOTHING`,
    [email]
  );

  const invitation = createInvitationToken();
  const id = crypto.randomUUID();

  const created = new Date(
    Date.now() - (options.expired ? 172800000 : 0)
  );

  const expires = new Date(
    Date.now() + (options.expired ? -86400000 : 86400000)
  );

  await pool.query(
    `INSERT INTO ff_organizer_dispatch.ff_organizer_invitations
     (id, organization_id, campaign_slug,
      recipient_email, role, token_hash,
      invited_by, status, created_at, expires_at)
     VALUES ($1, 'test-org', $2, $3, 'editor',
             $4, $5, $6, $7, $8)`,
    [
      id, slug, email, invitation.tokenHash, owner,
      options.revoked ? "revoked" : "pending",
      created, expires
    ]
  );

  return { id, token: invitation.token, email };
}

async function accept(item, email = item.email, db = runner()) {
  return acceptOrganizerInvitation(
    db,
    item.token,
    { email, emailVerified: true }
  );
}

async function inspect(item) {
  const actor = organizerSubject(item.email);

  const membership = await pool.query(
    `SELECT role FROM ff_organizer_dispatch.ff_campaign_organizer_members
     WHERE campaign_slug=$1 AND actor_subject=$2`,
    [slug, actor]
  );

  const audit = await pool.query(
    `SELECT audit_id FROM ff_organizer_dispatch.ff_campaign_membership_audit
     WHERE campaign_slug=$1 AND target_subject=$2`,
    [slug, actor]
  );

  const invitation = await pool.query(
    `SELECT status FROM ff_organizer_dispatch.ff_organizer_invitations
     WHERE id=$1`,
    [item.id]
  );

  return {
    memberships: membership.rows.length,
    audits: audit.rows.length,
    role: membership.rows[0]?.role,
    status: invitation.rows[0]?.status
  };
}

let passed = 0;

async function check(name, fn) {
  await fn();
  passed++;
  console.log("PASS:", name);
}

async function main() {
  console.log(
    "\nFUTUREFUNDED — REAL INVITATION TRANSACTION ACCEPTANCE\n"
  );

  await pool.query("SELECT 1");

  const valid = await seed("valid@example.invalid");

  await check("Valid invitation grants exactly one membership", async () => {
    const result = await accept(valid);
    assert.equal(result.campaignSlug, slug);
    assert.equal(result.role, "editor");

    const state = await inspect(valid);
    assert.equal(state.memberships, 1);
    assert.equal(state.audits, 1);
    assert.equal(state.role, "editor");
    assert.equal(state.status, "accepted");
  });

  await check("Accepted invitation cannot be replayed", async () => {
    await assert.rejects(() => accept(valid));
    const state = await inspect(valid);
    assert.equal(state.memberships, 1);
    assert.equal(state.audits, 1);
  });

  await check("Wrong verified recipient is denied", async () => {
    const item = await seed("recipient@example.invalid");
    await assert.rejects(
      () => accept(item, "someone-else@example.invalid")
    );
    const state = await inspect(item);
    assert.equal(state.memberships, 0);
    assert.equal(state.status, "pending");
  });

  await check("Expired invitation is denied", async () => {
    const item = await seed("expired@example.invalid", {
      expired: true
    });
    await assert.rejects(() => accept(item));
    assert.equal((await inspect(item)).memberships, 0);
  });

  await check("Revoked invitation is denied", async () => {
    const item = await seed("revoked@example.invalid", {
      revoked: true
    });
    await assert.rejects(() => accept(item));
    assert.equal((await inspect(item)).memberships, 0);
  });

  await check("Suspended organization is denied", async () => {
    const item = await seed("suspended@example.invalid");
    await pool.query(
      `UPDATE ff_organizer_dispatch.ff_organizations
       SET status='suspended' WHERE id='test-org'`
    );
    try {
      await assert.rejects(() => accept(item));
      assert.equal((await inspect(item)).memberships, 0);
    } finally {
      await pool.query(
        `UPDATE ff_organizer_dispatch.ff_organizations
         SET status='active' WHERE id='test-org'`
      );
    }
  });

  await check("Revoked issuer authority is denied", async () => {
    const item = await seed("issuer-revoked@example.invalid");
    await setIssuerRole("editor");
    try {
      await assert.rejects(() => accept(item));
      assert.equal((await inspect(item)).memberships, 0);
    } finally {
      await setIssuerRole("owner");
    }
  });

  await check("Audit failure rolls back all writes", async () => {
    const item = await seed("rollback@example.invalid");

    await assert.rejects(
      () => accept(item, item.email, runner(true)),
      /Synthetic audit failure/
    );

    const state = await inspect(item);
    assert.equal(state.memberships, 0);
    assert.equal(state.audits, 0);
    assert.equal(state.status, "pending");
  });

  await check("Concurrent redemption succeeds exactly once", async () => {
    const item = await seed("concurrent@example.invalid");

    const outcomes = await Promise.allSettled([
      accept(item),
      accept(item)
    ]);

    assert.equal(
      outcomes.filter(x => x.status === "fulfilled").length,
      1
    );

    assert.equal(
      outcomes.filter(x => x.status === "rejected").length,
      1
    );

    const state = await inspect(item);
    assert.equal(state.memberships, 1);
    assert.equal(state.audits, 1);
    assert.equal(state.status, "accepted");
  });

  console.log("\nRESULT:", passed + "/9 passed");
  console.log("Real PostgreSQL transaction tests completed.");
}

main()
  .catch(error => {
    console.error(
      "FAIL:",
      error instanceof Error ? error.message : String(error)
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.all([pool.end(), runtime.end()]);
  });

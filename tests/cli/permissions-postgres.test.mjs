import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { Pool } from "pg";
import { loadSource } from "./permissions-loader.mjs";
import { scenarios } from "./permissions-scenarios.mjs";
import disposable from "../organizer/disposable-postgres.cjs";

const { withDisposablePostgres, provisionAuthority } = disposable;
const { PostgresTransactionRunner } = loadSource("src/server/database/postgres.ts");
const { mutatePermission } = loadSource("src/server/organizer/permissions-store.ts");
const { organizerSubject } = loadSource("src/lib/organizer-identity.ts");

await test("permission regressions against disposable PostgreSQL", async t => {
  await withDisposablePostgres(async config => {
    const admin = new Pool({ ...config, max: 2, options: "-c search_path=ff_organizer_dispatch" });
    const runtime = new Pool({ ...config, user: "ff_org_dispatch_runtime", max: 2 });
    const db = new PostgresTransactionRunner(runtime);
    try {
      await provisionAuthority(admin);
      await admin.query(`
        INSERT INTO ff_organizations (id, slug, display_name)
        VALUES ('org-a','org-a','Organization A'), ('org-b','org-b','Organization B');
        INSERT INTO ff_organization_campaigns (campaign_slug, organization_id)
        VALUES ('campaign-a','org-a'), ('campaign-b','org-b');
      `);
      async function fixtureFactory() {
        return {
          db,
          async user(email, verified = true) {
            await admin.query('INSERT INTO ff_organizer_auth."user" (email, "emailVerified") VALUES ($1,$2)', [email, verified]);
          },
          async member(slug, subject, role) {
            await new PostgresTransactionRunner(admin).transaction(async tx => {
              await tx.query("SELECT lock_campaign_authority_for_operation($1)", [slug]);
              await tx.query(`INSERT INTO ff_campaign_organizer_members (campaign_slug,actor_subject,role,granted_by)
                VALUES ($1,$2,$3,$2)`, [slug, subject, role]);
            });
          },
          async snapshot() {
            const m = await admin.query("SELECT campaign_slug AS slug,actor_subject AS subject,role FROM ff_campaign_organizer_members ORDER BY campaign_slug,actor_subject");
            const a = await admin.query("SELECT campaign_slug AS slug,actor_subject AS actor,target_subject AS target,action,previous_role AS previous,new_role AS next FROM ff_campaign_membership_audit ORDER BY audit_id");
            return { members: m.rows, audits: a.rows };
          },
          async breakAudit() {
            await admin.query("ALTER TABLE ff_campaign_membership_audit ADD CONSTRAINT synthetic_audit_failure CHECK (false)");
          },
          async close() {
            await admin.query(`
              ALTER TABLE ff_campaign_membership_audit DROP CONSTRAINT IF EXISTS synthetic_audit_failure;
              TRUNCATE ff_campaign_organizer_members, ff_campaign_membership_audit, ff_organizer_auth."user";
            `);
          }
        };
      }
      await scenarios(t.test.bind(t), fixtureFactory);
      await t.test("service transaction waits for a legacy campaign lock before authorizing", async () => {
        const f = await fixtureFactory();
        const email = "lock-owner@example.invalid";
        const actor = organizerSubject(email);
        let blocker;
        let attempt;
        try {
          await f.user(email);
          await f.user("lock-target@example.invalid");
          await f.member("campaign-a", actor, "owner");
          blocker = await admin.connect();
          await blocker.query("BEGIN");
          await blocker.query("SELECT pg_advisory_xact_lock(72401, hashtext($1))", ["campaign-a"]);
          let pid;
          const observed = { transaction: work => db.transaction(async tx => {
            pid = (await tx.query("SELECT pg_backend_pid() AS pid")).rows[0].pid;
            return work(tx);
          }) };
          attempt = mutatePermission(observed, "campaign-a", actor, {
            action: "grant", email: "lock-target@example.invalid", role: "editor"
          });
          attempt.catch(() => {});
          const deadline = Date.now() + 5000;
          let waiting = false;
          while (Date.now() < deadline) {
            if (pid) {
              const { rows } = await blocker.query("SELECT $1::int = ANY(pg_blocking_pids($2)) AS waiting", [blocker.processID, pid]);
              if (rows[0].waiting) { waiting = true; break; }
            }
            await delay(20);
          }
          assert.equal(waiting, true);
          await blocker.query("ROLLBACK");
          await attempt;
          assert.equal((await f.snapshot()).audits.length, 1);
        } finally {
          if (blocker) {
            await blocker.query("ROLLBACK");
            blocker.release();
          }
          if (attempt) await attempt.catch(() => {});
          await f.close();
        }
      });
    } finally {
      await Promise.all([admin.end(), runtime.end()]);
    }
  });
});

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const { readFileSync } = require("node:fs");
const { randomBytes, randomUUID } = require("node:crypto");
const { setTimeout: delay } = require("node:timers/promises");
const { test } = require("node:test");
const { Client } = require("pg");
const { withDisposablePostgres, provisionAuthority } = require("./disposable-postgres.cjs");

const root = path.resolve(__dirname, "../..");
const load = require("../../scripts/ff-payment-loader.cjs")(root);
const { OrganizerDispatchStore, readPrivateJournal } = load("src/server/organizer/dispatch-store.ts");
const { mutatePermission } = load("src/server/organizer/permissions-store.ts");
const { readMemberDirectory, readInvitationDirectory } = load("src/server/organizer/owner-directory.ts");
const { issueOrganizerInvitation, InvitationIssuanceError } = load("src/server/organizer/invitation-issuance.ts");
const { revokeOrganizerInvitation, InvitationRevocationError } = load("src/server/organizer/invitation-revocation.ts");
const { acceptOrganizerInvitation, InvitationAcceptanceError } = load("src/server/organizer/invitation-acceptance.ts");
const { organizerSubject } = load("src/lib/organizer-identity.ts");

const slug = "fixture-campaign";
const other = "other-campaign";
const owner = organizerSubject("owner@fixture.invalid");
const editorEmail = "editor@fixture.invalid";
const editor = { subject: organizerSubject(editorEmail) };
const draft = { title: "Fixture update", summary: "Synthetic organizer note", category: "practice" };
const forbidden = { code: "forbidden" };

function runner(client, beforeCommit = async () => {}) {
  return {
    async transaction(work) {
      await client.query("BEGIN ISOLATION LEVEL READ COMMITTED");
      try {
        const result = await work(client);
        await beforeCommit();
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  };
}

async function proveBlocked(holder, waiter) {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    const { rows } = await holder.query(
      "SELECT $1::int = ANY(pg_blocking_pids($2)) AS blocked",
      [holder.processID, waiter.processID]
    );
    if (rows[0].blocked) return;
    await delay(10);
  }
  assert.fail("PostgreSQL did not report the expected blocking dependency");
}

test("campaign authority against a fresh socket-only PostgreSQL cluster", async t => {
  await withDisposablePostgres(async config => {
    const connections = [];
    try {
      for (let i = 0; i < 2; i++) {
        const client = new Client(config);
        connections.push(client);
        await client.connect();
      }
      const [a, b] = connections;
      await provisionAuthority(a);

      await a.query(`
        INSERT INTO ff_organizations (id, slug, display_name)
        VALUES ('fixture-org', 'fixture-org', 'Fixture'), ('other-org', 'other-org', 'Other'),
               ('test-org', 'test-org', 'Invitation regression');
        INSERT INTO ff_organization_campaigns (campaign_slug, organization_id)
        VALUES ('fixture-campaign', 'fixture-org'), ('other-campaign', 'other-org'), ('test-campaign', 'test-org');
        INSERT INTO ff_organizer_auth."user" (email, "emailVerified")
        VALUES ('owner@fixture.invalid', true), ('editor@fixture.invalid', true);
      `);
      await runner(a).transaction(async tx => {
        for (const campaign of [slug, other, "test-campaign"]) {
          await tx.query("SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation($1)", [campaign]);
        }
        await tx.query(`INSERT INTO ff_campaign_organizer_members (campaign_slug, actor_subject, role, granted_by)
          VALUES ($1,$2,'owner',$2), ($1,$3,'editor',$2), ($4,$2,'owner',$2), ('test-campaign',$5,'owner',$5)`,
        [slug, owner, editor.subject, other, organizerSubject("owner@example.invalid")]);
      });
      const asRuntime = client => client.query("SET search_path TO ff_organizer_dispatch; SET ROLE ff_org_dispatch_runtime");
      await Promise.all([asRuntime(a), asRuntime(b)]);

      const store = new OrganizerDispatchStore(runner(b));
      const id = await store.createDraft(slug, editor, draft);
      const removeEditor = db => mutatePermission(db, slug, owner, { action: "remove", email: editorEmail });
      const restoreEditor = () => mutatePermission(runner(a), slug, owner, { action: "grant", email: editorEmail, role: "editor" });
      const journal = db => readPrivateJournal(db, slug, editor, new Date());
      const edit = db => new OrganizerDispatchStore(db).editDraft(slug, id, editor, 1, draft);

      await t.test("revocation first blocks both edit and private journal, then denies each", async () => {
        for (const operation of [edit, journal]) {
          let denied;
          await removeEditor(runner(a, async () => {
            denied = assert.rejects(operation(runner(b)), forbidden);
            await proveBlocked(a, b);
          }));
          await denied;
          await restoreEditor();
        }
        assert.equal((await a.query("SELECT version FROM ff_campaign_dispatch_updates WHERE id=$1", [id])).rows[0].version, "1");
      });

      await t.test("edit first commits its write and audit before revocation can proceed", async () => {
        let removal;
        assert.equal(await edit(runner(a, async () => {
          removal = removeEditor(runner(b));
          await proveBlocked(a, b);
        })), 2);
        await removal;
        await restoreEditor();
        await assert.rejects(edit(runner(b)), { code: "conflict" });
      });

      await a.query("RESET ROLE");
      await runner(a).transaction(async tx => {
        for (const campaign of [slug, other]) {
          await tx.query("SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation($1)", [campaign]);
        }
      await tx.query(`INSERT INTO ff_campaign_dispatch_updates
        (campaign_slug,id,title,summary,category,status,published_at,created_by,updated_by)
        VALUES ($1,'same-id','Allowed','Synthetic','practice','published',now()-interval '1 minute',$3,$3),
               ($2,'same-id','Other tenant','Synthetic','practice','published',now()-interval '1 minute',$3,$3),
               ($1,'future-id','Future','Synthetic','practice','published',now()+interval '1 hour',$3,$3)`, [slug, other, owner]);
      });
      await asRuntime(a);

      await t.test("private journal first retrieves only eligible tenant rows before revocation", async () => {
        let removal;
        const records = await journal(runner(a, async () => {
          removal = removeEditor(runner(b));
          await proveBlocked(a, b);
        }));
        assert.deepEqual(records.map(row => row.title), ["Allowed"]);
        await removal;
        await assert.rejects(journal(runner(a)), forbidden);
        await restoreEditor();
      });

      await t.test("suspension and reads serialize, including when suspension already holds the row lock", async () => {
        for (const [table, column, value] of [
          ["ff_organizations", "id", "fixture-org"],
          ["ff_organization_campaigns", "campaign_slug", slug],
        ]) {
          await a.query("RESET ROLE");
          const suspend = status => [`UPDATE ${table} SET status=$1 WHERE ${column}=$2`, [status, value]];
          let denied;
          await runner(a, async () => {
            denied = assert.rejects(journal(runner(b)), forbidden);
            await proveBlocked(a, b);
          }).transaction(tx => tx.query(...suspend("suspended")));
          await denied;
          await assert.rejects(store.createDraft(slug, editor, draft), forbidden);
          await assert.rejects(mutatePermission(runner(b), slug, owner, { action: "remove", email: editorEmail }), { status: 403 });
          await a.query(...suspend("active"));

          let suspension;
          await journal(runner(b, async () => {
            suspension = a.query(...suspend("suspended"));
            await proveBlocked(b, a);
          }));
          await suspension;
          await assert.rejects(journal(runner(b)), forbidden);
          await a.query(...suspend("active"));
          await asRuntime(a);
        }
      });

      await t.test("database audit failures roll back dispatch and membership writes", async () => {
        await a.query("RESET ROLE");
        await a.query(`
          REVOKE INSERT ON ff_campaign_dispatch_audit, ff_campaign_membership_audit
          FROM ff_org_dispatch_runtime
        `);
        try {
          await assert.rejects(store.editDraft(slug, id, editor, 2, { ...draft, title: "Must roll back" }), { code: "42501" });
          await assert.rejects(removeEditor(runner(b)), { code: "42501" });
          const { entries: records } = await store.readWorkspace(slug, editor);
          assert.ok(records.some(row => row.id === id && row.version === 2 && row.title === draft.title));
        } finally {
          await a.query(`
            GRANT INSERT ON ff_campaign_dispatch_audit, ff_campaign_membership_audit
            TO ff_org_dispatch_runtime
          `);
          await asRuntime(a);
        }
      });

      await t.test("tenant scope, missing registry, owner protection, publication policy and role grants", async () => {
        await assert.rejects(store.readWorkspace(other, editor), forbidden);
        await assert.rejects(readPrivateJournal(runner(b), other, editor, new Date()), forbidden);
        await assert.rejects(store.editDraft(other, id, { subject: owner }, 2, draft), { code: "conflict" });
        await assert.rejects(store.setPublication(slug, id, { subject: owner }, 2, true), forbidden);
        await assert.rejects(mutatePermission(runner(b), slug, owner, { action: "remove", email: "owner@fixture.invalid" }), { status: 409 });
        await assert.rejects(store.readWorkspace("unmapped-campaign", { subject: owner }), forbidden);

        for (const sql of [
          "UPDATE ff_organizations SET status='suspended'",
          "UPDATE ff_organization_campaigns SET status='suspended'",
          "SELECT * FROM ff_campaign_dispatch_audit",
          "DELETE FROM ff_campaign_membership_audit",
          'SELECT private_field FROM ff_organizer_auth."user"',
          "CREATE TABLE ff_organizer_dispatch.unauthorized (id integer)",
        ]) await assert.rejects(a.query(sql), { code: "42501" });

        await a.query("RESET ROLE; GRANT USAGE ON SCHEMA ff_organizer_dispatch TO unrelated; SET ROLE unrelated");
        await assert.rejects(a.query("SELECT ff_organizer_dispatch.lock_active_campaign_authority('fixture-campaign')"), { code: "42501" });
        await a.query("RESET ROLE");
        const changes = await a.query("SELECT action, resulting_version FROM ff_campaign_dispatch_audit WHERE update_id=$1 ORDER BY resulting_version", [id]);
        assert.deepEqual(changes.rows, [
          { action: "create", resulting_version: "1" },
          { action: "edit", resulting_version: "2" },
        ]);
      });

      await t.test("invitation lifecycle fails closed on suspension and works with runtime grants", async () => {
        const sealingKey = process.env.FF_DEV_INVITATION_SEAL_KEY_HEX;
        process.env.FF_DEV_INVITATION_SEAL_KEY_HEX = "ab".repeat(32);
        const email = "invite-r1@fixture.invalid";
        const input = { campaignSlug: slug, issuerSubject: owner, recipientEmail: email, role: "editor" };
        const verified = { email, emailVerified: true };
        try {
          await a.query('INSERT INTO ff_organizer_auth."user" (email, "emailVerified") VALUES ($1,true)', [email]);
          const issued = await issueOrganizerInvitation(runner(b), input);
          const directory = await readInvitationDirectory(runner(b), slug, { subject: owner });
          assert.equal(directory[0].email, email);
          assert.equal(directory[0].deliveryStatus, "queued");
          assert.ok(!JSON.stringify(directory).includes(issued.token));
          const accept = () => acceptOrganizerInvitation(runner(b), issued.token, verified);
          const revoke = () => revokeOrganizerInvitation(runner(b), slug, issued.id, owner);
          await a.query(`
            REVOKE INSERT (id, invitation_id, event_type, actor_subject)
            ON ff_invitation_lifecycle_audit FROM ff_org_dispatch_runtime
          `);
          try {
            await assert.rejects(revoke(), { code: "42501" });
            const rows = await readInvitationDirectory(runner(b), slug, { subject: owner });
            assert.equal(rows[0].status, "pending");
            assert.equal(rows[0].deliveryStatus, "queued");
          } finally {
            await a.query(`
              GRANT INSERT (id, invitation_id, event_type, actor_subject)
              ON ff_invitation_lifecycle_audit TO ff_org_dispatch_runtime
            `);
          }
          await revoke();
          await assert.rejects(accept(), InvitationAcceptanceError);
          const replacement = await issueOrganizerInvitation(runner(b), input);
          await a.query("ALTER TABLE ff_campaign_membership_audit ADD CONSTRAINT fixture_reject_audit CHECK (false) NOT VALID");
          try {
            await assert.rejects(acceptOrganizerInvitation(runner(b), replacement.token, verified), { code: "23514" });
            const inviteState = await a.query("SELECT status FROM ff_organizer_invitations WHERE id=$1", [replacement.id]);
            assert.equal(inviteState.rows[0].status, "pending");
            const membership = await a.query("SELECT 1 FROM ff_campaign_organizer_members WHERE campaign_slug=$1 AND actor_subject=$2", [slug, organizerSubject(email)]);
            assert.equal(membership.rowCount, 0);
          } finally {
            await a.query("ALTER TABLE ff_campaign_membership_audit DROP CONSTRAINT fixture_reject_audit");
          }
          await acceptOrganizerInvitation(runner(b), replacement.token, verified);
          const { rows } = await a.query("SELECT status, accepted_by FROM ff_organizer_invitations WHERE id=$1", [replacement.id]);
          assert.deepEqual(rows[0], { status: "accepted", accepted_by: organizerSubject(email) });
        } finally {
          if (sealingKey === undefined) delete process.env.FF_DEV_INVITATION_SEAL_KEY_HEX;
          else process.env.FF_DEV_INVITATION_SEAL_KEY_HEX = sealingKey;
        }
      });

      await t.test("suspension revokes pending links, cancels delivery, audits and survives reactivation", async () => {
        const originalKey = process.env.FF_DEV_INVITATION_SEAL_KEY_HEX;
        process.env.FF_DEV_INVITATION_SEAL_KEY_HEX = "ab".repeat(32);
        const email = "suspension@fixture.invalid";
        const verified = { email, emailVerified: true };
        const input = { campaignSlug: slug, issuerSubject: owner, recipientEmail: email, role: "editor" };
        const issue = (overrides = {}) => issueOrganizerInvitation(runner(b), { ...input, ...overrides });
        const inspect = async id => (await a.query(`
          SELECT i.status, o.status AS delivery, o.token_ciphertext AS envelope,
            (SELECT count(*)::int FROM ff_invitation_lifecycle_audit audit
              WHERE audit.invitation_id=i.id AND audit.event_type='revoked' AND audit.actor_subject IS NULL) AS audits
          FROM ff_organizer_invitations i JOIN ff_invitation_delivery_outbox o ON o.invitation_id=i.id
          WHERE i.id=$1
        `, [id])).rows[0];

        try {
          await a.query('INSERT INTO ff_organizer_auth."user" (email, "emailVerified") VALUES ($1,true)', [email]);
          const unrelated = await issue({ campaignSlug: other });
          for (const [table, column, value] of [
            ["ff_organizations", "id", "fixture-org"],
            ["ff_organization_campaigns", "campaign_slug", slug],
          ]) {
            const pending = await issue();
            const status = state => [`UPDATE ${table} SET status=$1 WHERE ${column}=$2`, [state, value]];
            const accept = () => acceptOrganizerInvitation(runner(b), pending.token, verified);

            await a.query("ALTER TABLE ff_invitation_lifecycle_audit ADD CONSTRAINT fixture_no_system_audit CHECK (actor_subject IS NOT NULL) NOT VALID");
            await a.query("SET ROLE fixture_lifecycle_operator");
            try {
              await assert.rejects(a.query(...status("suspended")), { code: "23514" });
            } finally {
              await a.query("RESET ROLE");
              await a.query("ALTER TABLE ff_invitation_lifecycle_audit DROP CONSTRAINT fixture_no_system_audit");
            }
            assert.equal((await inspect(pending.id)).status, "pending");
            assert.equal((await inspect(pending.id)).delivery, "queued");
            assert.equal((await a.query(`SELECT status FROM ${table} WHERE ${column}=$1`, [value])).rows[0].status, "active");

            let denied;
            await a.query("SET ROLE fixture_lifecycle_operator");
            try {
              await runner(a, async () => {
                denied = assert.rejects(accept(), InvitationAcceptanceError);
                await proveBlocked(a, b);
              }).transaction(tx => tx.query(...status("suspended")));
              await denied;
              await assert.rejects(issue({ recipientEmail: "fresh@fixture.invalid" }), InvitationIssuanceError);
              await assert.rejects(revokeOrganizerInvitation(runner(b), slug, pending.id, owner), InvitationRevocationError);
              await a.query(...status("active"));
            } finally { await a.query("RESET ROLE"); }
            assert.deepEqual(await inspect(pending.id), { status: "revoked", delivery: "cancelled", envelope: null, audits: 1 });
            await assert.rejects(accept(), InvitationAcceptanceError);
            assert.equal((await inspect(unrelated.id)).status, "pending");
          }
          const replacement = await issue();
          await acceptOrganizerInvitation(runner(b), replacement.token, verified);
          assert.equal((await inspect(replacement.id)).status, "accepted");
          await assert.rejects(b.query("SELECT ff_organizer_dispatch.invalidate_pending_invitations(NULL, NULL)"), { code: "42501" });
        } finally {
          if (originalKey === undefined) delete process.env.FF_DEV_INVITATION_SEAL_KEY_HEX;
          else process.env.FF_DEV_INVITATION_SEAL_KEY_HEX = originalKey;
        }
      });

      await t.test("owner directories serialize with removal, demotion and registry suspension", async () => {
        const identity = { subject: owner };
        const otherOwner = editor.subject;
        const changeEditor = role => mutatePermission(runner(a), slug, owner, { action: "change_role", email: editorEmail, role });
        const changeOwner = (db, action, role) => mutatePermission(db, slug, otherOwner, {
          action, email: "owner@fixture.invalid", ...(role ? { role } : {})
        });
        await asRuntime(a);
        await changeEditor("owner");
        try {
          for (const directory of [readMemberDirectory, readInvitationDirectory]) {
            const denied = result => assert.equal(directory === readMemberDirectory ? result.members : result, null);
            for (const [action, role] of [["remove", undefined], ["change_role", "editor"]]) {
              let read;
              await changeOwner(runner(a, async () => {
                read = directory(runner(b), slug, identity);
                await proveBlocked(a, b);
              }), action, role);
              denied(await read);
              await changeOwner(runner(a), action === "remove" ? "grant" : "change_role", "owner");
            }
            let removal;
            const allowed = await directory(runner(b, async () => {
              removal = changeOwner(runner(a), "remove");
              await proveBlocked(b, a);
            }), slug, identity);
            if (directory === readMemberDirectory) {
              assert.ok(allowed.members.some(member => member.email === "owner@fixture.invalid"));
            } else {
              assert.ok(allowed.some(invitation => invitation.email === "invite-r1@fixture.invalid"));
            }
            await removal;
            denied(await directory(runner(b), slug, identity));
            await changeOwner(runner(a), "grant", "owner");

            await a.query("RESET ROLE");
            for (const [table, column, id] of [
              ["ff_organizations", "id", "fixture-org"],
              ["ff_organization_campaigns", "campaign_slug", slug],
            ]) {
              const update = status => [`UPDATE ${table} SET status=$1 WHERE ${column}=$2`, [status, id]];
              let read;
              await runner(a, async () => {
                read = directory(runner(b), slug, identity);
                await proveBlocked(a, b);
              }).transaction(tx => tx.query(...update("suspended")));
              denied(await read);
              await a.query(...update("active"));
            }
            await asRuntime(a);
          }
        } finally {
          await changeEditor("editor");
          await a.query("RESET ROLE");
        }
      });

      await t.test("mapping invariants, role boundaries and legacy write rejection", async () => {
        // Seed historical audit state without a mapping, as can exist before R1.
        await a.query(`INSERT INTO ff_campaign_membership_audit
          (campaign_slug, actor_subject, target_subject, action, new_role)
          VALUES ('retired-campaign',$1,$2,'grant','editor')`, [owner, editor.subject]);
        await assert.rejects(
          a.query("INSERT INTO ff_organization_campaigns (campaign_slug, organization_id) VALUES ('retired-campaign','other-org')"),
          { code: "23514" },
        );
        for (const sql of [
          "UPDATE ff_organization_campaigns SET organization_id='other-org' WHERE campaign_slug='fixture-campaign'",
          "UPDATE ff_organization_campaigns SET campaign_slug='renamed-campaign' WHERE campaign_slug='other-campaign'",
          "DELETE FROM ff_organization_campaigns WHERE campaign_slug='other-campaign'",
          "TRUNCATE ff_organization_campaigns CASCADE",
        ]) await assert.rejects(a.query(sql), { code: "23514" });
        for (const sql of [
          "UPDATE ff_campaign_dispatch_updates SET title='legacy' WHERE campaign_slug='fixture-campaign'",
          "DELETE FROM ff_campaign_organizer_members WHERE campaign_slug='fixture-campaign' AND role='editor'",
          "TRUNCATE ff_campaign_organizer_members",
          "SELECT token_ciphertext FROM ff_invitation_delivery_outbox",
          "SELECT * FROM ff_invitation_lifecycle_audit",
          "UPDATE ff_organizer_invitations SET role='owner'",
        ]) await assert.rejects(b.query(sql), { code: "42501" });
        await assert.rejects(runner(b).transaction(async tx => {
          await tx.query("SELECT ff_organizer_dispatch.lock_active_campaign_authority($1)", [slug]);
          await tx.query("DELETE FROM ff_campaign_organizer_members WHERE campaign_slug=$1 AND actor_subject=$2", [slug, editor.subject]);
        }), { code: "42501" });

        const { rows } = await a.query(`
          SELECT pg_has_role('ff_org_dispatch_runtime', 'fixture_registry_owner', 'MEMBER') AS owner_member,
            pg_has_role('ff_org_dispatch_runtime', 'ff_org_auth_runtime', 'MEMBER') AS auth_member,
            (SELECT rolname FROM pg_roles WHERE oid = p.proowner) AS function_owner,
            (SELECT rolsuper FROM pg_roles WHERE oid = p.proowner) AS function_owner_superuser,
            has_function_privilege('unrelated', p.oid, 'EXECUTE') AS unrelated_execute,
            has_schema_privilege('ff_org_dispatch_runtime', 'ff_organizer_dispatch', 'CREATE') AS runtime_schema_create,
            EXISTS (
              SELECT 1 FROM pg_class c
              JOIN pg_namespace n ON n.oid = c.relnamespace
              WHERE n.nspname = 'ff_organizer_dispatch'
                AND pg_has_role('ff_org_dispatch_runtime', c.relowner, 'MEMBER')
            ) AS runtime_object_owner
          FROM pg_proc p WHERE p.oid = 'ff_organizer_dispatch.lock_active_campaign_authority(text)'::regprocedure
        `);
        assert.deepEqual(rows[0], {
          owner_member: false, auth_member: false, function_owner: "fixture_registry_owner",
          function_owner_superuser: false, unrelated_execute: false,
          runtime_schema_create: false, runtime_object_owner: false,
        });
        await a.query("SET ROLE unrelated");
        try {
          await assert.rejects(a.query("SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation('fixture-campaign')"), { code: "42501" });
        } finally { await a.query("RESET ROLE"); }
      });

      await t.test("campaign lock timeout propagates and the transaction can be retried", async () => {
        await runner(a).transaction(async tx => {
          await tx.query("SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation($1)", [slug]);
          await b.query("SET lock_timeout = '150ms'");
          try {
            await assert.rejects(readMemberDirectory(runner(b), slug, { subject: owner }), { code: "55P03" });
            await assert.rejects(edit(runner(b)), { code: "55P03" });
          } finally { await b.query("RESET lock_timeout"); }
        });
        const directory = await readMemberDirectory(runner(b), slug, { subject: owner });
        assert.ok(directory.members.some(member => member.isCurrentUser));
      });

      await t.test("existing invitation transaction regressions", () => {
        const output = execFileSync(process.execPath, [path.join(root, "tests/organizer/invitation-transaction.test.cjs")], {
          cwd: root,
          env: { PATH: process.env.PATH, FF_ISOLATED_PG_SOCKET: config.host, FF_ISOLATED_PG_PORT: "55411" },
          encoding: "utf8",
        });
        assert.match(output, /9\/9 passed/);
      });
      await t.test("cutover revokes legacy pending links and rollback preserves those revocations", async () => {
        const rollback = `
          DROP TRIGGER ff_organization_suspension_revokes_invitations ON ff_organizations;
          DROP TRIGGER ff_campaign_suspension_revokes_invitations ON ff_organization_campaigns;
          DROP FUNCTION ff_organizer_dispatch.invalidate_invitations_on_suspension();
          DROP FUNCTION ff_organizer_dispatch.invalidate_pending_invitations(text, text);
        `;
        await a.query("SET ROLE fixture_registry_owner");
        await a.query(rollback);
        await a.query("RESET ROLE");
        const inviteId = randomUUID();
        await a.query(`
          INSERT INTO ff_organizer_invitations
            (id, organization_id, campaign_slug, recipient_email, role, token_hash, expires_at, invited_by)
          VALUES ($1, 'fixture-org', $2, 'legacy@fixture.invalid', 'editor', $3, now()+interval '1 day', $4)
        `, [inviteId, slug, randomBytes(32), owner]);
        await a.query("SET ROLE fixture_registry_owner");
        await a.query(readFileSync(path.join(root, "db/migrations/organizer-invitation-suspension-v1.sql"), "utf8"));
        await a.query(rollback);
        await a.query("RESET ROLE");
        const { rows } = await a.query(`
          SELECT i.status, a.event_type, a.actor_subject
          FROM ff_organizer_invitations i JOIN ff_invitation_lifecycle_audit a ON a.invitation_id=i.id
          WHERE i.id=$1
        `, [inviteId]);
        assert.deepEqual(rows, [{ status: "revoked", event_type: "revoked", actor_subject: null }]);
      });

      await t.test("additive rollback drops the function and preserves registry and audit data", async () => {
        await a.query(`
          DROP TRIGGER ff_dispatch_authority_lock ON ff_campaign_dispatch_updates;
          DROP TRIGGER ff_membership_authority_lock ON ff_campaign_organizer_members;
          DROP TRIGGER ff_campaign_mapping_immutable ON ff_organization_campaigns;
          DROP TRIGGER ff_campaign_mapping_no_truncate ON ff_organization_campaigns;
          SET ROLE fixture_registry_owner;
          DROP FUNCTION ff_organizer_dispatch.require_campaign_authority_lock();
          DROP FUNCTION ff_organizer_dispatch.protect_campaign_mapping();
        `);
        await a.query("DROP FUNCTION ff_organizer_dispatch.lock_campaign_authority_for_operation(text)");
        await a.query("DROP FUNCTION ff_organizer_dispatch.lock_active_campaign_authority(text)");
        await a.query("RESET ROLE");
        const { rows } = await a.query(`
          SELECT to_regprocedure('ff_organizer_dispatch.lock_active_campaign_authority(text)') AS authority_function,
            (SELECT count(*)::int FROM ff_organization_campaigns) AS campaigns,
            (SELECT count(*)::int FROM ff_campaign_dispatch_audit) AS dispatch_audits
        `);
        assert.deepEqual(rows[0], { authority_function: null, campaigns: 3, dispatch_audits: 2 });
      });
    } finally {
      await Promise.allSettled(connections.map(client => client.end()));
    }
  });
});

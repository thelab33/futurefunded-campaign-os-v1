import "server-only";
import { productionCampaignOperationEnabled } from "@/server/organizer/production-publication-policy";

import { hostedPublicOperationsEnabled } from "./hosted-public-policy";
import { randomUUID } from "node:crypto";
import type { CampaignUpdate } from "@/domain/organizer/dispatch-types";
import { publishedSeasonUpdates } from "@/domain/campaigns/season-dispatch";
import { validateDispatchDraft, validateExpectedVersion, type DispatchDraftInput } from "@/domain/organizer/dispatch-rules";
import type { SqlExecutor, SqlTransactionRunner } from "@/server/database/sql-client";
import { localDispatchPublishingEnabled, publicDispatchPublishingEnabled } from "./publication-policy";

import { lockActiveCampaignAuthority, readCampaignAuthority, VALID_CAMPAIGN_SLUG, type OrganizerIdentity } from "./campaign-authority";

export type { OrganizerIdentity, OrganizerRole } from "./campaign-authority";
export class OrganizerAccessError extends Error {
  constructor(readonly code: "forbidden" | "conflict" | "not_found") { super(code); this.name = "OrganizerAccessError"; }
}
function serializableRow(row: Record<string, unknown>) {
  return { title: String(row.title), summary: String(row.summary), category: String(row.category),
    status: String(row.status), publishedAt: row.published_at ? new Date(row.published_at as string).toISOString() : null };
}
async function requireRole(tx: SqlExecutor, slug: string, actor: OrganizerIdentity, action: "edit" | "publish") {
  const found = await readCampaignAuthority(tx, slug, actor);
  if (!found || (action === "publish" && found === "editor")) throw new OrganizerAccessError("forbidden");
}
async function audit(tx: SqlExecutor, slug: string, id: string, actor: OrganizerIdentity,
  action: "create" | "edit" | "publish" | "unpublish", prior: number | null, row: Record<string, unknown>, localApproval?: boolean, productionApproval = false) {
  await tx.query(`INSERT INTO ff_campaign_dispatch_audit
    (campaign_slug, update_id, actor_subject, action, prior_version, resulting_version, snapshot)
    VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
    [slug, id, actor.subject, action, prior, row.version, JSON.stringify({ ...serializableRow(row), ...(localApproval === undefined ? {} : { localPublicApproved: localApproval }), ...(productionApproval ? { productionPublicApproved: true } : {}) })]);
}
/** Convert PostgreSQL int8 versions to JSON-safe integers without precision loss. */
function serializeDispatchVersion(value: unknown): number {
  if (typeof value !== "string" && typeof value !== "number" && typeof value !== "bigint") {
    throw new Error("Unexpected dispatch version type from database.");
  }
  if (typeof value === "string" && !/^[1-9][0-9]*$/.test(value)) {
    throw new Error("Unexpected dispatch version format from database.");
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || BigInt(parsed) !== BigInt(value)) {
    throw new Error("Dispatch version exceeds the safe integer range.");
  }
  return parsed;
}

/** Internal operations only. No API or user-controlled principal is exposed in M3A. */
export class OrganizerDispatchStore {
  constructor(private readonly db: SqlTransactionRunner) {}

  async createDraft(slug: string, actor: OrganizerIdentity, input: unknown): Promise<string> {
    const content = validateDispatchDraft(input);
    return this.db.transaction(async tx => {
      await requireRole(tx, slug, actor, "edit");
      const id = randomUUID();
      const result = await tx.query(`INSERT INTO ff_campaign_dispatch_updates
        (campaign_slug,id,title,summary,category,status,created_by,updated_by)
        VALUES ($1,$2,$3,$4,$5,'draft',$6,$6) RETURNING *`,
        [slug,id,content.title,content.summary,content.category,actor.subject]);
      if (!result.rows[0]) throw new Error("Draft creation did not return a record.");
      await audit(tx,slug,id,actor,"create",null,result.rows[0]);
      return id;
    });
  }

  async editDraft(slug: string, id: string, actor: OrganizerIdentity, expectedVersion: unknown, input: unknown) {
    const version = validateExpectedVersion(expectedVersion);
    const content: DispatchDraftInput = validateDispatchDraft(input);
    return this.db.transaction(async tx => {
      await requireRole(tx,slug,actor,"edit");
      if (!VALID_CAMPAIGN_SLUG.test(id)) throw new OrganizerAccessError("not_found");
      const result = await tx.query(`UPDATE ff_campaign_dispatch_updates
        SET title=$4, summary=$5, category=$6, version=version+1,
            updated_at=now(), updated_by=$7
        WHERE campaign_slug=$1 AND id=$2 AND version=$3 AND status='draft'
        RETURNING *`, [slug,id,version,content.title,content.summary,content.category,actor.subject]);
      if (!result.rows[0]) throw new OrganizerAccessError("conflict");
      await audit(tx,slug,id,actor,"edit",version,result.rows[0]);
      return Number(result.rows[0].version);
    });
  }

  async setPublication(slug: string, id: string, actor: OrganizerIdentity,
    expectedVersion: unknown, publish: boolean, reviewed = false) {
    const production = process.env.VERCEL_ENV === "production";
    if (publish && production && !reviewed) throw new OrganizerAccessError("forbidden");
    if (publish && !publicDispatchPublishingEnabled(slug)) throw new OrganizerAccessError("forbidden");
    const version = validateExpectedVersion(expectedVersion);
    return this.db.transaction(async tx => {
      await requireRole(tx,slug,actor,"publish");
      if (!VALID_CAMPAIGN_SLUG.test(id)) throw new OrganizerAccessError("not_found");
      // Publication time is assigned by PostgreSQL, never provided by the browser.
      const result = await tx.query(`UPDATE ff_campaign_dispatch_updates
        SET status=$4, published_at=CASE WHEN $4='published' THEN now() ELSE NULL END,
            updated_at=now(), updated_by=$5, version=version+1
        WHERE campaign_slug=$1 AND id=$2 AND version=$3 AND status <> $4${production && publish ? " AND title !~* 'synthetic' AND summary !~* 'synthetic'" : ""}
        RETURNING *`, [slug,id,version,publish ? "published" : "draft",actor.subject]);
      if (!result.rows[0]) throw new OrganizerAccessError("conflict");
      await audit(tx,slug,id,actor,publish ? "publish" : "unpublish",version,result.rows[0],undefined,production && publish);
      return Number(result.rows[0].version);
    });
  }

  /** Explicit local publication, separate from legacy publication. */
  async setLocalPublication(slug: string, id: string, actor: OrganizerIdentity,
    expectedVersion: unknown, publish: boolean) {
    if (!localDispatchPublishingEnabled(slug)) throw new OrganizerAccessError("forbidden");
    const version = validateExpectedVersion(expectedVersion);
    return this.db.transaction(async tx => {
      await requireRole(tx, slug, actor, "publish");
      if (!VALID_CAMPAIGN_SLUG.test(id)) throw new OrganizerAccessError("not_found");
      const result = await tx.query(`UPDATE ff_campaign_dispatch_updates
        SET status=$4, local_public_approved=$5,
            published_at=CASE WHEN $5 THEN now() ELSE NULL END,
            updated_at=now(), updated_by=$6, version=version+1
        WHERE campaign_slug=$1 AND id=$2 AND version=$3 AND status <> $4
          AND (NOT $5 OR (title !~* 'synthetic' AND summary !~* 'synthetic'))
        RETURNING *`, [slug,id,version,publish ? "published" : "draft",publish,actor.subject]);
      if (!result.rows[0]) throw new OrganizerAccessError("conflict");
      await audit(tx,slug,id,actor,publish ? "publish" : "unpublish",version,result.rows[0],publish);
      return serializeDispatchVersion(result.rows[0].version);
    });
  }

  async readWorkspace(slug: string, actor: OrganizerIdentity) {
    return this.db.transaction(async tx => {
      const role = await readCampaignAuthority(tx, slug, actor);
      if (!role) throw new OrganizerAccessError("forbidden");
      const rows = await tx.query(`SELECT id,title,summary,category,status,published_at,version,updated_at,
          COALESCE((to_jsonb(ff_campaign_dispatch_updates)->>'local_public_approved')::boolean,false) AS local_public_approved
        FROM ff_campaign_dispatch_updates WHERE campaign_slug=$1 ORDER BY updated_at DESC,id`, [slug]);
      return { role, entries: rows.rows.map(row => ({ ...row, version: serializeDispatchVersion(row.version) })) };
    });
  }
}

/** Retrieve the private projection while the authorization locks are held. */
export function readPrivateJournal(db: SqlTransactionRunner, slug: string, actor: OrganizerIdentity, asOf: Date) {
  return db.transaction(async tx => {
    await requireRole(tx, slug, actor, "edit");
    return readPublishedDispatch(tx, slug, asOf);
  });
}

/** Public reads cannot expose drafts, unpublished metadata, actor details, or audit records. */
export async function readPublishedDispatch(tx: SqlExecutor, slug: string, asOf: Date, localApprovedOnly = false, productionApprovedOnly = false): Promise<CampaignUpdate[]> {
  if (!VALID_CAMPAIGN_SLUG.test(slug) || !Number.isFinite(asOf.valueOf())) return [];
  const { rows } = await tx.query(`SELECT id,title,summary,category,published_at
    FROM ff_campaign_dispatch_updates
    WHERE campaign_slug=$1 AND status='published' AND published_at <= $2${localApprovedOnly ? " AND local_public_approved IS TRUE AND title !~* 'synthetic' AND summary !~* 'synthetic'" : ''}
    ${productionApprovedOnly ? "AND EXISTS (SELECT 1 FROM ff_campaign_dispatch_audit a WHERE a.campaign_slug=ff_campaign_dispatch_updates.campaign_slug AND a.update_id=ff_campaign_dispatch_updates.id AND a.resulting_version=ff_campaign_dispatch_updates.version AND a.action='publish' AND a.snapshot->>'productionPublicApproved'='true') AND title !~* 'synthetic' AND summary !~* 'synthetic'" : ""}
    ORDER BY published_at DESC, id ASC LIMIT 50`, [slug, asOf.toISOString()]);
  // SQL filters by campaign and publication state; the DTO is a second boundary.
  const candidates = rows.flatMap(row => {
    const when = new Date(row.published_at as string);
    if (!Number.isFinite(when.valueOf()) || typeof row.id !== "string" ||
        typeof row.title !== "string" || typeof row.summary !== "string" ||
        typeof row.category !== "string") return [];
    return [{ id: row.id, title: row.title, summary: row.summary,
      category: row.category as CampaignUpdate["category"], status: "published" as const,
      publishedAt: when.toISOString() }];
  });
  return publishedSeasonUpdates(candidates, asOf.toISOString());
}

/** Only explicitly approved local records are eligible; legacy rows are excluded. */
export function readApprovedLocalDispatch(db: SqlTransactionRunner, slug: string, asOf: Date): Promise<CampaignUpdate[]> {
  const production = productionCampaignOperationEnabled(slug, "updates");
  if (!localDispatchPublishingEnabled(slug) && !hostedPublicOperationsEnabled(slug) && !production) return Promise.resolve([]);
  return db.transaction(async tx => {
    if (!await lockActiveCampaignAuthority(tx, slug)) return [];
    if (production || slug !== "connect-atx-elite") {
      const { rows: [publication] } = await tx.query<{ visibility: string }>(
        "SELECT visibility FROM ff_organizer_dispatch.ff_public_campaign_resolution WHERE campaign_slug=$1", [slug]);
      if (publication?.visibility !== "published") return [];
    }
    return readPublishedDispatch(tx, slug, asOf, !production && !hostedPublicOperationsEnabled(slug), production);
  });
}

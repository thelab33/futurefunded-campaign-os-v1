import "server-only";
import { createHash } from "node:crypto";
import type { SqlTransactionRunner } from "@/server/database/sql-client";
import { campaignBrandFields, validAccent, validPrimary, type CampaignBrand, type CampaignBrandDraft, type CampaignBrandSave } from "@/domain/organizer/campaign-brand";
import { readCampaignAuthority, type OrganizerIdentity } from "./campaign-authority";
import { OrganizerAccessError } from "./dispatch-store";

export function validateCampaignBrand(input: Record<string, unknown>, hasMark: boolean): CampaignBrandSave | { field?: keyof CampaignBrand | "revision"; error: string } {
  if (Object.keys(input).some(key => key !== "revision" && key !== "saveId" && !campaignBrandFields.some(field => field.key === key))) {
    return { error: "Unknown draft field." };
  }
  const revision = input.revision;
  if (typeof revision !== "number" || !Number.isInteger(revision) || revision < 0 || revision >= 2147483647) {
    return { field: "revision", error: "A valid draft revision is required." };
  }

  const { saveId } = input;
  if (typeof saveId !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(saveId)) {
    return { error: "A valid save identifier is required." };
  }

  const primary = typeof input.primary === "string" ? input.primary.trim().toLowerCase() : "";
  const accent = typeof input.accent === "string" ? input.accent.trim().toLowerCase() : "";
  const mark = input.mark;
  if (!validPrimary(primary)) {
    return { field: "primary", error: "Enter a six-digit hex color with at least 4.5:1 contrast against white and light campaign surfaces." };
  }
  if (!validAccent(accent)) {
    return { field: "accent", error: "Enter a six-digit hex color with at least 4.5:1 contrast against the dark nameplate." };
  }
  if (mark !== "none" && !(mark === "campaign" && hasMark)) {
    return { field: "mark", error: "Choose an approved campaign mark or Text only." };
  }
  return { primary, accent, mark, revision, saveId };
}

const columns = 'primary_color AS "primary", accent_color AS accent, mark, revision';

export function readCampaignBrandDraft(db: SqlTransactionRunner, slug: string, actor: OrganizerIdentity) {
  return db.transaction(async tx => {
    if (!await readCampaignAuthority(tx, slug, actor)) throw new OrganizerAccessError("forbidden");
    const { rows } = await tx.query<CampaignBrandDraft>(
      `SELECT ${columns} FROM ff_organizer_dispatch.ff_campaign_brand_drafts WHERE campaign_slug = $1`, [slug],
    );
    return rows[0] ?? null;
  });
}

export function saveCampaignBrandDraft(db: SqlTransactionRunner, slug: string, actor: OrganizerIdentity, input: CampaignBrandSave) {
  return db.transaction(async tx => {
    if (!await readCampaignAuthority(tx, slug, actor)) throw new OrganizerAccessError("forbidden");
    const { saveId, ...draft } = input;
    // Serialize retries of the same operation, including a retry while the first request is still committing.
    await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
      "campaign-brand:" + JSON.stringify([slug, actor.subject, saveId]),
    ]);
    const fingerprint = createHash("sha256").update(JSON.stringify(draft)).digest("hex");
    const { rows: [receipt] } = await tx.query<{ revision: number; fingerprint: string }>(
      `SELECT revision, fingerprint FROM ff_organizer_dispatch.ff_campaign_brand_audit
       WHERE campaign_slug = $1 AND actor_subject = $2 AND save_id = $3`,
      [slug, actor.subject, saveId],
    );
    if (receipt) {
      if (receipt.fingerprint !== fingerprint) throw new OrganizerAccessError("conflict");
      return { ...draft, revision: receipt.revision };
    }
    const values = [slug, draft.primary, draft.accent, draft.mark];
    const { rows } = await tx.query<CampaignBrandDraft>(
      draft.revision === 0
        ? `INSERT INTO ff_organizer_dispatch.ff_campaign_brand_drafts (campaign_slug, primary_color, accent_color, mark)
           VALUES ($1, $2, $3, $4) ON CONFLICT (campaign_slug) DO NOTHING RETURNING ${columns}`
        : `UPDATE ff_organizer_dispatch.ff_campaign_brand_drafts
           SET primary_color = $2, accent_color = $3, mark = $4, revision = revision + 1
           WHERE campaign_slug = $1 AND revision = $5 RETURNING ${columns}`,
      draft.revision === 0 ? values : [...values, draft.revision],
    );
    if (!rows[0]) throw new OrganizerAccessError("conflict");
    await tx.query(
      `INSERT INTO ff_organizer_dispatch.ff_campaign_brand_audit
       (campaign_slug, revision, actor_subject, save_id, fingerprint) VALUES ($1, $2, $3, $4, $5)`,
      [slug, rows[0].revision, actor.subject, saveId, fingerprint],
    );
    return rows[0];
  });
}

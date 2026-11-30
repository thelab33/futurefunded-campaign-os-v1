import "server-only";
import { createHash } from "node:crypto";
import type { SqlTransactionRunner } from "@/server/database/sql-client";
import { campaignCopyFields, type CampaignCopy, type CampaignCopyDraft, type CampaignCopySave } from "@/domain/organizer/campaign-copy";
import { readCampaignAuthority, type OrganizerIdentity } from "./campaign-authority";
import { OrganizerAccessError } from "./dispatch-store";

export function validateCampaignCopy(input: Record<string, unknown>): CampaignCopySave | { field?: keyof CampaignCopy | "revision"; error: string } {
  if (Object.keys(input).some(key => key !== "revision" && key !== "saveId" && !campaignCopyFields.some(field => field.key === key))) {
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

  const copy: CampaignCopy = { headline: "", subhead: "", storySummary: "" };
  for (const { key, label, limit } of campaignCopyFields) {
    const raw = input[key];
    const value = typeof raw === "string" ? raw.trim().normalize("NFC") : "";
    if (!value || value.length > limit || /[<>\p{Cc}\p{Bidi_Control}]/u.test(value.replace(/[\r\n\t]/g, ""))) {
      return { field: key, error: `${label} must be plain text, 1–${limit} characters.` };
    }
    copy[key] = value;
  }
  return { ...copy, revision, saveId };
}

const columns = 'headline, subhead, story_summary AS "storySummary", revision';

export function readCampaignCopyDraft(db: SqlTransactionRunner, slug: string, actor: OrganizerIdentity) {
  return db.transaction(async tx => {
    if (!await readCampaignAuthority(tx, slug, actor)) throw new OrganizerAccessError("forbidden");
    const { rows } = await tx.query<CampaignCopyDraft>(
      `SELECT ${columns} FROM ff_organizer_dispatch.ff_campaign_copy_drafts WHERE campaign_slug = $1`, [slug],
    );
    return rows[0] ?? null;
  });
}

export function saveCampaignCopyDraft(db: SqlTransactionRunner, slug: string, actor: OrganizerIdentity, input: CampaignCopySave) {
  return db.transaction(async tx => {
    if (!await readCampaignAuthority(tx, slug, actor)) throw new OrganizerAccessError("forbidden");
    const { saveId, ...draft } = input;
    // Serialize retries of the same operation, including a retry while the first request is still committing.
    await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
      "campaign-copy:" + JSON.stringify([slug, actor.subject, saveId]),
    ]);
    const fingerprint = createHash("sha256").update(JSON.stringify(draft)).digest("hex");
    const { rows: [receipt] } = await tx.query<{ revision: number; fingerprint: string }>(
      `SELECT revision, fingerprint FROM ff_organizer_dispatch.ff_campaign_copy_audit
       WHERE campaign_slug = $1 AND actor_subject = $2 AND save_id = $3`,
      [slug, actor.subject, saveId],
    );
    if (receipt) {
      if (receipt.fingerprint !== fingerprint) throw new OrganizerAccessError("conflict");
      return { ...draft, revision: receipt.revision };
    }
    const values = [slug, draft.headline, draft.subhead, draft.storySummary];
    const { rows } = await tx.query<CampaignCopyDraft>(
      draft.revision === 0
        ? `INSERT INTO ff_organizer_dispatch.ff_campaign_copy_drafts (campaign_slug, headline, subhead, story_summary)
           VALUES ($1, $2, $3, $4) ON CONFLICT (campaign_slug) DO NOTHING RETURNING ${columns}`
        : `UPDATE ff_organizer_dispatch.ff_campaign_copy_drafts
           SET headline = $2, subhead = $3, story_summary = $4, revision = revision + 1
           WHERE campaign_slug = $1 AND revision = $5 RETURNING ${columns}`,
      draft.revision === 0 ? values : [...values, draft.revision],
    );
    if (!rows[0]) throw new OrganizerAccessError("conflict");
    await tx.query(
      `INSERT INTO ff_organizer_dispatch.ff_campaign_copy_audit
       (campaign_slug, revision, actor_subject, save_id, fingerprint) VALUES ($1, $2, $3, $4, $5)`,
      [slug, rows[0].revision, actor.subject, saveId, fingerprint],
    );
    return rows[0];
  });
}

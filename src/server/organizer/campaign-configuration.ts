import "server-only";
import { productionCampaignOperationEnabled } from "@/server/organizer/production-publication-policy";

import type { SqlExecutor, SqlTransactionRunner } from "@/server/database/sql-client";
import { readCampaignAuthority, VALID_CAMPAIGN_SLUG, type OrganizerIdentity } from "./campaign-authority";
import { parseNewOrganizationCampaign } from "@/domain/organizer/provisioning";
import type { CampaignCopyDraft } from "@/domain/organizer/campaign-copy";
import type { CampaignBrandDraft } from "@/domain/organizer/campaign-brand";
import { readMediaDraftSlots } from "./campaign-media-draft";
import { getPrivateMediaStorage } from "./media-storage";
import { mediaSlots, type MediaSlot } from "@/domain/organizer/campaign-media";
import { OrganizerAccessError } from "./dispatch-store";

export class ConfigurationInputError extends Error {}

export type Configuration = {
  campaign_slug: string; organization_id: string; organization_name: string; display_name: string;
  headline: string; summary: string; goal_cents: string;
  visibility: "private" | "published"; revision: number;
};
const columns = "v.campaign_slug,v.organization_id,v.display_name,v.headline,v.summary,v.goal_cents::text,v.visibility,v.revision";

/** No private record is returned through this public reader. Suspension revokes visibility. */
export async function readPublishedConfiguration(db: SqlTransactionRunner, slug: string) {
  if (!VALID_CAMPAIGN_SLUG.test(slug)) return null;
  const result = await db.executor.query<Configuration>(
    `SELECT ${columns} FROM ff_organizer_dispatch.ff_campaign_configuration v
     JOIN ff_organizer_dispatch.ff_organization_campaigns c ON c.campaign_slug=v.campaign_slug AND c.organization_id=v.organization_id
     JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id
     WHERE v.campaign_slug=$1 AND v.visibility='published' AND c.status='active' AND o.status='active'`, [slug]);
  return result.rows[0] ?? null;
}

export async function readPrivateConfiguration(db: SqlTransactionRunner, slug: string, actor: OrganizerIdentity) {
  return db.transaction(async tx => {
    if (!await readCampaignAuthority(tx, slug, actor)) return null;
    const result = await tx.query<Configuration>(
      `SELECT ${columns}, o.display_name AS organization_name FROM ff_organizer_dispatch.ff_campaign_configuration v
       JOIN ff_organizer_dispatch.ff_organizations o ON o.id=v.organization_id WHERE v.campaign_slug=$1`, [slug]);
    return result.rows[0] ?? null;
  });
}

export type ReviewedDraftRevisions = { copy: number; brand: number; media?: Record<MediaSlot, number> };

async function approveDrafts(tx: SqlExecutor, slug: string, reviewed: ReviewedDraftRevisions) {
  const copy = (await tx.query<CampaignCopyDraft>(
    `SELECT headline, subhead, story_summary AS "storySummary", revision
     FROM ff_organizer_dispatch.ff_campaign_copy_drafts WHERE campaign_slug=$1`, [slug])).rows[0];
  const brand = (await tx.query<CampaignBrandDraft>(
    `SELECT primary_color AS primary, accent_color AS accent, mark, revision
     FROM ff_organizer_dispatch.ff_campaign_brand_drafts WHERE campaign_slug=$1`, [slug])).rows[0];
  if ((copy?.revision ?? 0) !== reviewed.copy || (brand?.revision ?? 0) !== reviewed.brand)
    throw new OrganizerAccessError("conflict");
  const media: Partial<Record<MediaSlot, { alt: string; focalX: number; focalY: number }>> = {};
  const bytes: Partial<Record<MediaSlot, Buffer>> = {};
  if (reviewed.media) {
    const slots = await readMediaDraftSlots(tx, slug);
    const storage = await getPrivateMediaStorage();
    for (const slot of mediaSlots) {
      const { revision, asset } = slots[slot];
      if (revision !== reviewed.media[slot]) throw new OrganizerAccessError("conflict");
      if (!asset) continue;
      if (!storage) throw new Error("Media storage unavailable");
      const { alt, focalX, focalY } = asset;
      media[slot] = { alt, focalX, focalY };
      bytes[slot] = Buffer.from(await storage.read(asset.id, tx));
    }
  }
  await tx.query(
    `UPDATE ff_organizer_dispatch.ff_campaign_configuration
     SET approved_copy=$2, approved_brand=$3, approved_media=$4, approved_logo=$5, approved_hero=$6 WHERE campaign_slug=$1`,
    [slug, copy ?? null, brand ?? null, media, bytes.logo ?? null, bytes.hero ?? null]);
}

/** Compare-and-swap publication, serialized with membership revocation and suspension.
 * Callers must authenticate the actor and enforce same-origin mutation requests.
 * This service does not activate payment routing.
 */
export async function setConfigurationVisibility(db: SqlTransactionRunner, slug: string,
  actor: OrganizerIdentity, revision: number, visibility: "private" | "published", reviewed?: ReviewedDraftRevisions) {
  if (!Number.isSafeInteger(revision) || revision < 1 || !["private", "published"].includes(visibility))
    throw new Error("Invalid publication request");
  if (process.env.VERCEL_ENV === "production" && visibility === "published" &&
      (!reviewed || !productionCampaignOperationEnabled(slug, "publication")))
    throw new OrganizerAccessError("forbidden");
  return db.transaction(async tx => {
    const role = await readCampaignAuthority(tx, slug, actor);
    if (role !== "owner" && role !== "publisher") throw new OrganizerAccessError("forbidden");
    const result = await tx.query<{revision: number}>(
      `UPDATE ff_organizer_dispatch.ff_campaign_configuration SET visibility=$3,revision=revision+1,updated_at=now()
       WHERE campaign_slug=$1 AND revision=$2 RETURNING revision`, [slug, revision, visibility]);
    if (result.rows.length !== 1) throw new OrganizerAccessError("conflict");
    if (visibility === "published" && reviewed) {
      await approveDrafts(tx, slug, reviewed);
      await tx.query(
        `INSERT INTO ff_organizer_dispatch.ff_campaign_configuration_audit
         (campaign_slug,actor_subject,action,revision,reviewed_revisions) VALUES($1,$2,'publish',$3,$4)`,
        [slug, actor.subject, result.rows[0].revision, reviewed]);
    } else {
      await tx.query(
        `INSERT INTO ff_organizer_dispatch.ff_campaign_configuration_audit
         (campaign_slug,actor_subject,action,revision) VALUES($1,$2,$3,$4)`,
        [slug, actor.subject, visibility === "published" ? "publish" : "withdraw", result.rows[0].revision]);
    }
    return { revision: result.rows[0].revision, visibility };
  });
}

/** Editing withdraws the record until a publisher explicitly approves the new revision. */
export async function saveConfiguration(db: SqlTransactionRunner, slug: string,
  actor: OrganizerIdentity, revision: number, raw: unknown) {
  if (!Number.isSafeInteger(revision) || revision < 1 || !raw || typeof raw !== "object" || Array.isArray(raw))
    throw new Error("Invalid configuration request");
  const fields = raw as Record<string, unknown>;
  const parsed = parseNewOrganizationCampaign({ ...fields, organizationSlug: "validation-only",
    organizationName: "Validation only", campaignSlug: slug }, { allowReservedCampaignSlug: true });
  if (!parsed) throw new ConfigurationInputError();
  return db.transaction(async tx => {
    if (!await readCampaignAuthority(tx, slug, actor)) throw new OrganizerAccessError("forbidden");
    const result = await tx.query<{revision: number}>(
      `UPDATE ff_organizer_dispatch.ff_campaign_configuration
       SET display_name=$3,headline=$4,summary=$5,goal_cents=$6,visibility='private',revision=revision+1,updated_at=now()
       WHERE campaign_slug=$1 AND revision=$2 RETURNING revision`,
      [slug,revision,parsed.campaignName,parsed.headline,parsed.summary,parsed.goalCents]);
    if (result.rows.length !== 1) throw new OrganizerAccessError("conflict");
    await tx.query(
      `INSERT INTO ff_organizer_dispatch.ff_campaign_configuration_audit
       (campaign_slug,actor_subject,action,revision) VALUES($1,$2,'save',$3)`,
      [slug,actor.subject,result.rows[0].revision]);
    return { revision: result.rows[0].revision, visibility: "private" as const };
  });
}

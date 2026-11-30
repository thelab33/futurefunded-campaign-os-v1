import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { SqlExecutor, SqlTransactionRunner } from "@/server/database/sql-client";
import { mediaSlots, type MediaSlot, type PrivateMediaAsset, type PrivateMediaSlots } from "@/domain/organizer/campaign-media";
import { readCampaignAuthority, type OrganizerIdentity } from "./campaign-authority";
import { OrganizerAccessError } from "./dispatch-store";
import type { PrivateMediaStorage } from "./media-storage";

type Scope = { db: SqlTransactionRunner; slug: string; actor: OrganizerIdentity };
type SlotScope = Scope & { slot: MediaSlot };
type Description = { alt: string; focalX: number; focalY: number };
type NormalizedImage = { bytes: Uint8Array; width: number; height: number };
type Mutation = { expected: number; saveId: string } & (
  { action: "replace"; description: Description; image: NormalizedImage } |
  { action: "describe"; description: Description } |
  { action: "remove" }
);
const assets = "ff_organizer_dispatch.ff_campaign_media_assets";
const slots = "ff_organizer_dispatch.ff_campaign_media_slots";
const audit = "ff_organizer_dispatch.ff_campaign_media_audit";

function authorized<T>({ db, slug, actor }: Scope, work: (tx: SqlExecutor) => Promise<T>) {
  return db.transaction(async tx => {
    if (!await readCampaignAuthority(tx, slug, actor)) throw new OrganizerAccessError("forbidden");
    return work(tx);
  });
}

function locked<T>(scope: SlotScope, work: (tx: SqlExecutor) => Promise<T>) {
  return authorized(scope, async tx => {
    await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
      "campaign-media:" + JSON.stringify([scope.slug, scope.slot]),
    ]);
    return work(tx);
  });
}

export function readPrivateMedia(scope: Scope) {
  return authorized(scope, tx => readMediaDraftSlots(tx, scope.slug));
}

export async function readMediaDraftSlots(tx: SqlExecutor, slug: string) {
  const { rows } = await tx.query<{ slot: MediaSlot; revision: number; asset: PrivateMediaAsset | null }>(
    `SELECT s.slot, s.revision, CASE WHEN a.id IS NOT NULL THEN jsonb_build_object(
       'id', a.id, 'alt', a.alt, 'focalX', a.focal_x, 'focalY', a.focal_y,
       'width', a.width, 'height', a.height) END AS asset
     FROM ${slots} s LEFT JOIN ${assets} a ON
       (a.campaign_slug, a.slot, a.id) = (s.campaign_slug, s.slot, s.asset_id) AND a.state = 'active'
     WHERE s.campaign_slug = $1`, [slug]);
  const result: PrivateMediaSlots = { logo: { revision: 0, asset: null }, hero: { revision: 0, asset: null } };
  for (const { slot, revision, asset } of rows) result[slot] = { revision, asset };
  return result;
}

export function deliverPrivateMedia(scope: SlotScope, storage: PrivateMediaStorage, id: string) {
  return locked(scope, async tx => {
    const found = await tx.query(`SELECT a.id FROM ${slots} s JOIN ${assets} a ON
      (a.campaign_slug, a.slot, a.id) = (s.campaign_slug, s.slot, s.asset_id)
      WHERE s.campaign_slug = $1 AND s.slot = $2 AND s.asset_id = $3 AND a.state = 'active'`,
    [scope.slug, scope.slot, id]);
    return found.rows.length ? storage.read(id, tx) : null;
  });
}

function fingerprint(input: Mutation) {
  const hash = createHash("sha256").update(JSON.stringify([
    input.action, input.expected, input.action !== "remove" ? input.description : null,
  ]));
  if (input.action === "replace") hash.update(input.image.bytes);
  return hash.digest("hex");
}

export async function mutatePrivateMedia(scope: SlotScope, storage: PrivateMediaStorage, input: Mutation) {
  const { slug, slot, actor } = scope;
  const digest = fingerprint(input);
  async function check(tx: SqlExecutor) {
    const { rows: [receipt] } = await tx.query<{ revision: number; fingerprint: string }>(
      `SELECT revision, fingerprint FROM ${audit} WHERE campaign_slug = $1 AND slot = $2 AND actor_subject = $3 AND save_id = $4`,
      [slug, slot, actor.subject, input.saveId]);
    if (receipt) {
      if (receipt.fingerprint !== digest) throw new OrganizerAccessError("conflict");
      return { replay: true as const, revision: receipt.revision };
    }
    const { rows: [current] } = await tx.query<{ revision: number; asset_id: string | null }>(
      `SELECT revision, asset_id FROM ${slots} WHERE campaign_slug = $1 AND slot = $2`, [slug, slot]);
    if (input.expected !== (current?.revision ?? 0) || (input.action !== "replace" && !current?.asset_id)) {
      throw new OrganizerAccessError("conflict");
    }
    return { replay: false as const, asset: current?.asset_id ?? null };
  }

  async function commit(tx: SqlExecutor, previous: string | null, next: string | null) {
    const revision = input.expected + 1;
    await tx.query(`INSERT INTO ${slots} (campaign_slug, slot, revision, asset_id) VALUES ($1, $2, $3, $4)
      ON CONFLICT (campaign_slug, slot) DO UPDATE SET revision = EXCLUDED.revision, asset_id = EXCLUDED.asset_id`,
    [slug, slot, revision, next]);
    if (previous && previous !== next) {
      await tx.query(`UPDATE ${assets} SET state = 'retired' WHERE campaign_slug = $1 AND slot = $2 AND id = $3`,
        [slug, slot, previous]);
    }
    await tx.query(`INSERT INTO ${audit} (campaign_slug, slot, revision, actor_subject, action, save_id, fingerprint, asset_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [slug, slot, revision, actor.subject, input.action, input.saveId, digest, next]);
    return revision;
  }

  if (input.action !== "replace") {
    return locked(scope, async tx => {
      const current = await check(tx);
      if (current.replay) return current.revision;
      if (input.action === "describe") {
        const { alt, focalX, focalY } = input.description;
        await tx.query(`UPDATE ${assets} SET alt = $4, focal_x = $5, focal_y = $6
          WHERE campaign_slug = $1 AND slot = $2 AND id = $3 AND state = 'active'`,
        [slug, slot, current.asset, alt, focalX, focalY]);
      }
      return commit(tx, current.asset, input.action === "remove" ? null : current.asset);
    });
  }

  const { image, description: { alt, focalX, focalY } } = input;
  const id = randomUUID();
  const reserved = await locked(scope, async tx => {
    const current = await check(tx);
    if (current.replay) return current;
    // The inventory row commits before the first storage write.
    await tx.query(`INSERT INTO ${assets}
      (id, campaign_slug, slot, alt, focal_x, focal_y, width, height, byte_size)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, slug, slot, alt, focalX, focalY, image.width, image.height, image.bytes.byteLength]);
    return current;
  });
  if (reserved.replay) return reserved.revision;
  return locked(scope, async tx => {
    const current = await check(tx);
    if (current.replay) return current.revision;
    const pending = await tx.query(`SELECT id FROM ${assets}
      WHERE campaign_slug = $1 AND slot = $2 AND id = $3 AND state = 'pending'`, [slug, slot, id]);
    if (!pending.rows.length) throw new OrganizerAccessError("conflict");
    await storage.put(id, image.bytes, tx);
    await tx.query(`UPDATE ${assets} SET state = 'active' WHERE campaign_slug = $1 AND slot = $2 AND id = $3`, [slug, slot, id]);
    return commit(tx, current.asset, id);
  });
}

export async function cleanPrivateMedia(scope: Scope, storage: PrivateMediaStorage, only?: MediaSlot) {
  let failed = 0;
  for (const slot of only ? [only] : mediaSlots) {
    await locked({ ...scope, slot }, async tx => {
      const { rows } = await tx.query<{ id: string }>(`SELECT a.id FROM ${assets} a
        WHERE a.campaign_slug = $1 AND a.slot = $2 AND
          (a.state = 'retired' OR (a.state = 'pending' AND a.created_at < now() - interval '1 hour'))
          AND NOT EXISTS (SELECT 1 FROM ${slots} s WHERE s.asset_id = a.id)
        ORDER BY (a.state = 'pending'), a.created_at LIMIT 9`, [scope.slug, slot]);
      if (rows.length > 8) failed++;
      for (const { id } of rows.slice(0, 8)) {
        try { await storage.remove(id, tx); }
        catch { failed++; continue; }
        await tx.query(`UPDATE ${assets} SET state = 'cleaned' WHERE campaign_slug = $1 AND slot = $2 AND id = $3`,
          [scope.slug, slot, id]);
      }
    });
  }
  return failed;
}

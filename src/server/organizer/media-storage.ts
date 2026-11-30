import "server-only";
import { hostedPrivateOperationsEnabled } from "./commercial-preview-policy";
import { constants } from "node:fs";
import { open, realpath, stat, unlink } from "node:fs/promises";
import path from "node:path";
import type { SqlExecutor } from "@/server/database/sql-client";
import { mediaUploadLimit } from "@/domain/organizer/campaign-media";

export const mediaIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export interface PrivateMediaStorage {
  put(id: string, bytes: Uint8Array, tx?: SqlExecutor): Promise<void>;
  read(id: string, tx?: SqlExecutor): Promise<Uint8Array>;
  remove(id: string, tx?: SqlExecutor): Promise<void>;
}

export function mediaFixtureConfigured() {
  return process.env.FF_BROWSER_FIXTURE === "1" && Boolean(process.env.FF_PRIVATE_MEDIA_FIXTURE_DIR);
}

export async function getPrivateMediaStorage(): Promise<PrivateMediaStorage | null> {
  if (process.env.FF_HOSTED_ORGANIZER_PREVIEW === "1" && !hostedPrivateOperationsEnabled()) return null;
  if (process.env.FF_PRIVATE_MEDIA_BACKEND === "postgres") {
    if (process.env.FF_PRIVATE_MEDIA_FIXTURE_DIR || process.env.FF_BROWSER_FIXTURE === "1") throw new Error("Conflicting media storage configuration");
    return databaseMediaStorage();
  }
  if (process.env.FF_PRIVATE_MEDIA_BACKEND) throw new Error("Unknown media storage backend");
  const root = process.env.FF_PRIVATE_MEDIA_FIXTURE_DIR;
  if (!mediaFixtureConfigured() || !root) return null;
  const directory = await realpath(root);
  const info = await stat(directory);
  if (!path.isAbsolute(root) || directory !== root || !info.isDirectory() ||
      (info.mode & 0o077) !== 0 || info.uid !== process.getuid?.()) {
    throw new Error("Invalid private media fixture directory");
  }

  function objectPath(id: string) {
    if (!mediaIdPattern.test(id)) throw new Error("Invalid private object identifier");
    return path.join(directory, id + ".webp");
  }

  return {
    async put(id, bytes) {
      const target = await open(objectPath(id), constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
      try {
        await target.writeFile(bytes);
        await target.sync();
      } finally { await target.close(); }
    },
    async read(id) {
      const target = await open(objectPath(id), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      try {
        const object = await target.stat();
        if (!object.isFile() || object.size < 1 || object.size > mediaUploadLimit) {
          throw new Error("Invalid private media object");
        }
        return await target.readFile();
      } finally { await target.close(); }
    },
    async remove(id) {
      try { await unlink(objectPath(id)); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    },
  };
}

/** Use only the caller's already-authorized transaction, never a second pool.
 * The object inventory is committed before replace; bytes and activation then
 * commit atomically. Published snapshots retain independent copies. */
export function databaseMediaStorage(): PrivateMediaStorage {
  function executor(id: string, tx?: SqlExecutor): SqlExecutor {
    if (!mediaIdPattern.test(id) || !tx) throw new Error("Invalid media transaction or identifier");
    return tx;
  }
  return {
    async put(id, bytes, tx) {
      const db = executor(id, tx);
      if (bytes.byteLength < 1 || bytes.byteLength > mediaUploadLimit) throw new Error("Invalid private media size");
      const result = await db.query(`INSERT INTO ff_organizer_dispatch.ff_campaign_media_objects (asset_id, bytes)
        SELECT id, $2::bytea FROM ff_organizer_dispatch.ff_campaign_media_assets
        WHERE id=$1 AND state='pending' AND byte_size=octet_length($2::bytea) RETURNING asset_id`, [id, Buffer.from(bytes)]);
      if (result.rowCount !== 1) throw new Error("Private media reservation unavailable");
    },
    async read(id, tx) {
      const db = executor(id, tx);
      const { rows: [object] } = await db.query<{ bytes: Buffer }>(`SELECT o.bytes FROM ff_organizer_dispatch.ff_campaign_media_objects o
        JOIN ff_organizer_dispatch.ff_campaign_media_assets a ON a.id=o.asset_id
        WHERE o.asset_id=$1 AND a.state='active' AND octet_length(o.bytes)=a.byte_size`, [id]);
      if (!object || object.bytes.byteLength < 1 || object.bytes.byteLength > mediaUploadLimit) throw new Error("Private media object unavailable");
      return object.bytes;
    },
    async remove(id, tx) {
      const db = executor(id, tx);
      await db.query(`DELETE FROM ff_organizer_dispatch.ff_campaign_media_objects o USING ff_organizer_dispatch.ff_campaign_media_assets a
        WHERE o.asset_id=$1 AND a.id=o.asset_id AND (a.state='retired' OR (a.state='pending' AND a.created_at < now()-interval '1 hour'))
        AND NOT EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_media_slots s WHERE s.asset_id=a.id)`, [id]);
    },
  };
}

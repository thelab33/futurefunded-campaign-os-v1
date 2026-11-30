import "server-only";
import { Pool } from "pg";
import { operatorSettings } from "./operator-config";
const globalPool = globalThis as typeof globalThis & { ffOperatorPool?: { url: string; pool: Pool } };
export function operatorDatabase() {
  const settings = operatorSettings();
  if (!settings) throw new Error("Operator access unavailable.");
  if (globalPool.ffOperatorPool && globalPool.ffOperatorPool.url !== settings.databaseUrl) throw new Error("Restart after changing the operator database.");
  if (!globalPool.ffOperatorPool) {
    const pool = new Pool({ connectionString: settings.databaseUrl, max: 3, connectionTimeoutMillis: 5000, statement_timeout: 10000 });
    pool.on("error", () => console.error("Platform operator database unavailable."));
    globalPool.ffOperatorPool = { url: settings.databaseUrl, pool };
  }
  return globalPool.ffOperatorPool.pool;
}

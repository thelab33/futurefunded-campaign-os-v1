import "server-only";
import { Pool } from "pg";
import { PostgresTransactionRunner } from "@/server/database/postgres";

let pool: Pool | undefined;
export function getProvisioningDatabase() {
  const url = new URL(process.env.FF_CAMPAIGN_PROVISIONING_DATABASE_URL ?? "");
  if (!["postgres:", "postgresql:"].includes(url.protocol) || url.username !== "ff_campaign_provisioner" ||
      url.searchParams.get("sslmode") !== "verify-full" || url.searchParams.has("options"))
    throw new Error("Provisioning database unavailable");
  if (!pool) {
    pool = new Pool({ connectionString: url.href, max: 2, connectionTimeoutMillis: 5000, statement_timeout: 10000 });
    pool.on("error", () => console.error("Campaign provisioning database unavailable."));
  }
  return new PostgresTransactionRunner(pool);
}

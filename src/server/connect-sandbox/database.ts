import "server-only";
import { getProvisioningDatabase } from "@/server/organizer/provisioning-database";
import { Pool } from "pg";
import { PostgresTransactionRunner } from "@/server/database/postgres";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { hostedConnectOnboardingSettings, type ConnectSandboxSettings } from "./config";
const cache = globalThis as typeof globalThis & { ffLocalConnectOnboardingPool?: { url: string; pool: Pool } };
export function getConnectOnboardingDatabase(settings: ConnectSandboxSettings): PostgresTransactionRunner {
  if (settings.commercialV3) {
    const approved = settings.hostedSlug && hostedConnectOnboardingSettings(settings.hostedSlug);
    if (!approved || !approved.commercialV3 || approved.databaseUrl!==settings.databaseUrl || approved.key!==settings.key || approved.platform!==settings.platform || approved.origin!==settings.origin) throw new Error("Unapproved commercial onboarding database");
    return getProvisioningDatabase();
  }
  if (settings.hostedSlug) {
    const approved = hostedConnectOnboardingSettings(settings.hostedSlug);
    if (!approved || !approved.databaseUrl || approved.databaseUrl !== settings.databaseUrl || approved.origin !== settings.origin || approved.platform !== settings.platform || approved.key !== settings.key) throw new Error("Unapproved hosted onboarding database");
    const url = approved.databaseUrl, u = new URL(url);
    if (cache.ffLocalConnectOnboardingPool && cache.ffLocalConnectOnboardingPool.url !== url) throw new Error("Onboarding database changed; restart required");
    if (!cache.ffLocalConnectOnboardingPool) {
      const pool = new Pool({host:u.hostname,port:5432,database:"futurefunded_staging",user:decodeURIComponent(u.username),password:decodeURIComponent(u.password),ssl:{rejectUnauthorized:true,minVersion:"TLSv1.2",servername:u.hostname},max:2,connectionTimeoutMillis:5000,statement_timeout:15000,idle_in_transaction_session_timeout:60000,options:"-c search_path=pg_catalog"});
      pool.on("error", () => console.error("Connect onboarding database connection failed."));
      cache.ffLocalConnectOnboardingPool = {url,pool};
    }
    return new PostgresTransactionRunner(cache.ffLocalConnectOnboardingPool.pool);
  }
  if (process.env.NODE_ENV === "production") throw new Error("Unapproved hosted onboarding database");
  if (settings.origin !== "http://127.0.0.1:3386") return getOrganizerDispatchDatabase();
  const url = settings.databaseUrl;
  if (!url || !/^postgresql:\/\/ff_connect_onboarding_runtime:[a-f0-9]{64}@127\.0\.0\.1:55473\/futurefunded_v743_studio$/.test(url)) throw new Error("Unapproved local onboarding database");
  if (cache.ffLocalConnectOnboardingPool && cache.ffLocalConnectOnboardingPool.url !== url) throw new Error("Onboarding database changed; restart required");
  if (!cache.ffLocalConnectOnboardingPool) {
    const pool = new Pool({ connectionString: url, max: 2, connectionTimeoutMillis: 5000, statement_timeout: 15000, idle_in_transaction_session_timeout: 60000, options: "-c search_path=pg_catalog" });
    pool.on("error", () => console.error("Connect onboarding database connection failed."));
    cache.ffLocalConnectOnboardingPool = { url, pool };
  }
  return new PostgresTransactionRunner(cache.ffLocalConnectOnboardingPool.pool);
}

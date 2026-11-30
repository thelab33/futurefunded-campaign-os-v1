import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { uuid } from "@/server/connect-payments-sandbox/protocol";
export const receiptRecoveryLifetimeSeconds = 90 * 24 * 60 * 60;
const slugPattern = /^[a-z0-9][a-z0-9-]{1,79}$/;
type Mode = "live" | "test";
type Context = { secret: string; origin: string };
function signature(context: Context, payload: string) {
  return createHmac("sha256", context.secret).update(`ff-receipt-recovery-v1\n${context.origin}\n${payload}`).digest("hex");
}
/** Issue only after browser ownership and a verified ledger/charge lookup. Never use as a checkout cookie. */
export function issueReceiptRecovery(context: Context, mode: Mode, campaign: string, attempt: string, now = Date.now()) {
  if (!slugPattern.test(campaign) || !uuid(attempt)) throw new Error("Invalid receipt reference");
  const expires = Math.floor(now / 1000) + receiptRecoveryLifetimeSeconds;
  const payload = `ffr1.${mode}.${campaign}.${attempt}.${expires}`;
  return `${payload}.${signature(context, payload)}`;
}
export function readReceiptRecovery(context: Context, mode: Mode, code: unknown, now = Date.now()): { campaign: string; attempt: string } | null {
  if (typeof code !== "string" || code.length > 220) return null;
  const parts = code.split(".");
  if (parts.length !== 6) return null;
  const [version, tokenMode, campaign, attempt, expiry, mac] = parts;
  if (version !== "ffr1" || tokenMode !== mode || !slugPattern.test(campaign) || !uuid(attempt) || !/^\d{10}$/.test(expiry) || !/^[a-f0-9]{64}$/.test(mac)) return null;
  const seconds = Math.floor(now / 1000);
  if (Number(expiry) <= seconds || Number(expiry) > seconds + receiptRecoveryLifetimeSeconds) return null;
  const expected = signature(context, parts.slice(0, 5).join("."));
  if (!timingSafeEqual(Buffer.from(mac, "hex"), Buffer.from(expected, "hex"))) return null;
  return { campaign, attempt };
}

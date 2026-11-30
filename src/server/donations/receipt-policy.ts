import "server-only";
import { safeReceiptURL } from "@/domain/campaigns/receipt-url";
export type ReceiptRecord = { id:string; state:string; verified_at:Date|null; amount_cents:number; gross_cents:number; payment_intent_id:string|null; charge_id:string|null };
export function receiptEligible(row:ReceiptRecord|null): row is ReceiptRecord & {charge_id:string;payment_intent_id:string} {
  return Boolean(row && row.verified_at && Number.isFinite(new Date(row.verified_at).getTime()) && ["paid","refunded","disputed"].includes(row.state) &&
    Number.isSafeInteger(row.amount_cents) && row.amount_cents >= 100 && row.amount_cents <= 1000000 && row.gross_cents === row.amount_cents &&
    row.charge_id && /^ch_[A-Za-z0-9]+$/.test(row.charge_id) && row.payment_intent_id && /^pi_[A-Za-z0-9]+$/.test(row.payment_intent_id));
}
export function verifiedReceiptURL(row:ReceiptRecord, value:unknown, live:boolean):string|null {
  if(!receiptEligible(row) || !value || typeof value!=="object") return null;
  const charge = value as Record<string,unknown>;
  if(charge.object!=="charge" || charge.id!==row.charge_id || charge.payment_intent!==row.payment_intent_id ||
     charge.livemode!==live || charge.paid!==true || charge.captured!==true || charge.currency!=="usd" ||
     charge.amount!==row.amount_cents || charge.amount_captured!==row.amount_cents) return null;
  return safeReceiptURL(charge.receipt_url);
}

import "server-only";
import type { LiveCheckoutSettings } from "./config";
import { stripeRequest, verifyAccount } from "./stripe";

export type ChargeAccountingRow = { charge_id: string | null; gross_cents: number; refunded_cents: number };
export type ChargeAccounting = { scope: "recent-original-charges"; count: number; grossCents: number; feeCents: number; netCents: number; observedAt: string };
const chargeId = /^ch_[A-Za-z0-9]+$/;
const transactionId = /^txn_[A-Za-z0-9]+$/;
const cents = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value);

type Charge = { id: string; object: string; livemode: boolean; paid: boolean; captured: boolean; currency: string; amount: number; amount_refunded: number; balance_transaction: unknown };
type BalanceTransaction = { id: string; object: string; source: string; currency: string; type: string; amount: number; fee: number; net: number; status: string; exchange_rate: number | null };

/** Read-only original charge accounting; never represents a payout or a current balance. */
export async function readOriginalChargeAccounting(settings: LiveCheckoutSettings, rows: ChargeAccountingRow[]): Promise<ChargeAccounting> {
  if (rows.length > 10) throw new Error("Charge accounting sample exceeds limit");
  const ids = new Set<string>();
  for (const row of rows) {
    if (!row.charge_id || !chargeId.test(row.charge_id) || ids.has(row.charge_id) || !cents(row.gross_cents) || row.gross_cents < 100 || row.gross_cents > 1000000 || !cents(row.refunded_cents) || row.refunded_cents < 0 || row.refunded_cents > row.gross_cents) throw new Error("Invalid charge accounting input");
    ids.add(row.charge_id);
  }
  await verifyAccount(settings);
  const values = await Promise.all(rows.map(async row => {
    const charge = await stripeRequest<Charge>(settings, "/v1/charges/" + encodeURIComponent(row.charge_id!) + "?expand%5B%5D=balance_transaction");
    if (charge.object !== "charge" || charge.id !== row.charge_id || charge.livemode !== true || charge.paid !== true || charge.captured !== true || charge.currency !== "usd" || charge.amount !== row.gross_cents || charge.amount_refunded !== row.refunded_cents) throw new Error("Charge accounting mismatch");
    const bt = charge.balance_transaction as BalanceTransaction | null;
    if (!bt || typeof bt !== "object" || bt.object !== "balance_transaction" || !transactionId.test(bt.id) || bt.source !== charge.id || bt.currency !== "usd" || !["charge", "payment"].includes(bt.type) || !["available", "pending"].includes(bt.status) || bt.exchange_rate !== null || bt.amount !== charge.amount || !cents(bt.fee) || bt.fee < 0 || bt.fee > bt.amount || !cents(bt.net) || bt.net !== bt.amount - bt.fee) throw new Error("Balance transaction accounting unavailable or inconsistent");
    return { id: bt.id, gross: bt.amount, fee: bt.fee, net: bt.net };
  }));
  if (new Set(values.map(v => v.id)).size !== values.length) throw new Error("Duplicate balance transaction");
  return { scope: "recent-original-charges", count: values.length, grossCents: values.reduce((n,v)=>n+v.gross,0), feeCents: values.reduce((n,v)=>n+v.fee,0), netCents: values.reduce((n,v)=>n+v.net,0), observedAt: new Date().toISOString() };
}

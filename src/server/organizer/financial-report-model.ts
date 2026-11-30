export type LedgerRow = { id: string; state: string; amount_cents: number; gross_cents: number; refunded_cents: number; disputed_cents: number; verified_at: Date | string | null };
export function projectLedger(rows: LedgerRow[], reference: (id: string) => string) {
  if (rows.length > 500) throw new Error("Reporting limit exceeded");
  const seen = new Set<string>();
  const transactions = rows.map(r => {
    const values = [r.amount_cents,r.gross_cents,r.refunded_cents,r.disputed_cents];
    if (!values.every(v => Number.isSafeInteger(v) && v >= 0) || r.amount_cents < 100 || r.amount_cents > 1000000 || seen.has(r.id) || !/^[0-9a-f-]{36}$/i.test(r.id)) throw new Error("Invalid ledger record");
    seen.add(r.id);
    const remaining = r.gross_cents-r.refunded_cents-r.disputed_cents;
    if (remaining < 0 || (r.gross_cents !== 0 && r.gross_cents !== r.amount_cents) || (r.gross_cents > 0 && (!r.verified_at || !Number.isFinite(new Date(r.verified_at).getTime())))) throw new Error("Invalid ledger amounts");
    const valid = r.gross_cents === 0 ? ["pending","expired","failed"].includes(r.state) && r.refunded_cents===0 && r.disputed_cents===0 : r.state==="paid" ? remaining>0 && r.disputed_cents===0 : r.state==="refunded" ? remaining===0 && r.disputed_cents===0 : r.state==="disputed" && r.disputed_cents>0;
    if (!valid) throw new Error("Invalid ledger state");
    const ref = reference(r.id);
    if (!/^[0-9a-f]{16}$/.test(ref)) throw new Error("Invalid reporting reference");
    return {reference:ref,state:r.state,currency:"usd" as const,requestedCents:r.amount_cents,grossCents:r.gross_cents,refundedCents:r.refunded_cents,disputedCents:r.disputed_cents,remainingPrincipalCents:remaining};
  });
  const sum = (k: "grossCents"|"refundedCents"|"disputedCents"|"remainingPrincipalCents") => transactions.reduce((n,r)=>n+r[k],0);
  return {transactions,totals:{attempts:transactions.length,successfulPayments:transactions.filter(r=>r.grossCents>0).length,retainedContributions:transactions.filter(r=>r.remainingPrincipalCents>0).length,fullyRefunded:transactions.filter(r=>r.state==="refunded").length,expired:transactions.filter(r=>r.state==="expired").length,grossCents:sum("grossCents"),refundedCents:sum("refundedCents"),disputedCents:sum("disputedCents"),remainingPrincipalCents:sum("remainingPrincipalCents")}};
}
export function ledgerCSV(report: ReturnType<typeof projectLedger>) {
  const fields = ["reference","state","currency","requestedCents","grossCents","refundedCents","disputedCents","remainingPrincipalCents"] as const;
  return [fields.join(","),...report.transactions.map(row=>fields.map(k=>String(row[k])).join(","))].join("\r\n")+"\r\n";
}

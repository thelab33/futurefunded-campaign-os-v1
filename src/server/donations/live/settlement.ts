import "server-only";
import type { LiveCheckoutSettings } from "./config";
import { stripeRequest, verifyAccount } from "./stripe";

const integer = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);
const payoutId = /^po_[A-Za-z0-9]+$/;
const transactionId = /^txn_[A-Za-z0-9]+$/;
type Amount = {currency:string;amount:number};
type Payout = {id:string;object:string;livemode:boolean;currency:string;amount:number;status:string;automatic:boolean;reconciliation_status:string;balance_transaction:string|null;arrival_date:number};
type Transaction = {id:string;object:string;currency:string;amount:number;fee:number;net:number;type:string;source:string|null};
type List<T> = {object:string;has_more:boolean;data:T[]};
export type Settlement = {scope:"provider-account";availableCents:number;pendingCents:number;observedAt:string;morePayouts:boolean;payouts:{reference:string;amountCents:number;status:string;reconciliation:"matched"|"unavailable"|"mismatch";transactionCount:number|null}[]};

/** Account-wide balances must be explicitly approved for this campaign/account pair. */
export function settlementScopeApproved(slug:string,account:string,env:NodeJS.ProcessEnv=process.env):boolean {
  if(env.FF_PRODUCTION_SETTLEMENT_ENABLED!=="1" || !/^acct_[A-Za-z0-9]+$/.test(account)) return false;
  try {
    const scope: unknown=JSON.parse(env.FF_PRODUCTION_SETTLEMENT_ACCOUNT_SCOPE??"");
    if(!scope || typeof scope!=="object" || Array.isArray(scope) || !Object.hasOwn(scope,slug)) return false;
    const entries=Object.entries(scope);
    return entries.length<=100 && entries.every(([key,value])=>/^[a-z0-9][a-z0-9-]{1,79}$/.test(key)&&typeof value==="string"&&/^acct_[A-Za-z0-9]+$/.test(value)) && (scope as Record<string,unknown>)[slug]===account;
  } catch {return false;}
}
function usd(rows:Amount[]):number {
  if(!Array.isArray(rows)||rows.some(row=>!row||typeof row.currency!=="string"||!integer(row.amount))) throw Error("Invalid provider balance");
  const matches=rows.filter(row=>row.currency==="usd");
  if(matches.length!==1) throw Error("USD balance unavailable or ambiguous");
  return matches[0].amount;
}
function validPayout(p:Payout):boolean {
  return Boolean(p && p.object==="payout" && typeof p.id==="string" && payoutId.test(p.id) && p.livemode===true && p.currency==="usd" && integer(p.amount) && p.amount>0 && integer(p.arrival_date) && typeof p.automatic==="boolean" && ["paid","pending","in_transit","canceled","failed"].includes(p.status));
}
async function reconcile(s:LiveCheckoutSettings,p:Payout):Promise<Settlement["payouts"][number]> {
  const result: Settlement["payouts"][number]={reference:p.id,amountCents:p.amount,status:p.status,reconciliation:"unavailable",transactionCount:null};
  if(!p.automatic || p.status!=="paid" || p.reconciliation_status!=="completed" || typeof p.balance_transaction!=="string" || !transactionId.test(p.balance_transaction)) return result;
  // Bounded read: incomplete lists never produce a matched reconciliation.
  const seen=new Set<string>(); let total=0, count=0, cursor="";
  for(let page=0;page<2;page++) {
    const q=new URLSearchParams({payout:p.id,limit:"100"}); if(cursor) q.set("starting_after",cursor);
    const list=await stripeRequest<List<Transaction>>(s,"/v1/balance_transactions?"+q.toString());
    if(list.object!=="list" || typeof list.has_more!=="boolean" || !Array.isArray(list.data) || list.data.length>100 || (!list.data.length && list.has_more)) throw Error("Invalid payout transaction list");
    for(const row of list.data) {
      if(!row || row.object!=="balance_transaction" || typeof row.id!=="string" || !transactionId.test(row.id) || seen.has(row.id) || row.currency!=="usd" || !integer(row.amount) || !integer(row.fee) || !integer(row.net) || row.net!==row.amount-row.fee) throw Error("Invalid payout transaction");
      seen.add(row.id);
      // The outgoing payout itself is not an underlying contribution/adjustment.
      if(row.id===p.balance_transaction && row.source===p.id && row.type==="payout") continue;
      if(row.type==="payout" || row.source===p.id) throw Error("Unexpected payout movement");
      count++; total+=row.net; if(!integer(total)) throw Error("Payout sum overflow");
    }
    if(!list.has_more) {
      // Re-read payout state; a paid notification is not permanent proof of bank settlement.
      const current=await stripeRequest<Payout>(s,"/v1/payouts/"+encodeURIComponent(p.id));
      if(!validPayout(current)||current.id!==p.id||current.amount!==p.amount||current.balance_transaction!==p.balance_transaction||current.automatic!==true) throw Error("Payout identity changed");
      if(current.status!=="paid"||current.reconciliation_status!=="completed") return {...result,status:current.status};
      return {...result,reconciliation:total===p.amount?"matched":"mismatch",transactionCount:count};
    }
    cursor=list.data[list.data.length-1].id;
  }
  return result;
}
/** Read only. Account scope, not campaign proceeds or a bank statement. */
export async function readProviderSettlement(s:LiveCheckoutSettings):Promise<Settlement> {
  await verifyAccount(s);
  const [balance,list]=await Promise.all([
    stripeRequest<{object:string;livemode:boolean;available:Amount[];pending:Amount[]}>(s,"/v1/balance"),
    stripeRequest<List<Payout>>(s,"/v1/payouts?limit=3")
  ]);
  if(balance.object!=="balance"||balance.livemode!==true||list.object!=="list"||typeof list.has_more!=="boolean"||!Array.isArray(list.data)||list.data.length>3||!list.data.every(validPayout)||new Set(list.data.map(p=>p.id)).size!==list.data.length) throw Error("Invalid provider settlement snapshot");
  const availableCents=usd(balance.available),pendingCents=usd(balance.pending);
  const payouts=await Promise.all(list.data.map(p=>reconcile(s,p)));
  return {scope:"provider-account",availableCents,pendingCents,observedAt:new Date().toISOString(),morePayouts:list.has_more,payouts};
}

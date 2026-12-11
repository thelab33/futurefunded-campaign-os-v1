export class ConnectSandboxError extends Error {
  providerHTTP?: number;
  providerCode?: string;
  providerRequestId?: string;
  constructor(public status: number, public code: string, message: string) { super(message); }
}
export const validSlug = (v: string) => /^[a-z0-9][a-z0-9-]{1,79}$/.test(v);
export function requireOwner(principal: { role: string; actor: { subject: string } } | null) {
  if (!principal || principal.role !== "owner" || !/^emailsha256:[a-f0-9]{64}$/.test(principal.actor.subject)) throw new ConnectSandboxError(403, "owner_required", "Organization owner access required.");
  return principal;
}
export function validateOnboardInput(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).length !== 1 || (value as {action?: unknown}).action !== "onboard") throw new ConnectSandboxError(400, "invalid_request", "Use the Stripe setup button.");
}
export function safeOnboardingURL(value: unknown): value is string {
  try { if (typeof value !== "string") return false; const u = new URL(value); return u.protocol === "https:" && (u.hostname === "accounts.stripe.com" || u.hostname === "connect.stripe.com") && !u.port && !u.username && !u.password; } catch { return false; }
}
export type StripeConnectedAccount = {id:string;object:string;livemode?:boolean;closed?:boolean;applied_configurations?:string[];identity?:{country?:string};metadata?:Record<string,string>|null;dashboard?:string;defaults?:{responsibilities?:{fees_collector?:string;losses_collector?:string;requirements_collector?:string}};configuration?:{merchant?:{capabilities?:{card_payments?:{status?:string};stripe_balance?:{payouts?:{status?:string}}}}};requirements?:{entries?:{awaiting_action_from?:string;minimum_deadline?:{status?:string}}[];summary?:{minimum_deadline?:{status?:string}}}};
export function verifyConnectedAccountForMode(account:StripeConnectedAccount,expected:{id?:string;organization:string;platform:string;reservation:string},mode:"sandbox"|"live"){
  if (mode !== "sandbox" && mode !== "live") throw new ConnectSandboxError(409,"account_mismatch","Unsupported account mode.");
  if(account.object!=="v2.core.account"||account.livemode!==(mode==="live")||account.closed===true||!/^acct_[A-Za-z0-9]+$/.test(account.id)||(expected.id&&account.id!==expected.id)||account.id===expected.platform||account.identity?.country?.toUpperCase()!=="US"||!account.applied_configurations?.includes("merchant")||account.metadata?.ff_mode!==mode||account.metadata.ff_organization!==expected.organization||account.metadata.ff_platform!==expected.platform||account.metadata.ff_reservation!==expected.reservation||account.dashboard!=="full"||account.defaults?.responsibilities?.fees_collector!=="stripe"||account.defaults.responsibilities.losses_collector!=="stripe"||account.defaults.responsibilities.requirements_collector!=="stripe")throw new ConnectSandboxError(409,"account_mismatch","Stripe account could not be verified for this organization.");
  const entries=account.requirements?.entries;
  const known=Array.isArray(entries)&&entries.every(e=>["currently_due","past_due","eventually_due"].includes(e.minimum_deadline?.status??"")&&["stripe","user"].includes(e.awaiting_action_from??""));
  const due=known?entries!.filter(e=>["currently_due","past_due"].includes(e.minimum_deadline!.status!)).length:null;
  const pending=known?entries!.filter(e=>e.awaiting_action_from==="stripe").length:null;
  const summaryDue=["currently_due","past_due"].includes(account.requirements?.summary?.minimum_deadline?.status??"");
  const capabilities=account.configuration?.merchant?.capabilities;
  return {ready:known&&due===0&&pending===0&&!summaryDue&&capabilities?.card_payments?.status==="active"&&capabilities?.stripe_balance?.payouts?.status==="active",requirementsDue:due,pendingVerification:pending};
}

/** Existing sandbox callers remain strictly test-only. */
export function verifyConnectedAccount(account:StripeConnectedAccount,expected:{id?:string;organization:string;platform:string;reservation:string}){
  return verifyConnectedAccountForMode(account,expected,"sandbox");
}

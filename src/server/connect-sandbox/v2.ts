export const CONNECT_API_VERSION = "2026-10-28.endive";
export const ACCOUNT_INCLUDES = ["configuration.merchant", "defaults", "identity", "requirements"];
export function accountRetrievePath(id: string) {
  if (!/^acct_[A-Za-z0-9]+$/.test(id)) throw new Error("Invalid connected account reference");
  const query = new URLSearchParams(); ACCOUNT_INCLUDES.forEach((value,index)=>query.set(`include[${index}]`,value));
  return "/v2/core/accounts/" + encodeURIComponent(id) + "?" + query.toString();
}
export function accountCreateBody(organization: string, platform: string, reservation: string) {
  return {identity:{country:"us"},dashboard:"full",configuration:{merchant:{capabilities:{card_payments:{requested:true}}}},defaults:{responsibilities:{fees_collector:"stripe",losses_collector:"stripe"}},metadata:{ff_mode:"sandbox",ff_organization:organization,ff_platform:platform,ff_reservation:reservation},include:[...ACCOUNT_INCLUDES]};
}
export function accountLinkBody(account: string, origin: string, slug: string) {
  return {account,use_case:{type:"account_onboarding",account_onboarding:{configurations:["merchant"],return_url:`${origin}/organizer/${slug}/stripe?returned=1`,refresh_url:`${origin}/organizer/${slug}/stripe?refresh=1`,collection_options:{fields:"currently_due",future_requirements:"omit"}}}};
}
export function nextAccountPage(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== "string") throw new Error("Incomplete account pagination");
  const u=new URL(value,"https://api.stripe.com");
  if(u.protocol!=="https:"||u.hostname!=="api.stripe.com"||u.port||u.username||u.password||u.hash||u.pathname!=="/v2/core/accounts")throw new Error("Invalid account pagination");
  return u.pathname+u.search;
}

import { donationRuntime, hostedSandboxCheckoutAllowed } from "./runtime-policy";
import "server-only";
import {getCampaign} from "@/data/campaigns";
import {resolvePublicCampaign} from "@/server/campaigns/public-resolution";
import type {CheckoutMode,FundingSource,PublicGivingDetails} from "@/domain/campaigns/payment-presentation";
import {testCheckoutContext} from "./store";
import {liveCheckoutContext, type LiveCheckoutBlocker} from "./live/store";
export type CampaignCheckout = {ready:boolean;mode:CheckoutMode;funding:{source:FundingSource;raised:number;gifts:number}|null;details:PublicGivingDetails|null;blocker?:LiveCheckoutBlocker};
export async function campaignCheckoutContext(slug:string):Promise<CampaignCheckout>{
  const closed: CampaignCheckout = {ready:false,mode:"preview",funding:null,details:null};
  const mode=donationRuntime();
  if(mode==="preview")return closed;
  // A persistent publication is the authority for independent campaigns. Do not
  // route new tenants through either of the single-account legacy engines.
  if(mode!=="hosted-connect"&&mode!=="live"&&!getCampaign(slug))return closed;
  const resolved=await resolvePublicCampaign(slug);
  if(resolved.state!=="published")return closed;
  const campaign=resolved.campaign;
  if(mode==="hosted-connect"&&(!resolved.persisted||!hostedSandboxCheckoutAllowed(slug)))return closed;
  if(mode==="live"){
    if(slug!=="connect-atx-elite"&&!resolved.persisted)return closed;
    const context=await liveCheckoutContext(slug);
    const ready=context.ready&&campaign.capabilities.donations;
    return {ready,mode:ready?"live":"preview",funding:context.funding?{...context.funding,source:"live_payment_ledger"}:null,details:context.details??null,...(context.blocker?{blocker:context.blocker}:{})};
  }
  const context=(mode==="local-connect"||mode==="hosted-connect")?await (await import("@/server/connect-payments-sandbox/store")).testCheckoutContext(slug):await testCheckoutContext(slug);
  const ready=context.ready&&campaign.capabilities.donations;
  return {ready,mode:ready?"test":"preview",funding:context.funding?{...context.funding,source:"test_payment_ledger"}:null,details:null};
}

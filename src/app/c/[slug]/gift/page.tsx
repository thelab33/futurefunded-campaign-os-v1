import { cookies } from "next/headers";
import { baseSettings } from "@/server/connect-payments-sandbox/config";
import { ownsCookie as ownsConnectCookie } from "@/server/connect-payments-sandbox/protocol";
import { liveCheckoutSettings } from "@/server/donations/live/config";
import { ownsCookie as ownsLiveCookie } from "@/server/donations/live/protocol";
import { donationRuntime } from "@/server/donations/runtime-policy";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolvePublicCampaign } from "@/server/campaigns/public-resolution";
import { uuid } from "@/server/donations/protocol";
import { campaignGiftReviewCopy } from "@/components/campaign/campaign-gift-review-copy";
import { GiftReturn } from "@/components/campaign/checkout/GiftReturn";
import { publicGivingDetails } from "@/server/donations/live/public";
export const dynamic='force-dynamic';
export const metadata:Metadata={referrer:"no-referrer",title:'Gift confirmation · FutureFunded',robots:{index:false,follow:false}};
export default async function GiftReturnPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{attempt?:string;state?:string}>}){
  const {slug}=await params, result=await resolvePublicCampaign(slug), query=await searchParams;
  const mode=donationRuntime();
  if(mode==="preview")notFound();
  if(result.state!=="published"){
    // No public or draft organization data on this private confirmation fallback.
    if(!uuid(query.attempt)||! /^[a-z0-9][a-z0-9-]{1,79}$/.test(slug))notFound();
    const jar=await cookies();
    const direct=mode==="live"?liveCheckoutSettings(false):null;
    const base=mode==="hosted-connect"||mode==="local-connect"?baseSettings():null;
    const owned=direct?ownsLiveCookie(jar.get(direct.origin.startsWith("https:")?"__Host-ff_live_gift":"ff_local_canonical_test_gift")?.value,direct,query.attempt)&&!!(await (await import("@/server/donations/live/connected-runtime")).liveAttemptSettings(direct,slug,query.attempt).catch(()=>null)):base?ownsConnectCookie(jar.get("ff_connect_test_gift")?.value,base,query.attempt):false;
    if(!owned)notFound();
    return <GiftReturn mode={mode==="live"&&process.env.FF_PAYMENT_MODE!=="test"?"live":"test"} key={slug+query.attempt} slug={slug} organization="FutureFunded" campaignAvailable={false} receiptEnabled attempt={query.attempt} cancelled={query.state==='cancelled'}/>;
  }
  if(
    (slug!=="connect-atx-elite"&&((mode!=="hosted-connect"&&mode!=="live")||!result.persisted)))notFound();
  const { campaign } = result;
  return <GiftReturn mode={mode==="live"&&process.env.FF_PAYMENT_MODE!=="test"?"live":"test"} key={slug+String(query.attempt??'')} slug={slug} organization={campaign.organization} fundLabel={campaignGiftReviewCopy(campaign).fundLabel} receiptEnabled={mode==="live"||mode==="hosted-connect"||mode==="local-connect"} supportEmail={mode==="live"?(slug==="connect-atx-elite"?publicGivingDetails()?.supportEmail:(await (await import("@/server/organizer/campaign-trust")).readApprovedTrust(slug).catch(()=>null))?.supportEmail):null} attempt={uuid(query.attempt)?query.attempt:null} cancelled={query.state==='cancelled'}/>;
}

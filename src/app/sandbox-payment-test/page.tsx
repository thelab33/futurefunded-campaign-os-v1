import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { fixtureEnabled, fixtureSlug, fixtureCampaign } from "@/server/connect-payments-sandbox/test-fixture";
import { testCheckoutContext } from "@/server/connect-payments-sandbox/store";
import { connectAtxElite } from "@/data/campaigns/connect-atx-elite";
import { toCampaignPresentationV1 } from "@/server/campaigns/presentation-adapter";
import { CampaignExperience } from "@/components/campaign/CampaignExperience";
import { GiftReturn } from "@/components/campaign/checkout/GiftReturn";
import { uuid } from "@/server/donations/protocol";
export const dynamic="force-dynamic";
export const metadata={title:"FutureFunded · Payment qualification",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({searchParams}:{searchParams:Promise<{attempt?:string;state?:string}>}) {
 if(!fixtureEnabled()||(await headers()).get("host")!=="127.0.0.1:3386")notFound();
 const query=await searchParams, source=fixtureCampaign(fixtureSlug);if(!source)notFound();
 if(query.attempt!==undefined){if(!uuid(query.attempt))notFound();return <GiftReturn slug={fixtureSlug} organization={source.organization} attempt={query.attempt} cancelled={query.state==="cancelled"} mode="test" receiptEnabled campaignPath="/sandbox-payment-test"/>;}
 const campaign={...connectAtxElite,slug:fixtureSlug,organization:source.organization,publicInformation:undefined,sponsorship:undefined,capabilities:{...connectAtxElite.capabilities,sponsorships:false},publicPage:{...connectAtxElite.publicPage,nameplateHighlight:undefined},raised:0,supporters:0};
 const context=await testCheckoutContext(fixtureSlug);
 const presentation=toCampaignPresentationV1(campaign,{checkoutReady:context.ready,checkoutMode:"test",canonicalUrl:null,purposes:[],funding:context.funding?{...context.funding,source:"test_payment_ledger"}:null});
 return <>{context.funding&&<p style={{padding:"8px 24px",fontFamily:"system-ui"}}>Verified test ledger · Net principal ${context.funding.raised.toFixed(2)} · {context.funding.gifts} retained test contributions. No live fundraising totals.</p>}<p role="status" style={{padding:"12px 24px",background:"#151918",color:"white",fontFamily:"system-ui"}}>Test mode — no real money collected. Authorized test recipient; separate from Connect ATX Elite fundraising. {context.ready?"Test recipient ready.":"Test recipient not ready."}</p><CampaignExperience campaign={campaign} presentation={presentation} returned={false} cancelled={false} newsletterConfigured={false}/></>;
}

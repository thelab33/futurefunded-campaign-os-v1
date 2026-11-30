import type { Metadata } from "next";
import { campaignMetadataOrigin, campaignPublicMetadata } from "@/server/campaigns/public-metadata";
import { notFound } from "next/navigation";
import { CampaignExperience } from "@/components/campaign/CampaignExperience";
import { proofCampaign, proofIds, type ProofId } from "@/components/campaign/brand-proof/fixtures";
import { toCampaignPresentationV1 } from "@/server/campaigns/presentation-adapter";
import styles from "./proof.module.css";

export const dynamic = "force-dynamic";
export async function generateMetadata({params}: {params:Promise<{fixture:string}>}): Promise<Metadata> {
  if(process.env.NODE_ENV!=="development")notFound();
  const {fixture}=await params;if(!proofIds.includes(fixture as ProofId))notFound();
  return campaignPublicMetadata(proofCampaign(fixture as ProofId),null,await campaignMetadataOrigin(true),`/brand-proof/${fixture}/social-image`);
}
export default async function BrandProof({params}: {params: Promise<{fixture: string}>}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const {fixture}=await params;
  if (!proofIds.includes(fixture as ProofId)) notFound();
  const campaign=proofCampaign(fixture as ProofId);
  const presentation=toCampaignPresentationV1(campaign,{checkoutReady:false,checkoutMode:"preview",canonicalUrl:null,purposes:[]});
  return <>
    <aside className={styles.notice} aria-label="Fictional branding proof">
      <strong>Fictional branding proof · Preview only</strong>
      <span>Illustrations and figures are sample data. No gifts are accepted.</span>
      <nav aria-label="Choose demo organization">{proofIds.map(id=><a key={id} href={`/brand-proof/${id}`} aria-current={id===fixture?"page":undefined}>{id}</a>)}</nav>
    </aside>
    <CampaignExperience key={fixture} campaign={campaign} presentation={presentation} returned={false} cancelled={false} newsletterConfigured={false}/>
  </>;
}

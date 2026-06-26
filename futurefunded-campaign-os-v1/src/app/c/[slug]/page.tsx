import type { Metadata } from "next";
import { CampaignOS } from "../../../components/campaign/CampaignOS";
import { getCampaign } from "../../../lib/campaign";
import { withVerifiedLedgerTotals } from "../../../lib/campaign-verified-totals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

type PageProps = {
  params: Promise<{ slug: string }> | { slug: string };
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const campaign = getCampaign(slug);

  return {
    title: `${campaign.teamName} — FutureFunded Campaign OS`,
    description: campaign.description,
    openGraph: {
      title: `${campaign.teamName} — FutureFunded Campaign OS`,
      description: campaign.description,
      url: campaign.publicUrl,
      siteName: "FutureFunded",
      type: "website",
    },
  };
}

export default async function CampaignPage({ params }: PageProps) {
  const { slug } = await params;
  const campaign = getCampaign(slug);

  const verifiedCampaign = await withVerifiedLedgerTotals(campaign);

  return <CampaignOS campaign={verifiedCampaign} />;
}

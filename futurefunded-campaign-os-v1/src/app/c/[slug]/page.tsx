import type { Metadata } from "next";
import { CampaignOS } from "@/components/campaign/CampaignOS";
import { getCampaign } from "@/lib/campaign";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const campaign = getCampaign(slug);

  return {
    title: `${campaign.orgName} — ${campaign.title} ${campaign.accent}`,
    description: campaign.subtitle,
    alternates: { canonical: campaign.publicUrl },
    openGraph: {
      title: `${campaign.orgName} — ${campaign.title} ${campaign.accent}`,
      description: campaign.subtitle,
      url: campaign.publicUrl,
      siteName: "FutureFunded",
      type: "website",
    },
  };
}

export default async function CampaignPage({ params }: PageProps) {
  const { slug } = await params;
  const campaign = getCampaign(slug);
  return <CampaignOS campaign={campaign} />;
}

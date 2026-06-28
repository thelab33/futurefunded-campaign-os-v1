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

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const campaignUrl = `https://getfuturefunded.com/c/${slug}`
  const title = "Connect ATX Elite — FutureFunded Campaign OS"
  const description =
    "A verified youth basketball campaign operating system for families, sponsors, and supporters helping cover gym time, tournament fees, meals, gear, and travel."
  const imageUrl = "https://getfuturefunded.com/og/connect-atx-elite.svg"

  return {
    title,
    description,
    alternates: {
      canonical: campaignUrl,
    },
    openGraph: {
      title,
      description,
      type: "website",
      url: campaignUrl,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: "Connect ATX Elite FutureFunded campaign preview",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  }
}


export default async function CampaignPage({ params }: PageProps) {
  const { slug } = await params;
  const campaign = getCampaign(slug);

  const verifiedCampaign = await withVerifiedLedgerTotals(campaign);

  return <CampaignOS campaign={verifiedCampaign} />;
}

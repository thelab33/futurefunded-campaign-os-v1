import type { Metadata } from "next";
import { CampaignOS } from "../../../components/campaign/CampaignOS";
import { getCampaign } from "../../../lib/campaign";
import { withVerifiedLedgerTotals } from "../../../lib/campaign-verified-totals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const siteUrl = "https://getfuturefunded.com";
const defaultCampaignSlug = "connect-atx-elite";
const defaultCampaignName = "Connect ATX Elite";
const defaultCampaignTitle = `${defaultCampaignName} — FutureFunded Campaign OS`;
const defaultCampaignDescription =
  "A verified youth basketball campaign operating system for families, sponsors, and supporters helping cover gym time, tournament fees, meals, gear, and travel.";

type RouteParams = {
  slug: string;
};

type CampaignPageProps = {
  params: Promise<RouteParams>;
};

function campaignUrlFor(slug: string) {
  return `${siteUrl}/c/${encodeURIComponent(slug)}`;
}

function readableNameFromSlug(slug: string) {
  if (slug === defaultCampaignSlug) {
    return defaultCampaignName;
  }

  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function campaignTitleFor(slug: string) {
  const campaignName = readableNameFromSlug(slug);
  return `${campaignName} — FutureFunded Campaign OS`;
}

function campaignDescriptionFor(slug: string) {
  if (slug === defaultCampaignSlug) {
    return defaultCampaignDescription;
  }

  const campaignName = readableNameFromSlug(slug);

  return `${campaignName} runs on FutureFunded: premium crowdfunding campaign pages, sponsor-ready packages, donor checkout, QR/share tools, reporting, and launch workflows in one trusted system.`;
}

function campaignOgImageFor(slug: string) {
  if (slug === defaultCampaignSlug) {
    return `${siteUrl}/og/connect-atx-elite.svg`;
  }

  return `${siteUrl}/og/futurefunded-campaign.svg`;
}

function campaignJsonLdFor(slug: string) {
  const campaignName = readableNameFromSlug(slug);
  const url = campaignUrlFor(slug);

  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: campaignTitleFor(slug),
    url,
    description: campaignDescriptionFor(slug),
    isPartOf: {
      "@type": "WebSite",
      name: "FutureFunded",
      url: siteUrl,
    },
    about: {
      "@type": "FundraisingCampaign",
      name: campaignName,
      description: campaignDescriptionFor(slug),
      url,
    },
    audience: {
      "@type": "Audience",
      audienceType:
        "Families, donors, local sponsors, youth teams, schools, clubs, nonprofits, and community supporters",
    },
    provider: {
      "@type": "Organization",
      name: "FutureFunded",
      url: siteUrl,
    },
  };
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export async function generateMetadata({ params }: CampaignPageProps): Promise<Metadata> {
  const { slug } = await params;

  const title = campaignTitleFor(slug);
  const description = campaignDescriptionFor(slug);
  const campaignUrl = campaignUrlFor(slug);
  const imageUrl = campaignOgImageFor(slug);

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
      siteName: "FutureFunded",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `${readableNameFromSlug(slug)} FutureFunded campaign preview`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}

export default async function CampaignPage({ params }: CampaignPageProps) {
  const { slug } = await params;
  const campaign = getCampaign(slug);
  const verifiedCampaign = await withVerifiedLedgerTotals(campaign);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(campaignJsonLdFor(slug)),
        }}
      />
      <CampaignOS campaign={verifiedCampaign} />
    </>
  );
}

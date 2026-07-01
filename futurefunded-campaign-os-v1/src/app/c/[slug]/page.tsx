import type { Metadata } from "next";
import { CampaignOS } from "../../../components/campaign/CampaignOS";
import { getCampaign } from "../../../lib/campaign";
import { withVerifiedLedgerTotals } from "../../../lib/campaign-verified-totals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const siteUrl = "https://getfuturefunded.com";
const siteName = "FutureFunded";
const productName = "FutureFunded Campaign OS";
const defaultCampaignSlug = "connect-atx-elite";
const defaultCampaignName = "Connect ATX Elite";

const defaultCampaignDescription =
  "A verified youth basketball fundraising campaign for families, sponsors, and supporters helping cover gym time, tournament fees, meals, gear, and travel.";

type RouteParams = {
  slug: string;
};

type CampaignPageProps = {
  params: Promise<RouteParams>;
};

function normalizeSlug(slug: string) {
  return slug.trim().toLowerCase();
}

function campaignUrlFor(slug: string) {
  return `${siteUrl}/c/${encodeURIComponent(normalizeSlug(slug))}`;
}

function readableNameFromSlug(slug: string) {
  const normalizedSlug = normalizeSlug(slug);

  if (normalizedSlug === defaultCampaignSlug) {
    return defaultCampaignName;
  }

  return normalizedSlug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function campaignTitleFor(slug: string) {
  const campaignName = readableNameFromSlug(slug);
  return `${campaignName} — ${productName}`;
}

function campaignDescriptionFor(slug: string) {
  const normalizedSlug = normalizeSlug(slug);

  if (normalizedSlug === defaultCampaignSlug) {
    return defaultCampaignDescription;
  }

  const campaignName = readableNameFromSlug(normalizedSlug);

  return `${campaignName} runs on FutureFunded: premium campaign pages, sponsor packages, donor checkout, QR/share tools, reporting, and launch workflows in one trusted system.`;
}

function campaignOgImageFor(slug: string) {
  const normalizedSlug = normalizeSlug(slug);

  if (normalizedSlug === defaultCampaignSlug) {
    return `${siteUrl}/og/connect-atx-elite.svg`;
  }

  return `${siteUrl}/og/futurefunded-campaign.svg`;
}

function campaignKeywordsFor(slug: string) {
  const campaignName = readableNameFromSlug(slug);

  return [
    campaignName,
    "FutureFunded",
    "fundraising campaign",
    "youth sports fundraising",
    "basketball fundraising",
    "team sponsorship",
    "community sponsorship",
    "secure donation checkout",
    "sponsor packages",
    "campaign ledger",
  ];
}

function campaignJsonLdFor(slug: string) {
  const normalizedSlug = normalizeSlug(slug);
  const campaignName = readableNameFromSlug(normalizedSlug);
  const url = campaignUrlFor(normalizedSlug);
  const title = campaignTitleFor(normalizedSlug);
  const description = campaignDescriptionFor(normalizedSlug);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: siteName,
        url: siteUrl,
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
      },
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: siteName,
        url: siteUrl,
        logo: `${siteUrl}/icon.svg`,
        sameAs: [siteUrl],
      },
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        name: title,
        url,
        description,
        isPartOf: {
          "@id": `${siteUrl}/#website`,
        },
        about: {
          "@id": `${url}#campaign`,
        },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: campaignOgImageFor(normalizedSlug),
          width: 1200,
          height: 630,
        },
      },
      {
        "@type": "FundraisingCampaign",
        "@id": `${url}#campaign`,
        name: campaignName,
        url,
        description,
        provider: {
          "@id": `${siteUrl}/#organization`,
        },
        audience: {
          "@type": "Audience",
          audienceType:
            "Families, donors, local sponsors, youth teams, schools, clubs, nonprofits, and community supporters",
        },
        potentialAction: {
          "@type": "DonateAction",
          target: url,
          recipient: {
            "@type": "Organization",
            name: campaignName,
          },
        },
      },
    ],
  };
}

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export async function generateMetadata({ params }: CampaignPageProps): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = normalizeSlug(rawSlug);

  const title = campaignTitleFor(slug);
  const description = campaignDescriptionFor(slug);
  const campaignUrl = campaignUrlFor(slug);
  const imageUrl = campaignOgImageFor(slug);
  const campaignName = readableNameFromSlug(slug);

  return {
    title,
    description,
    keywords: campaignKeywordsFor(slug),
    alternates: {
      canonical: campaignUrl,
    },
    openGraph: {
      title,
      description,
      type: "website",
      url: campaignUrl,
      siteName,
      locale: "en_US",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `${campaignName} FutureFunded campaign preview`,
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
  const { slug: rawSlug } = await params;
  const slug = normalizeSlug(rawSlug);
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
      <div className="ffCampaignRoute" data-ff-route-campaign="atlas-v5-production">
        <CampaignOS campaign={verifiedCampaign} />
      </div>
    </>
  );
}

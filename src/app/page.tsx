import { inquiryAvailability } from "@/server/platform/inquiry-store";
export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { HomeSignature as HomeExperience } from "@/components/home/HomeSignature.jsx";
import { getCampaignCanonicalUrl, getPublicOrigin } from "@/config/site";

const homeSans = localFont({
  src: "../components/home/fonts/dm-sans.woff2",
  variable: "--font-ff-home-sans",
  weight: "100 900",
  display: "swap",
});
const homeDisplay = localFont({
  src: [
    {
      path: "../components/home/fonts/dm-serif-display.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../components/home/fonts/dm-serif-display-italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-ff-home-display",
  display: "swap",
});
export function generateMetadata(): Metadata {
  const origin = getPublicOrigin();
  const title = "FutureFunded | Fundraising Campaigns for Teams, Schools & Nonprofits";
  const description = "Build a fundraising campaign, tell your organization’s story, and bring giving, sponsorship and sharing together in Organizer Studio.";
  const image = origin ? new URL("/platform-social-image", origin).href : undefined;
  return {
    title,
    description,
    alternates: origin ? { canonical: `${origin}/` } : undefined,
    robots: origin ? undefined : { index: false, follow: false },
    openGraph: { title, description, siteName: "FutureFunded", type: "website",
      url: origin ? `${origin}/` : undefined,
      images: image ? [{ url: image, width: 1200, height: 630, alt: "FutureFunded. A workspace for community fundraising." }] : undefined },
    twitter: { card: "summary_large_image", title, description, images: image ? [image] : undefined },
  };
}

export default async function Home({ searchParams }: {
  searchParams: Promise<{ example?: string | string[] }>;
}) {
  const [inquiries, { example }] = await Promise.all([inquiryAvailability(), searchParams]);
  return (
    <div className={`${homeSans.variable} ${homeDisplay.variable}`} data-platform-route="signature-v6.0.2">
      <HomeExperience
        initialExample={typeof example === "string" ? example : undefined}
        canonicalCampaignUrl={getCampaignCanonicalUrl("connect-atx-elite")}
        inquiryAvailability={inquiries}
        year={2026}
      />
    </div>
  );
}

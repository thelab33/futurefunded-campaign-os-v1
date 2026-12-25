import type { Metadata } from "next";
import { getPublicOrigin } from "@/config/site";
import ApprovedHome from "@/ff-r1155/app/page";
export const dynamic = "force-dynamic";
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


export default function Home() { return <div data-ff-release="r1155-integration"><ApprovedHome /></div>; }

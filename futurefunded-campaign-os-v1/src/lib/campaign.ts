export type CampaignMetric = {
  label: string;
  value: string;
  tone?: "default" | "success" | "warning";
};

export type CampaignNeed = {
  amount: string;
  title: string;
  description: string;
  badge?: string;
};

export type CampaignSponsorTier = {
  name: string;
  price: string;
  eyebrow: string;
  description: string;
  featured?: boolean;
  benefits: string[];
};

export type CampaignUpdate = {
  eyebrow: string;
  title: string;
  description: string;
  meta: string;
};

export type CampaignGalleryItem = {
  title: string;
  label: string;
  image: string;
};

export type CampaignData = {
  slug: string;
  orgName: string;
  location: string;
  season: string;
  title: string;
  accent: string;
  subtitle: string;
  publicUrl: string;
  raised: string;
  stillNeeded: string;
  goal: string;
  percent: number;
  supporters: number;
  status: string;
  metrics: CampaignMetric[];
  needs: CampaignNeed[];
  sponsorTiers: CampaignSponsorTier[];
  updates: CampaignUpdate[];
  gallery: CampaignGalleryItem[];
};

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://getfuturefunded.com").replace(/\/$/, "");

export function getCampaign(slug = "connect-atx-elite"): CampaignData {
  return {
    slug,
    orgName: "Connect ATX Elite",
    location: "Austin, TX",
    season: "2026 season",
    title: "Fund the season.",
    accent: "Back the athletes.",
    subtitle:
      "A verified youth basketball campaign operating system for families, sponsors, and supporters helping cover gym time, tournament fees, meals, gear, and travel.",
    publicUrl: `${siteUrl}/c/${slug}`,
    raised: "$11,850",
    stillNeeded: "$8,150",
    goal: "$20,000",
    percent: 59,
    supporters: 143,
    status: "Verified season campaign",
    metrics: [
      { label: "Raised", value: "$11.8k", tone: "success" },
      { label: "Still needed", value: "$8.1k", tone: "warning" },
      { label: "Families backing", value: "143" },
      { label: "Funded", value: "59%", tone: "success" },
    ],
    needs: [
      {
        amount: "$10",
        title: "Hydration",
        description: "Water, snacks, and recovery basics for long tournament days.",
      },
      {
        amount: "$25",
        title: "Meals",
        description: "Game-day food for athletes and families between games.",
      },
      {
        amount: "$50",
        title: "Gear gap",
        description: "Uniform help, training items, and player essentials.",
        badge: "Most direct",
      },
      {
        amount: "$100",
        title: "Gym time",
        description: "Court rental and practice access so athletes can prepare.",
      },
      {
        amount: "$250",
        title: "Travel boost",
        description: "Hotels, gas, meals, and road-weekend relief.",
      },
      {
        amount: "$500",
        title: "Season anchor",
        description: "Protects a larger season need and keeps the schedule stable.",
      },
    ],
    sponsorTiers: [
      {
        name: "Community Partner",
        eyebrow: "Community",
        price: "$300",
        description: "Support practical needs like food, hydration, gym access, and family relief.",
        benefits: ["Sponsor wall recognition", "Family-safe campaign placement", "Thank-you follow-up"],
      },
      {
        name: "Featured Sponsor",
        eyebrow: "Most helpful",
        price: "$750",
        featured: true,
        description: "Help cover tournament fees, travel needs, and team essentials.",
        benefits: ["Featured sponsor card", "Reviewed sponsor recognition", "Sponsor follow-up workflow"],
      },
      {
        name: "Season Sponsor",
        eyebrow: "Season",
        price: "$1,500",
        description: "Anchor a major season need and help protect access for athletes.",
        benefits: ["Higher-visibility recognition", "Season-level placement", "Custom sponsor spotlight"],
      },
    ],
    updates: [
      {
        eyebrow: "Season pulse",
        title: "Families are helping close the gap.",
        description:
          "The fund is already covering pieces of the season. The next wave helps protect the schedule so athletes can show up prepared and supported.",
        meta: "Live campaign proof",
      },
      {
        eyebrow: "Need map",
        title: "Every gift maps to a visible season need.",
        description:
          "Support is organized around gym access, travel, meals, gear, tournament fees, and family relief.",
        meta: "Use-of-funds clarity",
      },
      {
        eyebrow: "Sponsor lane",
        title: "Businesses can back the season cleanly.",
        description:
          "Sponsors choose a package, submit details, and receive reviewed public recognition when approved.",
        meta: "Reviewed sponsor path",
      },
    ],
    gallery: [
      { title: "7th Gold", label: "Championship moment", image: "/images/campaign/team-cinema.svg" },
      { title: "Practice", label: "Preparation", image: "/images/campaign/practice-card.svg" },
      { title: "Travel", label: "Road weekends", image: "/images/campaign/travel-card.svg" },
      { title: "Sponsors", label: "Community backing", image: "/images/campaign/sponsor-card.svg" },
    ],
  };
}

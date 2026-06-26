export type MoneyCents = number;

export type CampaignMediaItem = {
  id: string;
  title: string;
  label: string;
  src: string;
  fallbackSrc: string;
  alt: string;
  caption: string;
};

export type CampaignImpactItem = {
  id: string;
  amountCents: MoneyCents;
  title: string;
  description: string;
  badge?: string;
};

export type CampaignSponsorTier = {
  id: string;
  eyebrow: string;
  name: string;
  amountCents: MoneyCents;
  description: string;
  featured?: boolean;
  benefits: string[];
};

export type CampaignFAQ = {
  question: string;
  answer: string;
};

export type CampaignPulseItem = {
  eyebrow: string;
  title: string;
  description: string;
  action: string;
};

export type CampaignRecentSupportItem = {
  id: string;
  displayName: string;
  amountCents: MoneyCents;
  focus: string;
  when: string;
  note: string;
  anonymous?: boolean;
};

export type Campaign = {
  slug: string;
  orgName: string;
  teamName: string;
  location: string;
  season: string;
  publicUrl: string;
  title: string;
  accentTitle: string;
  description: string;
  goalCents: MoneyCents;
  raisedCents: MoneyCents;
  supporters: number;
  stillNeededCents: MoneyCents;
  progress: number;
  primaryMedia: CampaignMediaItem;
  media: CampaignMediaItem[];
  impact: CampaignImpactItem[];
  pulse: CampaignPulseItem[];
  recentSupport: CampaignRecentSupportItem[];
  sponsorTiers: CampaignSponsorTier[];
  faq: CampaignFAQ[];
};

export function formatMoney(cents: MoneyCents, compact = false): string {
  const dollars = Math.round(cents / 100);

  if (compact && dollars >= 1000) {
    const value = dollars / 1000;
    return `$${Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1)}k`;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(dollars);
}

const mediaBase = "/images/campaign/connect-atx-elite";

const connectAtxElite: Campaign = {
  slug: "connect-atx-elite",
  orgName: "Connect ATX Elite",
  teamName: "Connect ATX Elite",
  location: "Austin, TX",
  season: "2026 season",
  publicUrl: "https://getfuturefunded.com/c/connect-atx-elite",
  title: "Fund the season.",
  accentTitle: "Back the athletes.",
  description:
    "A verified youth basketball campaign operating system for families, sponsors, and supporters helping cover gym time, tournament fees, meals, gear, and travel.",
  goalCents: 2_000_000,
  raisedCents: 1_185_000,
  supporters: 143,
  stillNeededCents: 815_000,
  progress: 59,
  primaryMedia: {
    id: "hero",
    title: "Connect ATX Elite",
    label: "7th Gold",
    src: `${mediaBase}/hero-team.jpg`,
    fallbackSrc: `${mediaBase}/campaign-illustration.svg`,
    alt: "Connect ATX Elite athletes and coaches",
    caption: "Campaign Operating System · Verified season support",
  },
  media: [
    {
      id: "gold",
      title: "7th Grade Gold",
      label: "7th Gold",
      src: `${mediaBase}/7th-grade-gold.jpg`,
      fallbackSrc: `${mediaBase}/campaign-illustration.svg`,
      alt: "7th Grade Gold team photo",
      caption: "Featured story · championship weekend",
    },
    {
      id: "prep",
      title: "Preparation",
      label: "Prep",
      src: `${mediaBase}/media-prep.svg`,
      fallbackSrc: `${mediaBase}/media-prep.svg`,
      alt: "Court preparation graphic",
      caption: "Gym access, practice time, and training rhythm",
    },
    {
      id: "travel",
      title: "Road weekends",
      label: "Travel",
      src: `${mediaBase}/media-travel.svg`,
      fallbackSrc: `${mediaBase}/media-travel.svg`,
      alt: "Travel support graphic",
      caption: "Hotels, meals, gas, and tournament logistics",
    },
    {
      id: "sponsor",
      title: "Community backing",
      label: "Sponsors",
      src: `${mediaBase}/media-sponsors.svg`,
      fallbackSrc: `${mediaBase}/media-sponsors.svg`,
      alt: "Sponsor recognition graphic",
      caption: "Reviewed recognition for businesses and partners",
    },
  ],
  impact: [
    {
      id: "hydration",
      amountCents: 1_000,
      title: "Hydration",
      description: "Water, snacks, and recovery basics for long tournament days.",
    },
    {
      id: "meals",
      amountCents: 2_500,
      title: "Meals",
      description: "Game-day food for athletes and families between games.",
    },
    {
      id: "gear",
      amountCents: 5_000,
      title: "Gear gap",
      description: "Uniform help, training items, and player essentials.",
      badge: "Most direct",
    },
    {
      id: "gym",
      amountCents: 10_000,
      title: "Gym time",
      description: "Court rental and practice access so athletes can prepare.",
    },
    {
      id: "travel",
      amountCents: 25_000,
      title: "Travel boost",
      description: "Hotels, gas, meals, and road-weekend relief.",
    },
    {
      id: "anchor",
      amountCents: 50_000,
      title: "Season anchor",
      description: "Protects a larger season need and keeps the schedule stable.",
    },
  ],
  pulse: [
    {
      eyebrow: "Season pulse",
      title: "Families are helping close the gap.",
      description:
        "The fund is already covering pieces of the season. The next wave helps protect the schedule so athletes can show up prepared and supported.",
      action: "Live campaign proof",
    },
    {
      eyebrow: "Need map",
      title: "Every gift maps to a visible season need.",
      description:
        "Support is organized around gym access, travel, meals, gear, tournament fees, and family relief.",
      action: "Use-of-funds clarity",
    },
    {
      eyebrow: "Sponsor lane",
      title: "Businesses can back the season cleanly.",
      description:
        "Sponsors choose a package, submit details, and receive reviewed public recognition when approved.",
      action: "Reviewed sponsor path",
    },
  ],
  recentSupport: [
    {
      id: "support-001",
      displayName: "ATX family",
      amountCents: 5_000,
      focus: "Gear gap",
      when: "Recently",
      note: "Helping keep athletes equipped for the season.",
      anonymous: true,
    },
    {
      id: "support-002",
      displayName: "Community sponsor",
      amountCents: 25_000,
      focus: "Travel boost",
      when: "Recently",
      note: "Supporting road weekends, meals, and tournament logistics.",
    },
    {
      id: "support-003",
      displayName: "Program supporter",
      amountCents: 10_000,
      focus: "Gym time",
      when: "Recently",
      note: "Backing practice access and court time.",
    },
  ],
  sponsorTiers: [
    {
      id: "community",
      eyebrow: "Community",
      name: "Community Partner",
      amountCents: 30_000,
      description: "Support practical needs like food, hydration, gym access, and family relief.",
      benefits: [
        "Sponsor wall recognition",
        "Family-safe campaign placement",
        "Thank-you follow-up",
      ],
    },
    {
      id: "featured",
      eyebrow: "Most helpful",
      name: "Featured Sponsor",
      amountCents: 75_000,
      description: "Help cover tournament fees, travel needs, and team essentials.",
      featured: true,
      benefits: [
        "Featured sponsor card",
        "Reviewed sponsor recognition",
        "Sponsor follow-up workflow",
      ],
    },
    {
      id: "season",
      eyebrow: "Season",
      name: "Season Sponsor",
      amountCents: 150_000,
      description: "Anchor a major season need and help protect access for athletes.",
      benefits: [
        "Higher-visibility recognition",
        "Season-level placement",
        "Custom sponsor spotlight",
      ],
    },
  ],
  faq: [
    {
      question: "Is checkout secure?",
      answer:
        "This V1.1 shell is frontend-only. The next payment build will connect secure Stripe checkout without storing card details on FutureFunded.",
    },
    {
      question: "Where does support go?",
      answer:
        "Support helps cover gym time, tournament fees, travel, meals, gear, and family relief.",
    },
    {
      question: "Can businesses sponsor?",
      answer:
        "Yes. Sponsor tiers open a sponsor request flow so businesses can choose a package and submit details for review.",
    },
    {
      question: "Will I get a receipt?",
      answer:
        "Receipt handling will be wired when payments are connected. The frontend already reserves the receipt and donor flow.",
    },
  ],
};

const campaigns: Record<string, Campaign> = {
  "connect-atx-elite": connectAtxElite,
};

export function getCampaign(slug: string): Campaign {
  return campaigns[slug] ?? connectAtxElite;
}

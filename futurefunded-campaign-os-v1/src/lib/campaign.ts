export type MoneyCents = number;

export type CampaignMediaKind = "image" | "video";

export type CampaignMediaItem = {
  id: string;
  kind?: CampaignMediaKind;
  title: string;
  label: string;
  src: string;
  fallbackSrc: string;
  alt: string;
  caption: string;
  poster?: string;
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
  time: string;
  timeAgo: string;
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

const heroTeamMedia: CampaignMediaItem = {
  id: "hero-team",
  kind: "image",
  title: "7th Grade Gold",
  label: "7th Gold",
  src: `${mediaBase}/hero-team.jpg`,
  fallbackSrc: `${mediaBase}/campaign-illustration.svg`,
  alt: "Connect ATX Elite athletes standing together in uniform inside a basketball gym.",
  caption: "Live season status · verified campaign surface",
};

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
    "A verified Austin youth basketball campaign built for families, local sponsors, alumni, and neighbors helping cover gym access, tournament fees, meals, gear, travel, and the support that keeps athletes prepared.",
  goalCents: 2_000_000,
  raisedCents: 1_185_000,
  supporters: 143,
  stillNeededCents: 815_000,
  progress: 59,
  primaryMedia: heroTeamMedia,
  media: [
    heroTeamMedia,
    {
      id: "6th-grade-gold",
      kind: "image",
      title: "6th Grade Gold",
      label: "6th Gold",
      src: `${mediaBase}/6th-grade-gold.jpg`,
      fallbackSrc: `${mediaBase}/6th-grade-gold.svg`,
      alt: "6th Grade Gold campaign card for Connect ATX Elite.",
      caption: "Early season foundation: confidence, habits, and team identity.",
    },
    {
      id: "7th-grade-gold",
      kind: "image",
      title: "7th Grade Gold",
      label: "7th Gold",
      src: `${mediaBase}/7th-grade-gold.jpg`,
      fallbackSrc: `${mediaBase}/7th-grade-gold.svg`,
      alt: "7th Grade Gold campaign card for Connect ATX Elite.",
      caption: "Featured squad carrying the season story and competitive standard.",
    },
    {
      id: "7th-grade-black",
      kind: "image",
      title: "7th Grade Black",
      label: "7th Black",
      src: `${mediaBase}/7th-grade-black.jpg`,
      fallbackSrc: `${mediaBase}/7th-grade-black.svg`,
      alt: "7th Grade Black campaign card for Connect ATX Elite.",
      caption: "Practice access, road weekends, and family-supported competition.",
    },
    {
      id: "8th-grade-black",
      kind: "image",
      title: "8th Grade Black",
      label: "8th Black",
      src: `${mediaBase}/8th-grade-black.jpg`,
      fallbackSrc: `${mediaBase}/8th-grade-black.svg`,
      alt: "8th Grade Black campaign card for Connect ATX Elite.",
      caption: "Older athletes setting the tone for preparation and leadership.",
    },
    {
      id: "8th-grade-gold",
      kind: "image",
      title: "8th Grade Gold",
      label: "8th Gold",
      src: `${mediaBase}/8th-grade-gold.jpg`,
      fallbackSrc: `${mediaBase}/8th-grade-gold.svg`,
      alt: "8th Grade Gold campaign card for Connect ATX Elite.",
      caption: "Team support for gear, meals, travel, and tournament weekends.",
    },
    {
      id: "season-story",
      kind: "image",
      title: "Season story",
      label: "Program proof",
      src: `${mediaBase}/season-story.jpg`,
      fallbackSrc: `${mediaBase}/media-sponsors.svg`,
      alt: "Connect ATX Elite program proof campaign graphic.",
      caption: "A campaign-ready proof surface for donors, families, and sponsors.",
    },
  ],
  impact: [
    {
      id: "hydration",
      amountCents: 1_000,
      title: "Hydration",
      description: "Hydration, recovery drinks, and quick snacks for long tournament days.",
    },
    {
      id: "meals",
      amountCents: 2_500,
      title: "Meals",
      description: "Game-day meals that keep athletes fueled between brackets and road games.",
    },
    {
      id: "gear-gap",
      amountCents: 5_000,
      title: "Gear gap",
      description: "Uniform help, training items, bags, and player essentials.",
      badge: "Most direct",
    },
    {
      id: "gym-time",
      amountCents: 10_000,
      title: "Gym time",
      description: "Court rental and practice access that protects weekly development.",
    },
    {
      id: "travel-boost",
      amountCents: 25_000,
      title: "Travel boost",
      description: "Hotels, gas, meals, and travel relief for tournament weekends.",
    },
    {
      id: "season-anchor",
      amountCents: 50_000,
      title: "Season anchor",
      description: "Anchors a larger season need so the schedule stays stable.",
    },
  ],
  pulse: [
    {
      eyebrow: "Season pulse",
      title: "Families are helping close the gap.",
      description:
        "The fund is already covering pieces of the season. The next wave helps protect the schedule so athletes can show up prepared, supported, and focused.",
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
      when: "recent",
      time: "recent",
      timeAgo: "recent",
      note: "Helping keep athletes equipped for the season.",
      anonymous: true,
    },
    {
      id: "support-002",
      displayName: "Community sponsor",
      amountCents: 25_000,
      focus: "Travel boost",
      when: "recent",
      time: "recent",
      timeAgo: "recent",
      note: "Supporting road weekends, meals, and tournament logistics.",
    },
    {
      id: "support-003",
      displayName: "Program supporter",
      amountCents: 10_000,
      focus: "Gym time",
      when: "recent",
      time: "recent",
      timeAgo: "recent",
      note: "Backing practice access and court time.",
    },
  ],
  sponsorTiers: [
    {
      id: "community-partner",
      eyebrow: "Community",
      name: "Community Partner",
      amountCents: 30_000,
      description: "Support visible weekly needs like meals, hydration, gym access, and family relief.",
      benefits: ["Sponsor wall recognition", "Campaign placement", "Family-safe thank-you follow-up"],
    },
    {
      id: "featured-sponsor",
      eyebrow: "Most helpful",
      name: "Featured Sponsor",
      amountCents: 75_000,
      description: "Help cover tournament fees, travel needs, and team essentials with higher campaign visibility.",
      featured: true,
      benefits: ["Featured sponsor card", "Reviewed sponsor recognition", "Sponsor follow-up workflow"],
    },
    {
      id: "season-sponsor",
      eyebrow: "Season",
      name: "Season Sponsor",
      amountCents: 150_000,
      description: "Anchor a major season need and help protect access for athletes across multiple squads.",
      benefits: ["Higher-visibility recognition", "Season-level placement", "Custom sponsor spotlight"],
    },
  ],
  faq: [
    {
      question: "Is checkout secure?",
      answer:
        "Yes. Gifts open a secure Stripe-powered checkout flow. FutureFunded does not store card details on the campaign page.",
    },
    {
      question: "Where does support go?",
      answer:
        "Support helps cover gym time, tournament fees, travel, meals, gear, hydration, and family relief for the season.",
    },
    {
      question: "Can businesses sponsor?",
      answer:
        "Yes. Local businesses can select a sponsor tier, submit recognition details, and support the program through a clear sponsor path.",
    },
    {
      question: "Will I get a receipt?",
      answer:
        "Use your checkout email for receipt and follow-up. Sponsor details are reviewed before public recognition appears on the campaign.",
    },
  ],
};

const campaigns: Record<string, Campaign> = {
  "connect-atx-elite": connectAtxElite,
};

export function getCampaign(slug: string): Campaign {
  return campaigns[slug] ?? connectAtxElite;
}
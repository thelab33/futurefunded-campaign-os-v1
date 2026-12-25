import type { Campaign } from "@/domain/campaigns/types";

export const connectAtxElite: Campaign = {
  slug: "connect-atx-elite",
  branding: { typography: "modern", surface: "clean" },
  publicPage: {
    nameplateHighlight: "Elite",
    heroFrameLabels: ["Team huddle", "Medals & trophy", "Players & coaches"],
    storySummary:
      "Help Austin athletes stay with their teams. Connect ATX Elite is raising funds to help families afford the full AAU season.",
    needLabels: {
      practice: "Practice",
      compete: "Competition",
      travel: "Travel & game days",
      uniforms: "Uniforms",
      equipment: "Equipment",
      access: "Player access",
    },
    programHeading: "Team photos",
    programSummary: "Grades 7–9 · Photos from past seasons",
    programGroups: [
      "Courtside huddle",
      "Medals & trophy",
      "Tournament Team",
      "Championship rings",
      "Program Athletes",
      "Round Rock team photo",
      "Medal team portrait",
      "Team portrait",
    ],
    programGroupImages: [
      {
        src: "/media/connect-atx-elite/7th-black.webp",
        alt: "Connect ATX Elite athletes gathered in a courtside huddle",
        credit: "Program archive",
      },
      {
        src: "/media/connect-atx-elite/6th-gold.webp",
        alt: "Program archive: athletes and coaches with medals and a trophy",
        credit: "Program archive",
      },
      {
        src: "/media/connect-atx-elite/7th-gold.webp",
        alt: "Program archive: athletes and coaches at a basketball event",
        credit: "Program archive",
      },
      {
        src: "/media/connect-atx-elite/program-network.avif",
        alt: "Connect ATX Elite players showing their championship rings",
        credit: "Program archive",
      },
      {
        src: "/media/connect-atx-elite/8th-gold.webp",
        alt: "Program archive: athletes and coaches together on the court",
        credit: "Program archive",
      },
      {
        src: "/media/connect-atx-elite/8th-black.webp",
        alt: "Connect ATX Elite athletes and coaches at the Round Rock Sports Center",
        credit: "Program archive",
      },
      {
        src: "/media/connect-atx-elite/archive-medal-team.avif",
        alt: "Connect ATX Elite athletes and coaches posing with medals",
        credit: "Program archive",
      },
      {
        src: "/media/connect-atx-elite/archive-team-portrait.jpg",
        alt: "Connect ATX Elite athletes and coaches posing outside",
        credit: "Program archive",
      },
    ],
    opportunity: {
      heading: "Season funding",
      body: "See how the shared fund covers season costs.",
      image: {
        src: "/media/connect-atx-elite/hero-team.webp",
        alt: "Connect ATX Elite athletes and coaches together",
        credit: "Program archive",
      },
    },
    partnershipHeading: "Help families afford the season",
    shareHeading: "Share the campaign",
    shareSummary:
      "Send the season fund to family, friends or a local business.",
  },
  organization: "Connect ATX Elite",
  location: "Austin, TX",
  season: "2026 season",
  headline: "Fuel the season. Back every athlete.",
  subhead:
    "Help Austin families afford a full AAU season so more athletes can stay with their teams.",
  // Unreconciled seed: never display as a verified ledger balance.
  raised: 0,
  goal: 20000,
  supporters: 0,
  media: {
    logo: {
      src: "/media/connect-atx-elite/logo.webp",
      alt: "Connect ATX Elite program logo",
      presentation: "identity",
    },
    hero: {
      src: "/media/connect-atx-elite/7th-black.webp",
      alt: "Connect ATX Elite youth basketball players gathered in a courtside huddle",
      objectPosition: "center 38%",
      mobileObjectPosition: "center 40%",
    },
    story: {
      src: "/media/connect-atx-elite/program-network.avif",
      alt: "Connect ATX Elite players bringing their hands together in a team huddle",
    },
    community: {
      src: "/media/connect-atx-elite/hero-team.webp",
      alt: "Connect ATX Elite basketball players and coaches together on a gym court",
      objectPosition: "center 28%",
      mobileObjectPosition: "center 32%",
    },
  },
  capabilities: {
    donations: true,
    sponsorships: true,
    commerce: false,
    peerFundraising: false,
    events: false,
  },
  story: {
    heading: "The game is only the beginning.",
    lede: "An AAU season is built one practice at a time. For Connect ATX Elite players in grades 7–9, regular court time means more chances to develop their game, grow as teammates, and compete together.",
    narrative:
      "Season fees can make it hard for families to keep a player on the court. The shared season fund helps cover costs like gym rentals and tournament fees. Connect ATX Elite also plans to offer player scholarships to help families with season fees, subject to the program’s approved process and available funds.",
    summary:
      "Help kids stay connected to their team and the opportunities basketball creates.",
    programSummary:
      "Reliable gym time, tournament opportunities, and travel support help keep basketball available to Austin youth.",
    priorities: [
      {
        label: "Training",
        description:
          "Gym time, practice access, and training support that keeps athletes developing.",
      },
      {
        label: "Travel & tournaments",
        description: "Tournament fees, travel days, and weekend logistics.",
      },
      {
        label: "Family relief",
        description:
          "Support that helps reduce family pressure and keeps athletes in the season.",
      },
    ],
    facts: [
      { label: "Community", value: "Austin, TX" },
      { label: "Program", value: "Connect ATX Elite" },
      { label: "Season model", value: "One shared fund" },
    ],
    coverage: {
      publisher: "KVUE",
      label: "Independent local coverage",
      headline:
        "Austin barbershop The Connect ATX connects kids with basketball",
      articleUrl:
        "https://www.kvue.com/article/features/the-connect-atx-austin-barbershop-basketball/269-e18054d5-ea8e-4250-a7c5-530ae391c3fc",
    },
  },
  seasonPlan: {
    status: "proposed",
    allocations: [
      { label: "Gym & facilities", percent: 27 },
      { label: "Tournament fees", percent: 23 },
      { label: "Travel", percent: 20 },
      { label: "Team meals", percent: 15 },
      { label: "Gear & uniforms", percent: 10 },
      { label: "Program support", percent: 5 },
    ],
  },
  impact: [
    {
      icon: "coins",
      category: "Practice",
      amount: 25,
      label: "Fuel",
      description: "Help with season fees and everyday costs.",
    },
    {
      icon: "fork-knife",
      category: "Meals",
      amount: 75,
      label: "Meals",
      description: "Help cover meals on competition days.",
    },
    {
      icon: "basketball",
      category: "Gym access",
      amount: 150,
      label: "Gym time",
      description: "Help cover practice and facility costs.",
      recommended: true,
    },
    {
      icon: "bus",
      category: "Travel",
      amount: 300,
      label: "Travel",
      description: "Help with tournament transportation and lodging.",
    },
    {
      icon: "t-shirt",
      category: "Equipment",
      amount: 500,
      label: "Equipment",
      description: "Help provide uniforms, gear, and essentials.",
    },
    {
      icon: "trophy",
      category: "Season fund",
      amount: 1000,
      label: "Season anchor",
      description: "Help sustain opportunities across the season.",
    },
  ],
  teams: [],
  athleteGallery: [
    {
      src: "/media/connect-atx-elite/6th-gold.webp",
      alt: "6th Grade Gold athletes and coaches together with medals and a trophy",
      objectPosition: "center 32%",
      mobileObjectPosition: "center 35%",
    },
    {
      src: "/media/connect-atx-elite/7th-gold.webp",
      alt: "Connect ATX Elite youth athletes at a basketball event",
    },
    {
      src: "/media/connect-atx-elite/7th-black.webp",
      alt: "Connect ATX Elite youth athletes gathered in a courtside huddle",
    },
    {
      src: "/media/connect-atx-elite/8th-gold.webp",
      alt: "Connect ATX Elite basketball players and coaches on the court",
    },
    {
      src: "/media/connect-atx-elite/8th-black.webp",
      alt: "8th Grade Black athletes and coaches together at the Round Rock Sports Center",
      objectPosition: "center 55%",
    },
    {
      src: "/media/connect-atx-elite/program-network.avif",
      alt: "Connect ATX Elite players showing their championship rings",
    },
    {
      src: "/media/connect-atx-elite/archive-medal-team.avif",
      alt: "Connect ATX Elite athletes and coaches posing with medals",
    },
    {
      src: "/media/connect-atx-elite/archive-team-portrait.jpg",
      alt: "Connect ATX Elite athletes and coaches posing outside",
    },
  ],
  seasonMission: {
    rallyingCry: "Keep the season moving.",
    title: "What the season needs.",
    summary:
      "Gym access, competition, and travel help make a consistent season possible for Austin youth.",
    priorities: [
      {
        id: "practice",
        title: "A place to practice",
        summary: "Help secure consistent weekly gym time.",
        detail:
          "Reliable gym access gives athletes a place to practice, build skills, and stay connected to their coaches and teammates. The shared season fund helps cover gym rentals and practice needs.",
        image: {
          src: "/media/connect-atx-elite/needs/practice.webp",
          alt: "Illustrative empty basketball gym with a wood court",
          illustrative: true,
        },
      },
      {
        id: "compete",
        title: "A chance to compete",
        summary: "Help cover tournament entry fees.",
        detail:
          "Tournament opportunities give athletes a chance to put their preparation into practice. The shared fund helps cover entry fees and related program costs; schedules depend on the program's confirmed plans.",
        image: {
          src: "/media/connect-atx-elite/needs/competition.webp",
          alt: "Illustrative basketball hoop and net in a gym",
          illustrative: true,
        },
      },
      {
        id: "travel",
        title: "Support away games and tournaments",
        summary: "Player meals on game days and possible coach travel assistance.",
        detail:
          "The shared season fund can help cover player meals at games and tournaments. Coaches currently pay for their own fuel, lodging, and meals on away trips. If the program approves coach travel assistance, the fund could help cover eligible coaching expenses.",
        image: {
          src: "/media/connect-atx-elite/needs/travel.webp",
          alt: "Illustrative shuttle bus outside a community gym",
          illustrative: true,
        },
      },
      {
        id: "uniforms",
        title: "Ready to represent",
        summary: "Uniforms and on-court essentials.",
        detail:
          "Team uniforms and essential apparel help athletes arrive ready to participate and represent their program. Contributions support those shared needs without designating an individual purchase.",
        image: {
          src: "/media/connect-atx-elite/needs/uniforms.webp",
          alt: "Illustrative navy basketball jersey with gold trim",
          illustrative: true,
        },
      },
      {
        id: "equipment",
        title: "Shared gear for better practices",
        summary: "Basketballs and training gear the teams use together.",
        detail:
          "Shared equipment gives players the tools to practice consistently. Connect ATX Elite decides what to buy based on team needs and the available season budget.",
        image: {
          src: "/media/connect-atx-elite/needs/equipment.webp",
          alt: "Illustrative basketball and training cones on a gym floor",
          illustrative: true,
        },
      },
      {
        id: "access",
        title: "A season within reach",
        summary: "Help more athletes afford their season fees.",
        detail:
          "Connect ATX Elite plans to help families with season fees through player scholarships, so more athletes can join, stay with their team, and play consistently. Awards depend on the program’s approved process and available funds.",
        image: {
          src: "/media/connect-atx-elite/program-network.avif",
          alt: "Connect ATX Elite players bringing their hands together",
        },
      },
    ],
  },
  // No approved storefront or merchandise catalog.
  gear: [],
  community: {
    updates: [],
    support: [],
  },
  supporterDesk: [
    {
      slug: "shared-fund",
      category: "giving",
      shortLabel: "Shared fund",
      question: "Does my gift support the whole program?",
      answer:
        "Your gift joins the Connect ATX Elite season fund and supports shared needs across the program. It is not placed in a separate team account.",
    },
    {
      slug: "season-costs",
      category: "giving",
      shortLabel: "Season costs",
      question: "What does the 2026 season fund cover?",
      answer:
        "The shared season fund helps cover gym time, tournament fees, travel, meals, gear, and family relief across the program.",
    },
    {
      slug: "impact-amount",
      category: "giving",
      shortLabel: "Choosing an amount",
      question: "Does choosing an amount reserve a specific purchase?",
      answer:
        "No. The labels illustrate program needs. Every amount contributes to the shared season fund.",
    },
    {
      slug: "confirmation",
      category: "trust",
      shortLabel: "Confirmation",
      question: "Will I receive confirmation for giving?",
      answer:
        "Confirmation and receipt details are provided after a completed contribution when giving is available. A gift preview is not a payment confirmation.",
    },
    {
      slug: "tax-status",
      category: "trust",
      shortLabel: "Tax status",
      question: "Are contributions tax deductible?",
      answer:
        "Do not assume a gift is tax deductible. Check the campaign’s stated tax status and receipt; ask a qualified tax professional about your circumstances.",
    },
    {
      slug: "privacy",
      category: "trust",
      shortLabel: "Privacy",
      question: "How is supporter information used?",
      answer:
        "Information supports campaign operations, contribution processing, and transaction records. Public recognition follows the supporter’s visibility choice.",
    },
    {
      slug: "sponsorships",
      category: "help",
      shortLabel: "Business sponsors",
      question: "How do local business sponsorships work?",
      answer:
        "Compare the three levels in Partners. Recognition, benefits, and availability must be confirmed with the organizer before a sponsorship is published.",
    },
    {
      slug: "other-help",
      category: "help",
      shortLabel: "Ways to help",
      question: "How can I help if I cannot give today?",
      answer:
        "Share this campaign with family, friends or a local business, or introduce the program to a potential sponsor.",
    },
    {
      slug: "campaign-support",
      category: "help",
      shortLabel: "Campaign support",
      question: "Who can help with a campaign or payment question?",
      answer:
        "Use the approved campaign contact displayed on this page for campaign questions. Do not send card or bank details through messages or social posts.",
    },
  ],
  engagement: {
    textToGive: {
      keyword: "GIVE",
      publicNumber:
        process.env.NEXT_PUBLIC_TEXT_TO_GIVE_NUMBER?.trim() || undefined,
      replyCopy:
        "Open the official Connect ATX Elite campaign to choose an impact amount and give securely.",
    },
    newsletter: {
      enabled: true,
      eyebrow: "Season updates",
      heading: "Stay close to the season.",
      description:
        "Get occasional Connect ATX Elite campaign updates, milestones, and community news by email.",
    },
  },
  sponsorship: {
    tiers: [
      {
        slug: "season-partner",
        name: "Season Partner",
        price: 1500,
        focus: "Season support",
        summary:
          "Help support the shared season fund. Recognition: Featured sponsor placement; Business logo and website link; Social media acknowledgment; Season-end appreciation.",
        featured: true,
      },
      {
        slug: "community-partner",
        name: "Community Partner",
        price: 750,
        focus: "Community support",
        summary: "Help support tournament meals and game-day costs. Recognition: Business logo and website link; Social media acknowledgment; Community Partner listing.",
      },
      {
        slug: "supporting-sponsor",
        name: "Supporting Sponsor",
        price: 300,
        focus: "Accessible support",
        summary: "Help support gym rentals and practice essentials. Recognition: Campaign website acknowledgment; Supporting Sponsor listing.",
      },
    ],
    recognizedSponsors: [],
    recognitionNote:
      "Published recognition is reserved for confirmed sponsor relationships.",
  },
};

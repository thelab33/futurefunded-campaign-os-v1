import { connectAtxElite } from "@/data/campaigns/connect-atx-elite";

// The flagship uses existing public campaign content. Other examples are illustrative.
export const FLAGSHIP = Object.freeze({
  name: connectAtxElite.organization,
  title: connectAtxElite.headline,
  story: connectAtxElite.subhead,
  logo: connectAtxElite.media.logo,
  photo: connectAtxElite.media.hero,
  community: connectAtxElite.media.community
});

export const EXAMPLES = Object.freeze([
  Object.freeze({
    id: "teams",
    label: "Teams & clubs",
    name: FLAGSHIP.name,
    title: FLAGSHIP.title,
    story: FLAGSHIP.story,
    priority: "Practice, competition and participation",
    color: "#b5411b",
    image: FLAGSHIP.photo,
    logo: FLAGSHIP.logo,
    mark: "C",
    partner: "Season Partner"
  }),
  Object.freeze({
    id: "school",
    label: "Schools & PTAs",
    name: "Rivermere School",
    title: "Make room for every learner.",
    story: "Help bring learning materials, creative projects and accessible enrichment within reach.",
    priority: "Learning materials and creative projects",
    color: "#234f90",
    image: Object.freeze({
      src: "/media/futurefunded/home-obsidian-v2/school-art.webp",
      alt: "Illustrative school example: students creating art"
    }),
    mark: "R",
    partner: "Learning Partner"
  }),
  Object.freeze({
    id: "nonprofit",
    label: "Nonprofits",
    name: "Neighborhood Collective",
    title: "More neighbors at the table.",
    story: "Bring people together around food access, shared meals and everyday community support.",
    priority: "Food access and shared meals",
    color: "#17634d",
    image: Object.freeze({
      src: "/media/futurefunded/home/community.webp",
      alt: "Illustrative nonprofit example: garden beds growing fresh food"
    }),
    mark: "N",
    partner: "Community Partner"
  }),
  Object.freeze({
    id: "community",
    label: "Faith & community",
    name: "Open Door Community",
    title: "Build a place to belong.",
    story: "Support the spaces, accessible activities and neighborhood connections that bring people together.",
    priority: "Shared spaces and accessible activities",
    color: "#783451",
    image: Object.freeze({
      src: "/media/futurefunded/home/flagship/community-garden.webp",
      alt: "Illustrative community example: a family tending a shared garden"
    }),
    mark: "O",
    partner: "Community Partner"
  })
]);

export const STEPS = Object.freeze([
  Object.freeze(["identity", "Brand it"]),
  Object.freeze(["story", "Our story"]),
  Object.freeze(["support", "Build support"]),
  Object.freeze(["review", "Review"])
]);

export const COLORS = Object.freeze([
  Object.freeze(["#b5411b", "Ember"]),
  Object.freeze(["#234f90", "Blue"]),
  Object.freeze(["#17634d", "Green"]),
  Object.freeze(["#783451", "Plum"]),
  Object.freeze(["#101820", "Carbon"])
]);

export const QUESTIONS = Object.freeze([
  Object.freeze([
    "Who is FutureFunded for?",
    "Teams, clubs, schools, PTAs, nonprofits, faith groups and community organizations. Start with a walkthrough to discuss your organization, campaign and timing."
  ]),
  Object.freeze([
    "Can our campaign look like our organization?",
    "Organization identity, photography, colors and campaign wording can adapt to the mission. Explore the examples here; branding scope for a real campaign is confirmed during setup. Branded domains are a separate setup requirement."
  ]),
  Object.freeze([
    "Can I save changes from this homepage example?",
    "No. These edits stay in the current page session. They do not change the flagship campaign, create an account, publish a campaign or accept payments. Saving private campaign content is a separate, authorized Organizer Studio workflow."
  ]),
  Object.freeze([
    "What about pricing, payments and launch?",
    "Public plans have not been announced. Availability, setup scope, platform fees and payment-processing arrangements must be confirmed before launch. A walkthrough request has no charge and does not activate fundraising."
  ])
]);


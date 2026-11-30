import { connectAtxElite } from "@/data/campaigns/connect-atx-elite";

// The flagship uses existing public campaign content. Other examples are illustrative.
export const FLAGSHIP = {
  name: connectAtxElite.organization,
  title: connectAtxElite.headline,
  story: connectAtxElite.subhead,
  logo: connectAtxElite.media.logo,
  photo: connectAtxElite.media.hero,
  community: connectAtxElite.media.community,
};
export const EXAMPLES = [
  { id: "teams", label: "Teams & clubs", name: FLAGSHIP.name, title: FLAGSHIP.title, story: FLAGSHIP.story, priority: "Practice, competition and participation", color: "#b5411b", image: FLAGSHIP.photo, logo: FLAGSHIP.logo, mark: "C", partner: "Season Partner" },
  { id: "school", label: "Schools & PTAs", name: "Rivermere School", title: "Make room for every learner.", story: "Help bring learning materials, creative projects and accessible enrichment within reach.", priority: "Learning materials and creative projects", color: "#234f90", image: { src: "/media/futurefunded/home-obsidian-v2/school-art.webp", alt: "Illustrative school example: students creating art" }, mark: "R", partner: "Learning Partner" },
  { id: "nonprofit", label: "Nonprofits", name: "Neighborhood Collective", title: "More neighbors at the table.", story: "Bring people together around food access, shared meals and everyday community support.", priority: "Food access and shared meals", color: "#17634d", image: { src: "/media/futurefunded/home/community.webp", alt: "Illustrative nonprofit example: garden beds growing fresh food" }, mark: "N", partner: "Community Partner" },
  { id: "community", label: "Faith & community", name: "Open Door Community", title: "Build a place to belong.", story: "Support the spaces, accessible activities and neighborhood connections that bring people together.", priority: "Shared spaces and accessible activities", color: "#783451", image: { src: "/media/futurefunded/home/flagship/community-garden.webp", alt: "Illustrative community example: a family tending a shared garden" }, mark: "O", partner: "Community Partner" },
];
export const STEPS = [ ["identity", "Brand it"], ["story", "Our story"], ["support", "Build support"], ["review", "Review"] ];
export const COLORS = [ ["#b5411b", "Ember"], ["#234f90", "Blue"], ["#17634d", "Green"], ["#783451", "Plum"], ["#101820", "Carbon"] ];
export const QUESTIONS = [
  ["Who is FutureFunded for?", "Teams, clubs, schools, PTAs, nonprofits, faith groups and community organizations. Start with a walkthrough to discuss your organization, campaign and timing."],
  ["Can our campaign look like our organization?", "Organization identity, photography, colors and campaign wording can adapt to the mission. Explore the examples here; branding scope for a real campaign is confirmed during setup. Branded domains are a separate setup requirement."],
  ["Can I save changes from this homepage example?", "No. These edits stay in the current page session. They do not change the flagship campaign, create an account, publish a campaign or accept payments. Saving private campaign content is a separate, authorized Organizer Studio workflow."],
  ["What about pricing, payments and launch?", "Public plans have not been announced. Availability, setup scope, platform fees and payment-processing arrangements must be confirmed before launch. A walkthrough request has no charge and does not activate fundraising."],
];

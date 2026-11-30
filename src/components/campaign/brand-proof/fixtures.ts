import type { Campaign, CampaignMediaAsset } from "@/domain/campaigns/types";

const baseProofIds = ["school", "nonprofit", "community"] as const;
type BaseProofId = (typeof baseProofIds)[number];
export const proofIds = [...baseProofIds, "long-name", "missing-media", "broken-hero", "no-sponsors"] as const;
export type ProofId = (typeof proofIds)[number];
const settings = {
  school: {name: "Northbridge Academy for Science, Arts & Community Learning", highlight: "Community Learning", headline: "Make room for every learner.", summary: "Illustrative school appeal for learning materials, creative projects and accessible enrichment.", action: "#234f90", accent: "#b9d4ff", groups: ["Learning materials", "Creative projects", "Enrichment"], sponsors: true, gallery: 3, typography: "modern"},
  nonprofit: {name: "Open Table Community Foundation", highlight: "Foundation", headline: "Bring more neighbors to the table.", summary: "Illustrative nonprofit appeal for pantry supplies, neighborhood meals and volunteer resources.", action: "#17634d", accent: "#a7e4ce", groups: ["Food access"], sponsors: false, gallery: 1, typography: "editorial"},
  community: {name: "Eastside Neighbors", highlight: "Neighbors", headline: "Build a place to belong.", summary: "Illustrative community appeal for shared spaces, accessible activities and neighborhood connections.", action: "#783451", accent: "#f4bad1", groups: [], sponsors: false, gallery: 0, typography: "modern"},
} as const;

function baseCampaign(id: BaseProofId): Campaign {
  const item = settings[id];
  const asset = (role: string): CampaignMediaAsset => ({src: `/media/brand-proof/${id}-${role}.svg`, alt: `Illustrative ${id} demo artwork; no documentary photograph`, credit: "Demo illustration", illustrative: true, objectPosition: "center", mobileObjectPosition: "center"});
  const labels = id === "school" ? ["Materials", "Creative work", "Access"] : id === "nonprofit" ? ["Pantry supplies", "Shared meals", "Volunteer support"] : ["Shared spaces", "Activities", "Connections"];
  return {
    slug: `demo-${id}`, organization: item.name, location: "Illustrative community", season: "Demo community fund",
    headline: item.headline, subhead: item.summary, raised: 2450, goal: 10000, supporters: 27,
    branding: {typography: item.typography, accent: item.accent, actionColor: item.action},
    capabilities: {donations: true, sponsorships: item.sponsors, commerce: false, peerFundraising: false, events: false},
    media: {logo: {src: `/media/brand-proof/${id}-logo.svg`, alt: `${item.name} illustrative demo identity`, presentation: "identity"}, hero: asset("hero"), story: asset("story")},
    publicPage: {
      support: {
        fundSummary: id === "school" ? "One shared fund supports learning materials, creative projects, and accessible enrichment."
          : id === "nonprofit" ? "One shared fund supports food access, neighborhood meals, and volunteer resources."
          : "One shared fund supports shared spaces, accessible activities, and neighborhood connections.",
        givingDescription: id === "school" ? "How gifts support learning and enrichment."
          : id === "nonprofit" ? "How gifts support food access and neighborhood meals."
          : "How gifts support shared spaces and community activities.",
      },
      needsHeading: "Community priorities", nameplateHighlight: item.highlight, heroFrameLabels: ["Demo mission", "Demo community"],
      storySummary: item.summary, programHeading: "One community. Shared opportunity.", programSummary: "Illustrative priorities for this demo organization.",
      programGroups: [...item.groups], programGroupImages: item.groups.map(() => asset("story")),
      programDetails: "Illustrative program configuration. These categories are not current rosters or verified activities.",
      galleryCaption: "Illustrative demo artwork. No program photographs are represented.",
      opportunity: {heading: "Put community support to work.", body: "This fictional configuration shows how the same campaign components support a different mission.", image: asset("hero")},
      partnershipHeading: "Support the wider mission.", shareHeading: "Invite someone to take part.", shareSummary: "Demo sharing tools show how an organization can invite its community to explore the campaign.",
    },
    story: {heading: "Small acts. Shared possibility.", lede: item.summary, summary: item.summary, narrative: "Fictional demonstration content for branding and responsive layout review only.", facts: [{label: "Record", value: "Fictional demo"}, {label: "Giving", value: "Preview only"}]},
    seasonMission: {title: "What community support makes possible.", summary: item.summary, priorities: labels.map((label,index) => ({id:`priority-${index}`,title:label,summary:`Illustrative support for ${label.toLowerCase()}.`,detail:"Sample allocation category. This demo does not collect funds or promise delivery.",image:asset("story")}))},
    impact: [25,75,150,300,500,1000].map((amount,index) => ({amount,label:labels[index % labels.length],description:"Demo support for a shared community fund.",recommended: amount===150})),
    teams: [], gear: [], athleteGallery: Array.from({length:item.gallery},(_,index) => ({...asset(index===0?"hero":"story"),src:`/media/brand-proof/${id}-gallery-${index}.svg`})),
    sponsorship: item.sponsors ? {tiers:[{slug:"community",name:"Community supporter",price:300,focus:"Shared access",summary:"Illustrative partnership information only."},{slug:"mission",name:"Mission partner",price:750,focus:"Mission",summary:"Illustrative partnership information only.",featured:true}],recognizedSponsors:[]} : undefined,
    supporterDesk: [{slug:"demo-fund",category:"giving",shortLabel:"Demo fund",question:"What does this demo fund show?",answer:"These illustrative priorities show how a shared fund can support this organization’s mission. This demonstration does not accept gifts."},{slug:"demo",category:"trust",shortLabel:"Demo information",question:"Is this a live fundraiser?",answer:"No. This fictional demonstration does not accept gifts or represent an operating organization."}],
  };
}

/** Development-only stress cases; assets and content remain explicitly fictional. */
export function proofCampaign(id: ProofId): Campaign {
  if ((baseProofIds as readonly string[]).includes(id)) return baseCampaign(id as BaseProofId);
  const campaign = structuredClone(baseCampaign(id === "no-sponsors" ? "school" : "community"));
  campaign.slug = `demo-${id}`;
  if (id === "long-name") {
    campaign.organization = "Greater Central Texas Interfaith Coalition for Accessible Arts, Learning and Community Opportunity";
    campaign.headline = "Help every neighbor find a place to learn, create, connect and belong.";
    campaign.branding = { typography: "modern", accent: "#e9c47a", actionColor: "#833b25" };
  }
  if (id === "missing-media") {
    campaign.organization = "Harbor Community Arts & Learning Collective";
    campaign.media = {};
    campaign.athleteGallery = [];
    campaign.publicPage = { ...campaign.publicPage, programGroups: [], programGroupImages: [], opportunity: undefined };
    campaign.seasonMission = campaign.seasonMission && { ...campaign.seasonMission,
      priorities: campaign.seasonMission.priorities.map(priority => ({ ...priority, image: undefined })) };
  }
  if (id === "broken-hero") {
    campaign.media = { ...campaign.media, hero: { src: "/media/brand-proof/intentionally-unavailable.webp", alt: "Intentionally unavailable demonstration image" } };
    campaign.athleteGallery = [];
  }
  if (id === "no-sponsors") {
    campaign.capabilities = { ...campaign.capabilities, sponsorships: false };
    // Keep sample tiers to prove the capability flag is authoritative.
  }
  return campaign;
}

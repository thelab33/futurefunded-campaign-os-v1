import type { Campaign } from "@/domain/campaigns/types";
import { campaignContrast } from "./campaign-branding";

/** Public identity only. Recipient, purpose, payment mode and permission are not inferred here. */
export function campaignPublicIdentity(campaign: Campaign) {
  const candidate = campaign.branding?.actionColor;
  const action = candidate && /^#[a-f0-9]{6}$/i.test(candidate) &&
    campaignContrast(candidate, "#ffffff") >= 4.5 && campaignContrast(candidate, "#fff3eb") >= 4.5 ? candidate : "#b5411b";
  return {
    organization: campaign.organization, title: `${campaign.headline} | ${campaign.organization}`,
    headline: campaign.headline, description: campaign.subhead,
    logo: campaign.media?.logo, photo: campaign.media?.hero,
    action,
  };
}

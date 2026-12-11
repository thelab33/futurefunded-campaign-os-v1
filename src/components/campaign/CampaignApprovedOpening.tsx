import Link from "next/link";
import type { Campaign } from "@/domain/campaigns/types";
import opening from "./CampaignApprovedOpening.module.css";

function OrganizationName({ campaign }: { campaign: Campaign }) {
  const highlight = campaign.publicPage?.nameplateHighlight?.trim();
  const index = highlight ? campaign.organization.toLowerCase().lastIndexOf(highlight.toLowerCase()) : -1;
  return index < 0 ? <>{campaign.organization}</> : <>
    {campaign.organization.slice(0, index)}<span>{campaign.organization.slice(index)}</span>
  </>;
}

export function ApprovedCampaignHeaderIdentity({ campaign, href }: { campaign: Campaign; href: string }) {
  return <div className={opening.headerBrand} data-approved-header-brand>
    <Link href={href} className={opening.headerOrganization} aria-label={`${campaign.organization} campaign overview`}>
      <OrganizationName campaign={campaign} />
    </Link>
    <Link href="/" className={opening.powered} aria-label="Powered by FutureFunded">Powered by <span>FutureFunded</span></Link>
  </div>;
}

export function ApprovedCampaignOpening({ campaign, nameplateOnly = false }: { campaign: Campaign; nameplateOnly?: boolean }) {
  return <section className={opening.opening} data-approved-introduction aria-label={nameplateOnly ? campaign.organization : undefined} aria-labelledby={nameplateOnly ? undefined : "campaign-title"}>
    <div className={opening.nameplate}>
      <div className={opening.organization}><OrganizationName campaign={campaign} /></div>
      <p className={opening.metadata}>{campaign.season}{/\bfund\b/i.test(campaign.season) ? "" : " fund"} <span aria-hidden="true">·</span> {campaign.location}</p>
    </div>
    {!nameplateOnly && <div className={opening.mission}>
      <h1 id="campaign-title" data-view-heading tabIndex={-1}>{campaign.headline}</h1>
      <p>{campaign.subhead}</p>
    </div>}
  </section>;
}

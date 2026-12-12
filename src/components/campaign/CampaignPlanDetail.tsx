import {publicFundingSnapshot,type FundingSource} from "@/domain/campaigns/payment-presentation";
import { publicFundingPriorities } from "@/domain/campaigns/funding-overview";
import type { Campaign } from "@/domain/campaigns/types";
import finish from "./CampaignDialogFinish.module.css";
import { formatCampaignMoney as money } from "@/components/campaign/campaign-format";
import completion from "./CampaignPublicCompletion.module.css";

export function CampaignPlanDetail({ campaign, fundingSource, onPlanGive }: { campaign: Campaign;fundingSource?:FundingSource;onPlanGive?:()=>void }) {
  const priorities = publicFundingPriorities(campaign);
  const fund = /\bseason\b/i.test(campaign.season) ? "season" : "campaign";
  const funding = publicFundingSnapshot({ source: fundingSource, raised: campaign.raised,
    goal: campaign.goal, supporters: campaign.supporters });
  return <div className={`${finish.plan} ${completion.plan}`} data-campaign-plan="season-record">
    <p className={finish.lede}>Contributions join one shared {fund} fund. The organizer directs available funds across these priorities as needs change.</p>
    <div className={`${finish.goal} ${completion.goal}`} aria-label="Shared fund goal">
      <div><span>Fund goal</span><strong>{money(campaign.goal)}</strong></div>
      {funding && <div><span>Remaining toward goal</span><strong>{money(funding.remaining)}</strong></div>}
    </div>
    {priorities.length > 0 ? <>
      <ul className={completion.priorities} aria-label="What contributions support" data-funding-priorities>
        {priorities.map(item => <li key={item.title}><h4>{item.title}</h4><p>{item.summary}</p>{campaign.seasonMission?.priorities.find(priority => priority.title === item.title)?.detail && <p>{campaign.seasonMission.priorities.find(priority => priority.title === item.title)?.detail}</p>}</li>)}
      </ul>
    </> : <p>Funding priorities have not been published. Contributions support the shared {fund} fund.</p>}
    <p className={finish.footnote} data-funding-plan-end>Choosing an amount does not reserve a purchase, create a separate fund or confirm an expense has been paid.</p>
    {onPlanGive && <button type="button" data-r113-plan-give onClick={onPlanGive}>Choose a contribution</button>}
  </div>;
}

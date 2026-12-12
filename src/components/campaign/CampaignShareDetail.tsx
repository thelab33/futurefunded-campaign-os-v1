import type { CheckoutMode } from "@/domain/campaigns/payment-presentation";
import type { Campaign } from "@/domain/campaigns/types";
import { CommunityRelay } from "@/components/campaign/relay/CommunityRelay";

export function CampaignShareDetail({ campaign, canonicalUrl, checkoutMode, checkoutReady }: { campaign: Campaign; canonicalUrl: string | null; checkoutMode?: CheckoutMode; checkoutReady?: boolean }) {
    return <CommunityRelay campaign={campaign} canonicalUrl={canonicalUrl} variant="dialog" liveGiving={checkoutMode === "live" && checkoutReady === true}/>;
}

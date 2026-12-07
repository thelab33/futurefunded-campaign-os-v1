import type { RecordProps } from "@/components/campaign/campaign-types";
import { DonationForm } from "@/components/campaign/checkout/DonationForm";
import {
  campaignGiftReviewCopy,
  campaignImpactPreview,
  sharedSeasonFundDisclosure,
} from "@/components/campaign/campaign-gift-review-copy";
import { givingState } from "@/domain/campaigns/payment-presentation";

export function CampaignGiveDetail({
  campaign, amount, custom, purposes, checkoutReady, checkoutMode, givingDetails, onBack, onChangeAmount, ownerTest,
}: Omit<RecordProps, "chapter" | "canonicalUrl">) {
  const giftCopy = campaignGiftReviewCopy(campaign);
  const selected = campaign.impact.find(option => option.amount === amount);
  const isCustom = Boolean(custom.trim());
  const preview = campaignImpactPreview(
    campaign.slug, givingState(checkoutMode, checkoutReady),
  );
  const previewImpact = preview?.[amount];
  const amountCents = Math.round(amount * 100);
  const purposeId = isCustom ? "shared-season-fund"
    : purposes.find(purpose => purpose.amountCents === amountCents)?.id ?? "shared-season-fund";

  return <div data-campaign-gift-review="c3">
    <DonationForm
      campaignSlug={campaign.slug}
      amountCents={amountCents}
      purposeId={purposeId}
      configured={checkoutReady && (checkoutMode==="live"||checkoutMode==="test")}
      mode={checkoutMode==="live"?"live":"test"}
      ownerTest={ownerTest}
      givingDetails={givingDetails}
      recipientName={campaign.organization}
      initialCustomAmount={isCustom ? custom : undefined}
      frequency="one_time"
      impactLabel={isCustom ? giftCopy.fundLabel : previewImpact?.label ?? selected?.label ?? giftCopy.fundLabel}
      giftCopy={giftCopy}
      impactDescription={isCustom ? undefined : previewImpact?.detail ?? selected?.description}
      impactDisclosure={preview ? sharedSeasonFundDisclosure : undefined}
      onBack={onBack}
      onChangeAmount={onChangeAmount}
    />
  </div>;
}

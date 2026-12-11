"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Campaign } from "@/domain/campaigns/types";
import type { CampaignPresentationV1 } from "@/domain/campaigns/presentation-contract";
import { givingState, publicFundingSnapshot } from "@/domain/campaigns/payment-presentation";
import { fundingMilestoneLabel } from "@/domain/campaigns/funding-milestones";
import { publicContactEmail } from "@/domain/campaigns/public-trust-links";
import { formatCampaignMoney as money } from "./campaign-format";
import { displayedGiftAmount, giftAvailabilityLabel, giftEntryLabel, giftReviewLabel, validGivingPresets } from "./campaign-gift-label";
import styles from "./CampaignLaunch.module.css";
import "./CampaignLaunchResponsive.css";
import { campaignImpactPreview } from "./campaign-gift-review-copy";

type Props = {
  campaign: Campaign;
  presentation: CampaignPresentationV1;
  onGive: () => void;
  onReviewGift: () => void;
  onShare: () => void;
  onSupport: () => void;
  hydrated: boolean;
  amount: number;
  custom: string;
  onPreset: (amount: number) => void;
};

/** Public summary and amount shortcuts. Gift state, validation and payment remain in CampaignExperience. */
export function CampaignSupportPanel({ campaign, presentation, onGive, onShare, onSupport, hydrated, amount, custom, onPreset, onReviewGift }: Props) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const mode = givingState(presentation.giving.checkoutMode, presentation.giving.checkoutReady);
  const funding = publicFundingSnapshot(presentation.funding);
  const milestone = fundingMilestoneLabel(presentation.funding);
  const contact = publicContactEmail(presentation.publicInformation?.supportEmail);
  const recipient = mode === "live" ? presentation.giving.details?.recipientName : null;
  const presets = validGivingPresets(presentation.giving.impact).slice(0, 3);
  const selected = displayedGiftAmount(amount, custom);
  const impact = campaignImpactPreview(campaign.slug, mode);
  const sharedFund = /\bseason\b/i.test(campaign.season) ? "Shared season fund" : "Shared campaign fund";
  return <aside className={styles.summary} data-campaign-summary
    data-funding-state={funding ? funding.gifts === 0 ? "verified-zero" : "verified-progress" : "unavailable"}
    aria-label="Campaign funding and giving" aria-busy={refreshing}>
    <div className={styles.summaryGoal}>
      <span className={styles.eyebrow}>{sharedFund}</span>
      <h2 className={styles.summaryTitle}>Support the {/\bseason\b/i.test(campaign.season) ? "season" : "campaign"}.</h2>
      <div><strong>{money(funding?.raised ?? Math.max(0, campaign.goal))}</strong>
        <span>{funding ? `raised of ${money(funding.goal)} goal` : "Campaign goal"}</span></div>
      {funding && <progress max={funding.goal} value={funding.progressValue}
        aria-label={`${funding.percentLabel === "<0.1" ? "Less than 0.1" : funding.percentLabel}% funded`} />}
    </div>
    <div className={styles.summaryContext} aria-live="polite" aria-atomic="true">
      {funding ? <>
        <p>{funding.gifts === 0 ? "No recorded gifts yet" : `${funding.gifts} recorded ${funding.gifts === 1 ? "gift" : "gifts"}`} · {funding.percentLabel}% funded</p>
        <p>{funding.remaining > 0 ? `${money(funding.remaining)} to reach the goal.` : funding.exceeded > 0 ? `${money(funding.exceeded)} above goal.` : "Goal reached."} Before fees.</p>
        {milestone && <p data-funding-milestone>{milestone}</p>}
      </> : <p>{presentation.funding.source === "test_payment_ledger" ? "Test gifts are excluded from public totals." : "Verified fundraising totals are not available yet."}</p>}
      <p>Every gift supports the shared fund.</p>
      {recipient && <p data-confirmed-recipient>Payment recipient: <strong>{recipient}</strong></p>}
    </div>
    <div className={styles.summaryActions}>
      {presets.length > 0 && <fieldset className={styles.quickGifts}>
        <legend>Choose a contribution</legend>
        <div>{presets.map(preset => <button type="button" key={preset.amount}
          data-quick-gift={preset.amount} aria-pressed={!custom.trim() && amount === preset.amount}
          disabled={!hydrated} onClick={() => onPreset(preset.amount)}>
          <strong>{money(preset.amount)}</strong><span>{impact?.[preset.amount]?.label ?? preset.label}</span>
        </button>)}</div>
      </fieldset>}
      <p className={styles.selectedGift} aria-live="polite">{selected === null ? "Choose a valid amount in giving options." : `${money(selected)} selected · One-time gift`}</p>
      <button type="button" className={styles.donate} onClick={onReviewGift} disabled={!hydrated} data-summary-give
        aria-haspopup="dialog" aria-controls="campaign-detail-dialog" aria-describedby="hero-giving-availability">
        {selected === null ? giftEntryLabel(mode) : giftReviewLabel(amount, custom, mode === "test", mode === "preview")}
      </button>
      <button type="button" className={styles.quiet} data-more-gifts onClick={onGive} disabled={!hydrated} aria-haspopup="dialog" aria-controls="campaign-detail-dialog">More amounts &amp; custom gift</button>

    </div>
    <div className={styles.summaryFoot}>
      <p id="hero-giving-availability">{giftAvailabilityLabel(mode)}</p>
      <div>
        <button type="button" onClick={onShare} disabled={!hydrated} aria-haspopup="dialog" aria-controls="campaign-detail-dialog">Share</button>
        <button type="button" onClick={() => startRefresh(() => router.refresh())} disabled={!hydrated || refreshing}>
          {refreshing ? "Refreshing…" : "Refresh totals"}
        </button>
        {contact ? <a href={`mailto:${contact}`}>Contact organizer</a> : <button type="button" onClick={onSupport} disabled={!hydrated} aria-haspopup="dialog" aria-controls="campaign-detail-dialog">Giving questions</button>}
      </div>
    </div>
  </aside>;
}

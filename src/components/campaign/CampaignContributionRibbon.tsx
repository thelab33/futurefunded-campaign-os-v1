"use client";

import { useTransition, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import type { CampaignSupportPanel } from "./CampaignSupportPanel";
import { givingState } from "@/domain/campaigns/payment-presentation";
import { campaignImpactPreview } from "./campaign-gift-review-copy";
import { displayedGiftAmount, giftAvailabilityLabel, giftEntryLabel, giftReviewLabel, validGivingPresets } from "./campaign-gift-label";
import { formatCampaignMoney as money } from "./campaign-format";
import styles from "./CampaignCourtside.module.css";

type Props = ComponentProps<typeof CampaignSupportPanel>;
function Arrow() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>;
}

/** Shortcuts use the existing gift state. This component never creates a payment. */
export function CampaignContributionRibbon({ campaign, presentation, amount, custom, onPreset, onGive, onReviewGift, hydrated }: Props) {
  const mode = givingState(presentation.giving.checkoutMode, presentation.giving.checkoutReady);
  const presets = validGivingPresets(presentation.giving.impact).slice(0, 3);
  const impact = campaignImpactPreview(campaign.slug, mode);
  const selected = displayedGiftAmount(amount, custom);
  const flagship = campaign.slug === "connect-atx-elite";
  const selectedExample =
    flagship && !custom.trim() && presets.some(preset => preset.amount === amount)
      ? impact?.[amount]?.example
      : undefined;
  const label = selected === null ? giftEntryLabel(mode) : giftReviewLabel(amount, custom, mode === "test", mode === "preview");
  return <aside className={styles.ribbon} data-campaign-summary data-contribution-ribbon aria-label="Campaign giving">
    <p id="courtside-shared-fund" className={styles.srOnly}>Every gift supports the shared season fund.</p>
    <p id="hero-giving-availability" className={styles.srOnly}>{giftAvailabilityLabel(mode)}</p>
    <fieldset className={styles.choices}>
      <legend className={styles.srOnly}>Choose a contribution</legend>
      <div className={styles.ribbonHeading}><span aria-hidden="true">Choose a contribution</span><p className={styles.example} id="ribbon-impact-note">{flagship ? "Suggested amounts" : (campaign.slug === "connect-atx-elite" ? "One shared season fund · Example impact" : "Example impact")}</p></div>
      <div className={styles.presets} role="group" aria-label="Suggested contributions" aria-describedby="ribbon-impact-note courtside-shared-fund">
        {presets.map(preset => {
          const active = !custom.trim() && amount === preset.amount;
          return <button type="button" key={preset.amount} data-quick-gift={preset.amount} aria-pressed={active} onClick={() => onPreset(preset.amount)} disabled={!hydrated}>
            <strong>{money(preset.amount)}</strong><span>{impact?.[preset.amount]?.label ?? preset.label}</span>
            {active && <svg className={styles.check} aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="m4 10 4 4 8-8" /></svg>}
          </button>;
        })}
      </div>
    </fieldset>
    <div className={styles.actions}>
      <button type="button" className={styles.preview} data-summary-give onClick={selected === null ? onGive : onReviewGift} disabled={!hydrated} aria-haspopup="dialog" aria-controls="campaign-detail-dialog" aria-describedby="hero-giving-availability courtside-shared-fund">{label}<Arrow /></button>
      <button type="button" className={styles.custom} data-more-gifts aria-describedby="ribbon-other-amounts-note" onClick={onGive} disabled={!hydrated} aria-haspopup="dialog" aria-controls="campaign-detail-dialog">Custom gift</button>
      <span id="ribbon-other-amounts-note" className={styles.srOnly}>Choose another suggested amount or enter a custom gift.</span>
      <span className={styles.srOnly} role="status" aria-live="polite">{selected === null ? "Choose a valid contribution in giving options." : `${money(selected)} selected · One-time gift`}</span>
    </div>
    {flagship && (
      <p className={styles.giftExample} data-r10-gift-example>
        {selectedExample ? (
          <><strong>Impact</strong>{" "}{selectedExample}</>
        ) : (
          <>Your contribution supports the shared season fund.</>
        )}
      </p>
    )}
    {campaign.slug === "connect-atx-elite" && <div data-r10-trust><span>Organized by {campaign.organization}</span><span>One shared season fund</span><span style={mode === "test" ? { visibility: "hidden" } : undefined} aria-hidden={mode === "test" ? true : undefined}>{giftAvailabilityLabel(mode)}</span></div>}
  </aside>;
}

export function CampaignContributionStatus({ presentation }: Pick<Props, "presentation">) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const mode = givingState(presentation.giving.checkoutMode, presentation.giving.checkoutReady);
  return <div className={styles.status} data-courtside-status>
    <p id="courtside-shared-fund">Every gift supports the shared fund.</p>
    <p id="hero-giving-availability">{mode === "preview" ? "Giving unavailable · Review only. No payment will be taken." : giftAvailabilityLabel(mode)}</p>
    <button type="button" onClick={() => startRefresh(() => router.refresh())} disabled={refreshing} aria-busy={refreshing}>{refreshing ? "Refreshing…" : "Refresh campaign"}</button>
  </div>;
}

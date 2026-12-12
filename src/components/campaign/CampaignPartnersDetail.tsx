"use client";
import Image from "next/image";
import recognitionStyles from "./CampaignSponsorRecognition.module.css";
import type { PublicCampaignInformation } from "@/domain/campaigns/public-information";
import { publicSponsorInquiryUrl, sponsorshipMailto } from "@/domain/campaigns/public-trust-links";
import type { Campaign } from "@/domain/campaigns/types";
import styles from "@/components/campaign/Campaign.module.css";
import { formatCampaignMoney as money } from "@/components/campaign/campaign-format";

import layout from "./CampaignPartnersDetail.module.css";
import { PublicPartnershipInquiry } from "./PublicPartnershipInquiry";

import { approvedBenefits } from "./campaign-approved-benefits";

export function CampaignPartnersDetail({ campaign, sponsorTier = "custom", onSponsorTierSelect, publicInformation, sponsorshipInquiryConfigured, onOpenTier, tierActionsReady = true }: { campaign: Campaign; sponsorTier?: string; onSponsorTierSelect?: (tier: string) => void; publicInformation?: PublicCampaignInformation; sponsorshipInquiryConfigured?: boolean; onOpenTier?: (tier: string) => void; tierActionsReady?: boolean }) {
  const seasonal = /\bseason\b/i.test(campaign.season);
  const sponsorship = campaign.sponsorship;
  const inquiryEmail = sponsorshipMailto(publicInformation?.supportEmail, campaign.organization);
  const inquiryUrl = publicSponsorInquiryUrl(publicInformation?.sponsorInquiryUrl);
  const nativeInquiry = Boolean(sponsorship?.localInquiryEnabled && sponsorshipInquiryConfigured);

  const selectedTier = sponsorship?.tiers.find((tier) => tier.slug === sponsorTier);
  const inquiryFirst = nativeInquiry && !onOpenTier && sponsorship;
  const inquiry = inquiryFirst && (
    <PublicPartnershipInquiry slug={campaign.slug} tiers={sponsorship.tiers}
      selectedTier={sponsorTier} onTierSelect={onSponsorTierSelect} />
  );

  const comparisonTiers = [...(sponsorship?.tiers ?? [])].sort((a, b) => {
    if (!onOpenTier && !nativeInquiry) {
      if (a.slug === sponsorTier && b.slug !== sponsorTier) return -1;
      if (b.slug === sponsorTier && a.slug !== sponsorTier) return 1;
    }
    return a.price - b.price;
  });

  return <div className={styles.recordPartners} data-partner-record="true">
    <p className={styles.recordLede}>{seasonal ? "Help keep the season within reach." : "Help bring the mission within reach."} Compare partnership levels and recognition benefits. Inquiries do not reserve a sponsorship or collect payment; availability is confirmed with the organizer.</p>
    {!onOpenTier && selectedTier && !nativeInquiry && <div data-r112-partner-next><strong>{selectedTier.name} · {money(selectedTier.price)}</strong><p>Discuss availability and recognition directly with the organizer.</p>{inquiryUrl ? <a href={inquiryUrl}>Open inquiry form</a> : inquiryEmail ? <a href={`${inquiryEmail}&body=${encodeURIComponent(`I am interested in ${selectedTier.name} (${money(selectedTier.price)}).`)}`}>Email about this partnership</a> : <p>Contact options are currently unavailable.</p>}</div>}
    {inquiry && <div className={styles.recordPartnerNext}>
      <strong>{selectedTier ? `${selectedTier.name} · ${money(selectedTier.price)}` : "Partnership inquiry"}</strong>
      {inquiry}
    </div>}
    {Boolean(sponsorship?.tiers.length) && <ul className={`${styles.recordTiers} ${layout.tiers}`} aria-label="Partnership levels">
      {comparisonTiers.map((tier) => <li key={tier.slug} data-featured={tier.featured ? "true" : undefined} className={`${layout.tier} ${tier.featured ? styles.recordFeatured : ""}`} data-partnership-selected={sponsorTier === tier.slug ? "true" : undefined}>
        <span className={`${styles.recordTierKicker} ${layout.kicker}`}>{tier.featured ? "Lead partnership" : "Program partnership"}</span>
        <div className={`${styles.recordTierHeading} ${layout.heading}`}><h3>{tier.name}</h3><strong>{money(tier.price)}</strong></div>
        <p className={`${styles.recordTierFocus} ${layout.focus}`}>{tier.focus}</p>
        <p className={`${styles.recordTierSummary} ${layout.summary}`}>{campaign.slug === "connect-atx-elite" && approvedBenefits[tier.name] ? tier.summary.split(/\s*Recognition:/i)[0].trim() : tier.summary}</p>
        {campaign.slug === "connect-atx-elite" && approvedBenefits[tier.name] && <div className={layout.benefits}><strong>Recognition benefits</strong><ul>{approvedBenefits[tier.name].map(benefit => <li key={benefit}>{benefit}</li>)}</ul></div>}
        {onOpenTier ? <button className={layout.inquire} type="button" disabled={!tierActionsReady} aria-haspopup="dialog" aria-controls="campaign-detail-dialog" onClick={() => onOpenTier(tier.slug)}>{nativeInquiry ? "Inquire about " : "View options for "}{tier.name}</button> : nativeInquiry && <button className={layout.inquire} type="button" aria-pressed={sponsorTier === tier.slug} onClick={(event) => { onSponsorTierSelect?.(tier.slug); const form = event.currentTarget.closest("[data-partner-record]")?.querySelector<HTMLElement>(".campaign-partnership-form"); form?.scrollIntoView({block:"start", behavior:"instant"}); form?.focus({preventScroll:true}); }}>{sponsorTier === tier.slug ? "Selected · " : "Inquire about "}{tier.name}</button>}
      </li>)}
    </ul>}
    <div className={styles.recordPartnerNext}>
      {!inquiryFirst && <strong>{seasonal ? "Build the season together." : "Support the mission together."}</strong>}
      {nativeInquiry && onOpenTier ? <p>Select a partnership level to contact the organizer. No payment is collected.</p> : inquiryFirst ? null
        : inquiryUrl ? <a href={inquiryUrl}>Start a partnership conversation <span aria-hidden="true">↗</span></a>
        : inquiryEmail ? <a href={inquiryEmail}>Email campaign support about sponsorship <span aria-hidden="true">↗</span></a>
        : <p>Sponsor inquiries are not available here yet. These levels describe opportunities; no sponsorship is reserved or confirmed on this page.</p>}
      {sponsorship?.recognitionNote && <p>{sponsorship.recognitionNote}</p>}
    </div>
    {Boolean(sponsorship?.recognizedSponsors.length) && <ul className={styles.recordConfirmedSponsors} aria-label="Confirmed community partners">
      {sponsorship?.recognizedSponsors.map((sponsor) => <li key={sponsor.slug}>{sponsor.logo&&<Image unoptimized src={sponsor.logo} alt="" width={112} height={56} className={recognitionStyles.logo}/>}<span>{sponsor.url
        ? <a href={sponsor.url} target="_blank" rel="noreferrer" aria-label={`${sponsor.name} (opens in a new tab)`}>{sponsor.name} <span aria-hidden="true">↗</span></a>
        : sponsor.name}</span></li>)}
    </ul>}
  </div>;
}

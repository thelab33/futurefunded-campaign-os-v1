import type { PublicCampaignInformation } from "@/domain/campaigns/public-information";
import type {PublicGivingDetails} from "@/domain/campaigns/payment-presentation";
import type { Campaign, SupporterDeskItem } from "@/domain/campaigns/types";
import { campaignSupportCopy } from "@/components/campaign/campaign-support-copy";
import styles from "@/components/campaign/CampaignSupportDetail.module.css";

const groups: ReadonlyArray<{ category: SupporterDeskItem["category"]; heading: string; description: string }> = [
  { category: "giving", heading: "Giving & the shared fund", description: "" },
  { category: "trust", heading: "Confirmation & privacy", description: "Transaction records, tax status, and supporter information." },
  { category: "help", heading: "More ways to help", description: "Sponsorship, sharing, and campaign questions." },
];

export function CampaignSupportDetail({ campaign, givingDetails, publicInformation }: { campaign: Campaign;givingDetails?:PublicGivingDetails|null;publicInformation?:PublicCampaignInformation }) {
  const copy = campaignSupportCopy(campaign);
  const email = publicInformation?.supportEmail ?? givingDetails?.supportEmail;
  const privacy = publicInformation?.privacyUrl ?? givingDetails?.privacyUrl;
  const terms = publicInformation?.termsUrl ?? givingDetails?.termsUrl;
  return (
    <div className={styles.supportDetail} data-wave6-support="true">
      <p className={styles.serviceNote} data-campaign-support-summary>
        {copy.fundSummary}
      </p>
      <p className={styles.supportIntro}>
        Questions about supporting {campaign.organization}? Start here.
      </p>
      {groups.map(({ category, heading, description }) => {
        const items = campaign.supporterDesk.filter((item) => item.category === category);
        if (items.length === 0) return null;
        const headingId = `campaign-support-${category}-title`;
        return (
          <section key={category} className={styles.supportGroup} aria-labelledby={headingId}>
            <div className={styles.supportGroupHeader}>
              <h3 id={headingId}>{heading}</h3>
              <p data-campaign-support-giving={category === "giving" ? "true" : undefined}>{category === "giving" ? copy.givingDescription : description}</p>
            </div>
            <div className={styles.answers}>
              {items.map((item) => (
                <details key={item.slug}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        );
      })}
      <aside className={styles.supportAvailability} aria-label="Published support availability">
        <strong>Contact & policies</strong>
        <p>Campaign organization: {campaign.organization}</p>
        <div data-published-trust-links>
          {email ? <p><a href={`mailto:${email}`}>Contact the organizer</a></p> : <p>Organizer contact details have not been published here yet.</p>}
          {privacy ? <p><a href={privacy}>Privacy policy</a></p> : <p>The privacy policy has not been published here yet.</p>}
          {terms ? <p><a href={terms}>Campaign terms</a></p> : <p>Campaign terms have not been published here yet.</p>}
        </div>
        <p>Keep card and bank details out of messages and social posts.</p>
      </aside>
    </div>
  );
}

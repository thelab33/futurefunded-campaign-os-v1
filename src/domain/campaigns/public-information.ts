/** Public-facing editorial destinations; not checkout or payment authority. */
export type PublicCampaignInformation = {
  readonly supportEmail: string | null;
  readonly privacyUrl: string | null;
  readonly termsUrl: string | null;
  readonly sponsorInquiryUrl: string | null;
};

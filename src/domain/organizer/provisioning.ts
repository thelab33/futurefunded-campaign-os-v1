/** C07.1 input contract shared by the private provisioning service. */
export type NewOrganizationCampaign = Readonly<{
  organizationSlug: string;
  organizationName: string;
  campaignSlug: string;
  campaignName: string;
  headline: string;
  summary: string;
  goalCents: number;
}>;

const slugPattern = /^[a-z0-9][a-z0-9-]{1,79}$/;
const clean = (value: unknown, max: number): string | null =>
  typeof value === 'string' && value.trim() === value && value.length >= 2 && value.length <= max &&
  !/[\x00-\x1f\x7f]/.test(value) ? value : null;

export function parseNewOrganizationCampaign(raw: unknown, options: { allowReservedCampaignSlug?: boolean } = {}): NewOrganizationCampaign | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  const organizationSlug = value.organizationSlug;
  const campaignSlug = value.campaignSlug;
  const organizationName = clean(value.organizationName, 160);
  const campaignName = clean(value.campaignName, 160);
  const headline = clean(value.headline, 180);
  const summary = clean(value.summary, 600);
  const goalCents = value.goalCents;
  if (typeof organizationSlug !== 'string' || !slugPattern.test(organizationSlug) ||
      typeof campaignSlug !== 'string' || !slugPattern.test(campaignSlug) ||
      (campaignSlug === 'connect-atx-elite' && !options.allowReservedCampaignSlug) || !organizationName || !campaignName || !headline || !summary ||
      typeof goalCents !== 'number' || !Number.isSafeInteger(goalCents) || goalCents < 100 || goalCents > 100000000000) return null;
  return { organizationSlug, organizationName, campaignSlug, campaignName, headline, summary, goalCents };
}

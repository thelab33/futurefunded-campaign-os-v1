/** Public navigation only. A view never grants publication or payment authority. */
export const campaignViews = ["overview", "impact", "program", "updates", "partners"] as const;
export type CampaignView = typeof campaignViews[number];
export function resolveCampaignView(value: unknown): CampaignView {
  return typeof value === "string" && (campaignViews as readonly string[]).includes(value)
    ? value as CampaignView : "overview";
}

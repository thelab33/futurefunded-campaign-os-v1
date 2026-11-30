import type { Campaign } from "./types";

/** Reuse already-public narrative priorities; never project private allocation data.
 * This overview grants no plan-publication, payment or expense-verification authority.
 */
export function publicFundingPriorities(campaign: Pick<Campaign, "seasonMission" | "story">) {
  const mission = campaign.seasonMission?.priorities ?? [];
  const priorities = mission.length
    ? mission.map(item => ({ title: item.title, summary: item.summary }))
    : (campaign.story?.priorities ?? []).map(item => ({ title: item.label, summary: item.description }));
  const seen = new Set<string>();
  return priorities.filter(item => {
    if (!item.title.trim() || !item.summary.trim() || seen.has(item.title.trim())) return false;
    seen.add(item.title.trim());
    return true;
  }).slice(0, 12);
}

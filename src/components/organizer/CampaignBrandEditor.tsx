"use client";

import { campaignBrandFields, type CampaignBrandDraft } from "@/domain/organizer/campaign-brand";
import { CampaignDraftEditor } from "./CampaignCopyEditor";

export function CampaignBrandEditor({ slug, initial, hasMark }: {
  slug: string;
  initial: CampaignBrandDraft;
  hasMark: boolean;
}) {
  const fields = campaignBrandFields.map(field => ({
    ...field,
    options: field.key === "mark" ? [
      ...(hasMark ? [{ value: "campaign", label: "Approved campaign mark" }] : []),
      { value: "none", label: "Text only" },
    ] : undefined,
  }));
  return <CampaignDraftEditor slug={slug} initial={initial} section="brand" fields={fields} />;
}

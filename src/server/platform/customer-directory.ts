import "server-only";
import { currentOperator } from "./operator-auth";
import { getProvisioningDatabase } from "@/server/organizer/provisioning-database";

export async function readCustomerDirectory(page: number) {
  if (!(await currentOperator())) return null;
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000) throw new Error("Invalid page");
  const result = await getProvisioningDatabase().executor.query<{
    campaign_slug: string; organization_name: string; campaign_name: string | null;
    visibility: string | null; active: boolean; owner_assigned: boolean;
  }>(`SELECT c.campaign_slug, o.display_name AS organization_name,
    v.display_name AS campaign_name, v.visibility,
    (c.status='active' AND o.status='active') AS active,
    EXISTS (SELECT 1 FROM ff_organizer_dispatch.ff_campaign_organizer_members m
      WHERE m.campaign_slug=c.campaign_slug AND m.role='owner') AS owner_assigned
    FROM ff_organizer_dispatch.ff_organization_campaigns c
    JOIN ff_organizer_dispatch.ff_organizations o ON o.id=c.organization_id
    LEFT JOIN ff_organizer_dispatch.ff_campaign_configuration v ON v.campaign_slug=c.campaign_slug
    ORDER BY c.campaign_slug LIMIT 51 OFFSET $1`, [(page-1)*50]);
  return { rows: result.rows.slice(0,50), more: result.rows.length>50 && page<1000 };
}

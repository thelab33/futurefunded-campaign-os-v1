import "server-only";
import { organizerSubject } from "@/lib/organizer-identity";
import { OrganizerAccessError } from "./dispatch-store";
import type { SqlTransactionRunner } from "@/server/database/sql-client";
import { parseNewOrganizationCampaign, type NewOrganizationCampaign } from "@/domain/organizer/provisioning";

export class ProvisioningInputError extends Error {}

/** Trusted operator entry point. Caller must authenticate the operator separately.
 * The database principal must be the reviewed provisioning role, never a public runtime role.
 */
export async function provisionPrivateCampaign(
  db: SqlTransactionRunner,
  input: NewOrganizationCampaign,
  verifiedOwnerEmail: string,
  operatorSubject?: string,
) {
  const value = parseNewOrganizationCampaign(input);
  if (!value) throw new ProvisioningInputError("Invalid provisioning request");
  const owner = organizerSubject(verifiedOwnerEmail);
  return db.transaction(async tx => {
    const account = await tx.query<{email: string; emailVerified: boolean}>(
      `SELECT email, "emailVerified" FROM ff_organizer_auth."user" WHERE lower(email)=lower($1) LIMIT 2`,
      [verifiedOwnerEmail.trim().toLowerCase()],
    );
    if (account.rows.length !== 1 || account.rows[0].emailVerified !== true || organizerSubject(account.rows[0].email) !== owner)
      throw new ProvisioningInputError("Owner account unavailable");
    // Serialize slug creation across concurrent requests. The registry's unique constraints
    // remain the final guard. No existing tenant can be reassigned.
    await tx.query("SELECT pg_advisory_xact_lock(72403, hashtext($1))", [value.campaignSlug]);
    const prior = await tx.query<{campaign_slug: string}>(
      `SELECT campaign_slug FROM ff_organizer_dispatch.ff_organization_campaigns WHERE campaign_slug=$1`,
      [value.campaignSlug],
    );
    if (prior.rows.length) {
      // Recover a lost response only for the identical, untouched private creation.
      // Never overwrite or adopt a pre-existing tenant, even for a verified account.
      const lock = await tx.query<{active: boolean}>(
        `SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation($1) AS active`, [value.campaignSlug]);
      if (lock.rows[0]?.active !== true) throw new OrganizerAccessError("conflict");
      const match = await tx.query<{campaign_slug: string}>(
        `SELECT v.campaign_slug FROM ff_organizer_dispatch.ff_campaign_configuration v
         JOIN ff_organizer_dispatch.ff_organizations o ON o.id=v.organization_id
         JOIN ff_organizer_dispatch.ff_campaign_organizer_members m ON m.campaign_slug=v.campaign_slug
         WHERE v.campaign_slug=$1 AND v.organization_id=$2 AND o.slug=$2 AND o.display_name=$3
           AND v.display_name=$4 AND v.headline=$5 AND v.summary=$6 AND v.goal_cents=$7
           AND v.revision=1 AND v.visibility='private' AND m.actor_subject=$8 AND m.role='owner'`,
        [value.campaignSlug,value.organizationSlug,value.organizationName,value.campaignName,
          value.headline,value.summary,value.goalCents,owner]);
      if (match.rows.length !== 1) throw new OrganizerAccessError("conflict");
      return { organizationSlug:value.organizationSlug,campaignSlug:value.campaignSlug,visibility:"private" as const };
    }
    try {
      await tx.query(
        `INSERT INTO ff_organizer_dispatch.ff_organizations(id,slug,display_name,status)
         VALUES($1,$1,$2,'active')`, [value.organizationSlug, value.organizationName],
      );
      await tx.query(
        `INSERT INTO ff_organizer_dispatch.ff_organization_campaigns(campaign_slug,organization_id,status)
         VALUES($1,$2,'active')`, [value.campaignSlug, value.organizationSlug],
      );
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "23505")
        throw new OrganizerAccessError("conflict");
      throw error;
    }
    const lock = await tx.query<{active: boolean}>(
      `SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation($1) AS active`,
      [value.campaignSlug],
    );
    if (lock.rows[0]?.active !== true) throw new Error("Campaign authority unavailable");
    await tx.query(
      `INSERT INTO ff_organizer_dispatch.ff_campaign_configuration
       (campaign_slug,organization_id,display_name,headline,summary,goal_cents,visibility)
       VALUES($1,$2,$3,$4,$5,$6,'private')`,
      [value.campaignSlug,value.organizationSlug,value.campaignName,value.headline,value.summary,value.goalCents],
    );
    await tx.query(
      `INSERT INTO ff_organizer_dispatch.ff_campaign_organizer_members
       (campaign_slug,actor_subject,role,granted_by) VALUES($1,$2,'owner',$3)`,
      [value.campaignSlug, owner, operatorSubject ?? owner],
    );
    await tx.query(
      `INSERT INTO ff_organizer_dispatch.ff_campaign_membership_audit
       (campaign_slug,actor_subject,target_subject,action,previous_role,new_role)
       VALUES($1,$2,$3,'grant',NULL,'owner')`, [value.campaignSlug, operatorSubject ?? owner, owner],
    );
    await tx.query(
      `INSERT INTO ff_organizer_dispatch.ff_campaign_configuration_audit
       (campaign_slug,actor_subject,action,revision) VALUES($1,$2,'create',1)`,
      [value.campaignSlug,operatorSubject ?? owner],
    );
    return { organizationSlug: value.organizationSlug, campaignSlug: value.campaignSlug, visibility: "private" as const };
  });
}

/** Operator-only acceptance helper. Both reference campaigns must already exist.
 * A new QA fixture must never use any member of either protected campaign.
 * Reuse the existing provisioning transaction and authority locks; no auth bypass.
 */
export async function provisionIndependentAcceptanceCampaign(
  db: SqlTransactionRunner, input: NewOrganizationCampaign, verifiedOwnerEmail: string,
  operatorSubject: string, referenceSlugs: readonly string[],
) {
  const value = parseNewOrganizationCampaign(input);
  const qa = /^ff(?:[a-z0-9]{1,12})?-qa-[a-z0-9][a-z0-9-]{2,60}$/;
  if (!value || !qa.test(value.campaignSlug) || value.organizationSlug !== value.campaignSlug ||
      referenceSlugs.length !== 2 || new Set(referenceSlugs).size !== 2 ||
      !referenceSlugs.includes("connect-atx-elite") ||
      referenceSlugs.some(slug => slug !== "connect-atx-elite" && !qa.test(slug)) ||
      referenceSlugs.includes(value.campaignSlug)) throw new ProvisioningInputError("Invalid acceptance scope");
  const owner = organizerSubject(verifiedOwnerEmail);
  return db.transaction(async tx => {
    for (const slug of [...referenceSlugs].sort()) {
      const lock = await tx.query<{active: boolean}>(
        "SELECT ff_organizer_dispatch.lock_campaign_authority_for_operation($1) AS active", [slug]);
      if (lock.rows[0]?.active !== true) throw new ProvisioningInputError("Reference campaign unavailable");
      const members = await tx.query<{actor_subject: string; role: string}>(
        "SELECT actor_subject, role FROM ff_organizer_dispatch.ff_campaign_organizer_members WHERE campaign_slug=$1", [slug]);
      if (!members.rows.some(row => row.role === "owner") || members.rows.some(row => row.actor_subject === owner))
        throw new ProvisioningInputError("Independent owner required");
    }
    const result = await provisionPrivateCampaign({executor: tx, transaction: work => work(tx)}, value, verifiedOwnerEmail, operatorSubject);
    const members = await tx.query<{actor_subject: string; role: string}>(
      "SELECT actor_subject, role FROM ff_organizer_dispatch.ff_campaign_organizer_members WHERE campaign_slug=$1", [value.campaignSlug]);
    if (members.rows.length !== 1 || members.rows[0].actor_subject !== owner || members.rows[0].role !== "owner")
      throw new ProvisioningInputError("Fixture membership mismatch");
    return result;
  });
}

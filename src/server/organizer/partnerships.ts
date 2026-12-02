import { productionSponsorshipEnabled } from "./production-sponsorship-policy";
import "server-only";
import { randomUUID } from "node:crypto";
import { getCampaign } from "@/data/campaigns";
import { privateTrustEnabled } from "./campaign-trust";
import { getOrganizerDispatchDatabase } from "./dispatch-database";
import { readCampaignAuthority, type OrganizerIdentity } from "./campaign-authority";
import { OrganizerAccessError } from "./dispatch-store";
import { canTransition, type Partnership, type PartnershipMutation, type PartnershipWorkspace } from "@/domain/organizer/partnerships";
const table = "ff_organizer_dispatch.ff_campaign_partnerships";
const audit = "ff_organizer_dispatch.ff_campaign_partnership_audit";
const fields = "id, business, email, tier, note, status, revision";
export function partnershipTiers(slug: string) {
  return (getCampaign(slug)?.sponsorship?.tiers ?? []).map(({slug,name,price}) => ({slug,name,price}));
}
export async function readPartnerships(slug: string, actor: OrganizerIdentity): Promise<PartnershipWorkspace> {
  if (!privateTrustEnabled() && !productionSponsorshipEnabled(slug)) throw new OrganizerAccessError("forbidden");
  return getOrganizerDispatchDatabase().transaction(async tx => {
    if (await readCampaignAuthority(tx,slug,actor) !== "owner") throw new OrganizerAccessError("forbidden");
    const {rows} = await tx.query<Partnership>(`SELECT ${fields} FROM ${table} WHERE campaign_slug=$1 ORDER BY created_at DESC,id LIMIT 101`,[slug]);
    if (rows.length > 100) throw new OrganizerAccessError("conflict");
    return {tiers:partnershipTiers(slug),entries:[...rows]};
  });
}
export async function changePartnership(slug:string, actor:OrganizerIdentity, input:PartnershipMutation):Promise<Partnership> {
  if (!privateTrustEnabled() && !productionSponsorshipEnabled(slug)) throw new OrganizerAccessError("forbidden");
  return getOrganizerDispatchDatabase().transaction(async tx => {
    if (await readCampaignAuthority(tx,slug,actor) !== "owner") throw new OrganizerAccessError("forbidden");
    let saved: Partnership | undefined;
    if (input.action === "create") {
      if (input.tier !== "custom" && !partnershipTiers(slug).some(t => t.slug === input.tier)) throw new OrganizerAccessError("conflict");
      const {rows:[count]}=await tx.query<{count:number}>(`SELECT count(*)::int AS count FROM ${table} WHERE campaign_slug=$1`,[slug]);
      if (!count || count.count >= 100) throw new OrganizerAccessError("conflict");
      const {rows}=await tx.query<Partnership>(`INSERT INTO ${table}(campaign_slug,id,business,email,tier,note) VALUES($1,$2,$3,$4,$5,$6) RETURNING ${fields}`,[slug,randomUUID(),input.business,input.email,input.tier,input.note]);
      saved=rows[0];
    } else {
      const {rows:[old]}=await tx.query<Partnership>(`SELECT ${fields} FROM ${table} WHERE campaign_slug=$1 AND id=$2`,[slug,input.id]);
      if (!old) throw new OrganizerAccessError("forbidden");
      if (old.revision !== input.revision || !canTransition(old.status,input.status)) throw new OrganizerAccessError("conflict");
      const {rows}=await tx.query<Partnership>(`UPDATE ${table} SET status=$3,revision=revision+1 WHERE campaign_slug=$1 AND id=$2 AND revision=$4 RETURNING ${fields}`,[slug,input.id,input.status,input.revision]);
      saved=rows[0];
    }
    if (!saved) throw new OrganizerAccessError("conflict");
    await tx.query(`INSERT INTO ${audit}(campaign_slug,partnership_id,revision,actor_subject,status) VALUES($1,$2,$3,$4,$5)`,[slug,saved.id,saved.revision,actor.subject,saved.status]);
    return saved;
  });
}

export const partnershipStatuses = ["new", "contacted", "confirmed", "declined", "closed"] as const;
export type PartnershipStatus = typeof partnershipStatuses[number];
export type PartnershipTier = { slug: string; name: string; price: number };
export type Partnership = { id: string; business: string; email: string; tier: string; note: string; status: PartnershipStatus; revision: number };
export type PartnershipWorkspace = { tiers: PartnershipTier[]; entries: Partnership[] };
export type PartnershipMutation = { action: "create"; business: string; email: string; tier: string; note: string } | { action: "transition"; id: string; revision: number; status: PartnershipStatus };
const next: Record<PartnershipStatus, readonly PartnershipStatus[]> = {new:["contacted","declined","closed"],contacted:["confirmed","declined","closed"],confirmed:["closed"],declined:["closed"],closed:[]};
export function nextPartnershipStatuses(status: PartnershipStatus) { return next[status]; }
export function canTransition(from: PartnershipStatus, to: PartnershipStatus) { return next[from]?.includes(to) === true; }
const text = (v: unknown, max: number, empty = false): v is string => typeof v === "string" && v.trim().length <= max && (empty || v.trim().length > 0) && !/[\u0000-\u001f\u007f]/.test(v);
export function validatePartnershipMutation(v: Record<string, unknown>, tiers: readonly PartnershipTier[]): PartnershipMutation | null {
  if (v.action === "create") {
    if (Object.keys(v).some(k => !["action","business","email","tier","note"].includes(k))) return null;
    if (!text(v.business,120) || !text(v.email,254) || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v.email.trim()) || !text(v.note,500,true) || typeof v.tier !== "string" || !(v.tier === "custom" || tiers.some(t => t.slug === v.tier))) return null;
    return {action:"create",business:v.business.trim(),email:v.email.trim(),tier:v.tier,note:v.note.trim()};
  }
  if (v.action === "transition") {
    if (Object.keys(v).some(k => !["action","id","revision","status"].includes(k))) return null;
    if (typeof v.id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v.id) || typeof v.revision !== "number" || !Number.isInteger(v.revision) || v.revision < 1 || v.revision >= 2147483647 || !partnershipStatuses.includes(v.status as PartnershipStatus)) return null;
    return {action:"transition",id:v.id,revision:v.revision,status:v.status as PartnershipStatus};
  }
  return null;
}

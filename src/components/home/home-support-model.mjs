const PACKAGES = {
  civic: ["Park Supporter", "Neighborhood Partner"],
  arts: ["Arts Supporter", "Exhibit Partner"],
  teams: ["Supporting Sponsor", "Community Partner"],
  school: ["Classroom Supporter", "Education Partner"],
  nonprofit: ["Neighborhood Supporter", "Neighborhood Partner"],
  community: ["Community Supporter", "Neighborhood Partner"]
};

const TIER_AMOUNTS = [300, 750, 1500];
const ALLOWED_AUDIENCES = new Set(Object.keys(PACKAGES));
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const CANONICAL_CAMPAIGN_PATH = "/c/connect-atx-elite";

export function sponsorExamples(audience, partner) {
  const base = PACKAGES[audience] || PACKAGES.community;
  const thirdTier = typeof partner === "string" && partner.trim() ? partner.trim() : "Season Partner";
  return [...base, thirdTier].map((name, i) => ({
    name,
    amount: TIER_AMOUNTS[i]
  }));
}

export function flagshipShareLink(canonical, origin) {
  try {
    const base = typeof origin === "string" && origin.trim() ? origin : undefined;
    const u = new URL(canonical || CANONICAL_CAMPAIGN_PATH, base);
    const local = LOCAL_HOSTS.has(u.hostname);
    const validScheme = u.protocol === "https:" || (local && u.protocol === "http:");
    if (
      !validScheme ||
      u.username ||
      u.password ||
      u.search ||
      u.hash ||
      u.pathname !== CANONICAL_CAMPAIGN_PATH
    ) {
      return { url: "", local: false };
    }
    return { url: u.href, local };
  } catch {
    return { url: "", local: false };
  }
}

export function organizationShareLink(canonical, origin, audience) {
  if (!ALLOWED_AUDIENCES.has(audience)) {
    return { url: "", local: false };
  }
  const flagship = flagshipShareLink(canonical, origin);
  if (audience === "teams" || !flagship.url) {
    return flagship;
  }
  const target = new URL("/", flagship.url);
  target.searchParams.set("example", audience);
  target.hash = "platform";
  return { url: target.href, local: flagship.local };
}

export async function copyShareLink(field, clipboard, doc) {
  if (!field?.value) return false;

  try {
    if (clipboard?.writeText) {
      await clipboard.writeText(field.value);
      return true;
    }
  } catch {
    // Fall through to selection/execCommand fallback.
  }

  if (!doc) return false;

  const previous = doc.activeElement;
  field.focus?.();
  field.select?.();
  field.setSelectionRange?.(0, field.value.length);

  try {
    if (typeof doc.execCommand === "function" && doc.execCommand("copy")) {
      previous?.focus?.({ preventScroll: true });
      return true;
    }
  } catch {
    // Keep the field selected for manual copy.
  }

  return false;
}


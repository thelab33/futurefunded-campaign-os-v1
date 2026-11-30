const PACKAGES = {
  teams: ['Supporting Sponsor', 'Community Partner'],
  school: ['Classroom Supporter', 'Education Partner'],
  nonprofit: ['Neighborhood Supporter', 'Neighborhood Partner'],
  community: ['Community Supporter', 'Neighborhood Partner'],
};
export function sponsorExamples(audience, partner) {
  return [...(PACKAGES[audience] || PACKAGES.community), partner].map((name, i) => ({ name, amount: [300, 750, 1500][i] }));
}
export function flagshipShareLink(canonical, origin) {
  try {
    const u = new URL(canonical || '/c/connect-atx-elite', origin || undefined);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
    if ((u.protocol !== 'https:' && !(local && u.protocol === 'http:')) || u.username || u.password || u.search || u.hash || u.pathname !== '/c/connect-atx-elite') return { url: '', local: false };
    return { url: u.href, local };
  } catch { return { url: '', local: false }; }
}

export function organizationShareLink(canonical, origin, audience) {
  if (!['teams','school','nonprofit','community'].includes(audience)) return { url: '', local: false };
  if (audience === 'teams') return flagshipShareLink(canonical, origin);
  const flagship = flagshipShareLink(canonical, origin);
  if (!flagship.url) return flagship;
  const target = new URL('/', flagship.url);
  target.searchParams.set('example', audience);
  target.hash = 'platform';
  return { url: target.href, local: flagship.local };
}

export async function copyShareLink(field, clipboard, doc) {
  if (!field?.value) return false;
  try {
    if (clipboard?.writeText) { await clipboard.writeText(field.value); return true; }
  } catch { /* Use the selected-field fallback below. */ }
  const previous = doc.activeElement;
  field.focus(); field.select(); field.setSelectionRange(0, field.value.length);
  try {
    if (typeof doc.execCommand === 'function' && doc.execCommand('copy')) {
      previous?.focus?.({ preventScroll: true });
      return true;
    }
  } catch { /* Keep the field selected. */ }
  return false;
}

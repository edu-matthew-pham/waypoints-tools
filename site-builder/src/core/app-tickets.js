// Which app in which site a ticket stands for, so an app changed in App Builder goes back to the right place.
// A ticket is { slug, from, keys, at }: the app's folder; the visit that made it; and every name this site has had.
// A site gets a new name (state.key) each time Site Builder opens, so opening adds the new one to its tickets.
const MOST = 40;

const clean = (all) => Object.fromEntries(Object.entries(all && typeof all === 'object' ? all : {})
  .filter(([, t]) => t && typeof t.slug === 'string' && Array.isArray(t.keys)));
const newest = (all) => Object.fromEntries(Object.entries(all).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, MOST));

export function readTickets(text) { try { return clean(JSON.parse(text)); } catch { return {}; } }

// The ticket for this app in this site: the one it has, or a new one. before: the site's name last visit, if it's that site
export function ticketFor(all, { slug, key, before = null, id, now = Date.now() }) {
  const had = Object.entries(all).find(([, t]) => t.slug === slug && t.keys.includes(key));
  const ticket = had ? had[0] : id;
  const keys = [...new Set([...(had ? had[1].keys : []), ...(before ? [before] : []), key])];
  return { ticket, all: newest({ ...all, [ticket]: { slug, from: key, keys, at: now } }) };
}
// This site was opened again under a new name
export function sameSite(all, before, key) {
  if (!before || before === key) return all;
  return Object.fromEntries(Object.entries(all).map(([id, t]) => [id, t.keys.includes(before) && !t.keys.includes(key) ? { ...t, keys: [...t.keys, key] } : t]));
}
// The open site's tickets: [{ ticket, slug, here }]. here: this very tab made it, so it goes first if two have the site open
export const ticketsOf = (all, key) => Object.entries(all).filter(([, t]) => t.keys.includes(key))
  .map(([ticket, t]) => ({ ticket, slug: t.slug, here: t.from === key }));

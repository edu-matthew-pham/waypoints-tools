// Whose records are whose: where what an app remembers ("Remember between visits") is kept, app by app.
//
// In App Builder: an app made here has its own name, project.appId, and its records go under it, so a new app never opens
// with an earlier one's rows. An app from before this (no appId) keeps using the shared place it always has, so nothing it
// kept has to move. A lesson's address already has a place of its own, so appId changes nothing there.
//
// In a play link: each link keeps its own records, as it always has. The link also carries the app's name, so a changed
// app's new link can offer the records from the link before. They're copied only when the person says so: a link is
// something anyone can make, and one saying it's your app shouldn't get your rows without asking.
// Shell code: no DOM; core/ knows nothing about this.

export const PLAYGROUND = 'appbuilder.prototype.v1'; // plain App Builder, where many apps share one address (carry.js)
const PLAY = 'appbuilder.play.', EXPORT = 'appbuilder.standalone.', KEPT_LINKS = 20;

const VALID = /^[a-z0-9]{12,32}$/;
export const newAppId = () => [...crypto.getRandomValues(new Uint8Array(10))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const appIdOf = (project) => (VALID.test(project?.appId) ? project.appId : null);

// Changes p. id: whose records it uses from here on (null: the shared place, for an app from before 29 Dec 2026)
export function setAppId(p, id) { if (id) p.appId = id; else delete p.appId; return p; }

// Where an app's records go, for localStore (player.js). storeKey: this App Builder's own key
export const recordsBase = (storeKey, project) => (storeKey === PLAYGROUND && appIdOf(project) ? `${storeKey}.app.${project.appId}` : storeKey);

// What a play link says the app is. An app without a name of its own has one made for it here, kept beside its work and not in
// it, so its records in App Builder stay where they are. Changes nothing in project.
export function withAppId(project, storeKey, storage) {
  if (appIdOf(project)) return project;
  let id = null;
  try {
    id = storage.getItem(storeKey + '.appid');
    if (!VALID.test(id || '')) storage.setItem(storeKey + '.appid', id = newAppId());
  } catch { return project; } // storage blocked: a link as before, with no name
  return { ...project, appId: id };
}

// ---------- play links ----------
// at: where these are kept. PLAY by link; EXPORT (below) by the app's name
export const playBase = (link) => PLAY + link;
const listKey = (project, at) => `${at}app.${project.appId}`;
const slot = (link, name, at) => `${at}${link}.remember.${name}`;
const names = (project) => (project.variables || []).filter((v) => v.remember).map((v) => v.name);
const has = (storage, link, project, at) => names(project).some((n) => storage.getItem(slot(link, n, at)) != null);
// this app's links opened in this browser, newest first: [{ link, no: true when its person said to start without }]
function links(storage, project, at) {
  try { const l = JSON.parse(storage.getItem(listKey(project, at)) || '[]'); return Array.isArray(l) ? l.filter((x) => x && typeof x.link === 'string') : []; } catch { return []; }
}

// The link whose records this one could use, or null: only for a link with none yet, whose person hasn't said no
export function earlierLink(storage, project, link, at = PLAY) {
  if (!appIdOf(project)) return null;
  try {
    const all = links(storage, project, at);
    if (all.find((x) => x.link === link)?.no || has(storage, link, project, at)) return null;
    return all.find((x) => x.link !== link && has(storage, x.link, project, at))?.link ?? null;
  } catch { return null; }
}
// Copy them over; the earlier link keeps its own. All or nothing: false when there isn't room
export function bringRecords(storage, project, from, link, at = PLAY) {
  const done = [];
  try {
    for (const n of names(project)) {
      const t = storage.getItem(slot(from, n, at));
      if (t == null) continue;
      done.push(n); storage.setItem(slot(link, n, at), t);
    }
    return true;
  } catch {
    for (const n of done) { try { storage.removeItem(slot(link, n, at)); } catch { /* blocked */ } }
    return false;
  }
}
// Note that this link was opened, so a later one can find its records
export function noteLink(storage, project, link, { no = false, at = PLAY } = {}) {
  if (!appIdOf(project) || !names(project).length) return;
  try {
    const all = links(storage, project, at), was = all.find((x) => x.link === link);
    storage.setItem(listKey(project, at), JSON.stringify([{ link, ...(no || was?.no ? { no: true } : {}) }, ...all.filter((x) => x.link !== link)].slice(0, KEPT_LINKS)));
  } catch { /* storage blocked */ }
}

// ---------- an exported web app, or an app in a site ----------
// Its records are kept under its name, so a renamed one would start empty. It takes the ones from the name before, without
// asking: these are pages the maker put on their own site, and any page there could read them already.
export function exportBase(storage, project, name) {
  if (storage && appIdOf(project)) {
    const from = earlierLink(storage, project, name, EXPORT);
    if (from) bringRecords(storage, project, from, name, EXPORT);
    noteLink(storage, project, name, { at: EXPORT });
  }
  return EXPORT + name;
}

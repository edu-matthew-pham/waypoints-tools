// Passing an app between Site Builder and App Builder, in the same browser, with no file to save and find.
//
// Both tools share a web address, so they share this browser's storage. An app waits in a small box (IndexedDB) until the
// other tool takes it out, and a BroadcastChannel says when something is waiting or was taken. The box means it still
// arrives when the other tab was asleep (tablets do that) or closed. Nothing is sent anywhere.
//   to-app:<ticket>   Site Builder → App Builder: an app to change, when it's too big for a link
//   to-site:<ticket>  App Builder → Site Builder: the changed app
// A ticket says which app, in which site. Only Site Builder knows what it stands for (site-builder/src/ui/app-return.js).
const DB = 'waypoints-app-handoff', STORE = 'box', CHANNEL = 'waypoints-app-handoff';
const KEEP = 7 * 24 * 3600 * 1000; // something nobody came for is cleared after a week

export const isTicket = (t) => typeof t === 'string' && /^[a-z0-9]{8,40}$/.test(t);
export const newTicket = () => [...crypto.getRandomValues(new Uint8Array(10))].map((b) => b.toString(16).padStart(2, '0')).join('');

let opening = null;
function db() {
  opening ||= new Promise((ok) => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => ok(req.result);
      req.onerror = req.onblocked = () => ok(null);
    } catch { ok(null); }
  });
  return opening;
}
const run = (d, mode, fn) => new Promise((ok, fail) => {
  const t = d.transaction(STORE, mode), out = fn(t.objectStore(STORE));
  t.oncomplete = () => ok(out?.result);
  t.onerror = t.onabort = () => fail(t.error || new Error('Storage error'));
});

// Can this browser pass an app over at all? (Some block storage: then it's Save, and Replace…)
export const canHandOver = async () => typeof BroadcastChannel === 'function' && !!(await db());

// what: { bytes, name }. A newer one for the same ticket takes the older one's place
export async function putInBox(key, what) {
  const d = await db();
  if (!d) throw new Error('This browser is blocking storage.');
  await run(d, 'readwrite', (s) => s.put({ ...what, at: Date.now() }, key));
}
// Take it out: one transaction, so of two tabs only one gets it. null: nothing there
export async function takeFromBox(key) {
  const d = await db();
  if (!d) return null;
  let got = null;
  await run(d, 'readwrite', (s) => {
    const r = s.get(key);
    r.onsuccess = () => { got = r.result || null; if (got) s.delete(key); };
  });
  return got;
}
export async function keysInBox() {
  const d = await db();
  return d ? run(d, 'readonly', (s) => s.getAllKeys()) : [];
}
export async function tidyBox(now = Date.now()) {
  const d = await db();
  if (!d) return;
  await run(d, 'readwrite', (s) => {
    const r = s.openCursor();
    r.onsuccess = () => { const c = r.result; if (!c) return; if (!(now - c.value?.at < KEEP)) c.delete(); c.continue(); };
  });
}

// Messages: { what: 'sent' | 'taken' | 'refused', ticket, why? }. -> { tell(message), close() }
export function handoffChannel(onMessage) {
  let bc = null;
  try { bc = new BroadcastChannel(CHANNEL); bc.onmessage = (e) => { if (e.data && isTicket(e.data.ticket)) onMessage(e.data); }; } catch { /* the box still works */ }
  return { tell: (m) => bc?.postMessage(m), close: () => bc?.close() };
}

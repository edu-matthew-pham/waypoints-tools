// IndexedDB media store, shared across tools. Keeps uploaded files in this browser on this device (nothing is sent
// anywhere). Projects keep only short `media:<8-hex>` references; loaded files get object URLs in memory so views
// render synchronously. Fails safe: without IndexedDB, uploads stay inside the project as data: URLs.
import {
  refFile, newRef, collectRefs, refsInText, hasMediaUrl, setMediaUrl, mediaUrl, dataUrlToBytes,
} from './media.js';

const STORE = 'media';
const GRACE = 24 * 3600 * 1000; // files nothing points to are tidied after a day (another tab may still use them)
const FULL = 0.8; // warn when the site has used this much of what the browser allows

export const mb = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : bytes >= 1e7 ? `${Math.round(bytes / 1e6)} MB` : `${(bytes / 1e6).toFixed(1)} MB`);

const withCharset = (type) => (/^text\//.test(type) && !/charset=/i.test(type) ? type + ';charset=utf-8' : type);
const toBlob = (dataUrl) => { const { type, bytes } = dataUrlToBytes(dataUrl); return new Blob([bytes], { type: withCharset(type) }); };

export function createMediaStore({ dbName, storagePrefix, appName = 'This tool' }) {
  let notify = () => {};
  let dbp = null;
  let asked = false;
  let warned = false;

  function db() {
    dbp ||= new Promise((ok) => {
      try {
        const req = indexedDB.open(dbName, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
        req.onsuccess = () => ok(req.result);
        req.onerror = req.onblocked = () => ok(null);
      } catch { ok(null); }
    });
    return dbp;
  }

  function tx(d, mode, fn) {
    return new Promise((ok, fail) => {
      const t = d.transaction(STORE, mode);
      const out = fn(t.objectStore(STORE));
      t.oncomplete = () => ok(out?.result);
      t.onerror = t.onabort = () => fail(t.error || new Error('Media store error'));
    });
  }
  const get = (d, id) => tx(d, 'readonly', (s) => s.get(id));

  function persist() {
    if (asked) return;
    asked = true;
    try { navigator.storage?.persist?.().catch(() => {}); } catch { /* not offered */ }
  }

  async function usage() {
    try { const e = await navigator.storage?.estimate?.(); return e ? { usage: e.usage || 0, quota: e.quota || 0 } : null; } catch { return null; }
  }

  async function checkRoom() {
    const u = await usage();
    if (!u?.quota || warned || u.usage < FULL * u.quota) return;
    warned = true;
    notify(`This browser’s storage for ${appName} is nearly full (${mb(u.usage)} of about ${mb(u.quota)}). Save your work, then remove pictures you no longer need.`);
  }

  async function keepBlob(blob) {
    const d = await db();
    if (!d) return null;
    persist();
    let ref;
    try {
      for (;;) { ref = newRef(); if (!(await get(d, ref))) break; }
      await tx(d, 'readwrite', (s) => s.put({ id: ref, blob, type: blob.type, size: blob.size, added: Date.now() }));
    } catch (e) {
      notify(e?.name === 'QuotaExceededError'
        ? 'There is no room left in this browser to keep that. Save your work, then remove pictures you no longer need.'
        : 'Could not keep that file in this browser.');
      return null;
    }
    setMediaUrl(ref, URL.createObjectURL(blob), blob.type);
    checkRoom();
    return ref;
  }

  async function keep(dataUrl) {
    const blob = toBlob(dataUrl);
    return { data: (await keepBlob(blob)) || dataUrl, size: blob.size, type: blob.type };
  }

  async function load(value) {
    const want = [...collectRefs(value)].filter((r) => !hasMediaUrl(r));
    if (!want.length) return 0;
    const d = await db();
    if (!d) return want.length;
    let missing = 0;
    for (const ref of want) {
      try {
        const rec = await get(d, ref);
        if (rec?.blob) setMediaUrl(ref, URL.createObjectURL(rec.blob), rec.type || rec.blob.type); else missing++;
      } catch { missing++; }
    }
    return missing;
  }

  async function getFile(ref) {
    const d = await db();
    if (!d) return null;
    const rec = await get(d, refFile(ref)).catch(() => null);
    return rec?.blob ? { blob: rec.blob, type: rec.type || rec.blob.type } : null;
  }

  async function keepAs(ref, blob) {
    const d = await db();
    if (!d) return null;
    const same = await get(d, ref).catch(() => null);
    if (same) {
      if (same.size === blob.size && (same.type || '') === (blob.type || '')) {
        if (!hasMediaUrl(ref)) setMediaUrl(ref, URL.createObjectURL(same.blob), same.type);
        return ref;
      }
      return keepBlob(blob);
    }
    persist();
    try { await tx(d, 'readwrite', (s) => s.put({ id: ref, blob, type: blob.type, size: blob.size, added: Date.now() })); }
    catch { return null; }
    setMediaUrl(ref, URL.createObjectURL(blob), blob.type);
    return ref;
  }

  async function tidy(current) {
    const d = await db();
    if (!d) return 0;
    const used = collectRefs(current);
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith(storagePrefix)) refsInText(localStorage.getItem(k), used);
      }
    } catch { return 0; }
    const old = Date.now() - GRACE;
    const gone = [];
    await tx(d, 'readwrite', (s) => {
      const req = s.openCursor();
      req.onsuccess = () => {
        const c = req.result;
        if (!c) return;
        if (!used.has(c.value.id) && (c.value.added || 0) < old) { gone.push(c.value.id); c.delete(); }
        c.continue();
      };
    }).catch(() => {});
    for (const ref of gone) { const u = mediaUrl(ref); if (u) URL.revokeObjectURL(u); }
    return gone.length;
  }

  return {
    setNotify(fn) { notify = fn; },
    available: async () => !!(await db()),
    usage,
    keepBlob,
    keep,
    load,
    getFile,
    keepAs,
    tidy,
  };
}

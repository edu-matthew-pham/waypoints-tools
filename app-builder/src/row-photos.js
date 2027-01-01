// The pictures in a person's rows, kept as files in the maker's Supabase project (core/supabase.js, pictures; plans/photos-plan.md).
// A row there holds photo:<its id>/<file's name>. In the app the field holds a media reference, like any picture someone took,
// so everything that shows a picture works as it did. One of these belongs to one signed-in person, and goes when they sign out.
//
// A picture is fetched the first time something shows it. Files never change, so each is fetched once. Nothing is kept in the browser.
import { bringLater, clearLater, dataUrlToBytes, hasMediaUrl, isRef, mediaType, mediaUrl, newRef, refFile, refTaken, setMediaUrl } from './core/media.js';
import { PHOTO_TYPES, newRowId, photoPath, photoValue } from './core/supabase.js';
import { SupabaseProblem } from './supabase-client.js';

const AT_ONCE = 4, BIG = 1_500_000;
export const isMade = (v) => typeof v === 'string' && (isRef(v) || /^data:image\//.test(v) || v.startsWith('blob:')); // and not the name of one in the app

export class RowPhotos {
  // account: supabase-client.js. shrink(blob) -> a smaller JPEG, for a page that can draw
  constructor(account, { shrink = null, onArrive = () => {} } = {}) {
    Object.assign(this, { account, shrink, onArrive, user: account.session?.user });
    this.refs = new Map(); // 'table path' -> its reference in the app
    this.files = new Map(); // 'table path' -> { ref, row, state: '', 'waiting', 'here' or 'lost', done }
    this.sent = new Map(); // 'table row value' -> path, for a picture made here
    this.queue = []; this.busy = 0; this.over = false;
  }
  #mine() { if (this.over || this.account.session?.user !== this.user) throw new SupabaseProblem('signedout'); }

  // What a row in Supabase says -> what the app's row holds. The rules decide who gets the file, so this asks for nothing yet
  show(table, row, value) {
    const path = photoPath(value, row);
    if (!path) return value;
    const id = `${table} ${path}`;
    if (!this.refs.has(id)) {
      const ref = newRef(refTaken);
      this.refs.set(id, ref); this.files.set(id, { ref, table, path, state: '' });
      bringLater(ref, () => this.#want(id));
    }
    const ref = this.refs.get(id);
    this.sent.set(`${table} ${row} ${ref}`, path);
    return ref;
  }
  // Pictures that couldn't be fetched are asked for again
  retry() { for (const [id, f] of this.files) if (f.state === 'lost') { f.state = ''; bringLater(f.ref, () => this.#want(id)); this.#want(id); } }
  // Before something needs the pictures themselves (printing, a download) -> how many couldn't be fetched
  async ensure(values) {
    const all = [...new Set(values.filter(isRef).map(refFile))].filter((r) => !hasMediaUrl(r)).flatMap((ref) => [...this.files].filter(([, f]) => f.ref === ref));
    await Promise.all(all.map(([id]) => this.#want(id)));
    return all.filter(([, f]) => f.state === 'lost').length;
  }
  #want(id) {
    const f = this.files.get(id);
    if (!f || this.over) return Promise.resolve();
    if (!f.state) { f.state = 'waiting'; f.done = new Promise((ok) => { this.queue.push(async () => { await this.#get(f); ok(); }); }); this.#next(); }
    return f.done;
  }
  #next() {
    while (this.busy < AT_ONCE && this.queue.length) { this.busy++; this.queue.shift()().finally(() => { this.busy--; this.#next(); }); }
  }
  async #get(f) {
    let blob = null;
    try { this.#mine(); blob = await this.account.photo(f.table, f.path); } catch (e) { if (!(e instanceof SupabaseProblem)) throw e; }
    if (this.over) return;
    f.state = blob && PHOTO_TYPES[blob.type] ? 'here' : 'lost';
    if (f.state === 'here') setMediaUrl(f.ref, URL.createObjectURL(blob), blob.type);
    else bringLater(f.ref, null);
    this.onArrive(f.ref, mediaUrl(f.ref));
  }

  // A picture in the app's row -> what Supabase's row should say. It's sent first, because the row says where it is
  async put(table, row, value) {
    if (!isMade(value)) return value;
    const known = `${table} ${row} ${value}`;
    if (this.sent.has(known)) return photoValue(this.sent.get(known));
    this.#mine();
    const blob = await this.#blobOf(value), path = `${row}/${newRowId()}.${PHOTO_TYPES[blob.type]}`;
    await this.account.addPhoto(table, path, blob);
    this.#mine();
    this.sent.set(known, path);
    if (isRef(value) && !this.refs.has(`${table} ${path}`)) { this.refs.set(`${table} ${path}`, refFile(value)); this.files.set(`${table} ${path}`, { ref: refFile(value), table, path, state: 'here' }); }
    return photoValue(path);
  }
  async #blobOf(value) {
    if (isRef(value)) await this.ensure([value]);
    let blob;
    try {
      if (value.startsWith('data:')) { const { type, bytes } = dataUrlToBytes(value); blob = new Blob([bytes], { type }); } else {
        const from = isRef(value) ? hasMediaUrl(value) && mediaUrl(value) : value;
        if (!from) throw new Error('not here');
        blob = await (await fetch(from)).blob();
        if (!blob.type && isRef(value)) blob = new Blob([blob], { type: mediaType(value) });
      }
      if (this.shrink && (!PHOTO_TYPES[blob.type] || (blob.size > BIG && blob.type !== 'image/gif'))) blob = await this.shrink(blob);
    } catch { throw new SupabaseProblem('photogone'); }
    if (!PHOTO_TYPES[blob.type]) throw new SupabaseProblem('photogone');
    return blob;
  }
  // The file this picture is in for that row, if there is one
  pathOf(table, row, value) { return this.sent.get(`${table} ${row} ${value}`); }
  // Files no row says any more. Supabase keeps any that a row still does
  async remove(table, paths) {
    for (const [k, path] of this.sent) if (k.startsWith(table + ' ') && paths.includes(path)) this.sent.delete(k); // so putting it back sends it again
    for (const path of paths) this.refs.delete(`${table} ${path}`);
    this.#mine();
    await this.account.removePhotos(table, paths);
  }
  // Signed out: the pictures go with the rows
  clear() {
    this.over = true; this.queue = [];
    for (const f of this.files.values()) clearLater(f.ref);
    this.refs.clear(); this.files.clear(); this.sent.clear();
  }
}

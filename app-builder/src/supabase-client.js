// Talks to the maker's own Supabase project (core/supabase.js says what one is): signing in, and reading and saving a
// person's rows. Ordinary web requests, no library. The password goes to that project and nowhere else.
import { HIDDEN, ORGANISERS, VERSION, counts, photoBucket } from './core/supabase.js';
import { RowPhotos } from './row-photos.js';

export const WAIT = 15000, PHOTO_WAIT = 90000; // a picture on a slow phone takes a while

// code: signedout (sign in again), unreachable (offline, blocked or paused), busy (try again soon), refused (it will never work as it is), wrong (email or password),
// unconfirmed, limited (too many tries), key, weak, same, theirs (someone else's row in a shared table), stale (a locked table's row changed first), nowhere, held (tables that go together, own-rows.js),
// photo (it wouldn't take the picture), photogone (the picture isn't here to send), nophotos (the table isn't set up for them)
const SAYS = {
  signedout: 'Please sign in again.',
  unreachable: 'Couldn’t reach Supabase. You may be offline, this network may block it, or the project may be paused.',
  busy: 'Supabase is busy or not working just now. Wait a minute, then try again.',
  refused: 'Supabase refused that.',
  wrong: 'That email and password don’t match.',
  unconfirmed: 'This email isn’t confirmed yet. The person who runs this app can fix that in Supabase.',
  limited: 'Too many tries. Wait a few minutes, then try again.',
  key: 'Supabase didn’t accept that key. Copy the publishable key again.',
  weak: 'Choose a longer or less common password.',
  theirs: 'Someone else added that, so only they can change it.',
  nowhere: 'This has to belong to a row that’s been saved.',
  held: 'Something in it couldn’t be saved, so it hasn’t been sent.',
  stale: 'This has changed since it was loaded here, so nothing was saved. Press Refresh to see it now.',
  photo: 'Supabase couldn’t keep that picture, so that change has been undone.',
  photogone: 'That picture couldn’t be read, so that change has been undone. Take or choose it again.',
  nophotos: 'This app isn’t set up to keep pictures yet, so that change has been undone. Tell the person who runs it.',
  same: 'That’s the password you have now. Choose a different one.',
};
export class SupabaseProblem extends Error {
  constructor(code, detail = '') { super(SAYS[code]); this.code = code; this.detail = detail; }
}

// Where someone's sign-in is kept: until the tab closes, or in this browser if they ticked Keep me signed in
const browser = (which) => ({
  get: (k) => { try { return JSON.parse(globalThis[which].getItem(k)); } catch { return null; } },
  set: (k, v) => { try { if (v) globalThis[which].setItem(k, JSON.stringify(v)); else globalThis[which].removeItem(k); return true; } catch { return false; } },
});
const good = (s) => (s && [s.token, s.refresh, s.user, s.email].every((x) => typeof x === 'string') && Number.isFinite(s.ends) ? s : null);

export class Account {
  static pictures = {}; // what a page can do with a picture (row-photos.js): player.js says
  constructor({ address, key }, { fetch, wait = WAIT, now = () => Date.now(), tab = browser('sessionStorage'), kept = browser('localStorage') } = {}) {
    Object.assign(this, { address, key, fetch, wait, now, tab, kept });
    this.name = `appbuilder.signedin.${new URL(address).hostname.split('.')[0]}`;
    this.memory = null; // where storage is blocked, the sign-in lasts as long as the page
    this.renewing = null;
  }
  get session() { return good(this.tab.get(this.name)) || good(this.kept.get(this.name)) || this.memory; }
  #keep(d, stay) {
    const s = { token: d.access_token, refresh: d.refresh_token, ends: this.now() + (Number(d.expires_in) || 3600) * 1000, user: String(d.user?.id ?? ''), email: String(d.user?.email ?? '') };
    (stay ? this.tab : this.kept).set(this.name, null);
    // where it's stored, that copy is the only one, so signing out in another tab signs out here too
    this.memory = (stay ? this.kept : this.tab).set(this.name, s) ? null : s;
    return s;
  }
  forget() { this.pics?.clear(); this.pics = null; this.memory = null; this.tab.set(this.name, null); this.kept.set(this.name, null); }

  // One request -> its JSON. Throws a SupabaseProblem. file: a picture to send. blob: answer with the file
  async ask(path, { method = 'GET', body, token, prefer, file, blob, wait = this.wait } = {}) {
    const limit = new AbortController(), timer = setTimeout(() => limit.abort(), wait);
    let r, text;
    try {
      r = await (this.fetch || globalThis.fetch)(this.address + path, {
        method, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: limit.signal,
        headers: { apikey: this.key, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : file ? { 'Content-Type': file.type } : {}), ...(prefer ? { Prefer: prefer } : {}) },
        ...(body ? { body: JSON.stringify(body) } : file ? { body: file } : {}),
      });
      if (blob && r.ok) return await r.blob();
      text = await r.text();
    } catch { throw new SupabaseProblem('unreachable'); } finally { clearTimeout(timer); }
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { if (r.ok) throw new SupabaseProblem('unreachable'); } // something else on this network answered
    if (r.ok) return data;
    const why = String(data?.error_code || data?.code || ''), detail = String(data?.message || data?.msg || '');
    const status = path.startsWith('/storage/') ? Number(data?.statusCode) || r.status : r.status; // for a file it answers 400, and says which inside
    if (status >= 500 || status === 408) throw new SupabaseProblem(status === 540 ? 'unreachable' : 'busy', detail);
    if (status === 429) throw new SupabaseProblem('limited', detail);
    if (token && (status === 401 || (status === 403 && path.startsWith('/storage/') && /jwt|jws|\bexp\b|signature/i.test(detail)))) throw new SupabaseProblem('signedout', detail);
    if (status === 401 && why !== '42501') throw new SupabaseProblem('key', detail);
    throw Object.assign(new SupabaseProblem('refused', detail), { why, status });
  }

  // ---------- the person ----------
  async signIn(email, password, stay = false) {
    let d;
    try { d = await this.ask('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email.trim(), password } }); } catch (e) {
      if (e.code === 'refused') throw new SupabaseProblem(e.why === 'email_not_confirmed' ? 'unconfirmed' : 'wrong', e.detail);
      throw e;
    }
    if (!d?.access_token || !d.refresh_token || !d.user?.id) throw new SupabaseProblem('unreachable');
    return this.#keep(d, stay);
  }
  async signOut() {
    const s = this.session;
    this.forget();
    if (s) try { await this.ask('/auth/v1/logout?scope=local', { method: 'POST', token: s.token }); } catch { /* signed out here either way */ }
  }
  async changePassword(password) {
    try { await this.ask('/auth/v1/user', { method: 'PUT', body: { password }, token: await this.token() }); } catch (e) {
      if (e.why === 'weak_password') throw new SupabaseProblem('weak', e.detail);
      if (e.why === 'same_password') throw new SupabaseProblem('same', e.detail);
      throw e;
    }
  }
  // A sign-in lasts about an hour, then is swapped for a new one. Another tab may have done it already
  async token() {
    const s = this.session;
    if (!s) throw new SupabaseProblem('signedout');
    if (this.now() < s.ends - 60000) return s.token;
    this.renewing ??= this.#renew(s).finally(() => { this.renewing = null; });
    return this.renewing;
  }
  async #renew(s) {
    const stay = !!good(this.kept.get(this.name));
    try {
      const d = await this.ask('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh } });
      if (this.session?.user !== s.user) throw new SupabaseProblem('signedout'); // signed out while it was asking
      return this.#keep(d, stay).token;
    } catch (e) {
      if (e.code !== 'refused') throw e;
      const other = this.session;
      if (other && other.refresh !== s.refresh && other.user === s.user) return other.token;
      this.forget();
      throw new SupabaseProblem('signedout');
    }
  }

  // Is the person signed in an organiser? undefined: not asked yet. Supabase's rules protect the rows: this only says what to show
  get organiser() { return this.asked?.user === this.session?.user ? this.asked?.is : undefined; }
  async askOrganiser() {
    const user = this.session?.user;
    let is = false;
    try { is = !!(await this.#rows(ORGANISERS, { select: 'person', limit: '1' }))?.length; } catch (e) { if (e.code !== 'refused') throw e; } // no list in this project: nobody is one
    this.asked = { user, is };
    return is;
  }

  // ---------- the rows ----------
  async #rows(table, query, options = {}) {
    return this.ask(`/rest/v1/${encodeURIComponent(table)}?${new URLSearchParams(query)}`, { ...options, token: await this.token() });
  }
  // The newest `most`, oldest first
  async read(source, most) {
    const { table, columns, share } = source;
    const got = await this.#rows(table, { select: [HIDDEN.id, ...(share ? [HIDDEN.owner] : []), ...(counts(source) ? [VERSION] : []), ...new Set(Object.values(columns))].join(','), order: `${HIDDEN.added}.desc`, limit: String(most) });
    if (!Array.isArray(got)) throw new SupabaseProblem('unreachable');
    return got.reverse();
  }
  add({ table }, rows) { return this.#rows(table, {}, { method: 'POST', body: rows.map(({ key, now }) => ({ [HIDDEN.id]: key, ...now })), prefer: 'return=minimal' }); }
  // -> whether it was changed. Supabase says "fine" and changes nothing when a rule stops it, or the row has gone
  // version: in a locked table, which version of the row this changes. If it isn't that one any more, nothing changes -> the new version
  async change(source, key, diff, version) {
    const { table } = source, lock = counts(source);
    const got = await this.#rows(table, { [HIDDEN.id]: `eq.${key}`, ...(lock && version ? { [VERSION]: `eq.${version}` } : {}), select: [HIDDEN.id, ...(lock ? [VERSION] : [])].join(',') }, { method: 'PATCH', body: diff, prefer: 'return=representation' });
    if (!Array.isArray(got) || got.length !== 1) return false;
    return lock ? got[0][VERSION] : true;
  }
  remove({ table }, keys) { return this.#rows(table, { [HIDDEN.id]: `in.(${keys.join(',')})` }, { method: 'DELETE', prefer: 'return=minimal' }); }

  // ---------- the pictures in them ----------
  // This person's (row-photos.js). Someone else signing in gets their own
  get photos() {
    const user = this.session?.user;
    if (this.pics && this.pics.user !== user) { this.pics.clear(); this.pics = null; }
    return (this.pics ??= new RowPhotos(this, Account.pictures));
  }
  async photo(table, path) { return this.ask(`/storage/v1/object/authenticated/${photoBucket(table)}/${path}`, { token: await this.token(), blob: true, wait: PHOTO_WAIT }); }
  async addPhoto(table, path, file) {
    try { await this.ask(`/storage/v1/object/${photoBucket(table)}/${path}`, { method: 'POST', file, token: await this.token(), wait: PHOTO_WAIT }); } catch (e) {
      if (e.code === 'refused') throw new SupabaseProblem(e.status === 404 ? 'nophotos' : 'photo', e.detail);
      throw e;
    }
  }
  async removePhotos(table, paths) { return this.ask(`/storage/v1/object/${photoBucket(table)}`, { method: 'DELETE', body: { prefixes: paths }, token: await this.token() }); }

  // ---------- the maker's checks: nobody signed in ----------
  // Does this address and key work? -> { signUps: can anyone make themselves an account? }
  async check() {
    const d = await this.ask('/auth/v1/settings');
    if (typeof d?.disable_signup !== 'boolean') throw new SupabaseProblem('unreachable');
    return { signUps: !d.disable_signup };
  }
  // What waypoints_rules says about a table (core/supabase.js, rulesProblem), or null when it isn't there
  async rules(table, about = 'waypoints_rules') {
    try { return await this.ask(`/rest/v1/rpc/${about}`, { method: 'POST', body: { table_name: table } }); } catch (e) {
      if (e.why === 'PGRST202' || e.why === '42883') return null; // the setup text hasn't been run
      throw e;
    }
  }
  // The same for a table and, if it has them, the list of organisers and its pictures -> the answers rulesProblem needs
  async rulesFor(table, share, photos) { return Promise.all([this.rules(table), ['organiser', 'linked'].includes(share) ? this.rules(ORGANISERS) : null, photos?.length ? this.rules(table, 'waypoints_photo_rules') : null]); }
  // Does Supabase turn away someone who hasn't signed in? The key is accepted and the table isn't
  async refusesStrangers(table) {
    try { await this.ask(`/rest/v1/${encodeURIComponent(table)}?select=${HIDDEN.id}&limit=1`); return false; } catch (e) {
      if (e.code === 'refused' && e.why === '42501') return true;
      throw e;
    }
  }
}

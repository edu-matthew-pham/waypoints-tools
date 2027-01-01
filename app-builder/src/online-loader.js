// Gets an online table's rows (core/online-source.js says what one is) and puts them in the running app. Used beside the
// player: it needs a page that came from a website, because Google refuses a page opened from a folder or in a sealed frame.
//
//   const online = new OnlineData({ store, onState });
//   rt = new Runtime(online.prepare(project)); rt.start(); online.begin(rt, project);
//   online.refresh('Fixtures');   online.state('Fixtures')   online.stop()
//
// state(table) -> { phase, at?, problem?, more? }. problem is an OnlineProblem.
//   loading   asking Google. The rows already there stay
//   loaded    these are the sheet's rows, read at `at`. more: the sheet has more than MAX_ROWS
//   old       couldn't get them: these are the last copy, read at `at`
//   none      couldn't get them, and there's no copy
//   example   the example rows. why: 'page' (a folder or a sealed frame can't ask), 'unset' (no sheet connected yet) or 'tests'
//
// Tables of a person's own rows in Supabase (core/supabase.js) go through here too, once they've signed in: own-rows.js gets
// and saves them. They have more phases: saving, unsaved (kept on the screen, to send later) and undone (Supabase refused).
import { isOnline, isConnected, sheetAddress, readAnswer, rowsFor, OnlineProblem, MAX_ROWS } from './core/online-source.js';
import { isLinked, isOwn, linkedTo, lockSays, parentOf, shareOf, signsIn, soundTable } from './core/supabase.js';
import { Account, SupabaseProblem } from './supabase-client.js';
import { OwnRows, TogetherRows } from './own-rows.js';

export const WAIT = 10000;
export const GAP = 5000; // an event can't ask Google more often than this ("Every tick: Refresh Fixtures"); a person's own press always asks

// Google Sheets answers a page on a website, not one opened from a file or in a sealed frame (their origin is "null").
export const canAsk = (where = globalThis) => /^https?:$/.test(where.location?.protocol ?? '') && where.origin !== 'null';

// Signing in works from a website or a file on this computer, but not in a sealed frame. Never on App Builder's own address,
// where only the editor allows it (signIn: true): people would type passwords into a page of ours for somebody else's app
const OURS = 'tools.learningwaypoints.com';
export const canSignIn = (where = globalThis) => where.location?.protocol === 'file:' || (canAsk(where) && where.location.hostname !== OURS);

// One ordinary request, without the reader's Google sign-in, so a private sheet can't look shared to its maker.
export async function askSheet(source, { fetch = globalThis.fetch, wait = WAIT, signal } = {}) {
  const limit = new AbortController(), stop = () => limit.abort();
  signal?.addEventListener('abort', stop);
  if (signal?.aborted) stop();
  const timer = setTimeout(stop, wait);
  try {
    let r, text;
    // the time limit covers the whole answer, not just its start
    try { r = await fetch(sheetAddress(source), { credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: limit.signal }); if (r.ok) text = await r.text(); }
    catch { throw new OnlineProblem('unreachable'); } // a page can't tell a private sheet, no internet and a block apart
    if (r.status === 404 || r.status === 410) throw new OnlineProblem('missing');
    if (r.status === 401 || r.status === 403) throw new OnlineProblem('unreachable');
    if (!r.ok) throw new OnlineProblem('busy');
    return readAnswer(text);
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', stop); }
}

// One way of asking for each kind of source, all giving what readAnswer gives
const KINDS = { 'google-sheet': askSheet };

const copyName = (table) => 'online:' + table; // no variable's name can have a colon, so this can't clash with a remembered one
// The last copy belongs to these exact choices: another sheet, tab or set of fields starts again.
const copyKey = (v) => JSON.stringify([v.source.kind, v.source.id, v.source.gid ?? '', v.source.columns, v.table.fields.map((f) => [f.name, f.type])]);

export class OnlineData {
  // store: { load, save } (player.js localStore), or a function giving one. ask: is this a page that can? (canAsk)
  // examples: always the example rows (the Tests tab)
  constructor({ store = null, onState, fetch, wait = WAIT, ask = canAsk, now = () => Date.now(), examples = false, signIn, onSignedOut, checkRules = null, account } = {}) {
    this.getStore = typeof store === 'function' ? store : () => store;
    Object.assign(this, { onState, fetch, wait, ask: examples ? () => false : ask, now, examples, onSignedOut, checkRules });
    // signIn: may people sign in on this page? Left out: where canSignIn says
    this.maySignIn = () => !examples && (signIn ? globalThis.location?.origin !== 'null' || globalThis.location?.protocol === 'file:' : signIn === undefined && canSignIn());
    this.makeAccount = account || ((source) => new Account(source, { fetch, now }));
    this.accounts = new Map(); // project address and key -> its Account
    this.leaving = Promise.resolve(); // changes the last run is still sending
    this.run = null;
  }
  // The project's sign-in, if it has one and people can sign in here
  accountFor(project) {
    const source = signsIn(project);
    if (!source || !this.maySignIn()) return null;
    const key = source.address + ' ' + source.key;
    if (!this.accounts.has(key)) this.accounts.set(key, this.makeAccount(source));
    return this.accounts.get(key);
  }
  #live(v, project) { return isConnected(v) && (isOwn(v) ? soundTable(v.source) && (!isLinked(v) || !!parentOf(project, v)) && !!this.accountFor(project)?.session : this.ask()); }
  // The project to run: online tables start empty, so example rows never look real. Where the page can't ask, it's as it was.
  prepare(project) {
    if (!project.variables.some((v) => this.#live(v, project))) return project;
    return { ...project, variables: project.variables.map((v) => (this.#live(v, project) ? { ...v, value: [] } : v)) };
  }
  // Call once the app has started
  begin(rt, project) {
    this.stop();
    const tables = new Map(project.variables.filter(isOnline).map((v) => [v.name, v]));
    if (!tables.size) return;
    this.run = { rt, tables, states: new Map(), asking: new Map(), asked: new Map(), store: this.getStore(), stop: new AbortController(), own: new Map(), rules: [], lock: (v) => (isLinked(v) ? parentOf(project, v)?.source.lock : v.source?.lock) ?? null };
    for (const [name, v] of tables) {
      if (isOwn(v) && this.#live(v, project)) { this.#beginOwn(this.run, v, this.accountFor(project)); continue; }
      if (!isOwn(v) && this.#live(v, project)) { this.refresh(name); continue; }
      this.#say(this.run, name, { phase: 'example', why: this.examples ? 'tests' : isConnected(v) ? 'page' : 'unset', empty: !v.value.length });
      rt.loadRows(name, v.value); // so "has loaded" runs here too
    }
    // before any of them has asked for its rows (#beginOwn waits a moment)
    for (const [name, own] of this.run.own) { const with_ = linkedTo(project, tables.get(name)).map((v) => this.run.own.get(v.name)).filter(Boolean); if (with_.length) new TogetherRows(own, with_); }
  }
  stop() {
    const run = this.run;
    run?.stop.abort(); this.run = null;
    if (run?.own.size) this.leaving = Promise.all([this.leaving, ...[...run.own.values()].map((o) => o.stop())]).catch(() => {});
    return this.leaving;
  }
  #beginOwn(run, v, account) {
    const own = new OwnRows({ rt: run.rt, table: v, account, now: this.now, say: (s) => { if (this.run === run) this.#say(run, v.name, s); }, onSignedOut: () => { if (this.run === run) this.onSignedOut?.(); } });
    run.own.set(v.name, own);
    this.#say(run, v.name, { phase: 'loading' });
    this.leaving.then(() => (this.run === run ? this.refresh(v.name) : null));
    if (!this.checkRules) return;
    account.rulesFor(v.source.table, shareOf(v), v.source.photos).then(([answer, organisers, photos]) => this.checkRules(answer, v.source.table, Object.values(v.source.columns), shareOf(v), organisers, run.lock(v), v.source.follow ?? null, { columns: v.source.photos, answer: photos }), () => '') // no answer: loading says why
      .then((problem) => { if (problem && this.run === run) { run.rules.push(problem); this.onState?.(v.name, run.states.get(v.name)); } });
  }
  // Can an event change this table's rows yet? changed: one has
  canChange(name) { const own = this.run?.own.get(name); return !own || own.ready; }
  changed(name) { this.run?.own.get(name)?.changed(); }
  get unsaved() { return [...(this.run?.own.values() || [])].some((o) => o.unsaved); }
  save() { for (const o of this.run?.own.values() || []) if (o.unsaved) o.save(); }
  state(name) { return this.run?.states.get(name) ?? null; }

  // Ask again. Pressed twice, it asks once. byEvent: an action did it, not a person pressing Refresh. Resolves when it's settled.
  refresh(name, { byEvent = false } = {}) {
    const run = this.run, v = run?.tables.get(name), own = run?.own.get(name);
    if (!v || !(own || (!isOwn(v) && isConnected(v) && this.ask()))) return Promise.resolve();
    if (byEvent && this.now() - (run.asked.get(name) ?? -Infinity) < GAP) return run.asking.get(name) ?? Promise.resolve();
    run.asked.set(name, this.now());
    if (!run.asking.has(name)) run.asking.set(name, (own ? own.load() : this.#get(run, v)).finally(() => run.asking.delete(name)));
    return run.asking.get(name);
  }
  async #get(run, v) {
    const before = run.states.get(v.name);
    this.#say(run, v.name, { ...before, phase: 'loading', problem: undefined });
    try {
      const ask = KINDS[v.source.kind];
      if (!ask) throw new OnlineProblem('notdata');
      const answer = await ask(v.source, { fetch: this.fetch, wait: this.wait, signal: run.stop.signal });
      if (this.run !== run) return; // the app was stopped or started again meanwhile
      const rows = rowsFor(answer, v.source, v.table.fields), at = this.now();
      try { run.store?.save(copyName(v.name), { key: copyKey(v), at, more: answer.more, rows }); } catch { /* storage blocked: no last copy */ }
      this.#say(run, v.name, { phase: 'loaded', at, more: answer.more });
      run.rt.loadRows(v.name, rows);
    } catch (e) {
      if (!(e instanceof OnlineProblem)) throw e;
      if (this.run !== run) return;
      if (before?.at) { this.#say(run, v.name, { phase: 'old', at: before.at, more: before.more, problem: e }); return; } // the rows on show are the last copy
      const copy = this.#copy(run, v);
      this.#say(run, v.name, copy ? { phase: 'old', at: copy.at, more: copy.more, problem: e } : { phase: 'none', problem: e });
      if (copy) run.rt.loadRows(v.name, copy.rows);
    }
  }
  // What the app shows with a table's rows (ui/stage.js draws it): the state in words, and a button to ask again
  view(name) {
    const s = this.state(name), v = this.run?.tables.get(name);
    if (!s) return null;
    if (isOwn(v)) return { table: name, text: ownText(s, this.run.lock(v)), note: '', warn: WARN.has(s.phase), busy: s.phase === 'loading' || s.phase === 'saving',
      button: s.phase === 'example' ? '' : ['old', 'none', 'unsaved'].includes(s.phase) ? 'Try again' : 'Refresh', settled: !['loading', 'none'].includes(s.phase) };
    return { table: name, text: stateText(name, s), note: v.source.prototype ? 'This is a test with made-up rows.' : '', warn: s.phase === 'old' || s.phase === 'none', busy: s.phase === 'loading',
      button: s.phase === 'example' ? '' : s.phase === 'old' || s.phase === 'none' ? 'Try again' : 'Refresh', settled: s.phase === 'loaded' || s.phase === 'example' };
  }
  // What went wrong, for the person making the app (the people using it get stateText)
  problems() {
    const unset = (name) => (isOwn(this.run.tables.get(name)) ? 'It isn’t set up in Supabase yet, so these are the example rows. Select Supabase in the Project list.' : 'No Google Sheet is connected yet. Choose Set up beside the table.');
    return [...(this.run?.states || [])].filter(([, s]) => s.problem || s.why === 'unset')
      .map(([name, s]) => `${name}: ${s.problem ? lockSays(s.problem.detail, this.run.lock(this.run.tables.get(name))) || s.problem.message + (s.problem instanceof SupabaseProblem && s.problem.detail ? ` It said: “${s.problem.detail}”` : '') : unset(name)}`)
      .concat(this.run?.rules || []);
  }
  #copy(run, v) {
    let c;
    try { c = run.store?.load(copyName(v.name)); } catch { return null; }
    return c?.key === copyKey(v) && Array.isArray(c.rows) && Number.isFinite(c.at) ? c : null;
  }
  #say(run, name, state) { run.states.set(name, state); this.onState?.(name, state); }
}

// Forget the last copy (Forget saved data)
export function forgetCopies(project, store) { for (const v of project.variables) if (isOnline(v)) store.save(copyName(v.name), undefined); }

// What people using the app read about a table's rows ('' : nothing to say). The app draws it with the rows; "Try again" or
// Refresh goes beside it.
export function stateText(table, s, time = (at) => clockText(at)) {
  if (!s) return '';
  const what = table.toLowerCase();
  if (s.phase === 'loading') return `Getting the ${what}…`;
  if (s.phase === 'loaded') return `Updated ${time(s.at)}` + (s.more ? `. Only the first ${MAX_ROWS.toLocaleString('en')} rows are used.` : '');
  if (s.phase === 'old') return `These may be out of date. They’re from ${time(s.at)}.`;
  if (s.phase === 'none') return `Couldn’t get the ${what}. You may be offline, or this network may block Google Sheets.`;
  if (s.why === 'page') return s.empty ? `The ${what} load when the app is on a website.` : 'These are example rows. The real ones load when the app is on a website.';
  return 'These are example rows.';
}
// The same for a person's own rows
const WARN = new Set(['old', 'none', 'unsaved', 'undone']);
function ownText(s, lock, time = (at) => clockText(at)) {
  if (s.phase === 'loading') return 'Getting the rows…';
  if (s.phase === 'saving') return 'Saving…';
  if (s.phase === 'loaded') return `${s.saved ? 'Saved' : 'Updated'} ${time(s.at)}` + (s.more ? `. Only the newest ${MAX_ROWS.toLocaleString('en')} rows are here.` : '');
  if (s.phase === 'unsaved') return 'Not saved yet. Keep this page open, and try again when you’re online.';
  if (s.phase === 'undone' && ['theirs', 'stale', 'nowhere', 'held', 'photo', 'photogone', 'nophotos'].includes(s.problem?.code)) return s.problem.message;
  if (s.phase === 'undone') return lockSays(s.problem?.detail, lock) || 'That couldn’t be saved, so it’s been undone.';
  if (s.phase === 'old') return `These may be out of date. They’re from ${time(s.at)}.`;
  if (s.phase === 'none') return 'Couldn’t get the rows. You may be offline, or this network may block them.';
  return 'These are example rows. Nothing you change here is saved.';
}
// "3:40 pm" today, "Tue 22 Dec, 3:40 pm" another day
export function clockText(at, now = Date.now()) {
  const d = new Date(at), time = d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
  return d.toDateString() === new Date(now).toDateString() ? time : d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + time;
}

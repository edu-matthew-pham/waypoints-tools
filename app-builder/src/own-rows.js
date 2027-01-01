// One table of a person's own rows, or ones a group shares, while an app runs: gets them from Supabase, and saves what events change
// (core/supabase.js, supabase-client.js). The app's rows change straight away. If a change can't be sent, it stays on the
// screen and is sent later. If Supabase refuses it, it's undone.
//
// A table can go with another (core/supabase.js, rows that belong to a row). The two load and save together, in an order Supabase
// accepts: TogetherRows, at the end.
//
// say(state) -> phase: loading, loaded (saved: it was a save), saving, unsaved, undone, none, old
import { MAX_ROWS } from './core/online-source.js';
import { HIDDEN, ROW, VERSION, changesBetween, counts, toColumns } from './core/supabase.js';
import { fieldValue } from '../../event-core/values.js';
import { SupabaseProblem } from './supabase-client.js';

export const PAUSE = 250; // changes made close together go in one save

export class OwnRows {
  constructor({ rt, table, account, say, onSignedOut, now = () => Date.now(), pause = PAUSE }) {
    Object.assign(this, { rt, table, say, onSignedOut, now, pause });
    // These rows are one person's. If someone else has signed in since, in another tab, nothing here is sent as them
    const user = account.session?.user;
    this.send = (what, ...args) => { if (account.session?.user !== user) throw new SupabaseProblem('signedout'); return account[what](...args); };
    this.user = user;
    this.theirs = new Set(); // rows someone else added, where only they can change them (Shared, edit your own)
    this.known = null; // row id -> the row as Supabase has it. null: not loaded yet
    this.versions = new Map(); // row id -> which version of it this is, in a table that locks rows
    this.back = []; // rows whose deletion was refused
    this.parent = null; this.kids = []; this.together = null; // tables that go together
    this.belongs = new Map(); // row id -> the id of the row it belongs to, in the other table
    this.leaves = []; // rows removed here because the row they belong to was. Supabase removes them with it
    this.pending = false; this.saving = null; this.loading = null; this.timer = null; this.stopped = false;
  }
  get ready() { return !!this.known; }
  get unsaved() { return this.pending || !!this.saving || !!this.together?.saving; }
  get differs() { const { add, change, remove } = this.changes(); return !!(add.length || change.length || remove.length); }
  get rows() { return this.rt.globals.get(this.table.name); }

  load() { this.loading ??= (this.together ? this.together.load() : this.loadAlone()).finally(() => { this.loading = null; }); return this.loading; }
  async loadAlone() {
    if (this.parent && !this.parent.known) { this.#say({ phase: this.known ? 'old' : 'none', problem: this.parent.problem }); return; }
    for (;;) {
      if (this.unsaved && !(await this.save())) return; // never put older rows over changes that haven't been sent
      if (this.stopped) return;
      this.#say({ phase: 'loading' });
      let got;
      try { got = await this.send('read', this.table.source, MAX_ROWS); } catch (e) { this.#failed(e, this.known ? 'old' : 'none'); return; }
      if (this.stopped) return;
      if (this.unsaved) continue; // changed while it was asking
      const { source, table: { fields } } = this.table;
      if (this.parent) got = this.#named(got);
      const rows = got.map((r) => Object.assign(Object.fromEntries(fields.map((f) => [f.name, fieldValue(f.type, r[source.columns[f.name]]).value ?? null])), { [ROW]: r._row_id }));
      for (const key of new Set(this.kids.map((k) => k.table.source.follow.key))) this.#tellApart(rows, key);
      this.theirs = new Set(source.share === 'own' ? got.filter((r) => r[HIDDEN.owner] !== this.user).map((r) => r._row_id) : []);
      this.known = new Map(rows.map((r) => [r[ROW], toColumns(r, source)]));
      this.versions = new Map(counts(source) ? got.map((r) => [r._row_id, r[VERSION]]) : []);
      this.at = this.now(); this.more = got.length >= MAX_ROWS;
      this.#say({ phase: 'loaded' });
      this.rt.loadOwnRows(this.table.name, rows);
      return;
    }
  }

  // An event changed the rows
  changed() {
    this.pending = true;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), this.pause);
  }
  // -> whether everything is saved, or was refused and undone
  save() { clearTimeout(this.timer); this.saving ??= (this.together ? this.together.save() : this.#save()).finally(() => { this.saving = null; }); return this.saving; }
  async #save() {
    if (!this.known) return true;
    this.start();
    while (this.pending) {
      this.pending = false;
      if (!(await this.pass())) return false;
    }
    return this.finish();
  }
  start() { this.undone = null; this.sent = false; }
  finish() {
    if (this.undone) this.#failed(this.undone, 'undone');
    else if (this.sent) { this.at = this.now(); this.#say({ phase: 'loaded', saved: true }); }
    return true;
  }
  // What's different from Supabase
  changes() { return this.known ? changesBetween(this.rows, this.known, this.table.source) : { add: [], change: [], remove: [] }; }
  // Send the changes -> false when Supabase couldn't be reached.
  // part: 'first' sends new rows and ones being taken back, 'last' the rest (TogetherRows). hold: rows that mustn't be sent off yet
  // without: rows whose change was refused, so nothing is added to a log about it
  async pass(part = '', hold = null, without = null) {
    const { source } = this.table, lock = source.lock;
    let { add, change: changed, remove: removed } = this.changes();
    if (part === 'first') {
      const opens = (x) => lock && lock.column in x.diff && ['', lock.open].includes(x.now[lock.column] ?? '');
      changed = changed.filter(opens); removed = [];
      // sent as soon as it's made: it's saved open, so what belongs to it can be added, and sent in the last part
      if (lock) add = add.map((x) => (['', lock.open].includes(x.now[lock.column] ?? '') ? x : { ...x, now: { ...x.now, [lock.column]: lock.open } }));
    }
    if (this.parent) {
      const there = new Set(this.parent.rows.map((x) => x[ROW]));
      this.leaves = removed.filter((key) => this.belongs.has(key) && !there.has(this.belongs.get(key)));
      removed = removed.filter((key) => !this.leaves.includes(key));
    }
    const mine = (key) => !this.theirs.has(key), held = (x) => !!hold?.has(x.key) && x.now[lock?.column] === lock?.sent;
    const change = changed.filter((x) => mine(x.key) && !held(x)), remove = removed.filter(mine);
    if (!add.length && !changed.length && !removed.length) return true;
    this.#say({ phase: 'saving' });
    const refused = new Map(); // row id -> whether the row has gone from Supabase
    // Supabase would say "fine" and do nothing, so these are put back without asking it
    for (const x of changed) if (!mine(x.key)) refused.set(x.key, false);
    this.back = removed.filter((key) => !mine(key));
    if (refused.size || this.back.length) this.undone = new SupabaseProblem('theirs');
    for (const x of changed) if (held(x)) { refused.set(x.key, false); this.undone = new SupabaseProblem('held'); }
    if (without?.size) {
      const untrue = add.filter((x) => without.has(this.#rowFor(x.now)));
      for (const x of untrue) { refused.set(x.key, false); this.undone = this.parent.undone; }
      add = add.filter((x) => !untrue.includes(x));
    }
    const added = (x) => { this.known.set(x.key, x.now); this.versions.set(x.key, 1); if (this.parent) this.belongs.set(x.key, this.#sending(x.now)[source.follow.column]); this.sent = true; };
    // Adding rows one at a time only when they can't all go together: one was refused, or an earlier answer got lost
    const addOne = async (x) => {
      const now = this.#sending(x.now);
      try { await this.send('add', source, [{ key: x.key, now }]); added(x); } catch (e) {
        if (e.why !== '23505') throw e;
        const version = await this.send('change', source, x.key, now);
        if (!version) throw new SupabaseProblem('refused');
        added(x); this.versions.set(x.key, version);
      }
    };
    const attempt = async (x, fn) => {
      try { await fn(); this.known.set(x.key, x.now); this.sent = true; } catch (e) {
        if (!['refused', 'stale', 'nowhere'].includes(e.code)) throw e;
        refused.set(x.key, !!e.gone); this.undone = e; this.stuck?.add(this.belongs.get(x.key) ?? this.#rowFor(x.now));
      }
    };
    try {
      for (let i = 0; i < add.length; i += 100) {
        const some = add.slice(i, i + 100);
        try { await this.send('add', source, some.map((x) => ({ key: x.key, now: this.#sending(x.now) }))); some.forEach(added); } catch (e) {
          if (e.code !== 'refused' && e.code !== 'nowhere') throw e;
          for (const x of some) await attempt(x, () => addOne(x));
        }
      }
      for (const x of change) await attempt(x, async () => {
        const version = await this.send('change', source, x.key, this.#sending(x.diff), this.versions.get(x.key));
        if (!version) throw counts(source) ? new SupabaseProblem('stale') : Object.assign(new SupabaseProblem('refused'), { gone: true });
        this.versions.set(x.key, version);
      });
      // where rows lock, one that can't be removed would stop the others going with it
      const most = counts(source) ? 1 : 100;
      for (let i = 0; i < remove.length; i += most) {
        const some = remove.slice(i, i + most);
        try { await this.send('remove', source, some); for (const k of some) this.known.delete(k); this.sent = true; } catch (e) {
          if (e.code !== 'refused') throw e;
          this.undone = e; this.back.push(...some); for (const k of some) this.stuck?.add(this.belongs.get(k));
        }
      }
    } catch (e) { this.pending = true; this.#failed(e, 'unsaved'); return false; }
    for (const key of [...refused.keys(), ...this.back]) this.no?.add(key);
    if (refused.size || this.back.length) this.#undo(refused);
    return true;
  }
  // The rows that went with their row: gone from Supabase too, unless it wouldn't let that one go
  left() {
    for (const key of this.leaves) if (this.parent.known.has(this.belongs.get(key))) this.back.push(key); else this.known.delete(key);
    this.leaves = [];
    // the app removed only the other row: what belonged to it leaves the screen as well
    const gone = this.rows.filter((r) => this.belongs.has(r[ROW]) && !this.parent.known.has(this.belongs.get(r[ROW])));
    if (this.back.length || gone.length) this.#undo(new Map(gone.map((r) => [r[ROW], true])));
  }

  // ---------- a table that goes with another ----------
  #field(own, column) { return own.table.table.fields.find((f) => own.table.source.columns[f.name] === column); }
  // Which of the other table's rows does this one say it belongs to? -> its id in Supabase
  #rowFor(columns) {
    const { follow } = this.table.source, key = this.#field(this.parent, follow.key).name, want = String(columns[follow.column] ?? '');
    return want === '' ? undefined : this.parent.rows.find((r) => String(r[key] ?? '') === want && this.parent.known.has(r[ROW]))?.[ROW];
  }
  // The app matches rows by a number or a name. Supabase keeps the other row's id
  #sending(columns) {
    const column = this.table.source.follow?.column;
    if (!this.parent || !(column in columns)) return columns;
    const to = this.#rowFor(columns);
    if (!to) throw new SupabaseProblem('nowhere');
    return { ...columns, [column]: to };
  }
  // and back again. Rows that belong to one that isn't here are left out
  #named(got) {
    const { follow } = this.table.source, key = this.#field(this.parent, follow.key).name, names = new Map(this.parent.rows.map((r) => [r[ROW], r[key]]));
    this.belongs = new Map(got.map((r) => [r._row_id, r[follow.column]]));
    return got.filter((r) => names.has(r[follow.column])).map((r) => ({ ...r, [follow.column]: names.get(r[follow.column]) }));
  }
  // Two people can each have a number 1, and an organiser sees both. The later one gets another number here, or "PC-01 (2)", so
  // what belongs to each stays apart. It's only on this screen: Supabase keeps what the person typed
  #tellApart(rows, column) {
    const { name, type } = this.#field(this, column), taken = new Set(rows.map((r) => String(r[name] ?? ''))), seen = new Set();
    let next = Math.max(0, ...rows.map((r) => Number(r[name]) || 0));
    for (const r of rows) {
      const was = String(r[name] ?? '');
      if (was !== '' && seen.has(was)) {
        if (type === 'number') r[name] = Math.floor(next += 1);
        else { let n = 2; while (taken.has(`${was} (${n})`)) n++; r[name] = `${was} (${n})`; taken.add(r[name]); }
      }
      seen.add(String(r[name] ?? ''));
    }
  }

  // Put back what Supabase has for the changes it refused. Everything else on the screen stays
  #undo(refused) {
    const { source, table: { fields } } = this.table;
    const asKept = (key) => { const k = this.known.get(key); return Object.assign(Object.fromEntries(fields.map((f) => [f.name, fieldValue(f.type, k[source.columns[f.name]]).value ?? null])), { [ROW]: key }); };
    // a row changed after it was deleted on another device: Supabase doesn't have it any more
    for (const [key, gone] of refused) if (gone) this.known.delete(key);
    const rows = this.rows.flatMap((r) => (!refused.has(r[ROW]) ? [r] : this.known.has(r[ROW]) ? [asKept(r[ROW])] : []));
    // a row that was deleted goes back where it was
    const order = new Map([...this.known.keys()].map((key, i) => [key, i]));
    for (const key of this.back) {
      const at = rows.findIndex((r) => order.get(r[ROW]) > order.get(key));
      rows.splice(at < 0 ? rows.length : at, 0, asKept(key));
    }
    this.back = [];
    if (!this.stopped) this.rt.loadOwnRows(this.table.name, rows, { quiet: true });
  }

  #failed(problem, phase) {
    if (!(problem instanceof SupabaseProblem)) throw problem;
    this.problem = problem;
    if (this.stopped) return;
    if (problem.code === 'signedout') { this.onSignedOut?.(); return; }
    this.#say({ phase, problem });
    this.rt.fire('tableFailed', { table: this.table.name });
  }
  #say(state) { if (!this.stopped) this.say({ at: this.at, more: this.more, ...state }); }
  // The app stopped or started again. Changes already made are still sent -> settled when they have been
  async stop() { this.stopped = true; if (this.unsaved) await this.save(); }
}

// A table and the ones that go with it. New rows are saved before what belongs to them, and a row is sent off only once
// everything in it is saved, because then it locks. Rows of a log come last: one that says "sent" isn't kept if sending was refused.
export class TogetherRows {
  constructor(parent, kids) {
    this.all = [parent, ...kids]; this.parent = parent; this.kids = kids; this.saving = this.loading = null;
    parent.kids = kids;
    for (const k of kids) k.parent = parent;
    for (const o of this.all) o.together = this;
  }
  load() { this.loading ??= this.#load().finally(() => { this.loading = null; }); return this.loading; }
  async #load() { await this.parent.loadAlone(); await Promise.all(this.kids.map((k) => k.loadAlone())); }
  save() { for (const o of this.all) clearTimeout(o.timer); this.saving ??= this.#save().finally(() => { this.saving = null; }); return this.saving; }
  async #save() {
    if (!this.parent.known) return true;
    const { parent } = this, kids = this.kids.filter((k) => k.known), all = [parent, ...kids];
    for (const o of all) o.start();
    while (all.some((o) => o.pending)) {
      for (const o of all) o.pending = false;
      const stuck = new Set(); // rows with something in them that Supabase refused
      const isLog = (k) => k.table.source.follow.log; parent.no = new Set(); // rows whose own change it refused
      let ok = !kids.some((k) => k.differs) || await parent.pass('first');
      for (const k of kids.filter((x) => !isLog(x))) { k.stuck = stuck; ok = ok && await k.pass(); }
      ok = ok && await parent.pass('last', stuck);
      for (const k of kids.filter(isLog)) ok = ok && await k.pass('', null, parent.no);
      if (!ok) { for (const o of all) o.pending ||= o.differs; return false; }
      for (const k of kids) k.left();
    }
    for (const o of all) o.finish();
    return true;
  }
}

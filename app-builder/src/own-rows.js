// One table of a person's own rows, or ones a group shares, while an app runs: gets them from Supabase, and saves what events change
// (core/supabase.js, supabase-client.js). The app's rows change straight away. If a change can't be sent, it stays on the
// screen and is sent later. If Supabase refuses it, it's undone.
//
// say(state) -> phase: loading, loaded (saved: it was a save), saving, unsaved, undone, none, old
import { MAX_ROWS } from './core/online-source.js';
import { HIDDEN, ROW, VERSION, changesBetween, toColumns } from './core/supabase.js';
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
    this.pending = false; this.saving = null; this.loading = null; this.timer = null; this.stopped = false;
  }
  get ready() { return !!this.known; }
  get unsaved() { return this.pending || !!this.saving; }
  get rows() { return this.rt.globals.get(this.table.name); }

  load() { this.loading ??= this.#load().finally(() => { this.loading = null; }); return this.loading; }
  async #load() {
    for (;;) {
      if (this.unsaved && !(await this.save())) return; // never put older rows over changes that haven't been sent
      if (this.stopped) return;
      this.#say({ phase: 'loading' });
      let got;
      try { got = await this.send('read', this.table.source, MAX_ROWS); } catch (e) { this.#failed(e, this.known ? 'old' : 'none'); return; }
      if (this.stopped) return;
      if (this.unsaved) continue; // changed while it was asking
      const { source, table: { fields } } = this.table;
      const rows = got.map((r) => Object.assign(Object.fromEntries(fields.map((f) => [f.name, fieldValue(f.type, r[source.columns[f.name]]).value ?? null])), { [ROW]: r._row_id }));
      this.theirs = new Set(source.share === 'own' ? got.filter((r) => r[HIDDEN.owner] !== this.user).map((r) => r._row_id) : []);
      this.known = new Map(rows.map((r) => [r[ROW], toColumns(r, source)]));
      this.versions = new Map(source.lock ? got.map((r) => [r._row_id, r[VERSION]]) : []);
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
  save() { clearTimeout(this.timer); this.saving ??= this.#save().finally(() => { this.saving = null; }); return this.saving; }
  async #save() {
    if (!this.known) return true;
    const { source } = this.table;
    let undone = null, sent = false;
    while (this.pending) {
      this.pending = false;
      const { add, change: changed, remove: removed } = changesBetween(this.rows, this.known, source);
      const mine = (key) => !this.theirs.has(key), change = changed.filter((x) => mine(x.key)), remove = removed.filter(mine);
      if (!add.length && !changed.length && !removed.length) continue;
      this.#say({ phase: 'saving' });
      const refused = new Map(); // row id -> whether the row has gone from Supabase
      // Supabase would say "fine" and do nothing, so these are put back without asking it
      for (const x of changed) if (!mine(x.key)) refused.set(x.key, false);
      this.back = removed.filter((key) => !mine(key));
      if (refused.size || this.back.length) undone = new SupabaseProblem('theirs');
      // Adding rows one at a time only when they can't all go together: one was refused, or an earlier answer got lost
      const addOne = async (x) => {
        try { await this.send('add', source, [x]); this.versions.set(x.key, 1); } catch (e) {
          if (e.why !== '23505') throw e;
          const version = await this.send('change', source, x.key, x.now);
          if (!version) throw new SupabaseProblem('refused');
          this.versions.set(x.key, version);
        }
      };
      const attempt = async (x, fn) => {
        try { await fn(); this.known.set(x.key, x.now); sent = true; } catch (e) {
          if (e.code !== 'refused' && e.code !== 'stale') throw e;
          refused.set(x.key, !!e.gone); undone = e;
        }
      };
      try {
        for (let i = 0; i < add.length; i += 100) {
          const some = add.slice(i, i + 100);
          try { await this.send('add', source, some); for (const x of some) { this.known.set(x.key, x.now); this.versions.set(x.key, 1); } sent = true; } catch (e) {
            if (e.code !== 'refused') throw e;
            for (const x of some) await attempt(x, () => addOne(x));
          }
        }
        for (const x of change) await attempt(x, async () => {
          const version = await this.send('change', source, x.key, x.diff, this.versions.get(x.key));
          if (!version) throw source.lock ? new SupabaseProblem('stale') : Object.assign(new SupabaseProblem('refused'), { gone: true });
          this.versions.set(x.key, version);
        });
        // where rows lock, one that can't be removed would stop the others going with it
        const most = source.lock ? 1 : 100;
        for (let i = 0; i < remove.length; i += most) {
          const some = remove.slice(i, i + most);
          try { await this.send('remove', source, some); for (const k of some) this.known.delete(k); sent = true; } catch (e) {
            if (e.code !== 'refused') throw e;
            undone = e; this.back.push(...some);
          }
        }
      } catch (e) { this.pending = true; this.#failed(e, 'unsaved'); return false; }
      if (refused.size || this.back.length) this.#undo(refused);
    }
    if (undone) { this.#failed(undone, 'undone'); return true; }
    if (sent) { this.at = this.now(); this.#say({ phase: 'loaded', saved: true }); }
    return true;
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
    if (this.stopped) return;
    if (problem.code === 'signedout') { this.onSignedOut?.(); return; }
    this.#say({ phase, problem });
    this.rt.fire('tableFailed', { table: this.table.name });
  }
  #say(state) { if (!this.stopped) this.say({ at: this.at, more: this.more, ...state }); }
  // The app stopped or started again. Changes already made are still sent -> settled when they have been
  async stop() { this.stopped = true; if (this.unsaved) await this.save(); }
}

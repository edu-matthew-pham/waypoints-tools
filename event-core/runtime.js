// The interpreter: the event-sheet engine every tool shares. No DOM in here: it runs headless, so it can be tested in
// Node, used to check projects, and drive any renderer. It knows no tool's blocks or objects: the tool passes in its
// catalog (events.js) and, for what its objects do, extends this class (README › What a tool provides).
//
// Rules (same ideas as an event sheet):
//  - Triggers (On start, X is clicked, ...) run their event the moment it happens.
//  - Other events are checked every tick, top to bottom.
//  - A condition can *pick* copies; the actions and sub-events use only those.
//  - A sub-event runs only if its parent's conditions passed (and sees the parent's picks).
//  - not turns one condition round. If it picks copies, it keeps the ones that don't match (passes, below).
//  - Else runs if the event above it (and any Else above) didn't run.
//  - Actions run before sub-events.
//  - After under an event (### After 2 seconds) starts a wait when that event runs, and nothing above it pauses. When the
//    time is up its actions run, with the copies, row and item the event had. Each run starts its own wait; changing
//    screen drops them all. Only under an event that runs once (events.js, runsOnce).
//  - "Go to screen" happens after the current event finishes. Globals survive, copies reset.
//  - The All screens sheet (shared.js) runs first, as its own chain: an Else at the top of a screen's sheet
//    never follows a shared event. If a shared event goes to another screen, that screen's own events don't run for it.
//  - A function call (functions.js) runs the function's events there and then, as a chain of their own, and
//    carries on. Parameters are plain names inside it. Picking starts fresh (all copies) unless the function has
//    Copy picked, which starts it with the caller's picks. An object the screen doesn't have is matched by name:
//    a condition that mentions it is false and an action that mentions it is skipped, quietly.
//
// What a tool's subclass can change (each has a plain default here):
//   instanceProps(objectDef, instanceDef)   an object copy's starting props
//   readSystem(name, prop)                  a name a formula can read that isn't an object (Key.last); NOT_SYSTEM if not
//   readObject(name, prop, inst, kind, ctx) Object.prop in a formula, once the copy is picked
//   exprEnv(ctx)                            what formulas see (add to super's)
//   shownIn(parent, child)                  is a child shown inside its parent (a tab that isn't open: no)
//   reportsUnheard(occ)                     report a click no event listens for (hooks.onUnheard)
//   changed(name), clockMoved(ms), leavingScreen(), dropped(instanceId), happening(occ), handled(occ)   call super where it has one

import { evaluate, parse, ExprError, fieldOf, isRecord, fmt } from './expr.js';
import { uid, canBeNot, NOT_A_CHECK, triggerIn, runsOnce, isAfter, NOT_ONCE, EVERY_INSIDE, WAIT_IN_FUNCTION, CALL, RETURN, NAME_IT } from './events.js';
import { sharedEventsFor, objectNames, itemObjects } from './shared.js';
import { findFunction, functionsOf, localNames } from './functions.js';
import { fieldValue } from './values.js';
import { meant } from './names.js';
import { ComputedValues, computedIn, isComputed, notChanged } from './computed.js';

const MAX_DEPTH = 50; // calls inside calls
const MAX_WAITS = 1000; // waits under way at once

// readSystem's answer for a name it doesn't handle
export const NOT_SYSTEM = Symbol('not a system name');

// Keys as the engine names them: e.key normalised so "a" and "A" are the same key, " " is Space.
export const normaliseKey = (k) => (k === ' ' ? 'Space' : String(k).length === 1 ? String(k).toUpperCase() : String(k));

// A position for Remove item / Set item / row actions: a whole number from 0 to length - 1
export function checkPosition(list, i, name, what) {
  if (Number.isInteger(i) && i >= 0 && i < list.length) return;
  const n = list.length, s = n === 1 ? '' : 's';
  if (!n) throw new ExprError(`${name} is empty, so there is no ${what} ${i}`);
  throw new ExprError(`${name} has ${n} ${what}${s}, so there is no ${what} ${i}. Positions start at 0: the first is ${what} 0, the last is ${what} ${n - 1}.`);
}

// The app's variables, lists and tables. Reading any of them first brings the computed ones up to date (computed.js)
class Values extends Map {
  get(name) { this.computed?.(); return super.get(name); }
  set(name, value) { this.mark?.(name); return super.set(name, value); }
  entries() { this.computed?.(); return super.entries(); }
  values() { this.computed?.(); return super.values(); }
  forEach(fn, me) { this.computed?.(); return super.forEach(fn, me); }
  [Symbol.iterator]() { return this.entries(); }
  now(name) { return super.get(name); }
  put(name, value) { super.set(name, value); }
}

export class EventRuntime {
  // opts.catalog: { conditions, actions } (events.js). opts.random, opts.clock, opts.store, opts.hooks as below.
  constructor(project, opts = {}) {
    if (!opts.catalog?.conditions || !opts.catalog?.actions) throw new Error('EventRuntime needs a catalog: { conditions, actions }');
    this.catalog = opts.catalog;
    this.project = project;
    this.random = opts.random || Math.random;
    this.clock = opts.clock || (() => new Date());
    this.store = opts.store || null; // { load(name) -> value | undefined, save(name, value) } for "Remember between visits"
    this.hooks = opts.hooks || {};
    this.globals = new Map();
    this.errors = [];
    this.queue = [];
    this.busy = false;
    this.pendingScreen = null;
    this.screen = null;
    this.screenId = null;
    this.shared = []; // the All screens events that apply to this screen
    this.objects = new Map(); // name -> { def, kind, instances:[] }
    this.groups = new Map();  // groupName -> Set(memberObjectName)
    this.byId = new Map();
    this.version = 0;
    this.ticks = 0;
    this.keysDown = new Set();
    this.lastKey = '';
    this.pointer = { x: 0, y: 0 };
    this.time = 0;      // milliseconds of app time; the renderer feeds it with advance()
    this.timers = [];   // { ev, kind: 'every' | 'after' | 'wait', due, done }; a wait also has the ctx its event had
    this.at = null;     // while a timer runs: the time it was due, so a wait it starts counts from then
    this.once = new Map(); // event id -> tick its 'Trigger once' last passed
    this.depth = 0;        // how many function calls deep we are
    this.mentions = new WeakMap(); // condition/action -> object names it mentions (functions skip absent ones)
  }

  triggerOf(ev) { return triggerIn(this.catalog, ev); }

  // ---------- lifecycle ----------
  start(screenId) {
    this.globals = new Values(this.project.variables.map((v) => [v.name, structuredClone(v.value)])); // lists are copied, so a run never changes the project
    this.tables = new Map(this.project.variables.filter((v) => v.table).map((v) => [v.name, v.table.fields || []]));
    this.loaded = new Map(); // table -> the rows loadRows last put in it, as text
    this.remembered = new Set(this.project.variables.filter((v) => v.remember).map((v) => v.name));
    for (const name of this.remembered) {
      let saved;
      try { saved = this.store?.load(name); } catch { saved = undefined; }
      if (saved !== undefined && Array.isArray(saved) === Array.isArray(this.globals.get(name))) this.globals.set(name, this.wholeRows(name, saved));
    }
    this.errors = [];
    this.#startComputed();
    this.groups = new Map((this.project.groups || []).map((g) => [g.name, new Set(g.members || [])]));
    this.known = objectNames(this.project);
    this.depth = 0;
    this.keysDown = new Set();
    this.lastKey = '';
    this.pointer = { x: 0, y: 0 };
    this.time = 0;
    this.queue = [{ name: 'start' }];
    this.pendingScreen = null;
    this.#load(screenId ?? this.project.screens[0].id);
    this.#pump();
  }

  // ---------- computed values (computed.js) ----------
  // The answers as the app starts, without running any of it: what the editor shows beside the starting rows
  atStart() {
    this.globals = new Values(this.project.variables.map((v) => [v.name, structuredClone(v.value)]));
    this.tables = new Map(this.project.variables.filter((v) => v.table).map((v) => [v.name, v.table.fields || []]));
    this.known = objectNames(this.project);
    this.errors = [];
    this.#startComputed();
    return this;
  }
  #startComputed() {
    this.computed = null; this.computing = false;
    if (!computedIn(this.project).length) return;
    for (const [name, fields] of this.tables) if (fields.some(isComputed)) { // every row has its columns in the table's order
      this.globals.put(name, this.globals.now(name).map((r) => ({ ...Object.fromEntries(fields.map((f) => [f.name, r?.[f.name] ?? null])), ...r })));
    }
    this.computed = new ComputedValues(this, (name, value) => this.globals.put(name, value));
    this.globals.mark = (name) => this.computed.mark(name);
    this.globals.computed = () => { if (!this.computing) this.computed.fresh(); };
  }
  // a variable or table as it is, without bringing the computed ones up to date
  rawValue(name) { return this.globals.now(name); }

  // Rows kept from an earlier version of the app may not have a column added since: it's blank in them, as in a new row left blank
  wholeRows(name, rows) {
    const fields = this.tables.get(name);
    if (!fields || !Array.isArray(rows)) return rows;
    return rows.map((r) => {
      const missing = r && typeof r === 'object' && !Array.isArray(r) ? fields.filter((f) => r[f.name] === undefined) : [];
      return missing.length ? { ...r, ...Object.fromEntries(missing.map((f) => [f.name, f.type === 'number' ? null : f.type === 'list' ? [] : ''])) } : r;
    });
  }

  // Timers run on app time, not the wall clock, so tests can say advance(1000) and get exactly one second.
  get hasTimers() { return this.timers.length > 0; }
  advance(ms) {
    if (!this.screen || this.busy || !this.hasTimers) return;
    this.time += ms;
    this.clockMoved(ms);
    const list = this.timers, runs = new Map();
    try {
      for (;;) { // the one due first runs first, and may start a wait that's due too
        let t = null;
        for (const x of list) if (!x.done && x.due <= this.time && !(runs.get(x) >= 20) && (!t || x.due < t.due)) t = x;
        if (!t) break;
        runs.set(t, (runs.get(t) || 0) + 1);
        this.at = t.due;
        if (t.kind !== 'every') t.done = true;
        this.fire('timer', t.kind === 'wait' ? { wait: t } : { eventId: t.ev.id });
        if (this.timers !== list) return;            // the event changed screen: these timers are gone
        if (t.done) continue;
        const gap = this.#timerGap(t.ev);
        if (gap === null) t.done = true; else t.due += gap;
      }
      for (const t of list) if (!t.done && t.due <= this.time) t.due = this.time + (this.#timerGap(t.ev) ?? 1000); // fell far behind (tab was hidden): skip ahead
      this.timers = list.filter((t) => !(t.kind === 'wait' && t.done));
    } finally { this.at = null; }
  }
  // the app clock moved on by ms (before timers run): a tool's own timed things
  clockMoved(ms) {}
  #timerGap(ev, ctx = null) {
    const trig = this.triggerOf(ev);
    try {
      const secs = this.evalExpr(trig.seconds, ctx || this.#ctx());
      if (ctx && secs === 0) return 0; // a wait can be none, such as After index seconds for the first one
      if (typeof secs !== 'number' || !(secs >= 0.1)) throw new ExprError('A timer needs a number of seconds of at least 0.1');
      return secs * 1000;
    } catch (e) {
      if (e instanceof ExprError) { this.reportError(ev.id, e.message); return null; }
      throw e;
    }
  }
  // the events an After can start a wait in: under one that runs once, on this screen
  #findWaits(events, once = false) {
    for (const ev of events || []) {
      if (once && isAfter(this.catalog, this.triggerOf(ev))) this.canWait.add(ev);
      this.#findWaits(ev.children, once || runsOnce(this.catalog, ev));
    }
  }
  // the event above an After has run: start its wait, keeping what that event had picked
  #startWait(ev, ctx) {
    if (!this.canWait.has(ev)) {
      const { timer } = this.catalog.conditions[this.triggerOf(ev).type];
      this.reportError(ev.id, this.#where(ctx, timer === 'every' ? EVERY_INSIDE : timer !== 'after' ? "Triggers can't go in sub-events. Only After can." : ctx.fn ? WAIT_IN_FUNCTION : NOT_ONCE));
      return;
    }
    const gap = this.#timerGap(ev, ctx);
    if (gap === null) return;
    if (this.timers.filter((t) => t.kind === 'wait' && !t.done).length >= MAX_WAITS) {
      this.reportError(ev.id, `More than ${MAX_WAITS} waits are under way, so no more were started. Does something start them over and over?`);
      return;
    }
    this.timers.push({ ev, ctx: { ...ctx, picked: new Map(ctx.picked) }, kind: 'wait', due: (this.at ?? this.time) + gap, done: false });
  }
  // the time is up: run it with the copies that are still there
  #runWait({ ev, ctx }) {
    for (const [name, list] of ctx.picked) ctx.picked.set(name, list.filter((i) => this.byId.has(i.id)));
    this.#runEvent(ev, ctx, this.triggerOf(ev));
  }
  #setUpTimers() {
    this.timers = [];
    this.canWait = new Set();
    this.#findWaits(this.events);
    for (const ev of this.events) {
      const entry = this.catalog.conditions[this.triggerOf(ev)?.type];
      if (!entry?.timer) continue;
      const gap = this.#timerGap(ev);
      if (gap !== null) this.timers.push({ ev, kind: entry.timer, due: this.time + gap, done: false });
    }
  }

  // every event that can run on this screen: the shared ones first, then its own
  get events() { return this.screen ? [...this.shared, ...(this.screen.events || [])] : []; }
  get needsTick() { return this.events.some((ev) => ev.comment == null && !this.triggerOf(ev)); }

  tick() {
    if (!this.screen || this.busy) return;
    this.ticks++;
    this.#pump(() => this.#runBoth(null));
  }

  // ---------- input from a renderer ----------
  click(instanceId) {
    const inst = this.byId.get(instanceId);
    if (inst) this.fire('clicked', { object: inst.object, instance: inst });
  }
  typeInto(instanceId, text) {
    const inst = this.byId.get(instanceId);
    if (!inst) return;
    inst.props.text = String(text);
    this.fire('changed', { object: inst.object, instance: inst });
  }
  press(instanceId) { this.#touch('pressed', instanceId); }
  release(instanceId) { this.#touch('released', instanceId); }
  submit(instanceId) { this.#touch('submitted', instanceId); }
  #touch(name, instanceId) {
    const inst = this.byId.get(instanceId);
    if (inst) this.fire(name, { object: inst.object, instance: inst });
  }
  // Keyboard: name is a browser key ("a", "Enter", " ", "ArrowUp"). Holding a key fires once, not repeatedly.
  key(name, down) {
    const k = normaliseKey(name);
    this.lastKey = k;
    if (down) {
      if (this.keysDown.has(k)) return;
      this.keysDown.add(k);
      this.fire('keyDown', { key: k });
    } else {
      this.keysDown.delete(k);
      this.fire('keyUp', { key: k });
    }
  }
  releaseKeys() { this.keysDown.clear(); }
  // Where the finger or mouse is, in the app's own pixels: a renderer says so as it moves. Not an event.
  pointAt(x, y) { this.pointer = { x: Math.round(x), y: Math.round(y) }; }
  fire(name, occ = {}) {
    this.queue.push({ name, ...occ });
    if (!this.busy) this.#pump();
  }

  // ---------- state access (used by catalog functions and renderers) ----------
  get allInstances() { return [...this.objects.values()].flatMap((o) => o.instances); }
  isEffectivelyVisible(inst) {
    if (!inst || inst.props.visible === false) return false;
    const seen = new Set([inst.id]);
    let cur = inst;
    while (cur.props.parent) {
      const pid = cur.props.parent;
      if (seen.has(pid)) break;
      seen.add(pid);
      const p = this.byId.get(pid);
      if (!p) break;
      if (p.props.visible === false) return false;
      if (!this.shownIn(p, cur)) return false;
      cur = p;
    }
    return true;
  }
  // is this child shown inside this (visible) parent?
  shownIn(parent, child) { return true; }
  instancesOf(name) {
    if (this.objects.has(name)) return this.objects.get(name).instances;
    const members = this.groups.get(name);
    if (members) return [...members].flatMap((m) => this.objects.get(m)?.instances ?? []);
    return [];
  }
  // "There's no variable called "Minuts". Did you mean Minutes?"
  #noVar(name) { return new ExprError(`There's no variable called "${name}".${meant(name, this.globals.keys())}`); }
  getVar(name) {
    if (!this.globals.has(name)) throw this.#noVar(name);
    if (!this.computing) this.hooks.onRead?.(name); // what an event reads (behaviour tests' data flow)
    return this.globals.get(name);
  }
  setVar(name, value) {
    if (!this.globals.has(name)) throw this.#noVar(name);
    if (this.computed?.names.has(name)) throw new ExprError(notChanged(name));
    if (this.tables.has(name)) throw new ExprError(`${name} is a table: use the table actions (Add a row, Set a field ...)`);
    if (Array.isArray(this.globals.get(name))) throw new ExprError(`${name} is a list: use the list actions (Add to list, Clear list ...)`);
    if (Array.isArray(value)) throw new ExprError(`A variable can't hold a whole list or table. Use one item, like ${name}[0]`);
    if (value === null) value = 0; // a variable is never blank: a blank number put in one is 0, as in a spreadsheet
    this.hooks.onWrite?.(name); // what an event writes, changed or not (behaviour tests' data flow)
    if (this.globals.get(name) !== value) { this.globals.set(name, isRecord(value) ? { ...value } : value); this.changed(name); }
  }
  // Every variable and list back to how the app starts. Not tables, which hold records people added, and not what's
  // remembered between visits: a New game button mustn't wipe someone's work or a best score.
  resetVariables() {
    for (const { name, value, table, computed } of this.project.variables) {
      if (table || computed || this.remembered.has(name)) continue;
      this.hooks.onWrite?.(name);
      this.globals.set(name, structuredClone(value));
      this.changed(name);
    }
  }
  // the same items in a random order (Fisher and Yates), in place: none added, lost or repeated
  shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
  }
  // a list or a table (both are lists of items; a table's items are rows)
  listOf(name) {
    const l = this.globals.get(name);
    if (!Array.isArray(l)) throw new ExprError(`There's no list or table called "${name}".${meant(name, [...this.globals].filter(([, v]) => Array.isArray(v)).map(([k]) => k))}`);
    return l;
  }
  listChange(name, fn) {
    if (this.tables.has(name)) throw new ExprError(`${name} is a table: use the table actions (Add a row ...)`);
    fn(this.listOf(name)); this.hooks.onWrite?.(name); this.changed(name);
  }
  // ---------- tables ----------
  tableOf(name) {
    if (!this.tables.has(name)) throw new ExprError(`There's no table called "${name}".${meant(name, this.tables.keys())}`);
    return this.globals.get(name);
  }
  fieldsOf(name) { this.tableOf(name); return this.tables.get(name); }
  fieldType(table, field) {
    const f = this.fieldsOf(table).find((x) => x.name === field);
    if (!f) throw new ExprError(`${table} has no field "${field}". Its fields are ${this.fieldsOf(table).map((x) => x.name).join(', ') || 'none yet'}.`);
    return f.type;
  }
  // a value going into a field, in the field's type (a number field won't take "abc")
  toField(table, field, v) {
    const type = this.fieldType(table, field);
    if (this.fieldsOf(table).some((f) => f.name === field && f.computed)) throw new ExprError(notChanged(field));
    if (type === 'list') return Array.isArray(v) ? [...v] : fieldValue('list', v).value;
    if (type !== 'number') return typeof v === 'string' ? v : String(v ?? '');
    if (typeof v === 'number') return v;
    const t = String(v ?? '').trim();
    if (t === '') return null; // a blank
    const n = Number(t);
    if (!Number.isFinite(n)) throw new ExprError(`${field} is a number field, but this is text: "${v}". Use int(...) to turn text into a number.`);
    return n;
  }
  // A table's rows arrived from outside the app (the tool fetched them; the engine never uses the network): put them in
  // and fire 'tableLoaded'. Rows the same as last time change nothing, so a sort and the clicked row stay.
  // Returns whether they were different.
  loadRows(name, rows) {
    this.tableOf(name);
    const key = JSON.stringify(rows), fresh = this.loaded.get(name) !== key;
    if (fresh) { this.loaded.set(name, key); this.globals.set(name, this.arranged(name, structuredClone(rows))); this.changed(name); }
    this.fire('tableLoaded', { table: name });
    return fresh;
  }
  // rows that arrived, in the order a tool wants them (App Builder sorts them as the app last did)
  arranged(name, rows) { return rows; }
  tableChange(name, fn) { fn(this.tableOf(name)); this.hooks.onWrite?.(name); this.changed(name); }
  // positions count from 0: the first row is row 0, the last is row count - 1
  checkRow(t, i, name) { checkPosition(t, i, name, 'row'); }
  checkIndex(l, i, name = 'The list') { checkPosition(l, i, name, 'item'); }
  instVar(inst, name) {
    if (!(name in inst.vars)) throw new ExprError(`${inst.object} has no variable called "${name}"`);
    return inst.vars[name];
  }
  setInstVar(inst, name, value) {
    if (value === null) value = 0; // as setVar
    if (!(name in inst.vars)) throw new ExprError(`${inst.object} has no variable called "${name}"`);
    if (inst.vars[name] !== value) { inst.vars[name] = isRecord(value) ? { ...value } : value; this.changed(); }
  }
  setProp(inst, name, value) {
    this.hooks.onWrite?.(inst.object, name);
    if (inst.props[name] !== value) { inst.props[name] = value; this.changed(); }
  }
  // Make a new copy (instance) of an object at (x, y) and pick it so subsequent actions configure it.
  createCopy(ctx, objName, x, y, withContents = false) {
    const entry = this.objects.get(objName);
    if (!entry) return;
    const tpl = entry.def.instances?.[0] || {};
    const copies = new Map();
    const clone = (object, original, extra) => {
      const { id, vars: initial, ...props } = structuredClone(original);
      const vars = Object.fromEntries((object.def.instanceVars || []).map(v =>
        [v.name, structuredClone(withContents && initial && v.name in initial ? initial[v.name] : v.value)]));
      const inst = { id: uid('i'), object: object.def.name, kind: object.kind, props: { ...props, ...extra }, vars };
      object.instances.push(inst);
      this.byId.set(inst.id, inst);
      const picks = copies.get(inst.object) || [];
      picks.push(inst);
      copies.set(inst.object, picks);
      return inst;
    };
    const copy = clone(entry, tpl, { x, y, visible: true });
    if (withContents && tpl.id) {
      const children = new Map();
      for (const object of this.objects.values()) for (const original of object.def.instances || []) {
        if (!original.parent) continue;
        const siblings = children.get(original.parent) || [];
        siblings.push([object, original]);
        children.set(original.parent, siblings);
      }
      const parents = [[tpl.id, copy.id]];
      for (const [originalId, copyId] of parents) {
        for (const [object, original] of children.get(originalId) || []) {
          parents.push([original.id, clone(object, original, { parent: copyId }).id]);
        }
      }
    }
    for (const [name, picks] of copies) ctx.picked.set(name, picks);
    this.changed();
  }
  destroy(ctx, objName) {
    const members = this.groups.get(objName);
    const entry = this.objects.get(objName);
    if (!entry && !members) return;
    const victimIds = new Set(this.pickList(ctx, objName).map((i) => i.id));
    if (!victimIds.size) return;
    // also destroy any descendants mounted inside a destroyed container/tabs
    let added = true;
    while (added) {
      added = false;
      for (const inst of this.byId.values()) {
        if (!victimIds.has(inst.id) && inst.props.parent && victimIds.has(inst.props.parent)) {
          victimIds.add(inst.id);
          added = true;
        }
      }
    }
    for (const o of this.objects.values()) {
      o.instances = o.instances.filter((i) => !victimIds.has(i.id));
    }
    for (const id of victimIds) {
      this.byId.delete(id);
      this.dropped(id);
    }
    ctx.picked.set(objName, []);
    this.changed();
  }
  // a copy was destroyed: forget anything a tool keeps about it
  dropped(instanceId) {}
  goTo(screenId) {
    if (!this.project.screens.some((s) => s.id === screenId)) throw new ExprError('That screen no longer exists');
    this.pendingScreen = screenId;
  }

  // picking: the copies an event is currently working on
  pickList(ctx, objName) {
    const known = this.objects.has(objName) || this.groups.has(objName);
    if (!known && ctx.fn) return []; // in a function: an object this screen doesn't have has no copies
    if (!known) throw new ExprError(`There's no object called "${objName}" on this screen.${meant(objName, [...this.objects.keys(), ...this.groups.keys()])}`);
    return ctx.picked.get(objName) ?? this.instancesOf(objName);
  }
  ctxWith(ctx, objName, inst) {
    const picked = new Map(ctx.picked);
    picked.set(objName, [inst]);
    return { picked, loop: ctx.loop, clicked: ctx.clicked, fn: ctx.fn };
  }
  // Run fn once per picked copy; expressions see just that copy.
  each(ctx, objName, fn) {
    for (const inst of this.pickList(ctx, objName)) fn(inst, this.ctxWith(ctx, objName, inst));
  }
  evalExpr(src, ctx) {
    return evaluate(parse(String(src ?? '')), this.exprEnv(ctx));
  }
  // what a formula sees (expr.js: evaluate's env)
  exprEnv(ctx) {
    const env = {
      random: () => { if (this.computing) throw new ExprError("A computed value can't be random"); return this.random(); },
      now: () => this.clock(),
      getVar: (n) => {
        if (n === 'ClickedIndex' || n === 'ClickedItem') {
          if (!ctx.clicked) throw new ExprError(`${n} only works in an "item in ... is clicked" event`);
          return n === 'ClickedIndex' ? ctx.clicked.index : ctx.clicked.item;
        }
        if ((n === 'item' || n === 'row' || n === 'index') && !this.globals.has(n)) return this.#loopWord(n, ctx);
        if (n === 'LoopIndex' || n === 'LoopItem') {
          const l = ctx.loop?.[ctx.loop.length - 1];
          if (!l) throw new ExprError(`${n} only works inside a "For each" or "Repeat" event`);
          return n === 'LoopIndex' ? l.index : l.item;
        }
        if (ctx.fn?.args.has(n)) return ctx.fn.args.get(n); // a parameter of the function running, or a value it has named
        if (ctx.fn && !this.globals.has(n) && localNames(ctx.fn.fn).has(n)) throw new ExprError(`${n} has no value yet: the line that names it hasn't run.`);
        return this.getVar(n);
      },
      owns: (n) => this.globals.has(n) || this.objects.has(n) || this.groups.has(n) || !!ctx.fn?.args.has(n),
      getProp: (o, p) => this.readProp(o, p, ctx, env),
      call: (name, values) => this.callFunction(name, values, ctx, true), // Total(price, qty)
      hasFunction: (name) => !!findFunction(this.project, name),
    };
    return env;
  }
  // Name.prop in a formula
  readProp(o, p, ctx, env) {
    if (!this.objects.has(o) && (this.globals.has(o) || ctx.fn?.args.has(o) || /^(Loop|Clicked)(Item|Index)$/.test(o) || o === 'item' || o === 'row')) {
      return fieldOf(evaluate({ k: 'var', name: o }, env), p, o); // LoopItem.artist, NowPlaying.title
    }
    if (this.computing) throw new ExprError(`A computed value can't read the screen, so it can't use ${o}.${p}. Keep that in a variable, and use the variable.`);
    if (!this.objects.has(o)) {
      const v = this.readSystem(o, p);
      if (v !== NOT_SYSTEM) return v;
    }
    const list = this.pickList(ctx, o);
    const inst = list[0];
    const kind = inst?.kind ?? this.objects.get(o)?.kind;
    this.hooks.onRead?.(o, p);
    return this.readObject(o, p, inst, kind, ctx);
  }
  // a name that isn't an object here (the engine's: Key.last, Pointer.x)
  readSystem(o, p) {
    if (o === 'Key') {
      if (p !== 'last') throw new ExprError('Key has one property a formula can read: Key.last');
      return this.lastKey;
    }
    if (o === 'Pointer') {
      if (p !== 'x' && p !== 'y') throw new ExprError('Pointer has: Pointer.x and Pointer.y');
      return this.pointer[p];
    }
    return NOT_SYSTEM;
  }
  // Object.prop, once picked (inst: the first picked copy, or none)
  readObject(o, p, inst, kind, ctx) {
    if (!inst) throw new ExprError(`There's no ${o} to read "${p}" from`);
    if (p in inst.vars) return inst.vars[p];
    if (p in inst.props) return inst.props[p];
    throw new ExprError(`${o} has no property "${p}".${meant(p, [...Object.keys(inst.props), ...Object.keys(inst.vars)])}`);
  }

  // item / row: the nearest loop going through a list / a table; index: the nearest loop's position (from 0)
  #loopWord(n, ctx) {
    const loops = ctx.loop || [];
    if (n === 'index') {
      if (!loops.length) throw new ExprError('index only works inside a "For each" or "Repeat" event');
      return loops[loops.length - 1].index;
    }
    const l = [...loops].reverse().find((x) => x.kind === n);
    if (l) return l.item;
    const near = loops[loops.length - 1];
    if (near?.kind === 'item') throw new ExprError('This loop goes through a list: use item (row is for "For each row" in a table)');
    if (near?.kind === 'row') throw new ExprError('This loop goes through a table: use row, like row.title (item is for "For each item" in a list)');
    if (near) throw new ExprError(`Repeat counts with index (0, 1, 2 ...); ${n} is for "For each ${n}"`);
    throw new ExprError(`${n} only works inside a "For each ${n}" event`);
  }

  // ---------- functions ----------
  // the values a call gives, in the order of the function's parameters (args = { param: expression })
  argValues(name, args, ctx) {
    const f = findFunction(this.project, name);
    if (!f) throw new ExprError(name ? `There's no function called "${name}".${meant(name, functionsOf(this.project).map((x) => x.name))}` : 'Choose a function to call');
    return f.params.map((p) => {
      const src = args?.[p];
      if (src == null || String(src).trim() === '') throw new ExprError(`${name} needs a value for ${p}`);
      return this.evalExpr(src, ctx);
    });
  }
  // Run a function now. asValue: it was used in a value box, so it must set a return value.
  callFunction(name, values, ctx, asValue = false) {
    const f = findFunction(this.project, name);
    if (!f) throw new ExprError(`There's no function called "${name}".${meant(name, functionsOf(this.project).map((x) => x.name))}`);
    if (values.length !== f.params.length) throw new ExprError(`${name}() needs ${f.params.length} value${f.params.length === 1 ? '' : 's'}`);
    if (this.depth >= MAX_DEPTH) throw new ExprError(`${name} was called inside itself more than ${MAX_DEPTH} times, so it was stopped. Does it call itself without a way to stop?`);
    const frame = { fn: f, args: new Map(f.params.map((p, i) => [p, values[i]])), ret: undefined, returned: false };
    const fctx = f.copyPicked
      ? { picked: new Map(ctx.picked), loop: [], clicked: ctx.clicked, fn: frame }
      : { picked: new Map(), loop: [], clicked: null, fn: frame };
    this.depth++;
    try { this.#runChain(f.events || [], fctx, false, null); } finally { this.depth--; }
    if (asValue && !frame.returned) throw new ExprError(`${name} doesn't give a value back yet. Add "Set return value" inside it.`);
    return frame.ret;
  }
  setReturn(ctx, value) {
    if (!ctx.fn) throw new ExprError('Set return value only works inside a function');
    ctx.fn.ret = isRecord(value) ? { ...value } : value;
    ctx.fn.returned = true;
  }
  // a value of the function's own: it lasts until the function ends, and starts again at the next call
  nameValue(ctx, name, value) {
    if (!ctx.fn) throw new ExprError('Name a value only works inside a function');
    if (!name) throw new ExprError('Give this value a name');
    ctx.fn.args.set(name, isRecord(value) ? { ...value } : value);
  }
  // in a function: does this condition or action mention an object this screen doesn't have?
  #absent(item, entry) {
    let names = this.mentions.get(item);
    if (!names) { names = [...itemObjects(item, entry, this.known)]; this.mentions.set(item, names); }
    return names.some((n) => !this.objects.has(n) && !(this.groups.has(n) && [...this.groups.get(n)].some((m) => this.objects.has(m))));
  }
  #where(ctx, message) { return ctx.fn ? `${ctx.fn.fn.name}: ${message}` : message; }

  watch() {
    return { screen: this.screen?.name, tables: [...this.tables.keys()], fields: Object.fromEntries([...this.tables].map(([k, f]) => [k, f.map((x) => x.name)])), vars: Object.fromEntries([...this.globals].map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => (isRecord(x) ? { ...x } : x)) : v])) };
  }
  // Forget what "Remember between visits" kept, so the next start is a first visit.
  forget() { for (const name of this.remembered) { try { this.store?.save(name, undefined); } catch { /* storage blocked */ } } }

  // Something changed (name: the variable, list or table, if it was one): the renderer redraws.
  changed(name) {
    this.version++;
    if (name) this.computed?.mark(name);
    if (name && this.remembered?.has(name)) { try { this.store?.save(name, this.globals.get(name)); } catch { /* storage blocked: the app still runs */ } }
    this.hooks.onChange?.();
  }

  // A problem while the app runs, shown once with a count (the latest 50 kept)
  reportError(eventId, message) {
    const hit = this.errors.find((e) => e.eventId === eventId && e.message === message);
    if (hit) { hit.count++; return; }
    const err = { eventId, message, count: 1 };
    this.errors.push(err);
    if (this.errors.length > 50) this.errors.shift();
    this.hooks.onError?.(err);
  }

  // ---------- internals ----------
  #ctx() { return { picked: new Map(), loop: [], clicked: null, fn: null }; }

  // an object copy's starting props (a tool sets its objects' own)
  instanceProps(od, d) {
    const props = { x: d.x ?? 0, y: d.y ?? 0, w: d.w ?? 0, h: d.h ?? 0, text: d.text ?? '', visible: d.visible !== false };
    if (d.parent) props.parent = d.parent;
    return props;
  }
  // about to load a screen: a tool's per-screen state is cleared here
  leavingScreen() {}

  #load(screenId) {
    this.leavingScreen();
    const scr = this.project.screens.find((s) => s.id === screenId) || this.project.screens[0];
    this.screen = scr;
    this.screenId = scr.id;
    this.shared = sharedEventsFor(this.catalog, this.project, scr);
    this.objects = new Map();
    this.byId = new Map();
    for (const od of scr.objects || []) {
      const instances = (od.instances || []).map((d) => {
        const vars = {};
        for (const iv of od.instanceVars || []) vars[iv.name] = d.vars && iv.name in d.vars ? d.vars[iv.name] : iv.value;
        const inst = { id: d.id, object: od.name, kind: od.kind, vars, props: this.instanceProps(od, d) };
        this.byId.set(inst.id, inst);
        return inst;
      });
      this.objects.set(od.name, { def: od, kind: od.kind, instances });
    }
    this.once = new Map();
    this.#setUpTimers();
    this.hooks.onScreen?.(scr);
    this.changed();
  }

  #applyPending() {
    if (this.pendingScreen === null) return;
    const id = this.pendingScreen;
    this.pendingScreen = null;
    this.#load(id);
    this.queue = [{ name: 'start' }]; // old clicks refer to copies that no longer exist
  }

  #pump(initial) {
    this.busy = true;
    try {
      initial?.();
      this.#applyPending();
      let guard = 0;
      while (this.queue.length) {
        if (++guard > 500) {
          this.reportError(null, 'Too many screen changes in a row. Is one screen sending you back and forth?');
          this.queue = [];
          break;
        }
        const occ = this.queue.shift();
        this.happening(occ);
        this.#runBoth(occ);
        this.handled(occ);
        this.#applyPending();
      }
    } finally {
      this.busy = false;
    }
    this.hooks.onSettled?.(); // and everything it led to is done
  }

  // the events for something that happened have run, and a screen they asked for hasn't opened yet: what a tool does after them
  handled(occ) {}
  // just before its events run
  happening(occ) {}
  // Run the events for something that happens as part of that, now rather than next, even if a screen change is waiting
  runNow(name, occ = {}) {
    const waiting = this.pendingScreen;
    this.pendingScreen = null;
    this.#runBoth({ name, ...occ });
    this.pendingScreen ??= waiting;
  }

  // should a click that no event listens for be reported (hooks.onUnheard)?
  reportsUnheard(occ) { return false; }

  // the All screens chain, then this screen's own (skipped if a shared event is changing screen)
  // For "why didn't it work?" (29 Nov 2026): while a click, key or other happening is handled, conditions that turn out
  // false are reported (hooks.onCondFalse(eventId, index in conds, the condition, what happened)); a click that no event
  // listens for is reported too, where reportsUnheard says so (hooks.onUnheard(occ)). Not for the events that run every
  // tick: they'd report all the time.
  #runBoth(occ) {
    this.current = occ; this.heard = false;
    this.hooks.onHappening?.(occ); // what an app just did (App Builder's history): something is about to be handled (null: a tick)
    if (occ?.wait) { this.#runWait(occ.wait); this.current = null; return; }
    if (this.shared.length) this.#runChain(this.shared, this.#ctx(), true, occ);
    if (this.pendingScreen === null) this.#runChain(this.screen.events || [], this.#ctx(), true, occ);
    if (occ && !this.heard && this.reportsUnheard(occ)) this.hooks.onUnheard?.(occ);
    this.current = null;
  }

  #matches(trig, occ, ctx, ev) {
    const entry = this.catalog.conditions[trig.type];
    let target;
    if (!entry || entry.trigger !== occ.name) return false;
    if (entry.keyed && trig.key !== 'any' && trig.key !== occ.key) return false;
    if (entry.timer && occ.eventId !== ev.id) return false;
    if (entry.message && trig[entry.message] !== occ.message) return false;
    if (entry.table && trig[entry.table] !== occ.table) return false;
    if (entry.tag && fmt(this.evalExpr(trig[entry.tag], ctx)) !== occ.tag) return false;
    if (entry.object) {
      target = trig[entry.object];
      const match = target === occ.object || (this.groups.get(target)?.has(occ.object) ?? false);
      if (!match) return false;
      if (occ.clicked) ctx.clicked = occ.clicked;
      ctx.picked.set(target, [occ.instance]);
      if (target !== occ.object) ctx.picked.set(occ.object, [occ.instance]);
    }
    if (entry.onto) { // the other object in it (Card dropped on Bin): the one it met is picked too
      const other = trig[entry.onto], met = occ.onto;
      if (!met || !(other === met.object || this.groups.get(other)?.has(met.object))) return false;
      for (const name of [other, met.object]) if (name !== target && name !== occ.object) ctx.picked.set(name, [met]);
    }
    return true;
  }

  #runChain(events, parentCtx, top, occ) {
    let chainRan = true; // an Else with nothing normal above it never runs
    for (const ev of events) {
      if (ev.comment != null) continue;
      if (parentCtx.fn?.returned) return; // Return ends the function, as in code: nothing after it runs (14 Dec 2026)
      const trig = this.triggerOf(ev);
      const ctx = { picked: new Map(parentCtx.picked), loop: parentCtx.loop, clicked: parentCtx.clicked, fn: parentCtx.fn };
      if (top) {
        // trigger pass runs only matching trigger events; tick pass runs only non-trigger events
        if (occ ? (!trig || !this.#matches(trig, occ, ctx, ev)) : !!trig) { chainRan = true; continue; }
        if (occ) this.heard = true;
      } else if (trig) { this.#startWait(ev, ctx); chainRan = true; continue; }
      if (ev.else && chainRan) continue;
      const ran = this.#runEvent(ev, ctx, trig);
      if (ev.else) { if (ran) chainRan = true; } else chainRan = ran;
    }
  }

  // Remove jobs[index], inside For each row in jobs: the rows after it have moved up one, so the rounds still to come count from
  // where their own rows are now. Without this the loop skips a row and removes the wrong ones (29 Dec 2026). Only for index on
  // its own: an app that allows for the move itself, with index - removed, goes on working as it did.
  removedHere(ctx, name, index, at) {
    const round = ctx.loop?.at(-1);
    if (round?.from === name && String(index).trim() === 'index') for (const r of round.rounds) if (r.index > at) r.index--;
  }

  // Test one event's conditions and, if they pass, run its actions and then its sub-events (once for each round of a loop).
  // Returns whether it ran.
  #runEvent(ev, ctx, trig) {
    const loopC = (ev.conds || []).find((c) => this.catalog.conditions[c.type]?.loop);
    const rounds = loopC ? this.#loopRounds(ev, loopC, ctx) : [null];
    let ran = false;
    for (const round of rounds) {
      if (ctx.fn?.returned) break;
      const rctx = round ? { picked: new Map(ctx.picked), loop: [...ctx.loop, round], clicked: ctx.clicked, fn: ctx.fn } : ctx;
      this.hooks.onEventCheck?.(ev.id);
      if (!this.#testConds(ev, rctx, trig)) continue;
      ran = true;
      this.hooks.onEventRan?.(ev.id);
      this.#runActions(ev, rctx);
      if (rctx.fn?.returned) break;
      this.#runChain(ev.children || [], rctx, false, null);
    }
    return ran;
  }

  // the rounds of a For each / Repeat event: [{ index, item }]. The list is copied first, so adding to it
  // inside the loop can't make the loop run forever.
  #loopRounds(ev, c, ctx) {
    const entry = this.catalog.conditions[c.type];
    try {
      let items;
      if (entry.items) items = [...entry.items(this, c)]; // a tool's own things to go through
      else if (entry.loop === 'each') { items = [...this.listOf(c.list ?? c.table)]; this.hooks.onRead?.(c.list ?? c.table); }
      else {
        const n = this.evalExpr(c.count, ctx);
        if (typeof n !== 'number' || n < 0) throw new ExprError('Repeat needs a number of times, like 3');
        items = Array.from({ length: Math.floor(n) }, (_, i) => i); // Repeat 3 times counts 0, 1, 2 (like range(3))
      }
      if (items.length > 1000) { this.reportError(ev.id, 'That loop would run more than 1000 times, so it was stopped.'); items = items.slice(0, 1000); }
      const kind = entry.loop === 'each' ? (entry.gives || 'item') : 'index'; // what the loop gives
      const rounds = items.map((item, i) => ({ index: i, item, kind })); // index from 0, like songs[0]
      if (kind !== 'index' && !entry.items) for (const r of rounds) Object.assign(r, { from: c.list ?? c.table, rounds }); // see removedHere
      return rounds;
    } catch (e) {
      if (e instanceof ExprError) { this.reportError(ev.id, this.#where(ctx, e.message)); return []; }
      throw e;
    }
  }

  // Does this condition pass? With not, it passes when the condition doesn't. A condition that picks copies keeps the others instead,
  // so "not Star.x == 40" is every star that isn't at 40, and it's false when all of them are (or there are none).
  passes(entry, ctx, c) {
    if (!c.not) return entry.test(this, ctx, c);
    const tried = { ...ctx, picked: new Map(ctx.picked) };
    const passed = entry.test(this, tried, c);
    const picks = [...tried.picked].filter(([name, list]) => list !== ctx.picked.get(name));
    if (!picks.length) return !passed;
    for (const [name, list] of picks) ctx.picked.set(name, this.pickList(ctx, name).filter((i) => !list.includes(i)));
    return picks.some(([name]) => ctx.picked.get(name).length > 0);
  }

  #testConds(ev, ctx, matchedTrigger) {
    const CONDITIONS = this.catalog.conditions;
    if (ev.or && (ev.conds || []).length > 0) {
      const basePicked = new Map(ctx.picked);
      const union = new Map();
      let anyPassed = false;
      // a loop first: its round is under way, and "or" joins the checks after it (For each row in songs where … or …).
      // A trigger first has just happened, and is the same (SaveButton clicked where … or …)
      const led = !!CONDITIONS[ev.conds[0].type]?.loop || ev.conds[0] === matchedTrigger;
      if (led && ev.conds.length === 1) return true;
      for (const [ci, c] of ev.conds.entries()) {
        if (led && ci === 0) continue;
        const entry = CONDITIONS[c.type];
        if (!entry) { this.reportError(ev.id, `Unknown condition "${c.type}"`); continue; }
        if (entry.trigger) { this.reportError(ev.id, "In an OR event a trigger has to come first."); return false; }
        if (entry.loop) { this.reportError(ev.id, "In an OR event a loop has to come first."); return false; }
        if (entry.once) { this.reportError(ev.id, "An OR event can't contain Trigger once."); return false; }
        if (ctx.fn && this.#absent(c, entry)) continue;
        const bctx = { ...ctx, picked: new Map(basePicked) };
        try {
          if (this.passes(entry, bctx, c)) {
            anyPassed = true;
            for (const [k, list] of bctx.picked) {
              if (list === basePicked.get(k)) continue;
              let bucket = union.get(k);
              if (!bucket) { bucket = new Map(); union.set(k, bucket); }
              for (const inst of list) bucket.set(inst.id, inst);
            }
          }
        } catch (e) {
          if (e instanceof ExprError) { this.reportError(ev.id, this.#where(ctx, e.message)); continue; }
          throw e;
        }
      }
      if (!anyPassed) {
        if (this.current) this.hooks.onCondFalse?.(ev.id, led ? 1 : 0, ev.conds[led ? 1 : 0], this.current);
        return false;
      }
      for (const [k, bucket] of union) ctx.picked.set(k, [...bucket.values()]);
      return true;
    }
    for (const [ci, c] of (ev.conds || []).entries()) {
      if (c === matchedTrigger) continue;
      const entry = CONDITIONS[c.type];
      if (!entry) { this.reportError(ev.id, `Unknown condition "${c.type}"`); return false; }
      if (entry.trigger) { this.reportError(ev.id, "A trigger can only be the first condition of a top-level event."); return false; }
      if (c.not && !canBeNot(entry)) { this.reportError(ev.id, NOT_A_CHECK); return false; }
      if (entry.loop) continue; // handled by #loopRounds
      if (ctx.fn && this.#absent(c, entry)) return false; // an object this screen doesn't have: false, quietly
      if (entry.once) {
        // Construct-style: true only if the conditions above were NOT all true on the previous tick.
        // Per event, not per copy. Re-arms after a tick where the event didn't get this far.
        const prev = this.once.get(ev.id);
        this.once.set(ev.id, this.ticks);
        if (prev === this.ticks - 1 || prev === this.ticks) return false;
        continue;
      }
      try {
        if (!this.passes(entry, ctx, c)) { if (this.current) this.hooks.onCondFalse?.(ev.id, ci, c, this.current); return false; }
      } catch (e) {
        if (e instanceof ExprError) { this.reportError(ev.id, this.#where(ctx, e.message)); return false; }
        throw e;
      }
    }
    return true;
  }

  #runActions(ev, ctx) {
    for (const a of ev.actions || []) {
      const entry = this.catalog.actions[a.type];
      if (!entry) { this.reportError(ev.id, `Unknown action "${a.type}"`); continue; }
      if (ctx.fn && this.#absent(a, entry)) continue; // an object this screen doesn't have: skipped, quietly
      try {
        if (this.computing && ![RETURN, CALL, NAME_IT].includes(a.type)) throw new ExprError("A computed value uses this function, so it can only give an answer. It can't change anything.");
        entry.run(this, ctx, a);
        this.hooks.onAction?.(ev.id, a, ctx);
        if (ctx.fn?.returned) return; // Return: the rest of the function is skipped
      } catch (e) {
        if (e instanceof ExprError) this.reportError(ev.id, this.#where(ctx, e.message));
        else throw e;
      }
    }
  }
}

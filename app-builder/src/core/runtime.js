// The interpreter. No DOM in here: it runs headless, so it can be tested in Node,
// used to check student projects, and drive any renderer.
//
// Rules (same ideas as an event sheet):
//  - Triggers (On start, X is clicked, ...) run their event the moment it happens.
//  - Other events are checked every tick, top to bottom.
//  - A condition can *pick* copies; the actions and sub-events use only those.
//  - A sub-event runs only if its parent's conditions passed (and sees the parent's picks).
//  - Else runs if the event above it (and any Else above) didn't run.
//  - Actions run before sub-events.
//  - "Go to screen" happens after the current event finishes. Globals survive, copies reset.
//  - The All screens sheet (core/shared.js) runs first, as its own chain: an Else at the top of a screen's sheet
//    never follows a shared event. If a shared event goes to another screen, that screen's own events don't run for it.
//  - A function call (core/functions.js) runs the function's events there and then, as a chain of their own, and
//    carries on. Parameters are plain names inside it. Picking starts fresh (all copies) unless the function has
//    Copy picked, which starts it with the caller's picks. An object the screen doesn't have is matched by name:
//    a condition that mentions it is false and an action that mentions it is skipped, quietly.

import { soundNames, imageNames } from './assets.js';
import { uid, fieldValue } from './project.js';
import { isRef, isDataUrl, withRange } from './media.js';
import { tableToCsv, tablesToXlsx, makeBackup, parseBackup, tableToPrintHtml } from './export.js';
import { evaluate, parse, ExprError, fieldOf, isRecord, fmt, compare } from './expr.js';
import { CONDITIONS, ACTIONS, OBJECT_KINDS, normaliseKey } from './catalog.js';
import { storedProp, tabNames } from './components.js';
import { sharedEventsFor, objectNames, itemObjects } from './shared.js';
import { findFunction, functionsOf } from './functions.js';
import { meant } from './names.js';

const MAX_DEPTH = 50; // calls inside calls

export const triggerOf = (ev) => (ev.conds || []).find((c) => CONDITIONS[c.type]?.trigger);

// A position for Remove item / Set item / row actions: a whole number from 0 to length - 1
function checkPosition(list, i, name, what) {
  if (Number.isInteger(i) && i >= 0 && i < list.length) return;
  const n = list.length, s = n === 1 ? '' : 's';
  if (!n) throw new ExprError(`${name} is empty, so there is no ${what} ${i}`);
  throw new ExprError(`${name} has ${n} ${what}${s}, so there is no ${what} ${i}. Positions start at 0: the first is ${what} 0, the last is ${what} ${n - 1}.`);
}

export class Runtime {
  constructor(project, opts = {}) {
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
    this.time = 0;      // milliseconds of app time; the renderer feeds it with advance()
    this.timers = [];
    this.gridHighlights = new Map(); // instance id -> expiry on the app clock
    this.once = new Map(); // event id -> tick its 'Trigger once' last passed
    this.depth = 0;        // how many function calls deep we are
    this.mentions = new WeakMap(); // condition/action -> object names it mentions (functions skip absent ones)
    this.midi = { note: 0, velocity: 0, channel: 1, cc: 0, value: 0, device: '', input: '' };
    this.model = { label: '', confidence: 0, scores: {}, classes: [], probs: [] };
    this.dialog = { tag: '', value: '' };
    this.lastToast = '';
    this.pendingDialog = null;
  }

  // ---------- lifecycle ----------
  start(screenId) {
    this.globals = new Map(this.project.variables.map((v) => [v.name, structuredClone(v.value)])); // lists are copied, so a run never changes the project
    this.tables = new Map(this.project.variables.filter((v) => v.table).map((v) => [v.name, v.table.fields || []]));
    this.remembered = new Set(this.project.variables.filter((v) => v.remember).map((v) => v.name));
    for (const name of this.remembered) {
      let saved;
      try { saved = this.store?.load(name); } catch { saved = undefined; }
      if (saved !== undefined && Array.isArray(saved) === Array.isArray(this.globals.get(name))) this.globals.set(name, saved);
    }
    this.errors = [];
    this.groups = new Map((this.project.groups || []).map((g) => [g.name, new Set(g.members || [])]));
    this.known = objectNames(this.project);
    this.depth = 0;
    this.keysDown = new Set();
    this.lastKey = '';
    this.time = 0;
    this.queue = [{ name: 'start' }];
    this.pendingScreen = null;
    this.#load(screenId ?? this.project.screens[0].id);
    this.#pump();
  }

  // Timers run on app time, not the wall clock, so tests can say advance(1000) and get exactly one second.
  get hasTimers() { return this.timers.length > 0 || this.gridHighlights.size > 0; }
  advance(ms) {
    if (!this.screen || this.busy || !this.hasTimers) return;
    this.time += ms;
    for (const [id, due] of this.gridHighlights) {
      if (due > this.time) continue;
      this.gridHighlights.delete(id);
      const inst = this.byId.get(id);
      if (inst?.selected != null) { inst.selected = null; this.#changed(); }
    }
    const list = this.timers;
    for (const t of [...list]) {
      let n = 0;
      while (!t.done && t.due <= this.time && n++ < 20) {
        this.fire('timer', { eventId: t.ev.id });
        if (this.timers !== list) return;            // the event changed screen: these timers are gone
        if (t.kind === 'after') { t.done = true; break; }
        const gap = this.#timerGap(t.ev);
        if (gap === null) { t.done = true; break; }
        t.due += gap;
      }
      if (!t.done && t.due <= this.time) t.due = this.time + (this.#timerGap(t.ev) ?? 1000); // fell far behind (tab was hidden): skip ahead
    }
  }
  #timerGap(ev) {
    const trig = triggerOf(ev);
    try {
      const secs = this.evalExpr(trig.seconds, this.#ctx());
      if (typeof secs !== 'number' || !(secs >= 0.1)) throw new ExprError('A timer needs a number of seconds of at least 0.1');
      return secs * 1000;
    } catch (e) {
      if (e instanceof ExprError) { this.#error(ev.id, e.message); return null; }
      throw e;
    }
  }
  #setUpTimers() {
    this.timers = [];
    for (const ev of this.events) {
      const entry = CONDITIONS[triggerOf(ev)?.type];
      if (!entry?.timer) continue;
      const gap = this.#timerGap(ev);
      if (gap !== null) this.timers.push({ ev, kind: entry.timer, due: this.time + gap, done: false });
    }
  }

  // every event that can run on this screen: the shared ones first, then its own
  get events() { return this.screen ? [...this.shared, ...(this.screen.events || [])] : []; }
  get needsTick() { return this.events.some((ev) => ev.comment == null && !triggerOf(ev)); }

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
  // The user changed a value: text typed, toggle switched, slider moved.
  userChange(instanceId, value) {
    const inst = this.byId.get(instanceId);
    if (!inst) return;
    if (inst.kind === 'input') inst.props.text = String(value);
    else if (inst.kind === 'toggle') inst.props.on = !!value;
    else if (inst.kind === 'slider' || inst.kind === 'lineargraph') {
      const n = Number(value);
      if (!Number.isFinite(n)) return;
      inst.props.value = inst.kind === 'lineargraph' ? Math.max(-5, Math.min(5, n)) : Math.max(inst.props.min, Math.min(inst.props.max, n));
    } else if (inst.kind === 'dropdown') {
      inst.props.value = String(value);
    } else if (inst.kind === 'tabs') {
      const names = String(inst.props.tabs || '').split(',').map((s) => s.trim()).filter(Boolean);
      inst.props.value = String(value);
      const idx = names.indexOf(inst.props.value);
      if (idx >= 0) inst.props.index = idx;
      this.#changed();
    } else if (inst.kind === 'drawing') {
      // the user finished a line: value is how many lines there are now
      inst.props.lines = Math.max(0, Number(value) || 0);
      inst.drawn = true; // Drawing.picture is made afresh when next read
    } else if (inst.kind === 'recorder') {
      if (value?.recording !== undefined) { inst.props.recording = !!value.recording; this.#changed(); return; }
      if (value?.trim) { // the user moved the trim handles: just the play range
        const [s, e] = value.trim.map(Number);
        inst.props.start = Math.max(0, Math.min(s, inst.props.length)); inst.props.end = Math.max(inst.props.start, Math.min(e, inst.props.length));
        this.#changed();
        return;
      }
      if (!value?.ref) return;
      inst.props.recording = false;
      inst.props.file = value.ref;
      inst.props.length = Math.round((Number(value.length) || 0) * 10) / 10;
      inst.props.start = 0; inst.props.end = inst.props.length;
    } else if (inst.kind === 'photo') {
      if (value?.shoot) { // the Photo's own take-photo button: take it, then "a photo is taken" runs
        try { this.takePhoto(inst); } catch (e) { this.#error(null, e.message); return; }
      } else if (typeof value?.chosen === 'string') { // Choose a photo: a picture from the device, then the same event
        this.setProp(inst, 'picture', this.hooks.keepPicture?.(value.chosen) || value.chosen);
      } else {
        inst.props.ready = !!value; // the camera started (or stopped); not an event of its own
        this.#changed();
        return;
      }
    } else return;
    this.fire('changed', { object: inst.object, instance: inst });
  }
  itemClick(instanceId, index) {
    const inst = this.byId.get(instanceId);
    const items = inst && this.viewItems(inst);
    if (!Array.isArray(items) || !Number.isInteger(index) || index < 0 || index >= items.length) return;
    // index: the position from 0 (the first item is 0). The clicked row stays highlighted until the list or table
    // it shows changes (a removed row can't stay picked); selected is null when none is.
    if (inst.selected !== index) { inst.selected = index; this.#changed(); }
    this.fire('itemClicked', { object: inst.object, instance: inst, clicked: { object: inst.object, index, item: items[index] } });
  }
  gridClick(instanceId, row, col) {
    const inst = this.byId.get(instanceId);
    const items = inst && this.gridRows(inst);
    if (!Array.isArray(items) || !Number.isInteger(row) || row < 0 || row >= items.length) return;
    const r = items[row];
    if (!Array.isArray(r) || !Number.isInteger(col) || col < 0 || col >= r.length) return;
    this.gridHighlights.delete(instanceId);
    const sel = `${row}:${col}`;
    if (inst.selected !== sel) { inst.selected = sel; this.#changed(); }
    this.fire('itemClicked', { object: inst.object, instance: inst, clicked: { object: inst.object, index: row, row, col, item: r[col] } });
  }
  highlightGridCell(inst, row, col, seconds) {
    const items = this.gridRows(inst);
    if (!Array.isArray(items)) throw new ExprError(`${inst.object} needs a list of rows`);
    checkPosition(items, row, inst.object, 'row');
    const cells = items[row];
    if (!Array.isArray(cells)) throw new ExprError(`Row ${row} of ${inst.object} must be a list`);
    checkPosition(cells, col, `Row ${row} of ${inst.object}`, 'column');
    if (typeof seconds !== 'number' || !Number.isFinite(seconds * 1000) || seconds <= 0) {
      throw new ExprError('A cell highlight needs a positive number of seconds');
    }
    this.gridHighlights.set(inst.id, this.time + seconds * 1000);
    const sel = `${row}:${col}`;
    if (inst.selected !== sel) { inst.selected = sel; this.#changed(); }
  }
  gridRows(inst) { return inst.gridRows ?? this.globals.get(inst.props.source); }
  setGridRows(inst, rows) {
    if (!Array.isArray(rows) || !rows.every(Array.isArray)) throw new ExprError(`${inst.object} needs a list of rows`);
    inst.gridRows = structuredClone(rows);
    this.gridHighlights.delete(inst.id);
    inst.selected = null;
    this.#changed();
  }
  // Faceted view filter (top-level AND by default, or OR when filterMode === 'any';
  // within a list on one field: OR for '=' / 'contains', AND for 'containsAll'; "" or [] clears that filter).
  // Range ops (<, ≤, >, ≥) are keyed per (field, op) so lower and upper bounds stack on the same field.
  setFilter(inst, field, op, value) {
    const key = fmt(field).trim();
    const NORM = { '=': '=', '==': '=', '≠': '≠', '!=': '≠', '<': '<', '≤': '≤', '<=': '≤', '>': '>', '≥': '≥', '>=': '≥', contains: 'contains', containsAll: 'containsAll' };
    const normOp = NORM[op] || '=';
    const isRange = normOp === '<' || normOp === '≤' || normOp === '>' || normOp === '≥';
    if (!key) {
      inst.filters = {};
    } else {
      const slot = isRange ? `${key}\0${normOp}` : key;
      const empty = value === '' || value == null || (Array.isArray(value) && value.length === 0);
      inst.filters ||= {};
      if (empty) delete inst.filters[slot];
      else inst.filters[slot] = { field: key, op: normOp, value: Array.isArray(value) ? [...value] : value };
    }
    inst.selected = null;
    this.#changed();
  }
  viewItems(inst) {
    const items = this.globals.get(inst?.props?.source);
    if (!Array.isArray(items)) return items;
    const entries = inst?.filters ? Object.entries(inst.filters) : [];
    if (!entries.length) return items;
    const matchOne = (cell, op, target) => {
      if (Array.isArray(cell)) return cell.some((x) => matchOne(x, op, target));
      if (op === 'contains' || op === 'containsAll') return fmt(cell).toLowerCase().includes(fmt(target).toLowerCase());
      if (op === '=' || op === '≠') return compare(cell, op, target);
      if (typeof cell === 'number' && typeof target === 'string' && target.trim() !== '' && Number.isFinite(Number(target))) {
        return compare(cell, op, Number(target));
      }
      if (typeof cell === 'string' && typeof target === 'number') return compare(cell, op, fmt(target));
      return compare(cell, op, target);
    };
    const matchEntry = (row, [slot, { field: f, op, value }]) => {
      const field = f ?? slot;
      const targets = Array.isArray(value) ? value : [value];
      if (!targets.length) return true;
      const check = op === 'containsAll' || op === '≠' ? 'every' : 'some';
      if (!isRecord(row)) return targets[check]((t) => matchOne(row, op, t));
      if (field.toLowerCase() === 'any') return targets[check]((t) => Object.values(row).some((v) => matchOne(v, op, t)));
      return field in row && targets[check]((t) => matchOne(row[field], op, t));
    };
    const combine = inst?.props?.filterMode === 'any' ? 'some' : 'every';
    return items.filter((row) => entries[combine]((entry) => matchEntry(row, entry)));
  }
  // An Embed's page sent a value (already checked: a name it lists, one plain value). Sim.period reads the latest.
  embedMessage(instanceId, name, value) {
    const inst = this.byId.get(instanceId);
    if (!inst || inst.kind !== 'embed') return;
    (inst.received ||= {})[name] = value;
    this.#changed();
    this.fire('embedSent', { object: inst.object, instance: inst, message: name });
  }
  sendToEmbed(inst, name, value) { this.hooks.sendToEmbed?.(inst.id, name, value); }
  synth(cmd, data) { this.hooks.synth?.(cmd, data); }
  classifyPicture(picture) { this.hooks.classify?.(this.project.model, picture); }
  toast(message) { this.lastToast = String(message ?? ''); this.hooks.toast?.(this.lastToast); }
  askConfirm(tag, message) {
    this.pendingDialog = { kind: 'confirm', tag: String(tag || ''), message: String(message ?? '') };
    this.hooks.dialog?.(this.pendingDialog);
  }
  askInput(tag, message) {
    this.pendingDialog = { kind: 'input', tag: String(tag || ''), message: String(message ?? '') };
    this.hooks.dialog?.(this.pendingDialog);
  }
  confirmDialog(tag, value = '') {
    this.pendingDialog = null;
    this.dialog = { tag: String(tag || ''), value: String(value ?? '') };
    this.#changed();
    this.fire('confirmed', { tag: this.dialog.tag });
  }
  #stampDate() {
    const d = this.clock ? this.clock() : new Date();
    const pad = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  #slug(s) { return String(s || 'export').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'export'; }
  exportCsv(tableName) {
    const rows = this.tableOf(tableName);
    const fields = this.fieldsOf(tableName).map((f) => f.name);
    const content = tableToCsv(fields, rows);
    const filename = `${this.#slug(tableName)}-${this.#stampDate()}.csv`;
    this.lastExport = { kind: 'csv', filename, content };
    this.hooks.download?.({ filename, mime: 'text/csv;charset=utf-8', content });
  }
  exportXlsx(tablesExpr) {
    const names = String(tablesExpr || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!names.length) throw new ExprError('Give at least one table name to export to Excel');
    const sheets = names.map((name) => ({ name, fields: this.fieldsOf(name).map((f) => f.name), rows: this.tableOf(name) }));
    const bytes = tablesToXlsx(sheets, this.clock ? this.clock() : new Date());
    const filename = `${this.#slug(this.project.name)}-${this.#stampDate()}.xlsx`;
    this.lastExport = { kind: 'xlsx', filename, bytes };
    this.hooks.download?.({ filename, mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', bytes });
  }
  exportBackup() {
    const content = makeBackup(this.project, this.globals, this.clock ? this.clock() : new Date());
    const filename = `${this.#slug(this.project.name)}-backup-${this.#stampDate()}.json`;
    this.lastExport = { kind: 'backup', filename, content };
    this.hooks.download?.({ filename, mime: 'application/json', content });
  }
  importBackup() {
    this.hooks.pickBackup?.();
  }
  restoreBackup(text) {
    const res = parseBackup(text, this.project);
    if (!res.ok) { this.toast(res.error); return res; }
    for (const [k, val] of Object.entries(res.data)) {
      this.globals.set(k, val);
      if (this.remembered?.has(k)) { try { this.store?.save(k, val); } catch { /* storage blocked */ } }
    }
    this.#changed();
    this.fire('backupRestored', {});
    return res;
  }
  printTable(tableName) {
    const rows = this.tableOf(tableName);
    const fields = this.fieldsOf(tableName).map((f) => f.name);
    const html = tableToPrintHtml(`${this.project.name || 'App'} — ${tableName}`, fields, rows);
    this.lastPrint = { table: tableName, html };
    this.hooks.print?.(html);
  }
  modelResult(res) {
    if (!res) return;
    const scores = { ...(res.scores || {}) };
    const classes = Array.isArray(res.classes) ? [...res.classes] : Object.keys(scores);
    const probs = Array.isArray(res.probs) ? [...res.probs] : classes.map((c) => Number(scores[c]) || 0);
    this.model = { label: String(res.label || ''), confidence: Number(res.confidence) || 0, scores, classes, probs };
    this.#changed();
    this.fire('modelResult', {});
  }
  midiEvent(ev) {
    if (!ev) return;
    const device = String(ev.device || 'MIDI');
    const input = String(ev.input || '');
    if (ev.kind === 'noteOn') {
      this.midi = { ...this.midi, note: Number(ev.note) || 0, velocity: Number(ev.velocity) || 100, channel: Number(ev.channel) || 1, device, input };
      this.fire('midiNoteOn', {});
    } else if (ev.kind === 'noteOff') {
      this.midi = { ...this.midi, note: Number(ev.note) || 0, velocity: 0, channel: Number(ev.channel) || 1, device, input };
      this.fire('midiNoteOff', {});
    } else if (ev.kind === 'cc') {
      this.midi = { ...this.midi, cc: Number(ev.cc) || 0, value: Number(ev.value) || 0, channel: Number(ev.channel) || 1, device, input };
      this.fire('midiCC', {});
    }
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
      if (p.kind === 'tabs') {
        const names = tabNames(p.props.tabs);
        const active = p.props.value || names[0] || '';
        const myTab = cur.props.tab || names[0] || '';
        if (myTab !== active) return false;
      }
      cur = p;
    }
    return true;
  }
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
    this.hooks.onRead?.(name); // what an event reads (behaviour tests' data flow)
    return this.globals.get(name);
  }
  setVar(name, value) {
    if (!this.globals.has(name)) throw this.#noVar(name);
    if (this.tables.has(name)) throw new ExprError(`${name} is a table: use the table actions (Add a row, Set a field ...)`);
    if (Array.isArray(this.globals.get(name))) throw new ExprError(`${name} is a list: use the list actions (Add to list, Clear list ...)`);
    if (Array.isArray(value)) throw new ExprError(`A variable can't hold a whole list or table. Use one item, like ${name}[0]`);
    this.hooks.onWrite?.(name); // what an event writes, changed or not (behaviour tests' data flow)
    if (this.globals.get(name) !== value) { this.globals.set(name, isRecord(value) ? { ...value } : value); this.#changed(name); }
  }
  // a list or a table (both are lists of items; a table's items are rows)
  listOf(name) {
    const l = this.globals.get(name);
    if (!Array.isArray(l)) throw new ExprError(`There's no list or table called "${name}".${meant(name, [...this.globals].filter(([, v]) => Array.isArray(v)).map(([k]) => k))}`);
    return l;
  }
  listChange(name, fn) {
    if (this.tables.has(name)) throw new ExprError(`${name} is a table: use the table actions (Add a row ...)`);
    fn(this.listOf(name)); this.hooks.onWrite?.(name); this.#changed(name);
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
    if (type === 'list') return Array.isArray(v) ? [...v] : fieldValue('list', v).value;
    if (type !== 'number') return typeof v === 'string' ? v : String(v ?? '');
    if (typeof v === 'number') return v;
    const t = String(v ?? '').trim();
    const n = t === '' ? 0 : Number(t);
    if (!Number.isFinite(n)) throw new ExprError(`${field} is a number field, but this is text: "${v}". Use int(...) to turn text into a number.`);
    return n;
  }
  tableChange(name, fn) { fn(this.tableOf(name)); this.hooks.onWrite?.(name); this.#changed(name); }
  // positions count from 0: the first row is row 0, the last is row count - 1
  checkRow(t, i, name) { checkPosition(t, i, name, 'row'); }
  checkIndex(l, i, name = 'The list') { checkPosition(l, i, name, 'item'); }
  instVar(inst, name) {
    if (!(name in inst.vars)) throw new ExprError(`${inst.object} has no variable called "${name}"`);
    return inst.vars[name];
  }
  setInstVar(inst, name, value) {
    if (!(name in inst.vars)) throw new ExprError(`${inst.object} has no variable called "${name}"`);
    if (inst.vars[name] !== value) { inst.vars[name] = isRecord(value) ? { ...value } : value; this.#changed(); }
  }
  // Sound and video: the runtime keeps playing (true/false) and a counter the player watches, so "Play" twice starts
  // from the top twice. The page plays the media; when it finishes it calls mediaEnded().
  media(inst, op) {
    inst.props.playing = op === 'play';
    inst.props.mediaSeq = (inst.props.mediaSeq || 0) + 1;
    this.#changed();
  }
  mediaEnded(instanceId) {
    const inst = this.byId.get(instanceId);
    if (!inst || !inst.props.playing) return;
    inst.props.playing = false;
    this.#changed();
    this.fire('ended', { object: inst.object, instance: inst });
  }
  // the user played or paused it with the player's own controls: record it (the player is already doing it)
  mediaState(instanceId, playing) {
    const inst = this.byId.get(instanceId);
    if (inst && !!inst.props.playing !== !!playing) { inst.props.playing = !!playing; this.#changed(); }
  }
  // ---------- pictures made while the app runs (Drawing, Photo) ----------
  // The page draws and holds the pixels; hooks.snapshot(instanceId) turns them into a picture now (a media reference,
  // or a data: URL when there is nowhere to keep files), or null. Without a page (tests) there is nothing to snapshot.
  drawing(inst, op) {
    if (op === 'clear') { inst.props.lines = 0; inst.props.clearSeq = (inst.props.clearSeq || 0) + 1; }
    if (op === 'undo') { if (!inst.props.lines) return; inst.props.lines--; inst.props.undoSeq = (inst.props.undoSeq || 0) + 1; }
    inst.drawn = true;
    this.#changed();
  }
  // Drawing.picture: made when read (not after every line), and the same reference until the drawing changes
  pictureOf(inst) {
    if (inst.kind !== 'drawing') return inst.props.picture ?? '';
    if (!inst.props.lines) return inst.props.background || '';
    if (inst.drawn || !inst.props.picture) {
      inst.props.picture = this.hooks.snapshot?.(inst.id) || '';
      inst.drawn = false;
    }
    return inst.props.picture;
  }
  takePhoto(inst) {
    if (!inst.props.ready) throw new ExprError(`${inst.object}'s camera isn't on yet: the user taps ${inst.object} to start it`);
    const ref = this.hooks.snapshot?.(inst.id);
    if (!ref) throw new ExprError(`${inst.object} couldn't take a photo`);
    this.setProp(inst, 'picture', ref);
  }
  // a value used as a picture: a reference or data: URL, or the name of a built-in or uploaded picture
  pictureValue(v) {
    const s = fmt(v);
    if (isRef(s) || isDataUrl(s) || imageNames(this.project).includes(s)) return s;
    throw new ExprError(s === '' ? 'There is no picture yet (nothing has been drawn or taken)' : `There is no picture called "${s}"`);
  }
  hasSound(name) { return isRef(name) || name.startsWith('data:audio/') || soundNames(this.project).includes(name); }
  openLink(link) { this.hooks.openLink?.(link); }
  setProp(inst, name, value) {
    this.hooks.onWrite?.(inst.object, name);
    if (inst.props[name] !== value) { inst.props[name] = value; this.#changed(); }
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
    this.#changed();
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
      this.gridHighlights.delete(id);
    }
    ctx.picked.set(objName, []);
    this.#changed();
  }
  // the screen background an event set (null: as designed); kept across screens until set again
  setBackground(colour) { if (this.background !== colour) { this.background = colour; this.#changed(); } }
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
    const env = {
      random: this.random,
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
        if (ctx.fn?.args.has(n)) return ctx.fn.args.get(n); // a parameter of the function running
        return this.getVar(n);
      },
      owns: (n) => this.globals.has(n) || this.objects.has(n) || this.groups.has(n) || !!ctx.fn?.args.has(n),
      asset: (kind, name) => {
        const names = kind === 'picture' ? imageNames(this.project) : soundNames(this.project);
        if (!names.includes(name)) throw new ExprError(`There's no ${kind} called "${name}".${meant(name, names)}`);
        return name; // a picture or sound is used by its name (Set Pic picture to the one in ..., Set Cheer sound to the one named ...)
      },
      getProp: (o, p) => {
        if (!this.objects.has(o) && (this.globals.has(o) || ctx.fn?.args.has(o) || /^(Loop|Clicked)(Item|Index)$/.test(o) || o === 'item' || o === 'row')) {
          return fieldOf(evaluate({ k: 'var', name: o }, env), p, o); // LoopItem.artist, NowPlaying.title
        }
        if (o === 'Screen' && !this.objects.has(o)) {
          if (p !== 'background') throw new ExprError('Screen has one property a formula can read: Screen.background');
          return this.background || ''; // '' until an event sets it (the screen as designed)
        }
        if (o === 'Key' && !this.objects.has(o)) {
          if (p !== 'last') throw new ExprError('Key has one property a formula can read: Key.last');
          return this.lastKey;
        }
        if (o === 'Dialog' && !this.objects.has(o)) {
          if (p !== 'value' && p !== 'tag') throw new ExprError('Dialog has: Dialog.value and Dialog.tag');
          return this.dialog[p];
        }
        if (o === 'MIDI' && !this.objects.has(o)) {
          if (!(p in this.midi)) throw new ExprError('MIDI has: MIDI.note, MIDI.velocity, MIDI.channel, MIDI.cc, MIDI.value, MIDI.device, MIDI.input');
          return this.midi[p];
        }
        if (o === 'Model' && !this.objects.has(o)) {
          if (!(p in this.model)) throw new ExprError('Model has: Model.label, Model.confidence, Model.scores, Model.classes, Model.probs');
          return this.model[p];
        }
        const list = this.pickList(ctx, o);
        const inst = list[0];
        const kind = inst?.kind ?? this.objects.get(o)?.kind;
        this.hooks.onRead?.(o, p);
        if ((kind === 'list' || kind === 'table' || kind === 'repeater' || kind === 'grid') && (p === 'clickedItem' || p === 'clickedIndex' || p === 'clickedRow' || p === 'clickedCol')) {
          // the item or cell clicked: Results.clickedItem, Results.clickedIndex, Grid.clickedRow, Grid.clickedCol
          const clickedMatch = ctx.clicked?.object === o || this.groups.get(o)?.has(ctx.clicked?.object);
          if (!clickedMatch) throw new ExprError(`${o}.${p} only works in a "${o} item clicked" event`);
          if (p === 'clickedRow') return ctx.clicked.row ?? ctx.clicked.index;
          if (p === 'clickedCol') return ctx.clicked.col ?? 0;
          return p === 'clickedIndex' ? ctx.clicked.index : ctx.clicked.item;
        }
        if (!inst) throw new ExprError(`There's no ${o} to read "${p}" from`);
        p = storedProp(kind, p); // Card.width is kept as w, Title.colour as color
        if (p in inst.vars) return inst.vars[p];
        if (p === 'picture' && (inst.kind === 'drawing' || inst.kind === 'photo')) return this.pictureOf(inst);
        if (p === 'sound' && inst.kind === 'recorder') return isRef(inst.props.file) ? withRange(inst.props.file, inst.props.start, inst.props.end, inst.props.length) : inst.props.file || '';
        if (p in inst.props) return inst.props[p];
        if (inst.kind === 'embed') {
          if (inst.received && p in inst.received) return inst.received[p];
          throw new ExprError(`${o} hasn't sent ${p} yet`);
        }
        throw new ExprError(`${o} has no property "${p}".${meant(p, [...Object.keys(inst.props), ...Object.keys(inst.vars)])}`);
      },
      call: (name, values) => this.callFunction(name, values, ctx, true), // Total(price, qty)
    };
    return evaluate(parse(String(src ?? '')), env);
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

  // ---------- internals ----------
  #ctx() { return { picked: new Map(), loop: [], clicked: null, fn: null }; }

  #changed(name) {
    this.version++;
    if (name) for (const inst of this.allInstances) if (inst.selected != null && !inst.gridRows && inst.props.source === name) inst.selected = null;
    if (name && this.remembered?.has(name)) { try { this.store?.save(name, this.globals.get(name)); } catch { /* storage blocked: the app still runs */ } }
    this.hooks.onChange?.();
  }

  #error(eventId, message) {
    const hit = this.errors.find((e) => e.eventId === eventId && e.message === message);
    if (hit) { hit.count++; return; }
    const err = { eventId, message, count: 1 };
    this.errors.push(err);
    if (this.errors.length > 50) this.errors.shift();
    this.hooks.onError?.(err);
  }

  #load(screenId) {
    this.gridHighlights.clear();
    const scr = this.project.screens.find((s) => s.id === screenId) || this.project.screens[0];
    this.screen = scr;
    this.screenId = scr.id;
    this.shared = sharedEventsFor(this.project, scr);
    this.objects = new Map();
    this.byId = new Map();
    for (const od of scr.objects || []) {
      const kind = OBJECT_KINDS[od.kind] || OBJECT_KINDS.text;
      const instances = (od.instances || []).map((d) => {
        const vars = {};
        for (const iv of od.instanceVars || []) vars[iv.name] = d.vars && iv.name in d.vars ? d.vars[iv.name] : iv.value;
        const inst = {
          id: d.id, object: od.name, kind: od.kind, vars,
          props: { x: d.x ?? 0, y: d.y ?? 0, w: d.w ?? kind.props.w, h: d.h ?? kind.props.h, text: d.text ?? kind.props.text, visible: d.visible !== false },
        };
        for (const [k, v] of Object.entries(kind.extra || {})) inst.props[k] = d[k] ?? v;
        if (d.filterMode) inst.props.filterMode = d.filterMode;
        if (d.valign) inst.props.valign = d.valign;
        if (d.parent) inst.props.parent = d.parent;
        if (d.tab) inst.props.tab = d.tab;
        if (d.fill) inst.props.fill = true;
        if (kind.exposes?.includes('playing')) inst.props.playing = false;
        if (od.kind === 'drawing') { inst.props.lines = 0; inst.props.picture = ''; }
        if (od.kind === 'recorder') Object.assign(inst.props, { file: '', length: 0, start: 0, end: 0, recording: false });
        if (od.kind === 'photo') { inst.props.ready = false; inst.props.picture = ''; }
        this.byId.set(inst.id, inst);
        return inst;
      });
      this.objects.set(od.name, { def: od, kind: od.kind, instances });
    }
    this.once = new Map();
    this.#setUpTimers();
    this.hooks.onScreen?.(scr);
    this.#changed();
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
          this.#error(null, 'Too many screen changes in a row. Is one screen sending you back and forth?');
          this.queue = [];
          break;
        }
        const occ = this.queue.shift();
        this.#runBoth(occ);
        this.#applyPending();
      }
    } finally {
      this.busy = false;
    }
  }

  // the All screens chain, then this screen's own (skipped if a shared event is changing screen)
  // For "why didn't it work?" (29 Nov 2026): while a click, key or other happening is handled, conditions that turn out
  // false are reported (hooks.onCondFalse(eventId, index in conds, the condition, what happened)); a button clicked that no event listens for is
  // reported too (hooks.onUnheard(occ)). Not for the events that run every tick: they'd report all the time.
  #runBoth(occ) {
    this.current = occ; this.heard = false;
    if (this.shared.length) this.#runChain(this.shared, this.#ctx(), true, occ);
    if (this.pendingScreen === null) this.#runChain(this.screen.events || [], this.#ctx(), true, occ);
    if (occ && !this.heard && occ.name === 'clicked' && occ.instance?.kind === 'button') this.hooks.onUnheard?.(occ);
    this.current = null;
  }

  #matches(trig, occ, ctx, ev) {
    const entry = CONDITIONS[trig.type];
    if (!entry || entry.trigger !== occ.name) return false;
    if (entry.keyed && trig.key !== 'any' && trig.key !== occ.key) return false;
    if (entry.timer && occ.eventId !== ev.id) return false;
    if (entry.message && trig[entry.message] !== occ.message) return false;
    if (entry.tag && fmt(this.evalExpr(trig[entry.tag], ctx)) !== occ.tag) return false;
    if (entry.object) {
      const target = trig[entry.object];
      const match = target === occ.object || (this.groups.get(target)?.has(occ.object) ?? false);
      if (!match) return false;
      if (occ.clicked) ctx.clicked = occ.clicked;
      ctx.picked.set(target, [occ.instance]);
      if (target !== occ.object) ctx.picked.set(occ.object, [occ.instance]);
    }
    return true;
  }

  #runChain(events, parentCtx, top, occ) {
    let chainRan = true; // an Else with nothing normal above it never runs
    for (const ev of events) {
      if (ev.comment != null) continue;
      if (parentCtx.fn?.returned) return; // Return ends the function, as in code: nothing after it runs (14 Dec 2026)
      const trig = triggerOf(ev);
      const ctx = { picked: new Map(parentCtx.picked), loop: parentCtx.loop, clicked: parentCtx.clicked, fn: parentCtx.fn };
      if (top) {
        // trigger pass runs only matching trigger events; tick pass runs only non-trigger events
        if (occ ? (!trig || !this.#matches(trig, occ, ctx, ev)) : !!trig) { chainRan = true; continue; }
        if (occ) this.heard = true;
      }
      if (ev.else && chainRan) continue;
      const loopC = (ev.conds || []).find((c) => CONDITIONS[c.type]?.loop);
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
      if (ev.else) { if (ran) chainRan = true; } else chainRan = ran;
    }
  }

  // the rounds of a For each / Repeat event: [{ index, item }]. The list is copied first, so adding to it
  // inside the loop can't make the loop run forever.
  #loopRounds(ev, c, ctx) {
    try {
      let items;
      if (CONDITIONS[c.type].loop === 'each') { items = [...this.listOf(c.list ?? c.table)]; this.hooks.onRead?.(c.list ?? c.table); }
      else {
        const n = this.evalExpr(c.count, ctx);
        if (typeof n !== 'number' || n < 0) throw new ExprError('Repeat needs a number of times, like 3');
        items = Array.from({ length: Math.floor(n) }, (_, i) => i); // Repeat 3 times counts 0, 1, 2 (like range(3))
      }
      if (items.length > 1000) { this.#error(ev.id, 'That loop would run more than 1000 times, so it was stopped.'); items = items.slice(0, 1000); }
      const kind = c.type === 'forEachRow' ? 'row' : CONDITIONS[c.type].loop === 'each' ? 'item' : 'index'; // what the loop gives
      return items.map((item, i) => ({ index: i, item, kind })); // index from 0, like Songs[0]
    } catch (e) {
      if (e instanceof ExprError) { this.#error(ev.id, this.#where(ctx, e.message)); return []; }
      throw e;
    }
  }

  #testConds(ev, ctx, matchedTrigger) {
    if (ev.or && (ev.conds || []).length > 0) {
      const basePicked = new Map(ctx.picked);
      const union = new Map();
      let anyPassed = false;
      for (const [ci, c] of (ev.conds || []).entries()) {
        const entry = CONDITIONS[c.type];
        if (!entry) { this.#error(ev.id, `Unknown condition "${c.type}"`); continue; }
        if (entry.trigger) { this.#error(ev.id, "An OR event can't contain a trigger."); return false; }
        if (entry.loop) { this.#error(ev.id, "An OR event can't contain a loop."); return false; }
        if (entry.once) { this.#error(ev.id, "An OR event can't contain Trigger once."); return false; }
        if (ctx.fn && this.#absent(c, entry)) continue;
        const bctx = { ...ctx, picked: new Map(basePicked) };
        try {
          if (entry.test(this, bctx, c)) {
            anyPassed = true;
            for (const [k, list] of bctx.picked) {
              if (list === basePicked.get(k)) continue;
              let bucket = union.get(k);
              if (!bucket) { bucket = new Map(); union.set(k, bucket); }
              for (const inst of list) bucket.set(inst.id, inst);
            }
          }
        } catch (e) {
          if (e instanceof ExprError) { this.#error(ev.id, this.#where(ctx, e.message)); continue; }
          throw e;
        }
      }
      if (!anyPassed) {
        if (this.current) this.hooks.onCondFalse?.(ev.id, 0, ev.conds[0], this.current);
        return false;
      }
      for (const [k, bucket] of union) ctx.picked.set(k, [...bucket.values()]);
      return true;
    }
    for (const [ci, c] of (ev.conds || []).entries()) {
      if (c === matchedTrigger) continue;
      const entry = CONDITIONS[c.type];
      if (!entry) { this.#error(ev.id, `Unknown condition "${c.type}"`); return false; }
      if (entry.trigger) { this.#error(ev.id, "A trigger can only be the first condition of a top-level event."); return false; }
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
        if (!entry.test(this, ctx, c)) { if (this.current) this.hooks.onCondFalse?.(ev.id, ci, c, this.current); return false; }
      } catch (e) {
        if (e instanceof ExprError) { this.#error(ev.id, this.#where(ctx, e.message)); return false; }
        throw e;
      }
    }
    return true;
  }

  #runActions(ev, ctx) {
    for (const a of ev.actions || []) {
      const entry = ACTIONS[a.type];
      if (!entry) { this.#error(ev.id, `Unknown action "${a.type}"`); continue; }
      if (ctx.fn && this.#absent(a, entry)) continue; // an object this screen doesn't have: skipped, quietly
      try {
        entry.run(this, ctx, a);
        if (ctx.fn?.returned) return; // Return: the rest of the function is skipped
      } catch (e) {
        if (e instanceof ExprError) this.#error(ev.id, this.#where(ctx, e.message));
        else throw e;
      }
    }
  }
}

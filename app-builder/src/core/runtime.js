// App Builder's runtime: the shared engine (event-core/runtime.js: events, picking, Else/Or, loops, functions,
// variables, lists, tables, timers, keys) with App Builder's catalog, plus what App Builder's objects and blocks do
// while an app runs: what the user does to each kind of object, list and grid clicks and filters, Embed messages,
// sound, video, drawing and photos, dialogs and toasts, exports and backups, MIDI and the trained model.
// No DOM in here: it runs headless, so it can be tested in Node, used to check student projects, and drive the stage.

import { typedFields } from '../../../event-core/computed.js';
import { ICONS, SENSORS } from './sensors.js';
import { instrumentVoice, noteName, PIANO_LOW, PIANO_HIGH } from './instruments.js';
import { EventRuntime, NOT_SYSTEM, checkPosition, normaliseKey } from '../../../event-core/runtime.js';
import { triggerIn } from '../../../event-core/events.js';
import { ExprError, isRecord, fmt, compare } from '../../../event-core/expr.js';
import { meant } from '../../../event-core/names.js';
import { soundNames, imageNames } from './assets.js';
import { collectRefs, isRef, isDataUrl, mediaType, withRange } from './media.js';
import { tableToCsv, tablesToXlsx, makeBackup, parseBackup, tableToPrintHtml } from './export.js';
import { columnsFor, printPage } from './print-page.js';
import { partsHtml } from './print-parts.js';
import { fieldValue } from '../../../event-core/values.js';
import { answerPrompt, fieldsNamed, namesIn, pictureNames, readAnswer } from './ai-chat.js';
import { CLOSEST, placeOf } from './geo.js';
import { VIEWS, dayNow, whenOf } from './calendar.js';
import { webProblem } from './web-data.js';
import { formProblem, newAnswers } from './form-answers.js';
import { CATALOG, OBJECT_KINDS } from './catalog.js';
import { dropdownChoice, dropdownOptions, insideLayout, isContainerKind, isPopup, storedProp, tabNames, tickedFrom } from './components.js';
import { INPUT_SETTINGS, heldText, inputValue } from './input-kinds.js';
import { blanksIn } from './blanks.js';
import { asQuestion, changedIn } from './needed-when.js';
import { BEHAVIOURS, behaviourOf, copyValues, leftOut, onSide, startValues } from './behaviours.js';
import { cardHeight, fromRowOf, wordsFrom } from './cards.js';
import { liveTexts, wordsSetByEvents } from './live-text.js';
import { inForm, optionalIds, problemWith } from './form-check.js';
import { BOX_KINDS, boxHolds, boxShowing, boxValue, columnOf, formTables, screenNamed, emptyBox } from './form-row.js';
import { doesMore, editBoxes, found, namesOf, nextSort } from './table-view.js';
import { FILTER_TARGET_KINDS, parseFilterSpec } from './row-filters.js';
import { playSize } from '../../../shared/app-size.js';
import { linkKeys, sizeOf, tableColumns } from './project.js';
import { BY_PEOPLE, canUndo, dataNow, toUndo } from './undo-removing.js';
import { isOnline, isConnected, isSheet, readFormLink, sheetPage } from './online-source.js';
import { hasExtension } from './extensions.js';
import { isOwn, ROW } from './supabase.js';
import { BOX_START, boxAfter, checksFrom } from './code-box.js';
import { CODE_VALUES, findCode, signature } from './code-parts.js';

const FORM_BUTTONS = ['opensForm', 'savesForm', 'removesRow'];
const HELD = 350; // milliseconds a key is held before Snaps to grid goes on to the next square

export const triggerOf = (ev) => triggerIn(CATALOG, ev);

import { projectWithWebPage } from "./web-page.js";
import { menuScreens, projectWithEveryScreen } from './every-screen.js';

const isBlank = (v) => v === null || v === '';
// how two values go when sorted: numbers by size with blanks last either way, text A to Z whatever its capitals; dir 'down' is the other way
const inOrder = (numbers, dir) => {
  const sign = dir === 'down' ? -1 : 1;
  return numbers ? (a, b) => (isBlank(a) || isBlank(b) ? isBlank(a) - isBlank(b) : sign * ((Number(a) || 0) - (Number(b) || 0)))
    : (a, b) => sign * String(a).localeCompare(String(b), undefined, { sensitivity: 'base', numeric: true });
};

// A copy of an object's settings. Most hold only plain values, and copying those this way is much quicker than structuredClone
const copyOf = (o) => (o && Object.values(o).some((v) => v !== null && typeof v === 'object') ? structuredClone(o) : o && { ...o });

export class Runtime extends EventRuntime {
  constructor(project, opts = {}) {
    super(projectWithWebPage(projectWithEveryScreen(project)), { ...opts, catalog: CATALOG });
    this.pianoHeld = new Map(); // a Piano's instance id -> the notes held down on it
    this.gridHighlights = new Map(); // instance id -> expiry on the app clock
    this.midi = { note: 0, velocity: 0, channel: 1, cc: 0, value: 0, device: '', input: '' };
    this.model = { label: '', confidence: 0, scores: {}, classes: [], probs: [] };
    this.user = { organiser: false }; // who's using the app. The player says (Supabase's list of organisers)
    this.location = { lat: null, lon: null, accuracy: null };
    this.dialog = { tag: '', value: '' };
    this.lastToast = '';
    this.pendingDialog = null;
    this.codes = new Map();
    this.openRows = new Map(); // table -> its row that's open in a form. null: it has been removed since. Not there: none, so a form is for a new one
    this.views = new Map(); // a Table's instance id -> what the person using it has asked for: { sort: { field, dir }, find: 'words' }
    this.sorts = new Map(); // online table -> the sorts to do again when new rows arrive: [[field, dir]]
  }

  // ---------- tables that read a Google Sheet (online-source.js) ----------
  // The page fetches the rows (online-loader.js) and says so with hooks.refreshTable. Without that (tests, trying an AI's
  // app), the example rows count as the ones that arrived, so "has loaded" still runs.
  start(screenId) {
    this.sorts.clear(); this.views.clear();
    this.codes = new Map(); // a code part's name -> what it last gave: { result, problem, printed, busy, next }
    this.visited = []; this.visitedOpen = []; this.going = '';
    this.openRows = new Map(); this.opening = null;
    super.start(screenId);
    if (!this.hooks.refreshTable) for (const v of this.project.variables) if (isOnline(v)) this.loadRows(v.name, v.value);
  }
  // ---------- code parts (code-parts.js) ----------
  // The page runs the code (../code-runner.js) and says how it went with codeDone. Without a page (tests), nothing runs it.
  argValues(name, args, ctx) {
    const part = findCode(this.project, name);
    if (!part) return super.argValues(name, args, ctx);
    const { params, optional, problem } = signature(part);
    if (problem) throw new ExprError(problem);
    const out = {};
    for (const p of params) {
      const src = args?.[p];
      if (src != null && String(src).trim() !== '') out[p] = this.evalExpr(src, ctx);
      else if (!optional.includes(p)) throw new ExprError(`${name} needs a value for ${p}`);
    }
    return out;
  }
  callFunction(name, values, ctx, asValue = false) {
    const part = findCode(this.project, name);
    if (!part) return super.callFunction(name, values, ctx, asValue);
    if (asValue) throw new ExprError(`${name} is code, so its answer comes a moment later. Run it as an action, then use ${name}.result under "${name} finished"`);
    const now = this.codes.get(name) || { result: null, problem: '', printed: '' };
    this.codes.set(name, now);
    const ask = { name, lang: part.lang, code: part.code, args: structuredClone(values), params: signature(part).params };
    if (now.busy) now.next = ask; // it's still going: the newest values go in as soon as it's done, so a Slider can run it
    else { now.busy = true; this.lastCode = ask; this.hooks.runCode?.(ask); }
  }
  codeDone(name, { ok, value = null, problem = '', line = null, printed = '' }) {
    const now = this.codes.get(name);
    if (!now?.busy) return;
    const { next } = now, said = line ? `Line ${line}: ${problem}` : problem;
    this.codes.set(name, { result: ok ? value : now.result, problem: ok ? '' : said, printed, busy: !!next });
    if (next) { this.lastCode = next; this.hooks.runCode?.(next); }
    if (!ok) this.reportError(null, `${name}, ${said.replace(/^Line/, 'line')}`);
    this.changed();
    this.fire(ok ? 'codeFinished' : 'codeFailed', { message: name });
  }
  // ---------- a Code box (code-box.js) ----------
  runBox(inst) {
    if (inst.kind !== 'codebox' || inst.props.disabled) return;
    if (inst.props.running) { inst.again = true; return; }
    const checks = checksFrom(inst.props.source ? this.viewItems(inst) : []);
    Object.assign(inst.props, BOX_START, { running: true, shown: inst.props.text, runs: (inst.props.runs || 0) + 1 });
    this.changed();
    this.hooks.runCode?.({ box: inst.id, name: inst.object, lang: inst.props.language, code: String(inst.props.text), checks });
  }
  clearBox(inst) { const { running } = inst.props; Object.assign(inst.props, BOX_START, { running, shown: inst.props.text }); this.changed(); }
  boxDone(id, checks, r) {
    const inst = this.byId.get(id);
    if (!inst?.props.running) return; // its screen has gone
    Object.assign(inst.props, boxAfter(checks, r)); // someone's own slip, so it isn't a problem with the app
    this.changed();
    if (inst.again) { inst.again = false; this.runBox(inst); return; }
    this.fire(r.ok ? 'boxFinished' : 'boxFailed', { object: inst.object, instance: inst });
  }
  codeRows(name) {
    const v = this.codes.get(name)?.result;
    if (!Array.isArray(v)) throw new ExprError(this.codes.has(name) && v != null ? `${name} didn't give back a list, so there are no rows to go through. Use ${name}.result` : `${name} hasn't given back any rows yet`);
    return v;
  }
  #online(name) {
    this.tableOf(name);
    const v = this.project.variables.find((x) => x.name === name);
    return isOnline(v) ? v : null;
  }
  refreshTable(name) {
    const v = this.#online(name);
    if (!v) throw new ExprError(`${name} keeps its own rows, so there's nothing to refresh`);
    if (this.current?.name === 'tableLoaded' && this.current.table === name) throw new ExprError(`Refresh ${name} can't go under "${name} has loaded": it would never stop`);
    if (this.hooks.refreshTable) this.hooks.refreshTable(name); else this.loadRows(name, v.value);
  }
  openForm(name) {
    const v = this.#online(name);
    if (!v || !isSheet(v)) throw new ExprError(`${name} doesn't read a Google Sheet, so it has no form`);
    if (!isConnected(v)) { this.toast(`${name} isn't connected to a Google Sheet yet`); return; }
    const url = readFormLink(v.source.form?.url);
    if (!url) throw new ExprError(`${name} has no form. Choose Set up beside the table to add one.`);
    this.hooks.openForm?.({ url, prototype: !!v.source.prototype });
  }
  openSheet(name) {
    const v = this.#online(name);
    if (!v || !isSheet(v)) throw new ExprError(`${name} doesn't read a Google Sheet, so there's no sheet to open`);
    if (!isConnected(v)) { this.toast(`${name} isn't connected to a Google Sheet yet`); return; }
    this.hooks.openLink?.(sheetPage(v.source));
  }
  tableChange(name, fn) {
    const v = this.#online(name), own = isOwn(v);
    if (v && !own) throw new ExprError(`${name} reads a Google Sheet, so the app can't change its rows. Change them in the sheet.`);
    if (own && this.hooks.canChange?.(name) === false) throw new ExprError(`${name} hasn't loaded yet, so its rows can't change. Put this under "${name} loaded", or wait for the rows.`);
    this.#following(name, () => super.tableChange(name, fn));
    if (own) this.hooks.tableChanged?.(name);
  }
  // A person's own rows, from Supabase (own-rows.js). Each has its ROW, which is how a change finds its way back.
  // quiet: only putting right what's on the screen, so "loaded" doesn't run
  loadOwnRows(name, rows, { quiet = false } = {}) {
    const own = this.fieldsOf(name).filter((f) => f.computed).map((f) => [f.name, undefined]); // their answers aren't in what arrived
    const text = (list) => JSON.stringify(list.map((r) => [r[ROW], own.length ? { ...r, ...Object.fromEntries(own) } : r]));
    const fresh = this.arranged(name, [...rows]);
    if (text(this.tableOf(name)) !== text(fresh)) { this.#newRows(name, fresh); this.globals.set(name, fresh); this.changed(name); }
    if (!quiet) this.fire('tableLoaded', { table: name });
  }
  sortTable(name, field, dir) {
    const order = this.#order(name, field, dir);
    if (this.#online(name)) {
      // remembered, the newest last: equal rows keep the order of the sort before
      this.sorts.set(name, [...(this.sorts.get(name) || []).filter(([f]) => f !== field), [field, dir]]);
    }
    super.tableChange(name, (t) => { const sorted = [...t].sort(order); t.splice(0, t.length, ...sorted); }); // stable: equal rows keep their order
  }
  shuffleTable(name) {
    this.sorts.delete(name); // different rows from the sheet come in the sheet's own order
    super.tableChange(name, (t) => this.shuffle(t)); // a Google Sheet's too, as with Sort: only the order here changes
  }
  // a list has no field type, so it sorts by size when every item is a number (typed ones, "10", count)
  sortList(name, dir) {
    this.listChange(name, (l) => {
      l.sort(inOrder(l.every((v) => v === null || (String(v).trim() !== '' && Number.isFinite(Number(v)))), dir));
    });
  }
  #order(name, field, dir) {
    const order = inOrder(this.fieldType(name, field) === 'number', dir);
    return (a, b) => order(a[field], b[field]);
  }
  arranged(name, rows) {
    for (const [field, dir] of this.sorts.get(name) || []) rows.sort(this.#order(name, field, dir));
    return rows;
  }

  // ---------- the engine's places for App Builder's objects ----------
  get hasTimers() { return super.hasTimers || this.gridHighlights.size > 0 || this.keysDown.size > 0 || this.having('countsDown').some((i) => this.#counts(i)); }
  clockMoved(ms) {
    this.#moveWithKeys(ms);
    this.#countDown(ms);
    for (const [id, due] of this.gridHighlights) {
      if (due > this.time) continue;
      this.gridHighlights.delete(id);
      const inst = this.byId.get(id);
      if (inst?.selected != null) { inst.selected = null; this.changed(); }
    }
  }
  // Go back: the screens on the way here, the newest last. Going back takes one off, so it can be done again and again.
  goTo(id) { super.goTo(id); this.going = 'on'; this.goingTo = id; }
  goBack() { if (this.visited.length) { super.goTo(this.visited.at(-1)); this.going = 'back'; } } // on the first screen there's nowhere to go
  leavingScreen() {
    if (this.going === 'back') { this.visited.pop(); this.openRows = this.visitedOpen.pop() || new Map(); }
    else if (this.going === 'on') { this.visited.push(this.screen.id); this.visitedOpen.push(new Map(this.openRows)); this.#openOnTheWay(); }
    this.opening = null;
    this.going = '';
    this.#tidyScreen();
  }
  #tidyScreen() { for (const id of [...this.pianoHeld.keys()]) this.#letKeysGo(id); this.gridHighlights.clear(); this.dragging = null; this.dragHeard = null; }
  dropped(instanceId) { this.#letKeysGo(instanceId); this.gridHighlights.delete(instanceId); if (this.dragging?.id === instanceId) this.dragging = null; }
  // a list, table or grid showing a variable that changed: its clicked row can't stay picked
  changed(name) {
    if (name) for (const inst of this.allInstances) if (inst.selected != null && !inst.gridRows && inst.props.source === name) inst.selected = null;
    if (name) this.#followMarks(name);
    super.changed(name);
  }
  // only a button clicked with no event listening is worth a note ("Nothing happens when …"). One that's dragged was picked up by the tap
  reportsUnheard(occ) { return occ.name === 'clicked' && occ.instance?.kind === 'button' && !this.dragMode(occ.instance) && !this.ruleOf(occ.instance, 'oneChosen') && !this.turnsOnTap(occ.instance) && !FORM_BUTTONS.some((id) => this.ruleOf(occ.instance, id)); }
  // inside Tabs, only the open tab's objects are shown, and on a card that Flips, only the side that's up
  shownIn(p, cur) {
    if (this.isCard(p)) return onSide(cur.props, this.behaviourValue(p, 'flips', 'flipped'));
    if (p.kind !== 'tabs') return true;
    const names = tabNames(p.props.tabs);
    const active = p.props.value || names[0] || '';
    const myTab = cur.props.tab || names[0] || '';
    return myTab === active;
  }
  instanceProps(od, d) {
    const kind = OBJECT_KINDS[od.kind] || OBJECT_KINDS.text;
    const props = { x: d.x ?? 0, y: d.y ?? 0, w: d.w ?? kind.props.w, h: d.h ?? kind.props.h, text: d.text ?? kind.props.text, visible: d.visible !== false };
    for (const [k, v] of Object.entries(kind.extra || {})) props[k] = d[k] ?? v;
    if (d.filterMode) props.filterMode = d.filterMode;
    if (d.where) props.where = d.where;
    if (d.filters) props.filters = d.filters;
    if (d.emptyText) props.emptyText = d.emptyText;
    if (od.kind === 'table') for (const k of ['headings', 'dates', 'money', 'summary']) if (d[k]) props[k] = d[k];
    if (d.valign) props.valign = d.valign;
    if (od.kind === 'text' && d.style) props.style = d.style;
    if (od.kind === 'input') for (const k of INPUT_SETTINGS) if (d[k] !== undefined) props[k] = d[k];
    if (od.kind === 'dropdown' && d.label) props.label = d.label;
    if (d.parent) props.parent = d.parent;
    if (isPopup(od.kind, d)) props.visible = false; // it opens when something shows it
    if (d.fromRow) props.fromRow = d.fromRow;
    if (d.tab) props.tab = d.tab;
    if (d.side) props.side = d.side;
    if (d.fill) props.fill = true;
    if (kind.exposes?.includes('playing')) props.playing = false;
    if (od.kind === 'drawing') { props.lines = 0; props.picture = ''; }
    if (od.kind === 'recorder') Object.assign(props, { file: '', length: 0, start: 0, end: 0, recording: false });
    if (od.kind === 'piano') Object.assign(props, { note: '', noteName: '', keysDown: [], marked: [] });
    if (od.kind === 'codebox') Object.assign(props, BOX_START, { starter: props.text, shown: props.text });
    if (od.kind === 'calendar') Object.assign(props, { clickedDate: '', clickedRow: '' });
    if (SENSORS[od.kind]) Object.assign(props, { ...Object.fromEntries(SENSORS[od.kind].reads.map((r) => [r, 0])), ready: false, ...(od.kind === 'microbit' ? { button: '', sentName: '', sentValue: '', icon: '' } : {}) });
    if (od.kind === 'scanner') Object.assign(props, { code: '', ready: false });
    if (od.kind === 'pdf') Object.assign(props, { page: 1, pageCount: 1, words: '', filledColumn: '', selectedRow: -1, crop: '' });
    if (od.kind === 'photo') { props.ready = false; props.picture = ''; }
    for (const b of od.behaviours || []) this.#begin(props, b, od, d);
    if (d.savesTo) { props.savesTo = d.savesTo; this.#fillBox(od.kind, props); }
    return props;
  }
  exprEnv(ctx) {
    const env = super.exprEnv(ctx);
    env.asset = (kind, name) => {
      const names = kind === 'picture' ? imageNames(this.project) : soundNames(this.project);
      if (!names.includes(name)) throw new ExprError(`There's no ${kind} called "${name}".${meant(name, names)}`);
      return name; // a picture or sound is used by its name (Set CardPicture picture to the one in ..., Set Cheer sound to the one named ...)
    };
    return env;
  }
  // Screen.background, Key.last (the engine's), Dialog, MIDI and Model
  readSystem(o, p) {
    if (o === 'Screen') {
      if (p !== 'background') throw new ExprError('Screen has one property a formula can read: Screen.background');
      return this.background || ''; // '' until an event sets it (the screen as designed)
    }
    if (findCode(this.project, o)) {
      if (!CODE_VALUES.includes(p)) throw new ExprError(`${o} has: ${CODE_VALUES.map((v) => `${o}.${v}`).join(', ')}`);
      return this.codes.get(o)?.[p] ?? (p === 'result' ? null : '');
    }
    const v = super.readSystem(o, p);
    if (v !== NOT_SYSTEM) return v;
    if (o === 'Dialog') {
      if (p !== 'value' && p !== 'tag') throw new ExprError('Dialog has: Dialog.value and Dialog.tag');
      return this.dialog[p];
    }
    if (o === 'MIDI') {
      if (!(p in this.midi)) throw new ExprError('MIDI has: MIDI.note, MIDI.velocity, MIDI.channel, MIDI.cc, MIDI.value, MIDI.device, MIDI.input');
      return this.midi[p];
    }
    if (o === 'Location') {
      if (!(p in this.location)) throw new ExprError('Location has: Location.lat, Location.lon and Location.accuracy');
      return this.location[p];
    }
    if (o === 'User' && hasExtension(this.project, 'supabase')) {
      if (p !== 'organiser') throw new ExprError('User has one property a formula can read: User.organiser');
      return this.user.organiser;
    }
    if (o === 'Model') {
      if (!(p in this.model)) throw new ExprError('Model has: Model.label, Model.confidence, Model.scores, Model.classes, Model.probs');
      return this.model[p];
    }
    return NOT_SYSTEM;
  }
  readObject(o, p, inst, kind, ctx) {
    if ((kind === 'list' || kind === 'table' || kind === 'repeater' || kind === 'gallery' || kind === 'map' || kind === 'calendar' || kind === 'grid') && (p === 'clickedItem' || p === 'clickedIndex' || (p === 'clickedRow' && kind !== 'calendar') || p === 'clickedCol')) {
      // the item or cell clicked: Results.clickedItem, Results.clickedIndex, Grid.clickedRow, Grid.clickedCol
      const clickedMatch = ctx.clicked?.object === o || this.groups.get(o)?.has(ctx.clicked?.object);
      if (!clickedMatch) throw new ExprError(`${o}.${p} only works in a "${o}.item clicked" event`);
      if (p === 'clickedRow') return ctx.clicked.row ?? ctx.clicked.index;
      if (p === 'clickedCol') return ctx.clicked.col ?? 0;
      return p === 'clickedIndex' ? ctx.clicked.index : ctx.clicked.item;
    }
    if (!inst) throw new ExprError(`There's no ${o} to read "${p}" from`);
    if (inst.card && (p === 'index' || p === 'row') && !(p in inst.vars)) { this.#dealCards(); return p === 'row' ? inst.card.row : inst.card.index; }
    const b = !(p in inst.vars) && (this.objects.get(inst.object)?.def.behaviours || []).find((x) => BEHAVIOURS[x.id]?.name === p);
    if (b) return Object.fromEntries(BEHAVIOURS[b.id].gives.map((v) => [v, this.behaviourValue(inst, b.id, v)]));
    if (p === 'enabled' && !(p in inst.vars) && OBJECT_KINDS[inst.kind]?.exposes?.includes(p)) return !inst.props.disabled;
    if (p === 'value' && inst.kind === 'input' && !(p in inst.vars)) {
      if (inst.props.takes === 'number') return inputValue(inst.props);
      throw new ExprError(`${o} only has a value when it takes numbers. Use ${o}.text`);
    }
    if (p === 'value' && inst.kind === 'dropdown' && !(p in inst.vars)) return this.choiceOf(inst);
    if (p === 'changed' && BOX_KINDS.includes(inst.kind) && !(p in inst.vars)) return this.#changedBox(inst);
    if (p === 'date' && inst.kind === 'calendar' && !(p in inst.vars)) return inst.props.date || dayNow();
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
  }

  // ---------- Cards you design (core/cards.js) ----------
  // What's inside a Cards object as the screen opens is the pattern: it comes off the screen, and each row showing gets
  // copies of it, kept with that row for as long as it's there (so what someone typed on a card stays on it).
  // what someone typed or picked is new for a Text that names it, though nothing the app keeps has changed
  fire(name, about) { if (name === 'changed' && (this.liveNow?.length || this.having('mustBeFilledIn').some((i) => this.ruleOf(i, 'mustBeFilledIn').when))) this.changed(); return super.fire(name, about); }
  get allInstances() { this.#dealCards(); return super.allInstances; }
  instancesOf(name) { this.#dealCards(); return super.instancesOf(name); }
  // the cards of one Cards object: { keys: [one for each row showing], height }, or null when it has no pattern
  cardsShown(inst) { this.#dealCards(); const deck = this.decks?.get(inst.id); return deck ? { keys: deck.hands.map((h) => h.key), height: deck.height } : null; }
  #findPatterns() {
    this.dealtFor = this.objects; this.dealtAt = -1; this.decks = new Map();
    for (const cards of super.allInstances) {
      if (cards.kind !== 'repeater') continue;
      const parts = [], inside = new Set([cards.id]);
      for (let more = true; more;) { more = false; for (const i of super.allInstances) if (inside.has(i.props.parent) && !inside.has(i.id)) { inside.add(i.id); parts.push(i); more = true; } }
      if (parts.length) this.decks.set(cards.id, { parts, hands: [], height: cardHeight(parts.filter((i) => i.props.parent === cards.id).map((i) => i.props)) });
    }
    const gone = new Set([...this.decks.values()].flatMap((d) => d.parts));
    for (const o of this.objects.values()) o.instances = o.instances.filter((i) => !gone.has(i));
    for (const i of gone) this.byId.delete(i.id);
    // and each Text whose own words are worked out
    this.liveNow = [];
    if (!this.screen) return;
    if (!this.liveOn) { this.liveOn = new Map(); this.wordsSet = wordsSetByEvents(this.project); }
    if (!this.liveOn.has(this.screen.id)) this.liveOn.set(this.screen.id, liveTexts(this.project, this.screen, this.wordsSet));
    for (const name of this.liveOn.get(this.screen.id)) for (const inst of this.objects.get(name)?.instances || []) { inst.pattern = fromRowOf('text', { ...inst.props }); this.liveNow.push(inst); }
  }
  // A card's formula can call a function that changes a variable. While the cards are being worked out, that doesn't start them
  // again, and once they're done it doesn't count as a change since: otherwise it would never end.
  #dealCards() {
    if (this.dealing) return;
    this.dealing = true;
    try { this.#deal(); } finally { this.dealing = false; }
  }
  #deal() {
    if (this.dealtFor !== this.objects) this.#findPatterns();
    if ((!this.decks.size && !this.liveNow.length) || this.dealtAt === this.version) return;
    for (const [id, deck] of this.decks) {
      const cards = this.byId.get(id);
      if (!cards) { for (const h of deck.hands) for (const i of h.parts) this.#takeOff(i); this.decks.delete(id); continue; }
      const rows = this.globals.get(cards.props.source), showing = Array.isArray(rows) ? this.viewItems(cards) : [], was = new Map(deck.hands.map((h) => [h.of, h])), hands = [];
      let at = 0;
      for (const row of showing) {
        while (at < rows.length && rows[at] !== row) at++; // showing is in the table's own order, so this goes through it once
        const index = at++, of = isRecord(row) ? row : index;
        // changing a row puts a new one in its place, so a row not seen before takes over the card of the one that was there
        const hand = was.get(of) || [...was.values()].find((h) => h.index === index && !rows.includes(h.of)) || this.#newHand(cards, deck, of);
        was.delete(hand.of); hands.push(hand);
        hand.of = of; hand.index = index;
        hand.parts = hand.parts.filter((i) => this.byId.has(i.id)); // an event may have destroyed one
        for (const i of hand.parts) i.card = { key: hand.key, index, row };
      }
      for (const h of was.values()) for (const i of h.parts) this.#takeOff(i);
      deck.hands = hands;
      const names = new Set(deck.parts.map((i) => i.object));
      for (const name of names) { // in the order of the rows
        const o = this.objects.get(name), mine = new Set(hands.flatMap((h) => h.parts).filter((i) => i.object === name));
        o.instances = [...o.instances.filter((i) => !mine.has(i)), ...mine];
      }
      for (const h of hands) for (const inst of h.parts) this.#fromRow(inst);
    }
    for (const inst of this.liveNow) if (this.byId.has(inst.id)) this.#fromRow(inst);
    this.dealtAt = this.version;
  }
  #newHand(cards, deck, of) {
    const ids = new Map([[cards.id, cards.id]]), key = `c${this.cardCount = (this.cardCount || 0) + 1}`;
    for (const p of deck.parts) ids.set(p.id, `${p.id}.${key}`);
    const parts = deck.parts.map((p) => {
      const inst = { id: ids.get(p.id), object: p.object, kind: p.kind, vars: copyOf(p.vars), props: { ...copyOf(p.props), parent: ids.get(p.props.parent) }, pattern: fromRowOf(p.kind, p.props), top: p.props.parent === cards.id };
      this.byId.set(inst.id, inst);
      this.objects.get(p.object).instances.push(inst);
      return inst;
    });
    return { key, of, parts };
  }
  #takeOff(inst) {
    const o = this.objects.get(inst.object);
    o.instances = o.instances.filter((i) => i !== inst);
    if (this.byId.delete(inst.id)) this.dropped(inst.id);
  }
  // what comes from the row, put in when its answer is new
  #fromRow(inst) {
    const { row, index } = inst.card || {}, ctx = { picked: new Map([[inst.object, [inst]]]), loop: inst.card ? [{ kind: isRecord(row) ? 'row' : 'item', item: row, index }] : [], clicked: null, fn: null };
    inst.worked ||= {};
    for (const [prop, work] of inst.pattern) {
      try {
        const v = work((src) => this.evalExpr(src, ctx));
        if (inst.worked[prop] === v) continue;
        inst.worked[prop] = v; inst.props[prop] = v;
      } catch (e) {
        if (!(e instanceof ExprError)) throw e;
        this.reportError(null, `${inst.object}: ${e.message}`);
      }
    }
  }

  // ---------- behaviours (core/behaviours.js) ----------
  // A copy keeps a behaviour's values with its other properties, under the behaviour's name ('CountsDown.secondsRemaining').
  // One that hasn't been changed yet has the value it starts with.
  ruleOf(inst, id) { return behaviourOf(this.objects.get(inst.object)?.def, id); }
  behaviourValue(inst, id, value) {
    if (id === 'snapsToGrid' && value !== 'enabled') return this.#squareOf(inst)?.[value] ?? -1; // from where it is now
    if (id === 'savesForm' && value !== 'enabled') { const { table } = this.ruleOf(inst, id); return value === 'place' ? this.placeOpen(table) : this.justAdded === inst.id || !this.openRows.has(table); }
    if (id === 'hasBlanks' && value === 'blanksLeft') return blanksIn(inst.props.text).length;
    return inst.props[`${BEHAVIOURS[id].name}.${value}`] ?? startValues(this.ruleOf(inst, id) || { id })[value];
  }
  // its settings, if it has the behaviour and it's switched on
  working(inst, id) { const b = this.ruleOf(inst, id); return b && this.behaviourValue(inst, id, 'enabled') ? b : null; }
  // every copy on the screen that has it
  having(id) { return [...this.objects.values()].filter((o) => behaviourOf(o.def, id)).flatMap((o) => o.instances); }
  switchBehaviour(inst, id, on) {
    if (!this.ruleOf(inst, id)) throw new ExprError(`${inst.object} doesn't have the ${BEHAVIOURS[id].name} behaviour. Add it in the Design tab.`);
    this.setProp(inst, `${BEHAVIOURS[id].name}.enabled`, on);
    if (id === 'staysInside') this.#keepInside(inst);
    if (id === 'snapsToGrid') this.#snap(inst);
  }
  // a copy as its screen opens
  #begin(props, b, od, d) {
    for (const { key } of copyValues({ kind: od.kind, behaviours: [b] })) if (key in d) props[key] = d[key];
    if (b.id === 'countsDown' && b.show) props.text = String(b.from);
    if (b.id === 'removesRow' && !this.openRows.has(b.table)) props.visible = false;
    if (b.id === 'mustBeFilledIn' && od.kind === 'dropdown') props.value = ''; // on “Choose one”
    if (b.id === 'oneChosen' && b.firstChosen && od.instances[0] === d) {
      const objects = this.screen.objects, mates = objects.filter((o) => behaviourOf(o, 'oneChosen')?.among === b.among);
      if (!b.among || mates[0] === od) props['OneChosen.chosen'] = true;
    }
  }
  // a copy an event made begins the same way, but isn't the chosen one
  createCopy(ctx, objName, ...rest) {
    super.createCopy(ctx, objName, ...rest);
    for (const inst of ctx.picked.get(objName) || []) {
      const count = this.ruleOf(inst, 'countsDown');
      if (count?.show) inst.props.text = String(count.from);
      this.#keepInside(inst);
      this.#snap(inst);
    }
  }
  setProp(inst, name, value) {
    const shut = name === 'visible' && value === false && inst.props.visible !== false && isPopup(inst.kind, inst.props);
    super.setProp(inst, name, name === 'text' && inst.props.takes ? heldText(inst.props.takes, value) : value);
    if (shut) this.#afterPanel(inst);
    this.#lookAgain(inst);
    if (name !== 'x' && name !== 'y' && name !== 'w' && name !== 'h') return;
    this.#keepInside(inst);
    for (const i of this.having('staysInside')) if (i !== inst && this.ruleOf(i, 'staysInside').within === inst.object) this.#keepInside(i);
  }

  // Counts down: a second at a time, in the app's own time, as Every 1 seconds would
  #counts(inst) { return this.behaviourValue(inst, 'countsDown', 'secondsRemaining') > 0 && !!this.working(inst, 'countsDown'); }
  #countDown(ms) {
    while (ms > 0) {
      const going = this.having('countsDown').filter((i) => this.#counts(i));
      if (!going.length) return;
      const step = Math.min(ms, ...going.map((i) => i.untilNext ?? 1000)), screen = this.screen; // the next second any of them reaches
      ms -= step;
      for (const inst of going) inst.untilNext = (inst.untilNext ?? 1000) - step;
      this.at = this.time - ms; // so a wait that starts now counts from now
      try {
        for (const inst of going) {
          // 60 frames of 1/60 second don't quite add up to 1
          if (inst.untilNext > 1e-6 || !this.byId.has(inst.id) || !this.#counts(inst)) continue;
          inst.untilNext = 1000;
          this.setSecondsRemaining(inst, this.behaviourValue(inst, 'countsDown', 'secondsRemaining') - 1);
          if (this.screen !== screen) return; // time's up went to another screen
        }
      } finally { this.at = null; }
    }
  }
  // Reaching 0 is finishing, whether the time ran out or an event took the last of it away
  setSecondsRemaining(inst, seconds) {
    const rule = this.ruleOf(inst, 'countsDown');
    if (!rule) throw new ExprError(`${inst.object} doesn't have the CountsDown behaviour. Add it in the Design tab.`);
    const was = this.behaviourValue(inst, 'countsDown', 'secondsRemaining'), now = Math.max(0, Math.ceil(seconds));
    if (!was) inst.untilNext = 1000; // starting again: a whole second to the next number
    this.setProp(inst, 'CountsDown.secondsRemaining', now);
    if (rule.show) this.setProp(inst, 'text', String(now));
    if (was > 0 && now === 0) this.fire('countedDown', { object: inst.object, instance: inst });
  }

  // One chosen: from its own copies, or from every object that names the same group
  choose(inst, on = true) {
    const rule = this.ruleOf(inst, 'oneChosen');
    if (!rule) throw new ExprError(`${inst.object} doesn't have the OneChosen behaviour. Add it in the Design tab.`);
    const others = this.having('oneChosen').filter((i) => i !== inst && (rule.among ? this.ruleOf(i, 'oneChosen').among === rule.among : i.object === inst.object));
    if (on) for (const i of others) if (this.behaviourValue(i, 'oneChosen', 'chosen')) this.setProp(i, 'OneChosen.chosen', false);
    this.setProp(inst, 'OneChosen.chosen', on);
  }

  // Checks form: what's wrong with each box that's showing, kept on it as inst.problem for the stage to draw, and the first
  // one to go to (formFocus). A message goes as soon as its box is right, and none is shown before the button is pressed.
  #things() { return this.allInstances.map((i) => ({ id: i.id, name: i.object, kind: i.kind, parent: i.props.parent, tab: i.props.tab, tabs: i.props.tabs, inst: i })); }
  #problemOf(inst) {
    if (inst.props.disabled || !this.isEffectivelyVisible(inst)) return '';
    const must = this.neededNow(inst), blanks = must || !this.working(inst, 'mustBeFilledIn')?.when ? this.working(inst, 'hasBlanks') : null; // its blanks can wait too, while it isn't needed
    return problemWith(inst.kind, inst.kind === 'dropdown' ? { ...inst.props, value: this.choiceOf(inst) } : inst.props, must, blanks);
  }
  // its MustBeFilledIn, if it's needed as things are: always, or when its formula is true. One that can't be worked out is said,
  // and the box stays needed, so nothing is saved without it
  neededNow(inst) {
    const rule = this.working(inst, 'mustBeFilledIn');
    if (!rule?.when) return rule;
    const mates = inst.card ? this.allInstances.filter((i) => i.card?.key === inst.card.key) : [inst], { row, index } = inst.card || {};
    const ctx = { picked: new Map(mates.map((i) => [i.object, [i]])), loop: inst.card ? [{ kind: isRecord(row) ? 'row' : 'item', item: row, index }] : [], clicked: null, fn: null };
    try { return this.evalExpr(asQuestion(rule.when), ctx) ? rule : null; } catch (e) {
      if (!(e instanceof ExprError)) throw e;
      this.reportError(null, `${inst.object}, when it must be filled in: ${e.message}`);
      return rule;
    }
  }
  checkForm(button) {
    const rule = this.working(button, 'checksForm');
    this.#askAgain();
    let first = null;
    if (rule) for (const { inst } of inForm(this.#things(), { parent: button.props.parent, tab: button.props.tab }, rule.within || this.panelOf(button)?.object)) {
      const was = inst.problem || '';
      inst.problem = this.#problemOf(inst);
      if (inst.problem !== was) this.changed();
      if (inst.problem) first ||= inst;
    }
    this.formFocus = first?.id ?? null;
    this.setProp(button, 'ChecksForm.passed', !first);
    this.sometimes = this.having('mustBeFilledIn').filter((i) => i.problem && this.ruleOf(i, 'mustBeFilledIn').when);
  }
  // A box that was needed only because of something else may not be any more. The player asks before it draws
  tick() { super.tick(); this.lookAgain(); }
  lookAgain() {
    this.#askAgain();
    for (const inst of this.sometimes || []) if (this.byId.get(inst.id) === inst) this.#lookAgain(inst);
  }
  #lookAgain(inst) { if (!inst.problem) return; const was = inst.problem; inst.problem = this.#problemOf(inst); if (inst.problem !== was) this.changed(); }
  optionalBoxes() { return this.having('checksForm').length ? optionalIds([...this.objects.values()].map((o) => o.def), this.#things(), ({ inst }) => !!this.ruleOf(inst, 'mustBeFilledIn')?.when && !this.neededNow(inst)) : new Set(); }

  setFormPassed(inst, passed) {
    if (!this.ruleOf(inst, 'checksForm')) throw new ExprError(`${inst.object} doesn't have the ChecksForm behaviour. Add it in the Design tab.`);
    this.setProp(inst, 'ChecksForm.passed', passed);
  }

  // ---------- one row on a form: OpensForm, SavesForm and RemovesRow (form-row.js) ----------
  // Each table can have one row open. Tapping a row opens it, before the tap's own events run. The screen it opens on fills its
  // boxes in as it loads, before "Screen starts". A form with nothing open is for a new row, and any other way of getting to
  // its screen starts it like that, so nobody changes an old row thinking it's a new one.
  // where the open row is in its table now: -1 for none, or one that's been removed
  placeOpen(table) { const row = this.openRows.get(table); return row ? this.tableOf(table).indexOf(row) : -1; }
  // Changing a row puts a new one in its place (catalog.js, tableSet), so the open one is followed through each change
  #following(name, change) {
    const row = this.openRows.get(name), before = row && [...this.tableOf(name)];
    change();
    if (!row) return;
    const now = this.tableOf(name), at = before.indexOf(row);
    if (now.includes(row)) return;
    const others = before.length === 1 || before.some((r) => r !== row && now.includes(r)); // or every row is a different one
    this.openRows.set(name, others && now.length >= before.length && !before.includes(now[at]) ? now[at] : null);
  }
  // a whole new set of rows arrived: the same one is known by its id in Supabase
  #newRows(name, rows) { const row = this.openRows.get(name); if (row) this.openRows.set(name, (row[ROW] && rows.find((r) => r[ROW] === row[ROW])) || null); }
  // on the way to another screen: only what that screen has a form for stays open, such as from a screen of details to its form
  #openOnTheWay() {
    const next = formTables(this.project.screens.find((s) => s.id === this.goingTo)), { opening } = this;
    for (const name of [...this.openRows.keys()]) if (!next.has(name) || (opening && !opening.row)) this.openRows.delete(name);
    if (opening?.row) this.openRows.set(opening.table, opening.row);
  }
  #fillBox(kind, props) {
    const [table, column] = columnOf(props.savesTo) || [], row = this.openRows.get(table);
    if (!row || !BOX_KINDS.includes(kind) || !(column in row)) return;
    Object.assign(props, boxShowing(kind, props, row[column], kind === 'ticklist' ? this.optionsOf({ props }) : []));
  }
  #boxes(table) { return this.allInstances.filter((i) => !i.card && BOX_KINDS.includes(i.kind) && columnOf(i.props.savesTo)?.[0] === table); }
  // Amount.changed: is what's in this box different from the row that's open? Never, on a form for a new one
  #changedBox(inst) {
    const [table, column] = columnOf(inst.props.savesTo) || [], row = this.openRows.get(table);
    if (!table) throw new ExprError(`${inst.object}.changed needs a saved value to compare with. Give ${inst.object} savesTo, or compare it yourself`);
    if (!row || !(column in row)) return false;
    const holds = (props) => JSON.stringify(boxValue(inst.kind, props));
    return holds(inst.props) !== holds({ ...inst.props, ...boxShowing(inst.kind, inst.props, row[column], inst.kind === 'ticklist' ? this.optionsOf(inst) : []) });
  }
  // A box that's needed because something saved was changed, such as a reason: what it holds is about the last change, so it
  // empties and asks again. If that's put back, so is what was there. What someone has typed since is left alone. Only for a
  // form that's checked, and a box that's showing: nobody would be asked for it otherwise, and what was saved would be lost
  #askAgain() {
    for (const inst of this.having('mustBeFilledIn')) {
      const { when } = this.working(inst, 'mustBeFilledIn') || {}, [table, column] = columnOf(inst.props.savesTo) || [], row = this.openRows.get(table);
      const about = when && row && column in row && !inst.card ? changedIn(when).filter((n) => n !== inst.object) : [];
      const asks = about.length > 0 && this.having('checksForm').length > 0 && !inst.props.disabled && this.isEffectivelyVisible(inst)
        && about.some((n) => this.instancesOf(n).some((i) => this.openRows.get(columnOf(i.props.savesTo)?.[0]) && this.#changedBox(i))) && !!this.neededNow(inst);
      if (asks === !!inst.asked) continue;
      inst.asked = asks;
      const holds = () => JSON.stringify(boxHolds(inst.kind, inst.props)), put = (props) => { for (const [k, v] of Object.entries(props)) this.setProp(inst, k, structuredClone(v)); };
      if (asks) {
        if (this.#changedBox(inst)) continue;
        const was = structuredClone(boxHolds(inst.kind, inst.props)), { def } = this.objects.get(inst.object), d = def.instances.find((x) => x.id === inst.id);
        put(emptyBox(inst.kind, this.ruleOf(inst, 'hasBlanks') ? d?.text : ''));
        inst.emptied = { was, now: holds() };
      } else {
        if (inst.emptied && holds() === inst.emptied.now) put(inst.emptied.was);
        inst.emptied = null;
      }
    }
  }
  // the form on this screen, for the row that's open now or for a new one
  #refill(table) {
    for (const inst of this.#boxes(table)) {
      inst.asked = false; inst.emptied = null;
      const { def } = this.objects.get(inst.object), d = def.instances.find((x) => x.id === inst.id);
      const start = this.openRows.get(table) || !inst.fresh ? boxHolds(inst.kind, this.instanceProps(def, d || {})) : inst.fresh;
      for (const [k, v] of Object.entries(start)) this.setProp(inst, k, structuredClone(v));
      if (inst.problem) { inst.problem = ''; this.changed(); }
    }
    this.#showRemove(table);
  }
  #showRemove(table) { for (const i of this.having('removesRow')) if (this.ruleOf(i, 'removesRow').table === table) this.setProp(i, 'visible', this.openRows.has(table)); }
  // what tapping this opens: { table, row }, or no row for an empty form. null when it opens nothing
  #opens(inst, clicked) {
    if (!inst || !this.working(inst, 'opensForm')) return null;
    if (inst.kind !== 'button') return this.tables.has(inst.props.source) && isRecord(clicked) ? { table: inst.props.source, row: clicked } : null;
    if (!inst.card) return {};
    let cards = inst;
    for (let n = 0; cards && cards.kind !== 'repeater' && n < 50; n++) cards = this.byId.get(cards.props.parent);
    return cards && isRecord(inst.card.row) ? { table: cards.props.source, row: inst.card.row } : null;
  }
  #openHere(inst, clicked) {
    const rule = this.working(inst, 'opensForm'), named = rule?.screen ? this.#panelNamed(rule.screen) : null;
    const what = rule && (!rule.screen || named) && this.#opens(inst, clicked);
    if (!what) return;
    const panel = named || (what.row ? this.#panelFor(what.table) : [...formTables(this.screen)].map((t) => this.#panelFor(t)).find(Boolean));
    if (what.row) { this.openRows.set(what.table, what.row); this.#refill(what.table); } else for (const t of panel ? this.#tablesIn(panel) : formTables(this.screen)) { this.openRows.delete(t); this.#refill(t); }
    if (panel) this.setProp(panel, 'visible', true);
  }

  // ---- pop-up panels: a Container with popup on, open while it's visible ----
  #panels() { return this.allInstances.filter((i) => isPopup(i.kind, i.props)); }
  #panelNamed(name) { return screenNamed(this.project, name) ? null : this.#panels().find((i) => i.object === name) || null; }
  panelOf(inst) { for (let at = inst, n = 0; at && n < 50; at = this.byId.get(at.props.parent), n++) if (isPopup(at.kind, at.props)) return at; return null; }
  // the one a table's form is on
  #panelFor(table) { const box = this.#boxes(table)[0]; return box ? this.panelOf(box) : null; }
  #tablesIn(panel) { return new Set(this.allInstances.filter((i) => i.props.savesTo && this.panelOf(i) === panel).map((i) => columnOf(i.props.savesTo)?.[0]).filter(Boolean)); }
  // someone closed it: ×, Escape, or a tap outside
  closePanel(id) { const inst = this.byId.get(id); if (inst && isPopup(inst.kind, inst.props)) this.setProp(inst, 'visible', false); }
  // However it closed, nothing stays open in its form, so the next New is empty
  #afterPanel(panel) { for (const t of this.#tablesIn(panel)) { this.openRows.delete(t); this.#refill(t); } }

  #screenFor(inst, name) {
    const to = screenNamed(this.project, name);
    if (!to) this.reportError(null, `${inst.object}: there's no screen called "${name}"`);
    return to;
  }
  // ---- Undo after removing (undo-removing.js) ----
  happening(occ) {
    this.said = null;
    this.before = this.project.undo && BY_PEOPLE.has(occ.name) ? this.#data() : null;
  }
  #data() { return dataNow(this.globals, (name) => !!this.computed?.names.has(name) || (this.tables.has(name) && isSheet(this.#online(name)))); }
  #offerUndo() {
    const { before } = this; this.before = null;
    if (!before) return;
    const offer = toUndo(before, this.#data());
    if (offer) { this.undoing = offer; this.hooks.offerUndo?.(this.said ?? offer.words); } // in the app's own words, if it said something
    else if (this.undoing && !canUndo(this.undoing, this.globals)) this.dropUndo();
  }
  dropUndo() { if (this.undoing) { this.undoing = null; this.hooks.offerUndo?.(null); } }
  undoRemoving() {
    const offer = this.undoing; this.undoing = null; this.hooks.offerUndo?.(null);
    if (!offer) return false;
    if (!canUndo(offer, this.globals)) { this.toast('That has changed since, so it can’t be put back.'); return false; }
    try {
      for (const { name, was } of offer.changes) {
        const back = (list) => { list.splice(0, list.length, ...was); };
        if (this.tables.has(name)) this.tableChange(name, back); else if (Array.isArray(was)) this.listChange(name, back); else this.setVar(name, was);
      }
    } catch (e) { if (!(e instanceof ExprError)) throw e; this.toast(e.message); return false; }
    this.toast('Put back');
    return true;
  }

  handled(occ) { this.#afterTap(occ); this.#offerUndo(); }
  // After a tap's own events, which may have gone somewhere else: that counts, and this doesn't
  #afterTap(occ) {
    // what a new form shows (Cards are left as they are: they aren't dealt out until something asks)
    if (occ.name === 'start') for (const { instances } of this.objects.values()) for (const inst of instances) {
      const table = columnOf(inst.props.savesTo)?.[0];
      if (table && !this.openRows.has(table)) inst.fresh = structuredClone(boxHolds(inst.kind, inst.props));
    }
    if ((occ.name !== 'clicked' && occ.name !== 'itemClicked') || !this.byId.has(occ.instance?.id)) return;
    const { instance: inst } = occ, opens = this.working(inst, 'opensForm');
    if (occ.name === 'clicked' && this.working(inst, 'savesForm')) this.#saveForm(inst);
    if (occ.name === 'clicked' && this.working(inst, 'removesRow')) this.#removeOpen(inst);
    if (!opens?.screen || this.pendingScreen !== null || this.#panelNamed(opens.screen)) return;
    const what = this.#opens(inst, occ.clicked?.item), to = what && this.#screenFor(inst, opens.screen);
    if (to) { this.goTo(to.id); this.opening = what; }
  }
  #leaveForm(inst, table, then) {
    if (this.pendingScreen !== null) return;
    const to = then && this.#screenFor(inst, then);
    this.openRows.delete(table);
    if (to) this.goTo(to.id); else this.#refill(table);
  }
  #saveForm(inst) {
    this.#askAgain();
    const { table, then, adds } = this.ruleOf(inst, 'savesForm');
    if (this.ruleOf(inst, 'checksForm') && !this.behaviourValue(inst, 'checksForm', 'passed')) return;
    const say = (message) => this.reportError(null, `${inst.object}: ${message}`);
    if (!table) { say('choose the table its form saves to'); return; }
    const isNew = !this.openRows.has(table);
    if (isNew && !adds) { this.toast('Choose one first.'); return; }
    try {
      const at = this.placeOpen(table), values = {};
      if (!isNew && at < 0) { this.toast('That one isn’t there any more, so nothing was saved.'); return; }
      for (const box of this.#boxes(table)) { const [, column] = columnOf(box.props.savesTo); values[column] = this.toField(table, column, boxValue(box.kind, box.props, box.kind === 'dropdown' ? this.choiceOf(box) : undefined)); }
      if (!Object.keys(values).length) { say(`no box on this screen saves to ${table}`); return; }
      if (isNew) {
        // a column with no box starts as Add row leaves it
        const row = Object.fromEntries(this.fieldsOf(table).map((f) => [f.name, values[f.name] ?? (f.computed || f.name in values ? null : f.type === 'number' ? 0 : f.type === 'list' ? [] : '')]));
        this.tableChange(table, (rows) => rows.push(row));
        this.openRows.set(table, row);
        this.justAdded = inst.id;
      } else this.tableChange(table, (rows) => { rows[at] = { ...rows[at], ...values }; });
    } catch (e) {
      if (!(e instanceof ExprError)) throw e;
      say(e.message);
      return;
    }
    this.runNow('formSaved', { object: inst.object, instance: inst });
    this.justAdded = null;
    if (then) this.#leaveForm(inst, table, then === 'new' && !screenNamed(this.project, 'new') ? '' : then);
    else if (this.panelOf(inst)) this.closePanel(this.panelOf(inst).id);
    else this.#showRemove(table);
  }
  #removeOpen(inst) {
    const { table, then } = this.ruleOf(inst, 'removesRow'), at = table ? this.placeOpen(table) : -1;
    if (!table) { this.reportError(null, `${inst.object}: choose the table to remove from`); return; }
    try { if (at >= 0) this.tableChange(table, (rows) => rows.splice(at, 1)); } catch (e) { if (!(e instanceof ExprError)) throw e; this.reportError(null, `${inst.object}: ${e.message}`); return; }
    this.#leaveForm(inst, table, then);
    if (!then && this.panelOf(inst)) this.closePanel(this.panelOf(inst).id);
  }

  // Flips: its text is always the front, and what's drawn is sideShown. On a Container it's the things inside that change
  isCard(inst) { return inst.kind === 'container' && !!this.ruleOf(inst, 'flips'); }
  turnsOnTap(inst) { return !!this.working(inst, 'flips')?.onTap; }
  // A tap on words, a picture or a box in a card is a tap on the card, unless it does something of its own
  #cardUnder(inst) {
    for (let cur = inst, n = 0; cur && n < 50; cur = this.byId.get(cur.props.parent), n++) {
      if (cur !== inst && this.turnsOnTap(cur) && this.isCard(cur)) return this.isOff(cur.id) ? null : cur;
      if (!['text', 'shape', 'image', 'container'].includes(cur.kind) || ['oneChosen', 'flips', 'draggable'].some((id) => this.ruleOf(cur, id)) || this.#hearsClicks(cur.object)) return null;
    }
    return null;
  }
  #hearsClicks(name) {
    return [...this.shared, ...(this.screen.events || [])].some((ev) => (ev.conds || []).some((c) => c.type === 'onClicked' && (c.target === name || this.groups.get(c.target)?.has(name))));
  }
  flip(inst, over = !this.behaviourValue(inst, 'flips', 'flipped')) {
    if (!this.ruleOf(inst, 'flips')) throw new ExprError(`${inst.object} doesn't have the Flips behaviour. Add it in the Design tab.`);
    this.setProp(inst, 'Flips.flipped', over);
  }
  setBack(inst, words) {
    if (!this.ruleOf(inst, 'flips')) throw new ExprError(`${inst.object} doesn't have the Flips behaviour. Add it in the Design tab.`);
    this.setProp(inst, 'Flips.back', words);
  }
  onSideShown(part, card) { return onSide(part.props, this.behaviourValue(card, 'flips', 'flipped')); } // is it on the side of the card that's up?
  sideShown(inst) { return this.behaviourValue(inst, 'flips', 'flipped') ? this.behaviourValue(inst, 'flips', 'back') : inst.props.text; }

  // Moves with keys: as far as its speed takes it in this time. Two keys at once go diagonally, at the same speed
  movers() { return this.having('movesWithKeys').filter((i) => this.working(i, 'movesWithKeys') && this.isEffectivelyVisible(i)); }
  // the arrows on the screen for them: { across, upDown, keys: 'arrows' | 'wasd' | 'both' }, or null for none
  screenArrows() {
    const rules = this.movers().map((i) => this.ruleOf(i, 'movesWithKeys')).filter((b) => b.showArrows);
    if (!rules.length) return null;
    return { across: rules.some((b) => b.directions !== 'upDown'), upDown: rules.some((b) => b.directions !== 'across'), keys: rules.every((b) => b.keys === rules[0].keys) ? rules[0].keys : 'both' };
  }
  // which way these keys send it: { dx, dy }, each -1, 0 or 1
  #way({ keys, directions }, down) {
    const held = (arrow, letter) => Number((keys !== 'wasd' && down.has(arrow)) || (keys !== 'arrows' && down.has(letter)));
    return { dx: directions === 'upDown' ? 0 : held('ArrowRight', 'D') - held('ArrowLeft', 'A'), dy: directions === 'across' ? 0 : held('ArrowDown', 'S') - held('ArrowUp', 'W') };
  }
  // With Snaps to grid, a press moves it one square straight away, so an event for that key finds it there
  key(name, down) {
    const k = normaliseKey(name);
    if (down && !this.keysDown.has(k)) {
      for (const inst of this.movers()) {
        const way = this.#way(this.working(inst, 'movesWithKeys'), new Set([k]));
        if ((way.dx || way.dy) && this.dragging?.id !== inst.id && this.working(inst, 'snapsToGrid')) { this.#stepOne(inst, way); inst.wait = HELD; }
      }
    }
    super.key(name, down);
  }
  #moveWithKeys(ms) {
    if (!this.keysDown.size) return;
    for (const inst of this.movers()) {
      if (this.dragging?.id === inst.id) continue;
      const rule = this.working(inst, 'movesWithKeys'), { speed } = rule, { dx, dy } = this.#way(rule, this.keysDown);
      if (!dx && !dy) continue;
      const grid = this.working(inst, 'snapsToGrid');
      if (grid) { // held down: on to the next square, at about its speed
        inst.wait = (inst.wait ?? HELD) - ms;
        for (let n = 0; inst.wait <= 0 && n < 20; n++) { this.#stepOne(inst, { dx, dy }); inst.wait += Math.max(80, (1000 * (dx ? grid.width : grid.height)) / speed); }
        continue;
      }
      const far = (speed * ms) / 1000 / Math.hypot(dx, dy), { x, y } = inst.props;
      // whole pixels are what's kept, so what's left over goes into the next step, unless something else moved it
      const from = (at, now) => (inst.exact && Math.round(inst.exact[at]) === now ? inst.exact[at] : now);
      inst.exact = { x: from('x', x) + dx * far, y: from('y', y) + dy * far };
      this.setProp(inst, 'x', Math.round(inst.exact.x));
      this.setProp(inst, 'y', Math.round(inst.exact.y));
    }
  }

  // Stays inside: the edges of the screen or of the first copy of the object it names. One that's too big keeps its top left corner in.
  #keepInside(inst) {
    const rule = this.working(inst, 'staysInside'), room = rule && this.#roomOf(inst, rule.within);
    if (!room) return;
    for (const [at, length] of [['x', 'w'], ['y', 'h']]) {
      const least = room[at], most = Math.max(least, least + room[length] - inst.props[length]);
      super.setProp(inst, at, Math.max(least, Math.min(most, inst.props[at])));
    }
  }
  // The screen, or the first copy of the object a setting names, as { x, y, w, h } in the numbers this copy's own x and y use.
  // null in a row or column, which places it.
  #roomOf(inst, within) {
    const parent = this.byId.get(inst.props.parent), box = within && this.instancesOf(within).find((i) => i !== inst);
    if (parent && insideLayout(parent.kind, parent.props) !== 'free') return null;
    const room = box ? { ...(box === parent ? { x: 0, y: 0 } : this.placeOf(box)), w: box.props.w, h: box.props.h } : { x: 0, y: 0, ...this.size };
    const from = parent && box !== parent ? this.placeOf(parent) : { x: 0, y: 0 };
    return { x: room.x - from.x, y: room.y - from.y, w: room.w, h: room.h };
  }

  // Snaps to grid: the square it's on, as { column, row, x, y } with where it sits in that square, or null when its middle is off the grid.
  // Only whole squares count. One smaller than a square sits in the middle of it.
  #squareOf(inst) {
    const rule = this.ruleOf(inst, 'snapsToGrid'), room = rule && this.#roomOf(inst, rule.within);
    if (!room) return null;
    const along = (at, length, size) => {
      const own = inst.props[length], from = room[at] + Math.max(0, (size - own) / 2), middle = inst.props[at] + own / 2 - room[at];
      if (middle < 0 || middle > room[length]) return null;
      const last = Math.max(0, Math.min(Math.floor(room[length] / size) - 1, Math.floor((room[length] - own) / size)));
      const n = Math.max(0, Math.min(last, Math.round((inst.props[at] - from) / size)));
      return { n, at: from + n * size };
    };
    const x = along('x', 'w', rule.width), y = along('y', 'h', rule.height);
    return x && y && { column: x.n, row: y.n, x: x.at, y: y.at };
  }
  #snap(inst) { const to = this.working(inst, 'snapsToGrid') && this.#squareOf(inst); if (to) this.#place(inst, to); }
  #stepOne(inst, { dx, dy }) {
    const { width, height } = this.working(inst, 'snapsToGrid'), from = this.#squareOf(inst) || inst.props;
    this.#place(inst, { x: from.x + dx * width, y: from.y + dy * height });
    this.#snap(inst);
  }
  // the screen as it's played, in the app's own pixels
  get size() { const { w, h } = playSize(this.project, this.screen, sizeOf(this.project, this.screen)); return { w, h }; }

  // ---------- dragging (the Draggable behaviour, core/behaviours.js, and the blocks that go with it) ----------
  // The stage finds what's under the pointer, as only it knows where things are drawn; what a drag does is all here.
  // A drag: pickUp, dragTo as it moves, then letGo, or cancelDrag to put it back. A tap or the keyboard does the same
  // steps. A dragged copy comes out of its container until it lands. Places are in the app's own pixels.
  //
  // What dragging this copy does: 'move' (it has the behaviour), 'tell' (only events hear of it), or null (nothing)
  dragMode(inst) {
    if (inst.props.disabled || inst.card) return null; // nothing leaves its card
    if (this.dragRule(inst)) return 'move';
    if (this.ruleOf(inst, 'draggable')) return null; // an event turned it off
    this.dragHeard ||= this.#hearsDrag();
    return this.dragHeard.has(inst.object) ? 'tell' : null;
  }
  dragRule(inst) { return this.working(inst, 'draggable'); }
  // the objects with a "dragged" or "dropped" event; a group stands for its members
  #hearsDrag() {
    const out = new Set();
    for (const ev of this.events) {
      const t = triggerOf(ev);
      if (t?.type === 'onDragged' || t?.type === 'onDropped' || t?.type === 'onDroppedOn') for (const n of this.groups.get(t.target) || [t.target]) out.add(n);
    }
    return out;
  }
  // The copies this one can be dropped on: what the behaviour says, or (for anywhere) what the events ask about
  dropTargets(instanceId) {
    const inst = this.byId.get(instanceId);
    if (!inst) return [];
    const rule = this.dragRule(inst), names = new Set();
    if (rule?.dropOn) names.add(rule.dropOn);
    else for (const ev of this.events) {
      const t = triggerOf(ev);
      if (t?.type === 'onDroppedOn' && (t.target === inst.object || this.groups.get(t.target)?.has(inst.object))) names.add(t.onto);
    }
    const inside = (i) => { for (let at = i, n = 0; at && n < 50; at = this.byId.get(at.props.parent), n++) if (at === inst) return true; return false; };
    return [...new Set([...names].flatMap((n) => (this.objects.has(n) || this.groups.has(n) ? this.instancesOf(n) : [])))]
      .filter((i) => !inside(i) && this.isEffectivelyVisible(i));
  }
  // Can it be left where there's nothing to drop it on?
  dropsAnywhere(instanceId) {
    const inst = this.byId.get(instanceId), rule = inst && this.dragRule(inst);
    return !!rule && (!rule.dropOn || rule.missed === 'stay');
  }
  pickUp(instanceId, at) {
    const inst = this.byId.get(instanceId), mode = inst && this.dragMode(inst);
    if (!mode) return false;
    const { x, y, parent, tab, side } = inst.props;
    this.dragging = { id: instanceId, mode, home: { x, y, parent, tab, side } };
    if (mode === 'move') { inst.props.parent = undefined; inst.props.tab = undefined; inst.props.side = undefined; this.#place(inst, at || this.placeOf(inst, this.dragging.home)); }
    return true;
  }
  dragTo(instanceId, at) {
    const inst = this.byId.get(instanceId), d = this.dragging;
    if (!inst || d?.id !== instanceId) return;
    if (d.mode === 'move') this.#place(inst, at);
    this.fire('dragged', { object: inst.object, instance: inst });
  }
  // onto: the id of the copy it landed on, or null. rect: where that copy is, and inner: where its inside starts.
  letGo(instanceId, { onto = null, rect = null, inner = null } = {}) {
    const inst = this.byId.get(instanceId), d = this.dragging;
    if (!inst || d?.id !== instanceId) return;
    this.dragging = null;
    const met = this.dropTargets(instanceId).find((i) => i.id === onto) || null;
    const rule = d.mode === 'move' ? this.dragRule(inst) : null;
    if (d.mode === 'move') {
      if (!rule || (!met && rule.dropOn && rule.missed === 'back')) this.#goHome(inst, d.home);
      else {
        inst.dropped = this.drops = (this.drops || 0) + 1; // the newest is drawn last: on top, or at the end of a stack
        const was = inst.on;
        inst.on = null;
        if (met) this.#land(inst, met, rule, rect || { ...this.placeOf(met), w: met.props.w, h: met.props.h }, inner, was);
        this.#snap(inst);
      }
      this.changed();
    }
    this.fire('dropped', { object: inst.object, instance: inst, onto: met });
  }
  cancelDrag(instanceId) {
    const inst = this.byId.get(instanceId), d = this.dragging;
    if (!inst || d?.id !== instanceId) return;
    this.dragging = null;
    if (d.mode === 'move') this.#goHome(inst, d.home);
  }
  // One whole drag, for a tap, the keyboard, a test or a check: onto a copy, or to a place
  dropOnto(instanceId, ontoId, seen = {}) {
    if (!this.pickUp(instanceId, seen.from)) return false;
    const inst = this.byId.get(instanceId), t = this.byId.get(ontoId);
    const rect = seen.rect || (t && { ...this.placeOf(t), w: t.props.w, h: t.props.h });
    if (rect) this.dragTo(instanceId, { x: rect.x + (rect.w - inst.props.w) / 2, y: rect.y + (rect.h - inst.props.h) / 2 });
    this.letGo(instanceId, { onto: ontoId, rect, inner: seen.inner });
    return true;
  }
  // where a copy is on the screen when only its numbers are known (one in a row or column has no place of its own)
  placeOf(inst, at = inst.props) {
    let { x = 0, y = 0 } = at;
    for (let p = this.byId.get(at.parent), n = 0; p && n < 50; p = this.byId.get(p.props.parent), n++) { x += p.props.x; y += p.props.y; }
    return { x, y };
  }
  #place(inst, { x, y }) { this.setProp(inst, 'x', Math.round(x)); this.setProp(inst, 'y', Math.round(y)); }
  #goHome(inst, home) { Object.assign(inst.props, home); this.changed(); }
  // It landed. A Container or Tabs takes it inside, and a row or column lines it up. On anything else it sits on top.
  #land(inst, met, rule, rect, inner, was) {
    if (isContainerKind(met.kind) && met.kind !== 'repeater') {
      inst.props.parent = met.id;
      if (met.kind === 'tabs') inst.props.tab = met.props.value || tabNames(met.props.tabs)[0] || '';
      if (this.isCard(met) && this.behaviourValue(met, 'flips', 'flipped')) inst.props.side = 'back';
      if (insideLayout(met.kind, met.props) !== 'free') return;
      rect = { x: 0, y: 0, w: rect.w, h: rect.h, from: inner || rect };
      this.#place(inst, { x: inst.props.x - rect.from.x, y: inst.props.y - rect.from.y });
    }
    if (!rule.lineUp || this.working(inst, 'snapsToGrid')) return; // the grid says where
    // rows of places the size of this copy, filled from the first free one
    const GAP = 8, { w, h } = inst.props, taken = new Set(this.allInstances.filter((i) => i !== inst && i.on?.id === met.id).map((i) => i.on.slot));
    let slot = was?.id === met.id ? was.slot : 0;
    while (taken.has(slot)) slot++;
    inst.on = { id: met.id, slot };
    const across = Math.max(1, Math.floor((rect.w - GAP) / (w + GAP))), down = Math.max(1, Math.floor((rect.h - GAP) / (h + GAP)));
    const left = (rect.w - across * (w + GAP) + GAP) / 2, top = down === 1 ? (rect.h - h) / 2 : GAP;
    const over = Math.floor(slot / (across * down)), at = slot % (across * down); // more than fit: on top, a little along
    this.#place(inst, { x: rect.x + left + (at % across) * (w + GAP) + over * 6, y: rect.y + top + Math.floor(at / across) * (h + GAP) + over * 6 });
  }

  // ---------- input from the stage ----------
  // A control an event turned off ignores the user. Letting go still counts, so a note or a move that began can end.
  isOff(instanceId) { return !!this.byId.get(instanceId)?.props.disabled; }
  click(id) {
    if (this.isOff(id)) return;
    const inst = this.byId.get(id);
    if (inst && this.working(inst, 'oneChosen')) this.choose(inst); // first, so its clicked event sees the new choice
    if (inst && this.ruleOf(inst, 'checksForm')) this.checkForm(inst);
    if (inst && this.turnsOnTap(inst)) this.flip(inst);
    if (inst) this.#openHere(inst); // first too, so its events see the boxes filled in
    const card = inst && this.#cardUnder(inst);
    super.click(id);
    if (card && this.byId.has(card.id)) this.click(card.id);
  }
  press(id) { if (!this.isOff(id) && this.byId.get(id)?.kind !== 'microbit') super.press(id); } // a micro:bit is pressed on its own buttons, not here
  submit(id) { if (!this.isOff(id)) super.submit(id); }
  typeInto(id, text) {
    if (this.isOff(id)) return;
    super.typeInto(id, heldText(this.byId.get(id)?.props.takes, text));
    if (this.byId.has(id)) this.#lookAgain(this.byId.get(id));
  }
  // what a Dropdown or Tick list offers now, from its own options, the list/table it shows, or the column it filters
  optionsOf(inst) {
    const { source, filters, options } = inst.props;
    if (filters && !source && !options) return this.filterChoicesOf(inst);
    return dropdownOptions(inst.props, this.globals.get(source), this.tables.get(source)?.map((f) => f.name));
  }
  filterChoicesOf(ctrl) {
    const spec = parseFilterSpec(ctrl?.props?.filters);
    if (!spec) return [];
    const target = this.objects.get(spec.target)?.instances?.[0];
    const base = target ? this.#belong(target) : [];
    const seen = new Set();
    if (Array.isArray(base)) {
      for (const r of base) {
        if (!isRecord(r)) continue;
        const v = r[spec.column];
        if (Array.isArray(v)) { for (const x of v) { const s = fmt(x).trim(); if (s) seen.add(s); } }
        else { const s = fmt(v ?? '').trim(); if (s) seen.add(s); }
      }
    }
    if (ctrl.kind === 'ticklist') for (const x of ctrl.props.chosen || []) { const s = fmt(x).trim(); if (s) seen.add(s); }
    else if (ctrl.kind === 'dropdown' && ctrl.props.value) seen.add(String(ctrl.props.value));
    return [...seen].sort((a, b) => a.localeCompare(b));
  }
  choiceOf(inst) {
    if (inst.props.filters) return String(inst.props.value ?? '');
    return dropdownChoice(inst.props, this.optionsOf(inst), !!this.ruleOf(inst, 'mustBeFilledIn'));
  }
  setTicked(inst, value) { this.setProp(inst, 'chosen', tickedFrom(value, this.optionsOf(inst))); }
  // The user changed a value: text typed, toggle switched, slider moved.
  userChange(instanceId, value) {
    const inst = this.byId.get(instanceId);
    if (!inst || inst.props.disabled) return;
    if (inst.kind === 'codebox') {
      if (value?.run) { this.runBox(inst); return; }
      if (value?.again) { inst.props.text = inst.props.starter; this.clearBox(inst); } else if (typeof value === 'string') { inst.props.text = value; inst.props.problemLine = null; } else return;
    } else if (inst.kind === 'input') inst.props.text = heldText(inst.props.takes, value);
    else if (inst.kind === 'toggle') inst.props.on = !!value;
    else if (inst.kind === 'slider' || inst.kind === 'lineargraph') {
      const n = Number(value);
      if (!Number.isFinite(n)) return;
      inst.props.value = inst.kind === 'lineargraph' ? Math.max(-5, Math.min(5, n)) : Math.max(inst.props.min, Math.min(inst.props.max, n));
    } else if (inst.kind === 'dropdown') {
      inst.props.value = String(value);
    } else if (inst.kind === 'ticklist') { // { option, on }: one box ticked or cleared
      const now = new Set(inst.props.chosen);
      if (value?.on) now.add(value.option); else now.delete(value?.option);
      inst.props.chosen = tickedFrom([...now], this.optionsOf(inst));
    } else if (inst.kind === 'table' || inst.kind === 'repeater') { this.#useTable(inst, value); return;
    } else if (inst.kind === 'menu') { // the screen chosen; the one it's on already stays as it is
      const to = menuScreens(this.project, inst.props).find((s) => s.name === String(value));
      if (to && to.id !== this.screen.id) this.goTo(to.id);
    } else if (inst.kind === 'tabs') {
      const names = String(inst.props.tabs || '').split(',').map((s) => s.trim()).filter(Boolean);
      inst.props.value = String(value);
      const idx = names.indexOf(inst.props.value);
      if (idx >= 0) inst.props.index = idx;
      this.changed();
    } else if (inst.kind === 'drawing') {
      // the user finished a line: value is how many lines there are now
      inst.props.lines = Math.max(0, Number(value) || 0);
      inst.drawn = true; // Drawing.picture is made afresh when next read
    } else if (inst.kind === 'piano') {
      // { down: 60 } or { up: 60 } as a key is pressed and let go; 60 on its own is both, for a test
      const note = Number(value?.down ?? value?.up ?? value);
      if (value?.up === undefined) this.#pianoKey(inst, note, true);
      if (value?.down === undefined) this.#pianoKey(inst, note, false);
      return;
    } else if (inst.kind === 'recorder') {
      if (value?.recording !== undefined) { inst.props.recording = !!value.recording; this.changed(); return; }
      if (value?.trim) { // the user moved the trim handles: just the play range
        const [s, e] = value.trim.map(Number);
        inst.props.start = Math.max(0, Math.min(s, inst.props.length)); inst.props.end = Math.max(inst.props.start, Math.min(e, inst.props.length));
        this.changed();
        return;
      }
      if (!value?.ref) return;
      inst.props.recording = false;
      inst.props.file = value.ref;
      inst.props.length = Math.round((Number(value.length) || 0) * 10) / 10;
      inst.props.start = 0; inst.props.end = inst.props.length;
    } else if (inst.kind === 'calendar') { // { show: { date, view } }: moved by its own buttons. { day, row }: a day tapped
      if (value?.show) { Object.assign(inst.props, value.show); this.changed(); } else if (value?.day) {
        Object.assign(inst.props, { clickedDate: value.day, clickedRow: String(value.row ?? '') });
        this.changed();
        this.fire('dayClicked', { object: inst.object, instance: inst });
      }
      return;
    } else if (inst.kind === 'scanner') { // { code }: read by the camera, from a picture, or typed. { ready }: is the camera on
      if (typeof value?.ready === 'boolean') { inst.props.ready = value.ready; this.changed(); }
      const code = typeof value?.code === 'string' ? value.code.trim() : '';
      if (code) { inst.props.code = code; this.changed(); this.fire('scanned', { object: inst.object, instance: inst }); }
      return;
    } else if (inst.kind === 'pdf') {
      this.#usePdf(inst, value);
      return;
    } else if (SENSORS[inst.kind]) { // from the micro:bit or the phone: { set: readings }, { ready }, { press }, { shake } or { sent }
      const { reads, buttons } = SENSORS[inst.kind], about = { object: inst.object, instance: inst };
      for (const r of reads) if (Number.isFinite(value?.set?.[r])) inst.props[r] = value.set[r];
      if (typeof value?.ready === 'boolean') inst.props.ready = value.ready;
      if (buttons.includes(value?.press)) inst.props.button = value.press;
      if (value?.sent) Object.assign(inst.props, { sentName: String(value.sent.name ?? ''), sentValue: value.sent.value ?? '' });
      this.changed();
      if (buttons.includes(value?.press)) this.fire('pressed', about);
      if (value?.shake) this.fire('shaken', about);
      if (value?.sent) this.fire('sent', about);
      return;
    } else if (inst.kind === 'formatted') { // a link to one of the app's screens
      const to = this.project.screens.find((s) => s.name === value?.go);
      if (!to || to.id === this.screen.id) return;
      this.goTo(to.id);
    } else if (inst.kind === 'map') { // { at }: where it was tapped, just before its click. { view }: what it shows now
      const { at, view } = value || {};
      if (at) Object.assign(inst.props, { clickedLat: at.lat, clickedLon: at.lon });
      if (view) Object.assign(inst.props, view);
      this.changed();
      return;
    } else if (inst.kind === 'photo') {
      if (value?.shoot) { // the Photo's own take-photo button: take it, then "a photo is taken" runs
        try { this.takePhoto(inst); } catch (e) { this.reportError(null, e.message); return; }
      } else if (typeof value?.chosen === 'string') { // Choose a photo: a picture from the device, then the same event
        this.setProp(inst, 'picture', this.hooks.keepPicture?.(value.chosen) || value.chosen);
      } else {
        inst.props.ready = !!value; // the camera started (or stopped); not an event of its own
        this.changed();
        return;
      }
    } else return;
    this.#lookAgain(inst);
    if (inst.props.filters) this.changed();
    this.fire('changed', { object: inst.object, instance: inst });
  }
  itemClick(instanceId, index) {
    const inst = this.byId.get(instanceId);
    const items = inst && this.viewItems(inst);
    if (!Array.isArray(items) || !Number.isInteger(index) || index < 0 || index >= items.length) return;
    // index: the position from 0 (the first item is 0). The clicked row stays highlighted until the list or table
    // it shows changes (a removed row can't stay picked); selected is null when none is.
    if (inst.selected !== index) { inst.selected = index; this.changed(); }
    const item = items[index];
    this.#openHere(inst, item);
    this.fire('itemClicked', { object: inst.object, instance: inst, clicked: { object: inst.object, index, item } });
  }
  // ---------- a Table people can sort, search and change (table-view.js) ----------
  // The sort and the search are this Table's own, kept while the app is open, so they're still there after a visit to a form.
  // The app's table keeps its order and all its rows, and events see all of them.
  viewOf(inst) { return this.views.get(inst.id) || {}; }
  editBoxesOf(inst) {
    if (!inst.props.edits || inst.props.disabled) return {};
    const { source } = inst.props, v = this.project.variables.find((x) => x.name === source && x.table);
    return editBoxes(inst.props, v, tableColumns(this.project, inst.props), this.globals.get(source) || [], (name) => { const key = this.tables.get(name)?.[0]?.name; return key ? this.tableOf(name).map((r) => fmt(r[key] ?? '')).filter(Boolean) : []; });
  }
  // what's drawn as well as its rows (Table and Cards)
  tableExtras(inst) { return this.listExtras(inst); }
  listExtras(inst) {
    const belong = this.#belong(inst), total = Array.isArray(belong) ? belong.length : 0;
    const cf = this.#controlFiltersFor(inst), view = this.viewOf(inst), find = String(view.find || '').trim();
    const hasFilters = !!(inst.props.search || cf.controls.length);
    const filtering = !!(cf.active > 0 || (inst.props.search && find));
    const base = { view, total, hasFilters, filtering, emptyText: inst.props.emptyText || '' };
    if (inst.kind !== 'table') return base;
    const all = this.globals.get(inst.props.source) || [], at = new Map(all.map((r, i) => [r, i]));
    return { ...base, boxes: this.editBoxesOf(inst), places: (this.viewItems(inst) || []).map((r) => at.get(r)) };
  }
  // value: { sort: 'due' }, { find: 'words' }, { clearFilters: true }, or { edit: { row, field, text } }
  #useTable(inst, value) {
    if (typeof value === 'string') value = { find: value };
    if (value?.edit && inst.kind === 'table') { this.#editCell(inst, value.edit); return; }
    if (value?.clearFilters) {
      const view = this.viewOf(inst);
      if (view.find) this.views.set(inst.id, { ...view, find: '' });
      for (const { inst: c } of this.#controlFiltersFor(inst).controls) {
        if (c.kind === 'ticklist') c.props.chosen = [];
        else if (c.kind === 'dropdown') c.props.value = '';
        else if (c.kind === 'toggle') c.props.on = false;
        else if (c.kind === 'input') c.props.text = '';
      }
      inst.selected = null;
      this.changed();
      return;
    }
    const view = this.viewOf(inst), row = inst.selected != null && this.viewItems(inst)?.[inst.selected];
    if (value?.sort !== undefined && inst.kind === 'table' && inst.props.sorts) this.views.set(inst.id, { ...view, sort: nextSort(view.sort, value.sort) });
    else if (value?.find !== undefined && inst.props.search) this.views.set(inst.id, { ...view, find: String(value.find) });
    else return;
    if (row) { const at = this.viewItems(inst).indexOf(row); inst.selected = at < 0 ? null : at; }
    this.changed();
  }
  #editCell(inst, { row, field, text }) {
    if (!this.editBoxesOf(inst)[field]) return;
    const table = inst.props.source, again = () => { const view = this.viewOf(inst); this.views.set(inst.id, { ...view, again: (view.again || 0) + 1 }); this.changed(); }; // draws it, so the cell shows what's really there
    if (Number.isInteger(row)) row = this.viewItems(inst)[row];
    try {
      const at = this.tableOf(table).indexOf(row);
      if (at < 0) { this.toast('That row isn’t there any more, so nothing was changed.'); again(); return; }
      const v = this.toField(table, field, text);
      if (fmt(v ?? '') === fmt(row[field] ?? '')) { again(); return; }
      this.tableChange(table, (rows) => { rows[at] = { ...rows[at], [field]: v }; });
      const now = this.tableOf(table)[at];
      this.fire('edited', { object: inst.object, instance: inst, clicked: { object: inst.object, index: this.viewItems(inst).indexOf(now), item: now } });
    } catch (e) {
      if (!(e instanceof ExprError)) throw e;
      this.reportError(null, `${inst.object}: ${e.message}`);
      again();
    }
  }
  // Reorders: may its rows be put in a new order now? Not when the order comes from a sheet or a database, or from a tap on a heading
  canReorder(inst) {
    const name = inst.props.source;
    return !!name && !(inst.props.sorts && this.viewOf(inst).sort) && !!this.working(inst, 'reorders') && !inst.props.disabled && !isOnline(this.project.variables.find((v) => v.name === name)) && Array.isArray(this.globals.get(name));
  }
  // from, to: places among the rows showing. With some filtered out, it goes beside the one it was put next to
  reorder(instanceId, from, to) {
    const inst = this.byId.get(instanceId);
    if (!inst || !this.canReorder(inst)) return;
    const name = inst.props.source, all = this.globals.get(name), places = [];
    let at = 0;
    for (const row of this.viewItems(inst)) { while (at < all.length && all[at] !== row) at++; places.push(at++); }
    if (!(from in places) || !(to in places) || from === to) return;
    const change = (rows) => { const [row] = rows.splice(places[from], 1); rows.splice(places[to], 0, row); };
    if (this.tables.has(name)) { this.sorts.delete(name); this.tableChange(name, change); } else this.listChange(name, change);
    this.fire('reordered', { object: inst.object, instance: inst });
  }
  gridClick(instanceId, row, col) {
    const inst = this.byId.get(instanceId);
    const items = inst && this.gridRows(inst);
    if (!Array.isArray(items) || !Number.isInteger(row) || row < 0 || row >= items.length) return;
    const r = items[row];
    if (!Array.isArray(r) || !Number.isInteger(col) || col < 0 || col >= r.length) return;
    this.gridHighlights.delete(instanceId);
    const sel = `${row}:${col}`;
    if (inst.selected !== sel) { inst.selected = sel; this.changed(); }
    this.fire('itemClicked', { object: inst.object, instance: inst, clicked: { object: inst.object, index: row, row, col, item: r[col] } });
  }
  // ---------- Piano ----------
  // A key goes down or up: it sounds while it's held, and going down runs "Piano played"
  #pianoKey(inst, note, down) {
    if (!Number.isInteger(note) || note < 0 || note > 127) return;
    const held = this.pianoHeld.get(inst.id) || new Set();
    if (held.has(note) === down) return;
    if (down) held.add(note); else held.delete(note);
    if (held.size) this.pianoHeld.set(inst.id, held); else this.pianoHeld.delete(inst.id);
    inst.props.keysDown = [...held];
    this.changed();
    if (!down) { this.synth('stopNote', { note }); return; }
    this.synth('playInstrument', { ...(instrumentVoice(inst.props.instrument) || instrumentVoice('Piano')), note, dur: 0 });
    inst.props.note = note; inst.props.noteName = noteName(note);
    this.fire('changed', { object: inst.object, instance: inst });
  }
  // the Piano is going away with keys still down
  #letKeysGo(instanceId) {
    for (const note of this.pianoHeld.get(instanceId) || []) this.synth('stopNote', { note });
    this.pianoHeld.delete(instanceId);
  }
  highlightNote(inst, note) {
    if (typeof note === 'string') throw new ExprError(`Highlight needs a note's number, not "${note}". Middle C is 60. ${inst.object}.note is the number of the last key played.`);
    if (!Number.isInteger(note) || note < PIANO_LOW || note > PIANO_HIGH) throw new ExprError(`${inst.object} has keys ${PIANO_LOW} to ${PIANO_HIGH}, so there's no key ${fmt(note)} to highlight.`);
    if (inst.props.marked.includes(note)) return;
    inst.props.marked = [...inst.props.marked, note];
    this.changed();
  }
  clearHighlights(inst) { if (inst.props.marked.length) { inst.props.marked = []; this.changed(); } }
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
    if (inst.selected !== sel) { inst.selected = sel; this.changed(); }
  }
  gridRows(inst) { return inst.gridRows ?? this.globals.get(inst.props.source); }
  setGridRows(inst, rows) {
    if (!Array.isArray(rows) || !rows.every(Array.isArray)) throw new ExprError(`${inst.object} needs a list of rows`);
    inst.gridRows = structuredClone(rows);
    this.gridHighlights.delete(inst.id);
    inst.selected = null;
    this.changed();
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
      if (empty && normOp === '=') for (const k of Object.keys(inst.filters)) { if (inst.filters[k].field === key) delete inst.filters[k]; } // "All" clears a ≤ or ≥ on that field too
      else if (empty) delete inst.filters[slot];
      else inst.filters[slot] = { field: key, op: normOp, value: Array.isArray(value) ? [...value] : value };
    }
    inst.selected = null;
    this.changed();
  }
  // the rows an object is showing: maker's where -> filter controls -> event Filter -> search -> sort
  viewItems(inst) {
    const items = this.#filtered(inst), p = inst?.props;
    if (!Array.isArray(items)) return items;
    if (inst?.kind === 'repeater') {
      const { find } = this.viewOf(inst);
      if (!p.search || !find) return items;
      const fields = this.tables.has(p.source) ? this.fieldsOf(p.source).map((f) => f.name) : null;
      if (fields) return found(items, find, fields, p);
      const want = String(find).toLowerCase().split(/\s+/).filter(Boolean);
      return want.length ? items.filter((r) => { const s = fmt(r).toLowerCase(); return want.every((w) => s.includes(w)); }) : items;
    }
    if (inst?.kind !== 'table' || !doesMore(p) || !this.tables.has(p.source)) return items;
    const { sort, find } = this.viewOf(inst), rows = p.search && find ? found(items, find, tableColumns(this.project, p), p) : items;
    return p.sorts && sort && this.fieldsOf(p.source).some((f) => f.name === sort.field) ? [...rows].sort(this.#order(p.source, sort.field, sort.dir)) : rows;
  }
  // Base rows that belong in this object after the maker's `where` filter (always on).
  #belong(inst) {
    const items = this.globals.get(inst?.props?.source);
    if (!Array.isArray(items) || !inst?.props?.where) return items;
    const expr = `if(${inst.props.where}, true, false)`;
    return items.filter((row, index) => {
      try { return Boolean(this.evalExpr(expr, { loop: [{ kind: isRecord(row) ? 'row' : 'item', item: row, index }] })); }
      catch { return true; }
    });
  }
  // Controls on the current screen whose `filters:` targets this Cards or Table.
  #controlFiltersFor(inst) {
    const controls = [];
    if (!inst || !FILTER_TARGET_KINDS.includes(inst.kind)) return { controls, active: 0, matches: () => true };
    const all = super.allInstances || [];
    for (const c of all) {
      const spec = c.props.filters && parseFilterSpec(c.props.filters);
      if (spec && spec.target === inst.object) controls.push({ inst: c, spec });
    }
    const isActive = ({ inst: c }) => (
      c.kind === 'ticklist' ? (c.props.chosen?.length || 0) > 0
        : c.kind === 'dropdown' ? String(c.props.value ?? '') !== ''
        : c.kind === 'toggle' ? !!c.props.on
        : c.kind === 'input' ? String(c.props.text ?? '').trim() !== ''
        : false
    );
    const activeList = controls.filter(isActive);
    const matchCtrl = (row, { inst: c, spec }) => {
      if (!isRecord(row) || !(spec.column in row)) return false;
      const cell = row[spec.column];
      if (c.kind === 'ticklist') {
        const picks = c.props.chosen || [];
        return Array.isArray(cell) ? picks.some((p) => cell.some((x) => fmt(x) === fmt(p))) : picks.some((p) => fmt(cell) === fmt(p));
      }
      if (c.kind === 'dropdown') return fmt(cell) === String(c.props.value);
      if (c.kind === 'toggle') return cell === true || /^(true|yes)$/i.test(String(cell));
      if (c.kind === 'input') {
        const raw = String(c.props.text ?? '').trim();
        const op = spec.op || 'contains';
        if (op === 'contains') return fmt(cell).toLowerCase().includes(raw.toLowerCase());
        if (typeof cell === 'string' && cell.trim() === '') return false;
        const NORM = { '=': '=', '==': '=', '!=': '≠', '<': '<', '<=': '≤', '>': '>', '>=': '≥' };
        const norm = NORM[op] || '=';
        if (typeof cell === 'number' && Number.isFinite(Number(raw))) return compare(cell, norm, Number(raw));
        return compare(fmt(cell), norm, raw);
      }
      return true;
    };
    return { controls, active: activeList.length, matches: (row) => activeList.every((entry) => matchCtrl(row, entry)) };
  }
  #filtered(inst) {
    let items = this.#belong(inst);
    if (!Array.isArray(items)) return items;
    const cf = this.#controlFiltersFor(inst);
    if (cf.active > 0) items = items.filter(cf.matches);
    const entries = inst?.filters ? Object.entries(inst.filters) : [];
    if (!entries.length) return items;
    const matchOne = (cell, op, target) => {
      if (Array.isArray(cell)) return cell.some((x) => matchOne(x, op, target));
      if (op === 'contains' || op === 'containsAll') return fmt(cell).toLowerCase().includes(fmt(target).toLowerCase());
      if (op === '=' || op === '≠') return compare(cell, op, target);
      if (typeof cell === 'string' && cell.trim() === '') return false; // no date isn't "today or earlier"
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
    this.changed();
    this.fire('embedSent', { object: inst.object, instance: inst, message: name });
  }
  sendToEmbed(inst, name, value) { this.hooks.sendToEmbed?.(inst.id, name, value); }
  synth(cmd, data) { this.hooks.synth?.(cmd, data); }
  classifyPicture(picture) { this.hooks.classify?.(this.project.model, picture); }
  toast(message) { this.lastToast = this.said = String(message ?? ''); this.hooks.toast?.(this.lastToast); }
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
    this.changed();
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
    this.hooks.download?.({ filename, mime: 'application/json', content, hasFiles: collectRefs(JSON.parse(content).data).size > 0 });
  }
  importBackup() {
    this.hooks.pickBackup?.();
  }
  restoreBackup(text) {
    const res = parseBackup(text, this.project);
    if (!res.ok) { this.toast(res.error); return res; }
    for (const [k, was] of Object.entries(res.data)) {
      const val = this.wholeRows(k, was);
      if (this.tables.has(k)) this.#newRows(k, val);
      this.globals.set(k, val);
      if (this.remembered?.has(k)) { try { this.store?.save(k, val); } catch { /* storage blocked */ } }
    }
    this.changed();
    this.fire('backupRestored', {});
    return res;
  }
  // settings: from the line, already worked out (print-page.js). None: the plain table
  printTable(tableName, settings = {}, rows = this.tableOf(tableName)) {
    const all = this.fieldsOf(tableName), { columns, money, ...rest } = settings;
    const picked = columnsFor(all, columns, 'columns'), fields = picked.length ? picked : all, styled = Object.keys(settings).some((k) => k !== 'columns');
    const html = styled
      ? printPage({ ...rest, app: this.project.name, fields, rows, money: columnsFor(all, money, 'money').map((f) => f.name), pictureUrl: (v) => String(this.hooks.pictureUrl?.(v) ?? v) })
      : tableToPrintHtml(`${this.project.name || 'App'} — ${tableName}`, fields.map((f) => f.name), rows);
    this.lastPrint = { table: tableName, html };
    this.hooks.print?.(html);
  }
  // a Container: everything in it, as one page (print-parts.js)
  // Its PrintedPage behaviour says what's round it and what's left out. A setting the event gives is used instead
  printParts(inst, { columns, money, ...given } = {}) {
    for (const [name, set] of Object.entries({ columns, money })) if (set) throw new ExprError(`${inst.object} prints each thing as it's set up, so set ${name} on the Table inside it instead`);
    const page = this.working(inst, 'printedPage'), ctx = { picked: new Map([[inst.object, [inst]]]), loop: [], clicked: null, fn: null };
    const own = page ? Object.fromEntries(BEHAVIOURS.printedPage.settings.filter((s) => page[s.name] && s.name !== 'leaveOut').map((s) => [s.name, s.live ? wordsFrom(page[s.name], (src) => fmt(this.evalExpr(src, ctx))) : page[s.name]])) : {};
    const settings = { ...own, ...given };
    const parts = partsHtml(this, inst, leftOut(page?.leaveOut));
    if (!parts) throw new ExprError(`${inst.object} has nothing showing in it to print`);
    const html = printPage({ ...settings, app: this.project.name, parts, pictureUrl: (v) => String(this.hooks.pictureUrl?.(v) ?? v) });
    this.lastPrint = { object: inst.object, html };
    this.hooks.print?.(html);
  }
  printShown(inst, settings = {}) {
    if (inst.kind === 'container') { this.printParts(inst, settings); return; }
    const { source } = inst.props;
    if (!this.tables.has(source)) throw new ExprError(`${inst.object} isn't showing a table, so there are no rows to print`);
    const shown = inst.kind === 'table' ? String(inst.props.columns || '').split(',').map((c) => c.trim()).filter((c) => this.fieldsOf(source).some((f) => f.name === c)).join(', ') : '';
    const money = inst.kind === 'table' ? namesOf(inst.props.money).filter((c) => this.fieldsOf(source).some((f) => f.name === c)).join(', ') : ''; // what's money on the Table is money on paper
    this.printTable(source, { ...(money ? { money } : {}), ...settings, ...(settings.columns || !shown ? {} : { columns: shown }) }, this.viewItems(inst));
  }
  // ---------- the person's own AI chat (ai-chat.js) ----------
  // the values a column that links to another table can have: { pages: ['S01', …] }
  #linkedValues(fields) {
    return Object.fromEntries(fields.filter((f) => f.type === 'link' && this.tables.has(f.to)).map((f) => [f.to, this.tableOf(f.to).map((r) => String(r[this.fieldsOf(f.to)[0]?.name] ?? ''))]));
  }
  copyPrompt(name, { ask, using, columns }) {
    if (!String(ask ?? '').trim()) throw new ExprError('Say what to ask: Copy prompt for ' + name + ': ask = "…"');
    const { fields, error } = fieldsNamed(this.fieldsOf(name), columns);
    if (error) throw new ExprError(error);
    const tables = namesIn(using).map((n) => ({ name: n, fields: this.fieldsOf(n), rows: this.tableOf(n) }));
    const text = answerPrompt({ ask, table: name, fields, using: tables, linked: this.#linkedValues(fields) });
    this.lastCopied = { table: name, text };
    this.hooks.copyPrompt?.({ text, sent: tables.map((t) => ({ name: t.name, count: t.rows.length })) });
  }
  pasteAnswer(name, { match, file = false } = {}) {
    if (isSheet(this.#online(name))) this.tableChange(name, () => {}); // says it can't be changed
    const { fields, error } = match ? fieldsNamed(this.fieldsOf(name), match) : { fields: [] };
    if (error) throw new ExprError(error);
    this.pendingAnswer = { table: name, match: fields, file };
    this.hooks[file ? 'pickCsv' : 'pasteAnswer']?.({ table: name, fields: typedFields(this.fieldsOf(name)).filter((f) => f.type !== 'picture' && f.type !== 'sound') });
  }
  readAnswer(text) {
    const { table, match } = this.pendingAnswer, fields = this.fieldsOf(table);
    return readAnswer({ text, fields, rows: this.tableOf(table), match, linked: this.#linkedValues(fields) });
  }
  // the person looked it over and said yes. -> what readAnswer says; the table only changes when there are no problems
  putAnswer(text) {
    if (!this.pendingAnswer) return null;
    const { table, file } = this.pendingAnswer, got = this.readAnswer(text);
    if (got.problems.length) return got;
    this.pendingAnswer = null;
    try {
      this.tableChange(table, (rows) => {
        for (const { at, values } of got.change) rows[at] = { ...rows[at], ...values };
        for (const values of got.add) rows.push(this.#blankRow(table, values));
      });
    } catch (e) { this.reportError(null, e.message); return got; }
    this.fire(file ? 'imported' : 'answerPasted', { table });
    return got;
  }
  #blankRow(table, values) { return Object.fromEntries(this.fieldsOf(table).map((f) => [f.name, values[f.name] ?? (f.type === 'number' ? null : f.type === 'list' ? [] : '')])); }

  // ---------- opening a file ----------
  importCsv(name, { match } = {}) {
    this.pasteAnswer(name, { match, file: true });
  }
  importText(inst) { this.hooks.pickText?.(inst.id); }

  // ---------- a Google Form's answers (form-answers.js) ----------
  importAnswers(name, { extra = '' } = {}) {
    const problem = formProblem(name, this.fieldsOf(name), extra);
    if (problem) throw new ExprError(problem);
    if (isSheet(this.#online(name))) this.tableChange(name, () => {}); // says it can't be changed
    this.hooks.formAnswers?.({ table: name, extra });
  }
  // the sheet arrived: its new answers go at the end. seen only counts for a table that keeps its rows. -> what newAnswers says
  putAnswers(name, { text, extra, seen }) {
    const got = newAnswers({ text, extra, fields: this.fieldsOf(name), rows: this.tableOf(name), seen: this.remembered?.has(name) ? seen : {} });
    if (got.problem || !got.add.length) return got;
    try { this.tableChange(name, (rows) => { rows.push(...got.add.map((values) => this.#blankRow(name, values))); }); }
    catch (e) { this.reportError(null, e.message); return { problem: e.message }; }
    this.fire('imported', { table: name });
    return got;
  }

  // ---------- data from websites (web-data.js) ----------
  importData(name, asked) {
    const fields = this.fieldsOf(name), problem = webProblem(asked, fields);
    if (problem) throw new ExprError(problem);
    if (isSheet(this.#online(name))) this.tableChange(name, () => {}); // says it can't be changed
    this.lastAsked = { table: name, ...asked };
    this.hooks.webData?.({ table: name, asked });
  }
  // its rows arrived: they take the place of the ones there. Only the columns the table has
  putRows(name, rows) {
    try {
      this.tableChange(name, (old) => old.splice(0, old.length, ...rows.map((r) => this.#blankRow(name, Object.fromEntries(typedFields(this.fieldsOf(name)).filter((f) => r[f.name] != null).map((f) => [f.name, this.toField(name, f.name, r[f.name])]))))));
    } catch (e) { this.reportError(null, e.message); return; }
    this.fire('imported', { table: name });
  }

  // ---------- where the device is, and maps (geo.js) ----------
  findLocation() { this.hooks.locate?.(); }
  located({ lat, lon, accuracy }) {
    const five = (n) => Math.round(n * 1e5) / 1e5; // about a metre
    this.location = { lat: five(lat), lon: five(lon), accuracy: Math.round(accuracy) };
    this.changed();
    this.fire('locationFound', {});
  }
  centreMap(inst, { lat, lon, zoom }) {
    const at = placeOf(lat, lon);
    if (!at && (lat !== null || lon !== null)) throw new ExprError('Centre needs both a lat from -90 to 90 and a lon from -180 to 180');
    const close = zoom === null ? null : Math.round(Number(zoom));
    if (close !== null && !(close >= 1 && close <= CLOSEST)) throw new ExprError(`A map's zoom goes from 1 (the world) to ${CLOSEST} (a building)`);
    if (at || close === null) Object.assign(inst.props, { lat: at?.lat ?? 0, lon: at?.lon ?? 0, zoom: at ? close ?? (inst.props.zoom || 12) : 0 });
    else inst.props.zoom = close;
    inst.props.viewSeq = (inst.props.viewSeq || 0) + 1; // tells the picture to go there
    this.changed();
  }

  // ---------- PDFs (pdf.js) ----------
  openPdf(inst, file) {
    if (inst.kind !== 'pdf') return;
    inst.props.file = String(file ?? '').trim();
    inst.props.page = 1;
    this.changed();
  }
  // where: a row of its table, or a row's position in the table
  gotoPdfMark(inst, where) {
    if (inst.kind !== 'pdf' || !this.tables.has(inst.props.source)) return;
    const rows = this.tableOf(inst.props.source), row = isRecord(where) ? where : rows[Math.trunc(Number(where))];
    if (!rows.includes(row)) return;
    this.#chooseMark(inst, row);
    if (row.file && String(row.file) !== inst.props.file) this.openPdf(inst, row.file);
    const pg = Number(row.page);
    if (Number.isFinite(pg) && pg >= 1) Object.assign(inst.props, { page: pg, gotoPage: pg, gotoSeq: (inst.props.gotoSeq || 0) + 1 });
    this.changed();
  }
  // The chosen mark is remembered as its row, not its place on the page, so sorting and filtering don't change which one it is.
  // selectedRow is where that row is in the table, for formulas such as jobs[PlanPdf.selectedRow]
  #chooseMark(inst, row) {
    const rows = this.tables.has(inst.props.source) ? this.tableOf(inst.props.source) : [];
    inst.mark = row && rows.includes(row) ? { row, at: rows.indexOf(row), of: rows.length } : null;
    inst.props.selectedRow = inst.mark ? inst.mark.at : -1;
  }
  // a change to a row puts a new one in its place: the same place in a table that's no shorter is the same row
  #followMarks(name) {
    for (const inst of this.allInstances) {
      if (inst.kind !== 'pdf' || inst.props.source !== name || !inst.mark) continue;
      const rows = this.tableOf(name), { row, at, of } = inst.mark;
      this.#chooseMark(inst, rows.includes(row) ? row : rows.length === of ? rows[at] : null);
    }
  }
  // the chosen mark's place among the ones showing, for drawing it: null when it isn't showing
  markShown(inst) { const at = inst.mark ? (this.viewItems(inst) || []).indexOf(inst.mark.row) : -1; return at < 0 ? null : at; }
  // a change to the marks table. The app's other rules about changing a table all apply (a Google Sheet can't be)
  #changeMarks(inst, change) {
    try { this.tableChange(inst.props.source, change); return true; }
    catch (e) { if (!(e instanceof ExprError)) throw e; this.reportError(null, `${inst.object}: ${e.message}`); this.toast(e.message); return false; }
  }
  // only the columns the table has, and nothing blank over something that's there
  #markValues(table, values) { const has = new Set(this.fieldsOf(table).map((f) => f.name)); return Object.fromEntries(Object.entries(values).filter(([k, v]) => has.has(k) && v !== '' && v != null)); }
  #newMark(inst, { page, mark, words = '', crop = '' }, more = {}) {
    const table = inst.props.source, fields = this.fieldsOf(table);
    const next = fields.some((f) => f.name === 'number' && f.type === 'number') && !(inst.props.fills || '').split(',').some((f) => f.trim() === 'number')
      ? { number: this.tableOf(table).reduce((m, r) => Math.max(m, Number(r?.number) || 0), 0) + 1 } : {};
    const row = this.#blankRow(table, { ...this.#markValues(table, { page: page || 1, mark, words, crop, file: inst.props.file, ...next }), ...more });
    if (this.#changeMarks(inst, (rows) => rows.push(row))) this.#chooseMark(inst, this.tableOf(table).at(-1));
  }
  // what someone did in a PDF (ui/pdf-view.js). rowIndex is the mark's place among the ones showing
  #usePdf(inst, value) {
    const about = { object: inst.object, instance: inst }, { props } = inst;
    const table = this.tables.has(props.source) ? props.source : '';
    const showing = (i) => (table && Number.isInteger(i) ? this.viewItems(inst)?.[i] : null) || null;
    if (Number.isFinite(value?.page)) props.page = value.page;
    if (Number.isFinite(value?.pageCount)) props.pageCount = value.pageCount;
    if (value?.opened) {
      props.file = String(value.opened.file || '');
      this.changed();
      this.fire('pdfOpened', about);
    } else if (value?.markClicked) {
      this.#chooseMark(inst, showing(value.markClicked.rowIndex));
      this.changed();
      this.fire('pdfMarkClicked', about);
    } else if (value?.markAdded) {
      const { page, words = '', crop = '', kind } = value.markAdded;
      Object.assign(props, { page: page || props.page, words, crop, filledColumn: '' });
      if (table) this.#newMark(inst, value.markAdded);
      this.changed();
      this.fire('pdfMarked', about);
      if (kind === 'box') this.fire('pdfBoxed', about);
    } else if (value?.markDeleted) {
      const row = showing(value.markDeleted.rowIndex);
      if (!row) return;
      this.happening({ name: 'clicked' }); // so Undo after removing covers it
      this.#changeMarks(inst, (rows) => rows.splice(rows.indexOf(row), 1));
      this.#offerUndo();
    } else if (value?.markUpdated) { // moved, or its corners were: the same row, never a new one
      const { rowIndex, page, mark, words = '', crop = '' } = value.markUpdated, row = showing(rowIndex), box = String(mark).startsWith('box');
      props.page = page || props.page;
      if (box) Object.assign(props, { words, crop, filledColumn: '' });
      if (row) {
        this.#chooseMark(inst, row);
        const values = this.#markValues(table, { page: props.page, mark, ...(box ? { words, crop } : {}) });
        this.#changeMarks(inst, (rows) => { rows[rows.indexOf(row)] = { ...row, ...values }; });
      }
      this.changed();
      if (box) this.fire('pdfBoxed', about);
    } else if (value?.boxed) { // fills one column: of the chosen row, or of a new one when none is chosen
      const { page, mark, words = '', crop = '', fillColumn = '' } = value.boxed;
      Object.assign(props, { page: page || props.page, words, crop, filledColumn: fillColumn });
      const field = table && this.fieldsOf(table).find((f) => f.name === fillColumn);
      if (field) {
        let fill = {};
        if (words) {
          const got = field.type === 'number' ? fieldValue('number', words.replace(/[$,\s]/g, '')) : { value: words };
          if (got.error) this.toast(`“${words}” isn’t a number, so ${fillColumn} wasn’t changed.`); else fill = { [fillColumn]: got.value };
        }
        const row = inst.mark?.row;
        if (!row) this.#newMark(inst, value.boxed, fill);
        else {
          const values = { ...this.#markValues(table, { page: row.page ? '' : props.page, mark: row.mark ? '' : mark, crop }), ...fill };
          this.#changeMarks(inst, (rows) => { rows[rows.indexOf(row)] = { ...row, ...values }; });
        }
      }
      this.changed();
      this.fire('pdfBoxed', about);
    } else this.changed();
  }

  // ---------- calendars (calendar.js) ----------
  showDay(inst, value) {
    const at = whenOf(fmt(value));
    if (!at) throw new ExprError(`${inst.object}.date needs a date like today() or "2027-02-13", not "${fmt(value)}"`);
    this.setProp(inst, 'date', at.day);
  }
  showIcon(inst, name) {
    const v = name.trim().toLowerCase();
    if (v && !ICONS.includes(v)) throw new ExprError(`There's no icon called "${name}". ${inst.object}.icon can be ${ICONS.join(', ')}.`);
    this.setProp(inst, 'icon', v);
    inst.props.text = '';
  }
  showAs(inst, view) {
    const v = view.trim().toLowerCase();
    if (!VIEWS.includes(v)) throw new ExprError(`${inst.object}.view is "month", "week" or "list", not "${view}"`);
    this.setProp(inst, 'view', v);
  }

  // ---------- speech ----------
  sayAloud(words, { language, speed, controls = false }) {
    if (!words.trim()) return;
    this.lastSaid = { words, language, speed: Math.max(0.5, Math.min(2, speed || 1)), controls };
    this.hooks.say?.(this.lastSaid);
  }
  stopSpeech() { this.hooks.stopSpeech?.(); }
  pauseSpeech() { this.hooks.pauseSpeech?.(); }
  resumeSpeech() { this.hooks.resumeSpeech?.(); }
  speechFinished() { this.fire('speechFinished', {}); }
  listenFor(inst, language) {
    if (inst.props.takes === 'number' || inst.props.takes === 'date' || inst.props.takes === 'time') throw new ExprError(`${inst.object} takes a ${inst.props.takes}, so it can't take what's said`);
    this.hooks.listen?.({ id: inst.id, language });
  }
  // some words were heard: after what's in the box
  typeHeard(id, words) {
    const inst = this.byId.get(id), now = String(inst?.props.text ?? '');
    if (words.trim()) this.typeFor(id, now + (now && !/\s$/.test(now) ? ' ' : '') + words.trim());
  }
  // puts words in a box as if the person had typed them
  typeFor(id, words) {
    const inst = this.byId.get(id);
    if (!inst) return;
    this.setProp(inst, 'text', words);
    this.#lookAgain(inst);
    if (inst.props.filters) this.changed();
    this.fire('changed', { object: inst.object, instance: inst });
  }

  // ---------- many pictures at once ----------
  #pictureField(name) {
    const f = this.fieldsOf(name).find((x) => x.type === 'picture');
    if (!f) throw new ExprError(`${name} needs a picture column first, such as photo (picture)`);
    return f.name;
  }
  // The person chooses the files, and addPictures() gives each a row. values: formulas for the row's other fields, with index as its place
  importPictures(name, values) {
    this.#pictureField(name);
    if (isSheet(this.#online(name))) this.tableChange(name, () => {}); // says it can't be changed
    this.pendingPictures = { table: name, values: values || {} };
    this.hooks.pickPictures?.();
  }
  addPictures(srcs) {
    const p = this.pendingPictures;
    this.pendingPictures = null;
    if (!p || !srcs.length) return;
    const pic = this.#pictureField(p.table);
    try {
      this.tableChange(p.table, (rows) => {
        const more = srcs.map((src, i) => {
          const ctx = { picked: new Map(), loop: [{ kind: 'index', index: rows.length + i }] };
          const given = Object.entries(p.values).filter(([f, v]) => f !== pic && String(v ?? '').trim() !== '');
          return this.#blankRow(p.table, { ...Object.fromEntries(given.map(([f, v]) => [f, this.toField(p.table, f, this.evalExpr(v, ctx))])), [pic]: src });
        });
        rows.push(...more);
      });
    } catch (e) { this.reportError(null, e.message); return; }
    this.fire('imported', { table: p.table });
  }
  exportPictures(name, as) {
    const pic = this.#pictureField(name), rows = this.tableOf(name), names = pictureNames(name, this.fieldsOf(name), rows);
    const kind = String(as || 'zip').toLowerCase().replace(/^\./, '');
    if (kind !== 'zip' && kind !== 'pdf') throw new ExprError(`Pictures can be saved as "zip" or "PDF", not "${as}"`);
    const files = rows.map((r, i) => ({ name: names[i], src: r[pic], type: isRef(r[pic]) ? mediaType(r[pic]) : '' })).filter((f) => f.src);
    const filename = `${this.#slug(name)}-pictures-${this.#stampDate()}.${kind}`;
    this.lastExport = { kind: 'pictures', filename, files };
    if (!files.length) { this.toast('There are no pictures to download yet'); return; }
    this.hooks.savePictures?.({ filename, kind, files });
  }
  modelResult(res) {
    if (!res) return;
    const scores = { ...(res.scores || {}) };
    const classes = Array.isArray(res.classes) ? [...res.classes] : Object.keys(scores);
    const probs = Array.isArray(res.probs) ? [...res.probs] : classes.map((c) => Number(scores[c]) || 0);
    this.model = { label: String(res.label || ''), confidence: Number(res.confidence) || 0, scores, classes, probs };
    this.changed();
    this.fire('modelResult', {});
  }
  midiEvent(ev) {
    if (!ev) return;
    this.#heardMidi(ev);
    if (ev.kind !== 'noteOn' && ev.kind !== 'noteOff') return;
    // then each Piano a plugged-in keyboard can play. Letting go counts even if it was hidden or its screen has gone
    for (const inst of this.allInstances) if (inst.kind === 'piano' && inst.props.midiKeyboard && (ev.kind === 'noteOff' || this.isEffectivelyVisible(inst))) this.#pianoKey(inst, Number(ev.note), ev.kind === 'noteOn');
  }
  #heardMidi(ev) {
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

  // Sound and video: the runtime keeps playing (true/false) and a counter the player watches, so "Play" twice starts
  // from the top twice. The page plays the media; when it finishes it calls mediaEnded().
  media(inst, op) {
    inst.props.playing = op === 'play';
    inst.props.mediaSeq = (inst.props.mediaSeq || 0) + 1;
    this.changed();
  }
  mediaEnded(instanceId) {
    const inst = this.byId.get(instanceId);
    if (!inst || !inst.props.playing) return;
    inst.props.playing = false;
    this.changed();
    this.fire('ended', { object: inst.object, instance: inst });
  }
  // the user played or paused it with the player's own controls: record it (the player is already doing it)
  mediaState(instanceId, playing) {
    const inst = this.byId.get(instanceId);
    if (inst && !!inst.props.playing !== !!playing) { inst.props.playing = !!playing; this.changed(); }
  }
  // ---------- pictures made while the app runs (Drawing, Photo) ----------
  // The page draws and holds the pixels; hooks.snapshot(instanceId) turns them into a picture now (a media reference,
  // or a data: URL when there is nowhere to keep files), or null. Without a page (tests) there is nothing to snapshot.
  drawing(inst, op) {
    if (op === 'clear') { inst.props.lines = 0; inst.props.clearSeq = (inst.props.clearSeq || 0) + 1; }
    if (op === 'undo') { if (!inst.props.lines) return; inst.props.lines--; inst.props.undoSeq = (inst.props.undoSeq || 0) + 1; }
    inst.drawn = true;
    this.changed();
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
  // the screen background an event set (null: as designed); kept across screens until set again
  setBackground(colour) { if (this.background !== colour) { this.background = colour; this.changed(); } }
}

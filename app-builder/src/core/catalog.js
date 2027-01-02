import { ICONS } from './sensors.js';
import { COMPONENTS, tabNames } from './components.js';
import { SERVICE_NAMES, WEB_OPTIONS } from './web-data.js';
import { emailLink, callLink, textLink } from './contact-links.js';
import { PRINT_SETTINGS } from './print-page.js';
import { DRAG_KINDS, BEHAVIOURS } from './behaviours.js';
// The catalog: every condition and action the editor offers.
// Entries are mostly data (label template, params) plus one small function each.
// Adding a feature = adding an entry here. No editor code changes.
//
// Label templates use {param} placeholders; the editor turns them into controls.
// Each entry also has a `text` template: the same block in event text's short, code-shaped form ("{var} += {value}"
// beside "Add {value} to variable {var}"), filled by lineText in core/event-text.js. The blocks keep the label.
// `was` is how that line used to be written: still read, with a note that fixes it. `says` is what the block shows where
// that isn't the label (the lesson checks read the label, so it stays). The rules for a line, and how to add or change
// one, are in event-core/LANGUAGE.md: read it first. Words both tools share come from event-core/dictionary.js.
// Param types: object (kinds: only these kinds; behaviour: only objects that have it; not: not the one this param names),
//              variable, instVar (belongs to the event's `target`),
//              expr, operator, screen, showhide, function (one of the app's functions),
//              args (one value box per parameter of the chosen function: { param: expression }),
//              fields (one value box per field of the chosen table, or one for each of names, which can be left empty),
//              message (one of the names an Embed lists in Properties: prm.list is 'sends' or 'listens')

import { ExprError, fmt, isRecord, OPERATORS, compare } from '../../../event-core/expr.js';
import { instrumentVoice, INSTRUMENT_NAMES, DRUM_NOTES } from './instruments.js';
import { colourValue } from './colour.js';
import { plainValue } from './embed-bridge.js';
import { wordsFor } from '../../../event-core/dictionary.js';
import { validateSheet as coreValidateSheet, canBeNot, entryIn } from '../../../event-core/events.js';

export const OBJECT_KINDS = COMPONENTS; // kept under the old name for the interpreter and project helpers
export { OPERATORS, canBeNot, compare };

// Does this object (or group) suit an object param? kinds: only these; behaviour: it needs this one attached
export function objectFits(o, prm) {
  const kindOk = (k) => !prm.kinds || prm.kinds.includes(k);
  if (o.kind === 'group') return (!prm.kinds || ((o.memberKinds?.length || 0) > 0 && o.memberKinds.every(kindOk))) && (!prm.behaviour || !!o.behaviours?.includes(prm.behaviour));
  return kindOk(o.kind) && (!prm.behaviour || !!o.behaviours?.includes(prm.behaviour));
}

// Keys students can pick. e.key is normalised so "a" and "A" are the same key.
export const KEYS = [
  ['any', 'Any key'], ['Enter', 'Enter'], ['Backspace', 'Backspace'], ['Space', 'Space'], ['Escape', 'Escape'],
  ['ArrowUp', 'Up arrow'], ['ArrowDown', 'Down arrow'], ['ArrowLeft', 'Left arrow'], ['ArrowRight', 'Right arrow'],
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('').map((c) => [c, c]),
];
export { normaliseKey } from '../../../event-core/runtime.js'; // keys as the engine names them

// The kinds a person uses directly, so an event can turn them off (setEnabled)
const CONTROLS = Object.values(COMPONENTS).filter((c) => c.exposes?.includes('enabled')).map((c) => c.id);
const obj = (extra = {}) => ({ name: 'target', type: 'object', ...extra });
const expr = (name = 'value', def = '') => ({ name, type: 'expr', default: def });
// settings a line can leave out, written after a colon: Play note 60 for 1: instrument = "Piano". They're kept as
// { instrument: '"Piano"' }, as Add row keeps a value for each field. help: a line for each; pick: names to choose from
const options = (help, pick = {}) => ({ name: 'options', type: 'fields', names: Object.keys(help), helps: help, pick });
const given = (v) => (String(v ?? '').trim() === '' ? '' : v);
const printSettings = (rt, ctx, p) => Object.fromEntries(Object.entries(p.options || {}).filter(([, v]) => given(v)).map(([k, v]) => [k, k === 'logo' ? rt.evalExpr(v, ctx) : fmt(rt.evalExpr(v, ctx))]));
// a default that names the clicked item of the screen's first List or Table (Results.clickedItem.picture), or else
// the fallback; LIST stands for the object's name
const clickedDefault = (name, field, fallback) => ({ ...expr(name, `LIST.clickedItem.${field}`), fallback });

// The block that switches a behaviour off and on for one copy (Card.Draggable.enabled = false)
const switchFor = (id, label, off) => ({
  category: 'Object', label: `{enabled} ${label}`, text: `{target}.${BEHAVIOURS[id].name}.enabled = {enabled}`,
  params: [{ name: 'enabled', type: 'enable' }, obj({ kinds: BEHAVIOURS[id].suits, behaviour: id })],
  help: `Disable switches its ${BEHAVIOURS[id].name} behaviour off: ${off} Enable switches it on again.`,
  run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.switchBehaviour(inst, id, p.enabled !== 'disable')),
});

const FLIPPED = { name: 'state', type: 'onoff', words: { on: 'flipped', off: 'not flipped' } };
const PASSED = { name: 'state', type: 'onoff', words: { on: 'passed', off: 'didn’t pass' } };
const CHOSEN = { name: 'state', type: 'onoff', words: { on: 'chosen', off: 'not chosen' } };

export const CONDITIONS = {
  onStart: {
    category: 'Screen', label: 'On start of screen', text: 'Screen starts', trigger: 'start', params: [],
  },
  onClicked: {
    category: 'Object', ...wordsFor('clicked'), label: '{target} is clicked', trigger: 'clicked', object: 'target',
    params: [obj()],
  },
  onChanged: {
    category: 'Object', label: '{target} text changes', text: '{target}.text changed', was: ['{target}.text changes'], trigger: 'changed', object: 'target',
    params: [obj({ kinds: ['input', 'codebox'] })],
  },
  onPressed: {
    category: 'Object', label: '{target} is pressed', text: '{target} pressed', trigger: 'pressed', object: 'target', params: [obj()],
  },
  onReleased: {
    category: 'Object', label: '{target} is released', text: '{target} released', trigger: 'released', object: 'target', params: [obj()],
  },
  onDragged: {
    category: 'Object', label: '{target} is dragged', text: '{target} dragged', trigger: 'dragged', object: 'target',
    params: [obj({ kinds: DRAG_KINDS })],
    help: 'Runs again and again while someone drags it. Pointer.x and Pointer.y are where the finger or mouse is. The Draggable behaviour moves it for you; without one, move it here.',
  },
  onDropped: {
    category: 'Object', label: '{target} is dropped', text: '{target} dropped', trigger: 'dropped', object: 'target',
    params: [obj({ kinds: DRAG_KINDS })],
    help: 'Runs when someone lets go after dragging it, wherever it lands, even if it goes back.',
  },
  onDroppedOn: {
    category: 'Object', label: '{target} is dropped on {onto}', text: '{target} dropped on {onto}', trigger: 'dropped', object: 'target', onto: 'onto',
    params: [obj({ kinds: DRAG_KINDS }), { name: 'onto', type: 'object', not: 'target' }],
    help: 'Runs when it is dropped on the other object. Only the two that met are picked, so Card.group == Bin.group compares that card with that bin.',
  },
  onCountedDown: {
    category: 'Object', label: '{target} finishes counting down', text: '{target}.CountsDown finished', trigger: 'countedDown', object: 'target',
    params: [obj({ kinds: BEHAVIOURS.countsDown.suits, behaviour: 'countsDown' })],
    help: 'Runs once when its CountsDown behaviour reaches 0. Set its seconds remaining to count again.',
  },
  onReordered: {
    category: 'Object', label: '{target} is put in a new order', text: '{target} reordered', trigger: 'reordered', object: 'target',
    params: [obj({ kinds: BEHAVIOURS.reorders.suits, behaviour: 'reorders' })],
    help: 'Runs after someone moves a row, once the list or table is in its new order.',
  },
  isChosen: {
    category: 'Object', label: '{target} is {state}', text: '{target}.OneChosen.chosen == {state}',
    params: [obj({ kinds: BEHAVIOURS.oneChosen.suits, behaviour: 'oneChosen' }), CHOSEN],
    help: 'Picks the one that’s chosen, so Answer.text is the words on that one, or picks the ones that aren’t.',
    // Picking: keeps only the chosen one, or only the others.
    test: (rt, ctx, p) => {
      const keep = rt.pickList(ctx, p.target).filter((inst) => rt.behaviourValue(inst, 'oneChosen', 'chosen') === (p.state !== 'off'));
      ctx.picked.set(p.target, keep);
      return keep.length > 0;
    },
  },
  isFlipped: {
    category: 'Object', label: '{target} is {state}', text: '{target}.Flips.flipped == {state}',
    params: [obj({ kinds: BEHAVIOURS.flips.suits, behaviour: 'flips' }), FLIPPED],
    help: 'Picks the ones showing the back, or the ones showing the front.',
    test: (rt, ctx, p) => {
      const keep = rt.pickList(ctx, p.target).filter((inst) => rt.behaviourValue(inst, 'flips', 'flipped') === (p.state !== 'off'));
      ctx.picked.set(p.target, keep);
      return keep.length > 0;
    },
  },
  formPassed: {
    category: 'Object', label: '{target}’s form {state}', text: '{target}.ChecksForm.passed == {state}',
    params: [obj({ kinds: BEHAVIOURS.checksForm.suits, behaviour: 'checksForm' }), PASSED],
    help: 'After its Checks form behaviour has looked at the boxes: was everything filled in, and within its limits? Put it under the button’s clicked event, with what to do next, such as saving, under it.',
    test: (rt, ctx, p) => {
      const keep = rt.pickList(ctx, p.target).filter((inst) => rt.behaviourValue(inst, 'checksForm', 'passed') === (p.state !== 'off'));
      ctx.picked.set(p.target, keep);
      return keep.length > 0;
    },
  },
  onFormSaved: {
    category: 'Object', label: '{target} has saved its form', text: '{target}.SavesForm saved', trigger: 'formSaved', object: 'target',
    params: [obj({ kinds: BEHAVIOURS.savesForm.suits, behaviour: 'savesForm' })],
    help: 'Runs after its Saves a form behaviour has put the boxes in the table, and before it goes anywhere. For a check of your own before it saves, use the button’s clicked event.',
  },
  onToggled: {
    category: 'Object', label: '{target} is switched', text: '{target} switched', trigger: 'changed', object: 'target',
    params: [obj({ kinds: ['toggle'] })],
  },
  onSlid: {
    category: 'Object', label: '{target} is moved', text: '{target} moved', trigger: 'changed', object: 'target',
    params: [obj({ kinds: ['slider', 'lineargraph'] })],
  },
  onChosen: {
    category: 'Object', label: '{target} choice changes', text: '{target} changed', trigger: 'changed', object: 'target',
    params: [obj({ kinds: ['dropdown', 'ticklist'] })],
  },
  onTabChanged: {
    category: 'Object', label: '{target} tab changes', text: '{target}.tab changed', was: ['{target} tab changed'], trigger: 'changed', object: 'target',
    params: [obj({ kinds: ['tabs'] })],
  },
  onSubmitted: {
    category: 'Object', label: 'Enter is pressed in {target}', text: '{target} submitted', was: ['Enter in {target}'], trigger: 'submitted', object: 'target',
    params: [obj({ kinds: ['input'] })],
  },
  onDrawn: {
    category: 'Object', label: '{target} is drawn on', text: '{target} drawn', was: ['{target} drawn on'], trigger: 'changed', object: 'target',
    params: [obj({ kinds: ['drawing'] })],
    help: 'Runs each time the user finishes a line. Drawing.lines is how many lines there are.',
  },
  onPhotoTaken: {
    category: 'Object', label: 'A photo is taken with {target}', text: '{target}.photo taken', was: ['{target} photo taken'], trigger: 'changed', object: 'target',
    params: [obj({ kinds: ['photo'] })],
    help: 'Runs when the user taps the Photo\'s own take-photo button. Photo.picture is the photo. (A photo taken by the "Take a photo with" action doesn\'t run this: put what comes next in that same event.)',
  },
  onRecorded: {
    category: 'Object', label: '{target} finishes a recording', text: '{target}.recording finished', was: ['{target} recording finished'], trigger: 'changed', object: 'target',
    params: [obj({ kinds: ['recorder'] })],
    help: 'Runs when the user stops recording (or it reaches 20 seconds). Recorder.sound is the recording, ready for a Sound or a table; Recorder.length is how long it is, in seconds.',
  },
  onEmbedSends: {
    category: 'Object', ...wordsFor('sends', { param: 'message' }), says: '{target} sends param {message}', label: '{target} sends {message}', trigger: 'embedSent', object: 'target', message: 'message',
    params: [obj({ kinds: ['embed'] }), { name: 'message', type: 'message', list: 'sends' }],
    help: 'Runs when the Embed\'s page sends this value (list the names it sends in its Properties). Sim.period is the latest value it sent.',
  },
  onPianoPlayed: {
    category: 'Object', label: '{target} is played', text: '{target} played', trigger: 'changed', object: 'target',
    params: [obj({ kinds: ['piano'] })],
    help: 'Runs each time a key on the Piano is pressed. Piano.note is its MIDI number (60 is middle C) and Piano.noteName is its name, such as "C" or "F#". The Piano makes the sound itself.',
  },
  onMidiNote: {
    category: 'Music', label: 'MIDI note is pressed', text: 'MIDI.note pressed', was: ['MIDI note pressed'], trigger: 'midiNoteOn', params: [],
    help: 'Runs when a key or pad on a connected MIDI instrument or Pico is pressed. Read MIDI.note, MIDI.velocity and MIDI.channel.',
  },
  onMidiNoteOff: {
    category: 'Music', label: 'MIDI note is released', text: 'MIDI.note released', was: ['MIDI note released'], trigger: 'midiNoteOff', params: [],
    help: 'Runs when a key or pad on a connected MIDI instrument or Pico is let go. Read MIDI.note and MIDI.channel.',
  },
  onMidiCC: {
    category: 'Music', label: 'MIDI control changes', text: 'MIDI.control changed', was: ['MIDI control changed'], trigger: 'midiCC', params: [],
    help: 'Runs when a knob, slider, pedal or joystick sends a MIDI control change. Read MIDI.cc and MIDI.value.',
  },
  onKey: {
    category: 'Keyboard', label: 'Key {key} is pressed', text: 'Key {key} pressed', trigger: 'keyDown', keyed: true,
    params: [{ name: 'key', type: 'key' }],
  },
  onKeyUp: {
    category: 'Keyboard', label: 'Key {key} is released', text: 'Key {key} released', trigger: 'keyUp', keyed: true,
    params: [{ name: 'key', type: 'key' }],
  },
  keyHeld: {
    category: 'Keyboard', label: 'Key {key} is held down', text: 'Key {key} held',
    params: [{ name: 'key', type: 'key' }],
    test: (rt, ctx, p) => (p.key === 'any' ? rt.keysDown.size > 0 : rt.keysDown.has(p.key)),
  },
  compareText: {
    category: 'Object', label: '{target} text {op} {value}', text: '{target}.text {op} {value}',
    params: [obj(), { name: 'op', type: 'operator' }, expr()],
    // Picking: keeps only the copies whose text matches.
    test: (rt, ctx, p) => {
      const keep = rt.pickList(ctx, p.target).filter((inst) => compare(inst.props.text, p.op, rt.evalExpr(p.value, rt.ctxWith(ctx, p.target, inst))));
      ctx.picked.set(p.target, keep);
      return keep.length > 0;
    },
  },
  hasTicked: {
    category: 'Object', label: '{target} has {value} ticked', text: '{target}.chosen contains {value}',
    params: [obj({ kinds: ['ticklist'] }), expr('value', '"Option 1"')],
    help: 'Checks whether that option is one of the ones ticked. For how many are ticked, use count(TickList.chosen).',
    // Picking: keeps only the copies that have it ticked.
    test: (rt, ctx, p) => {
      const keep = rt.pickList(ctx, p.target).filter((inst) => { const v = fmt(rt.evalExpr(p.value, rt.ctxWith(ctx, p.target, inst))); return inst.props.chosen.includes(v); });
      ctx.picked.set(p.target, keep);
      return keep.length > 0;
    },
  },
  isOn: {
    category: 'Object', label: '{target} is {state}', text: '{target}.on == {state}',
    params: [obj({ kinds: ['toggle'] }), { name: 'state', type: 'onoff' }],
    // Picking: keeps only the toggles in that state.
    test: (rt, ctx, p) => {
      const want = p.state !== 'off';
      const keep = rt.pickList(ctx, p.target).filter((inst) => !!inst.props.on === want);
      ctx.picked.set(p.target, keep);
      return keep.length > 0;
    },
  },
  isPlaying: {
    category: 'Object', label: '{target} is playing', text: '{target}.playing == true',
    params: [obj({ kinds: ['sound', 'video'] })],
    // Picking: keeps only the sounds (or videos) that are playing.
    test: (rt, ctx, p) => {
      const keep = rt.pickList(ctx, p.target).filter((inst) => !!inst.props.playing);
      ctx.picked.set(p.target, keep);
      return keep.length > 0;
    },
  },
  onEnded: {
    category: 'Object', label: '{target} finishes playing', text: '{target} finished', trigger: 'ended', object: 'target',
    params: [obj({ kinds: ['sound', 'video'] })],
  },
  onEvery: {
    category: 'System', label: 'Every {seconds} seconds', text: 'Every {seconds} seconds', trigger: 'timer', timer: 'every',
    params: [expr('seconds', '1')],
  },
  onAfter: {
    category: 'System', label: 'After {seconds} seconds', text: 'After {seconds} seconds', trigger: 'timer', timer: 'after',
    params: [expr('seconds', '3')],
    help: 'On its own, it counts from when the screen starts. In a sub-event (↳) of a ⚡ event, such as a click, it counts from that event, and only what\u2019s under it waits.',
  },
  triggerOnce: {
    category: 'System', label: 'Trigger once while true', text: 'Once while true', params: [], once: true,
    help: 'Runs the event once when the conditions above become true, then waits until they are false again. Once for the whole event, not once per copy. Keep it last.',
    // the runtime handles this one itself (it needs to remember the event between ticks)
  },
  onItemClicked: {
    category: 'Object', label: 'An item in {target} is clicked', text: '{target}.item clicked', was: ['{target} item clicked'], trigger: 'itemClicked', object: 'target',
    params: [obj({ kinds: ['list', 'table', 'repeater', 'gallery', 'map', 'calendar', 'grid'] })],
    help: 'Inside it, Results.clickedItem is the item (or row/cell) that was clicked, and Results.clickedIndex is its position (for Grid: clickedRow and clickedCol). For a table or Cards, View.clickedItem.title is one field of that row.',
  },
  onEdited: {
    category: 'Object', label: 'A cell in {target} is changed', text: '{target} edited', trigger: 'edited', object: 'target',
    params: [obj({ kinds: ['table'] })],
    help: 'Runs after someone changes a cell in a Table that has “People can change” ticked for a column. The new value is already in the table. Inside it, Stock.clickedItem is the row, as it is now.',
  },
  onDayClicked: {
    category: 'Object', label: 'A day in {target} is clicked', text: '{target}.day clicked', trigger: 'dayClicked', object: 'target',
    params: [obj({ kinds: ['calendar'] })],
    help: 'Runs when someone taps a day, not something on it. Calendar.clickedDate is that day, written like today(). In a week with a row for each person, Calendar.clickedRow is whose row it was.',
  },
  onScanned: {
    category: 'Object', label: '{target} scans a code', text: '{target} scanned', trigger: 'scanned', object: 'target',
    params: [obj({ kinds: ['scanner'] })],
    help: 'Runs when the camera reads a QR code or barcode, or someone types one in. Scanner.code is what it says. The same code runs it again once it has been taken away and shown again.',
  },
  onPdfMarked: {
    category: 'Object', label: 'A mark is added on {target}', text: '{target}.mark added', trigger: 'pdfMarked', object: 'target',
    params: [obj({ kinds: ['pdf'] })],
    help: 'Runs when someone drops a pin or confirms a new box on the PDF. If Marks from table is set, the new row is already in that table and {target}.selectedRow is its position.',
  },
  onPdfMarkClicked: {
    category: 'Object', label: 'A mark is clicked on {target}', text: '{target}.mark clicked', trigger: 'pdfMarkClicked', object: 'target',
    params: [obj({ kinds: ['pdf'] })],
    help: 'Runs when someone taps a pin or box on the PDF. {target}.selectedRow is that row’s position in its table (starting from 0).',
  },
  onPdfBoxed: {
    category: 'Object', label: 'A box is drawn on {target}', text: '{target} boxed', trigger: 'pdfBoxed', object: 'target',
    params: [obj({ kinds: ['pdf'] })],
    help: 'Runs when someone confirms a box on the PDF. {target}.words is the digital text inside it, {target}.crop is a cropped picture of that area, and {target}.filledColumn is the column it filled.',
  },
  onPdfOpened: {
    category: 'Object', label: 'A PDF is opened in {target}', text: '{target} opened', trigger: 'pdfOpened', object: 'target',
    params: [obj({ kinds: ['pdf'] })],
    help: 'Runs when someone opens a PDF from their device using the Open PDF button. {target}.file holds its reference so you can keep it in a table cell.',
  },
  onShaken: {
    category: 'Object', label: '{target} is shaken', text: '{target} shaken', trigger: 'shaken', object: 'target',
    params: [obj({ kinds: ['microbit', 'phonesensors'] })],
    help: 'Runs when the micro:bit, or the phone the app is on, is shaken.',
  },
  onSent: {
    category: 'Object', label: '{target} sends something', text: '{target} sent', trigger: 'sent', object: 'target',
    params: [obj({ kinds: ['microbit'] })],
    help: 'For a micro:bit with a program of your own. In MakeCode, serial write value "moisture" = 512 runs this, with sentName "moisture" and sentValue 512.',
  },
  forEachRow: {
    category: 'Tables', label: 'For each row in table {table}', text: 'For each row in {table}', loop: 'each', gives: 'row',
    params: [{ name: 'table', type: 'table' }],
    help: 'Runs the event once for every row. Inside it, row is the row (row.title is one field) and index is its position (the first is 0).',
  },
  forEachResult: {
    category: 'Functions', label: 'For each row in {code}\u2019s result', text: 'For each row in {code}.result', loop: 'each', gives: 'row',
    params: [{ name: 'code', type: 'code' }],
    help: 'Runs the event once for each thing the code gave back. Inside it, row is one of them (row.item is one of its values) and index is its position (the first is 0).',
    items: (rt, p) => rt.codeRows(p.code),
  },
  onCodeFinished: {
    category: 'Functions', label: '{code} finishes', text: '{code} finished', trigger: 'codeFinished', message: 'code',
    params: [{ name: 'code', type: 'code' }],
    help: 'Runs when the code has an answer, a moment after an event runs it. The answer is OrderList.result, with your code\u2019s own name.',
  },
  onCodeFailed: {
    category: 'Functions', label: '{code} fails', text: '{code} failed', trigger: 'codeFailed', message: 'code',
    params: [{ name: 'code', type: 'code' }],
    help: 'Runs when the code stops with a mistake, or takes more than 5 seconds. OrderList.problem says what went wrong, with your code\u2019s own name.',
  },
  onBoxFinished: {
    category: 'Object', label: 'The code in {target} finishes', text: '{target} finished', trigger: 'boxFinished', object: 'target',
    params: [obj({ kinds: ['codebox'] })],
    help: 'Runs when the code someone wrote has run and been checked. AnswerBox.passed and AnswerBox.total count the checks, AnswerBox.wrong is about the first one that isn\u2019t right, and AnswerBox.printed is what it printed.',
  },
  onBoxFailed: {
    category: 'Object', label: 'The code in {target} fails', text: '{target} failed', trigger: 'boxFailed', object: 'target',
    params: [obj({ kinds: ['codebox'] })],
    help: 'Runs when the code someone wrote stops with a mistake, or takes more than 5 seconds. AnswerBox.problem says what went wrong.',
  },
  onTableLoaded: {
    category: 'Tables', label: '{table} has loaded', text: '{table} loaded', was: ['{table} has loaded'], trigger: 'tableLoaded', table: 'table',
    params: [{ name: 'table', type: 'table', online: true }],
    help: 'Runs each time the rows arrive from the Google Sheet or Supabase. "Screen starts" runs before they do, so put anything that needs them here.',
  },
  onTableFailed: {
    category: 'Tables', label: '{table} has failed', text: '{table} failed', trigger: 'tableFailed', table: 'table',
    params: [{ name: 'table', type: 'table', own: true }],
    help: 'Runs when rows in Supabase couldn\'t be loaded or saved. The app already says so beside the table, so this is for anything else you want to happen.',
  },
  forEach: {
    category: 'Lists', label: 'For each item in list {list}', text: 'For each item in {list}', loop: 'each',
    params: [{ name: 'list', type: 'list' }],
    help: 'Runs the event once for every item. Inside it, item is the item and index is its position (the first is 0).',
  },
  repeat: {
    category: 'System', label: 'Repeat {count} times', text: 'Repeat {count} times', loop: 'repeat',
    params: [expr('count', '3')],
    help: 'Runs the event that many times. Inside it, index counts 0, 1, 2 ... (3 times is 0, 1, 2).',
  },
  listHas: {
    category: 'Lists', label: 'List {list} contains {value}', text: '{list} contains {value}',
    params: [{ name: 'list', type: 'list' }, expr()],
    test: (rt, ctx, p) => rt.listOf(p.list).some((x) => compare(x, '=', rt.evalExpr(p.value, ctx))),
  },
  everyTick: {
    category: 'System', label: 'Every tick', text: 'Every tick', params: [], always: true,
    test: () => true,
  },
  compareVar: {
    category: 'Variables', label: 'Variable {var} {op} {value}', text: '{var} {op} {value}',
    params: [{ name: 'var', type: 'variable' }, { name: 'op', type: 'operator' }, expr()],
    test: (rt, ctx, p) => compare(rt.getVar(p.var), p.op, rt.evalExpr(p.value, ctx)),
  },
  compareValues: {
    category: 'Variables', label: 'Compare {left} {op} {right}', text: '{left} {op} {right}',
    params: [expr('left'), { name: 'op', type: 'operator' }, expr('right')],
    test: (rt, ctx, p) => compare(rt.evalExpr(p.left, ctx), p.op, rt.evalExpr(p.right, ctx)),
  },
  compareInst: {
    category: 'Object', label: '{target}: {var} {op} {value}', text: '{target}.{var} {op} {value}',
    params: [obj(), { name: 'var', type: 'instVar' }, { name: 'op', type: 'operator' }, expr()],
    // Picking: keeps only the copies that pass, so later actions affect just those.
    test: (rt, ctx, p) => {
      const keep = rt.pickList(ctx, p.target).filter((inst) =>
        compare(rt.instVar(inst, p.var), p.op, rt.evalExpr(p.value, rt.ctxWith(ctx, p.target, inst))));
      ctx.picked.set(p.target, keep);
      return keep.length > 0;
    },
  },
  onModelReady: {
    category: 'System', label: 'Model finishes predicting', text: 'Model predicts',
    trigger: 'modelResult', params: [],
    help: 'Runs when the Pattern Trainer model finishes classifying a picture. Read Model.label, Model.confidence and Model.scores.',
  },
  onConfirmed: {
    category: 'System', label: 'Dialog {tag} is confirmed', text: 'Dialog {tag} confirmed', was: ['Confirmed {tag}'],
    trigger: 'confirmed', tag: 'tag', params: [expr('tag', '"ok"')],
    help: 'Runs when the user clicks OK on a Confirm or Prompt dialog with this tag. For Prompt, Dialog.value holds what they typed.',
  },
  onAnswerPasted: {
    category: 'Tables', label: 'An answer is pasted to {table}', text: '{table} pasted', trigger: 'answerPasted', table: 'table',
    params: [{ name: 'table', type: 'table' }],
    help: 'Runs once an AI\u2019s answer has been checked and is in the table.',
  },
  onImported: {
    category: 'Tables', label: 'Rows are imported to {table}', text: '{table} imported', trigger: 'imported', table: 'table',
    params: [{ name: 'table', type: 'table' }],
    help: 'Runs once new rows are in the table: from a CSV file, pictures someone chose, or a website.',
  },
  onLocationFound: {
    category: 'System', label: 'Location is found', text: 'Location found', trigger: 'locationFound', params: [],
    help: 'Runs once Find location has an answer. Location.lat and Location.lon say where, and Location.accuracy is how far out that could be, in metres.',
  },
  onSpeechFinished: {
    category: 'System', label: 'Reading aloud finishes', text: 'Speech finished', trigger: 'speechFinished', params: [],
    help: 'Runs when everything Say was asked to read has been read. Not when Stop speech stops it.',
  },
  onBackupRestored: {
    category: 'Export', label: 'Backup is restored', text: 'Backup restored',
    trigger: 'backupRestored', params: [],
    help: 'Runs right after the user restores a JSON backup file so the app can refresh counts and views.',
  },
};

export const ACTIONS = {
  setText: {
    category: 'Object', label: 'Set {target} text to {value}', text: '{target}.text = {value}',
    params: [obj(), expr()],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => { rt.setProp(inst, 'text', fmt(rt.evalExpr(p.value, c))); if (inst.kind === 'microbit') inst.props.icon = ''; if (inst.kind === 'codebox') { inst.props.starter = inst.props.text; rt.clearBox(inst); } }),
  },
  setImage: {
    category: 'Object', label: 'Set {target} picture to {image}', text: '{target}.picture = {image}',
    params: [obj({ kinds: ['image'] }), { name: 'image', type: 'picture' }],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.setProp(inst, 'image', p.image)),
  },
  setImageFrom: {
    category: 'Object', label: 'Set {target} picture to the one in {value}', text: '{target}.picture = {value}',
    params: [obj({ kinds: ['image'] }), clickedDefault('value', 'picture', 'Pictures.star')],
    help: 'Worked out when the app runs: a picture someone made (Drawing.picture, Photo.picture), a table field that holds one (View.clickedItem.picture), or a picture by name (Pictures.heart).',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.setProp(inst, 'image', rt.pictureValue(rt.evalExpr(p.value, c)))),
  },
  clearDrawing: {
    category: 'Object', label: 'Clear {target}', text: 'Clear {target}',
    params: [obj({ kinds: ['drawing'] })],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.drawing(inst, 'clear')),
  },
  undoDrawing: {
    category: 'Object', label: 'Undo the last line on {target}', text: 'Undo {target}',
    params: [obj({ kinds: ['drawing'] })],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.drawing(inst, 'undo')),
  },
  // Colours while the app runs (1.11): a Box's fill, a Text's letters, a Button's fill (its label stays readable).
  setColour: {
    category: 'Object', label: 'Set {target} colour to {value}', text: '{target}.colour = {value}',
    params: [obj({ kinds: ['shape', 'text', 'button', 'container', 'progress'] }), expr('value', '"black"')],
    help: 'A colour name in quotes, like "black" or "light blue", or a code like "#1c2333". For a Text it is the colour of the words; for a Box or a Button, its fill.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.setProp(inst, 'color', colourValue(fmt(rt.evalExpr(p.value, c))))),
  },
  setBackground: {
    category: 'Screen', label: 'Set screen background to {value}', text: 'Screen.background = {value}',
    params: [expr('value', '"black"')],
    help: 'A colour name in quotes, like "black" or "white", or a code like "#1c2333". It stays until it is set again, on every screen.',
    run: (rt, ctx, p) => rt.setBackground(colourValue(fmt(rt.evalExpr(p.value, ctx)))),
  },
  setPenColour: {
    category: 'Object', label: 'Set {target} pen colour to {value}', text: '{target}.penColour = {value}',
    params: [obj({ kinds: ['drawing'] }), expr('value', '"red"')],
    help: 'A colour name in quotes, like "red" or "blue", or a code like "#2f6fdd". Lines already drawn keep their colour.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.setProp(inst, 'color', fmt(rt.evalExpr(p.value, c)).trim())),
  },
  setPenSize: {
    category: 'Object', label: 'Set {target} pen size to {value}', text: '{target}.penSize = {value}',
    params: [obj({ kinds: ['drawing'] }), expr('value', '8')],
    help: 'How thick the next lines are, in pixels: 1 to 40.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => {
      const n = Number(rt.evalExpr(p.value, c));
      if (!Number.isFinite(n)) throw new ExprError('The pen size must be a number, like 8');
      rt.setProp(inst, 'pen', Math.max(1, Math.min(40, n)));
    }),
  },
  setDrawingBackground: {
    category: 'Object', label: 'Set {target} background to the picture in {value}', text: '{target}.background = {value}',
    params: [obj({ kinds: ['drawing'] }), expr('value', 'Photo.picture')],
    help: 'A picture to draw on top of, such as a photo to label. Drawing.picture then includes it. Use "" for none.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => {
      const v = rt.evalExpr(p.value, c);
      rt.setProp(inst, 'background', v === '' ? '' : rt.pictureValue(v));
      rt.drawing(inst, 'changed');
    }),
  },
  takePhoto: {
    category: 'Object', label: 'Take a photo with {target}', text: 'Take photo with {target}',
    params: [obj({ kinds: ['photo'] })],
    help: 'Photo.picture is then the photo, ready to show in an Image or keep in a table. The camera must be on first: the user taps the Photo to start it.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.takePhoto(inst)),
  },
  playSound: {
    category: 'Object', label: 'Play {target}', text: 'Play {target}',
    params: [obj({ kinds: ['sound', 'video'] })],
    help: 'Plays from the start. A browser only plays sound after the user has clicked or pressed something in the app.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.media(inst, 'play')),
  },
  stopSound: {
    category: 'Object', label: 'Stop {target}', text: 'Stop {target}',
    params: [obj({ kinds: ['sound', 'video'] })],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.media(inst, 'stop')),
  },
  playNote: {
    category: 'Music', label: 'Play note {note} for {seconds} s {options}', text: 'Play note {note} for {seconds}: {options}',
    was: ['Play note {note} for {seconds} s'],
    params: [expr('note', '60'), expr('seconds', '0.4'), options({ instrument: 'Which instrument, like "Piano", "Violin" or "Soft bells", or a General MIDI program number from 0 to 127. Empty: the synth.' }, { instrument: () => INSTRUMENT_NAMES })],
    help: 'Plays a musical note by MIDI note number (60 is middle C), on the synth or an instrument. Use 0 seconds to hold the note until Stop note.',
    run: (rt, ctx, p) => {
      const chosen = given(p.options?.instrument);
      if (!chosen) { rt.synth('playNote', { note: num(rt.evalExpr(p.note, ctx)), dur: num(rt.evalExpr(p.seconds, ctx)) }); return; }
      const instrument = rt.evalExpr(chosen, ctx);
      const voice = instrumentVoice(instrument);
      if (!voice) throw new ExprError(`Unknown instrument "${fmt(instrument)}". Use an instrument name or a General MIDI program from 0 to 127.`);
      const note = rt.evalExpr(p.note, ctx);
      if (!Number.isInteger(note) || note < 0 || note > 127) throw new ExprError('A MIDI note must be a whole number from 0 to 127.');
      const dur = rt.evalExpr(p.seconds, ctx);
      if (!Number.isFinite(dur) || dur < 0) throw new ExprError('An instrument note needs a number of seconds, or 0 to hold it until Stop note.');
      rt.synth('playInstrument', { ...voice, note, dur: Math.min(dur, 8) });
    },
  },
  stopNote: {
    category: 'Music', label: 'Stop note {note}', text: 'Stop note {note}',
    params: [expr('note', '60')],
    help: 'Stops a note that is being held (use 0 to stop every held note).',
    run: (rt, ctx, p) => rt.synth('stopNote', { note: num(rt.evalExpr(p.note, ctx)) }),
  },
  playDrum: {
    category: 'Music', label: 'Play drum {drum} {options}', text: 'Play drum {drum}: {options}',
    params: [expr('drum', '"kick"'), options({
      kit: '"Acoustic" for a recorded kit or "Electronic". Empty: Electronic.',
      velocity: 'How hard the hit is, from 1 to 127. Empty: 127, the hardest.',
    }, { kit: () => ['Acoustic', 'Electronic'] })],
    help: 'Hits a drum: "kick", "snare", "hat", "open hat" or "clap", or a General MIDI drum number such as 36 (kick) or 42 (closed hi-hat).',
    run: (rt, ctx, p) => {
      const drum = rt.evalExpr(p.drum, ctx), kitGiven = given(p.options?.kit), hard = given(p.options?.velocity);
      if (typeof drum !== 'number' && !kitGiven && !hard) { rt.synth('playDrum', { drum: fmt(drum) }); return; }
      const note = typeof drum === 'number' ? drum : DRUM_NOTES[fmt(drum).trim().toLowerCase()];
      if (note === undefined) throw new ExprError(`Unknown drum "${fmt(drum)}". Use "kick", "snare", "hat", "open hat" or "clap", or a MIDI drum number.`);
      const kit = kitGiven ? fmt(rt.evalExpr(kitGiven, ctx)).trim().toLowerCase() : 'electronic';
      const velocity = hard ? rt.evalExpr(hard, ctx) : 127;
      if (!Number.isInteger(note) || note < 0 || note > 127) throw new ExprError('A MIDI drum note must be a whole number from 0 to 127.');
      if (kit !== 'acoustic' && kit !== 'electronic') throw new ExprError('Choose the "Acoustic" or "Electronic" drum kit.');
      if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) throw new ExprError('Drum velocity must be a whole number from 1 to 127.');
      rt.synth('playMidiDrum', { note, kit, velocity });
    },
  },
  setSynthWave: {
    category: 'Music', label: 'Set synth wave to {wave}', text: 'Synth.wave = {wave}',
    params: [expr('wave', '"triangle"')],
    help: 'Changes the synth sound: "sine", "triangle", "square" or "sawtooth". It doesn\u2019t change instruments.',
    run: (rt, ctx, p) => rt.synth('setWave', { wave: fmt(rt.evalExpr(p.wave, ctx)) }),
  },
  setSound: {
    category: 'Object', label: 'Set {target} sound to {sound}', text: '{target}.sound = {sound}',
    params: [obj({ kinds: ['sound'] }), { name: 'sound', type: 'sound' }],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => { rt.media(inst, 'stop'); rt.setProp(inst, 'sound', p.sound); }),
  },
  setSoundNamed: {
    category: 'Object', label: 'Set {target} sound to the one named {name}', text: '{target}.sound = {name}',
    params: [obj({ kinds: ['sound'] }), clickedDefault('name', 'sound', 'Sounds.chime')],
    help: 'Worked out when the app runs: a recording (Recorder.sound), a table field that holds one or names a sound (View.clickedItem.sound), or a sound by name (Sounds.win, Sounds[Choice]).',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => {
      const name = fmt(rt.evalExpr(p.name, c));
      if (!rt.hasSound(name)) throw new ExprError(`There is no sound called "${name}"`);
      rt.media(inst, 'stop'); rt.setProp(inst, 'sound', name);
    }),
  },
  setVideo: {
    category: 'Object', label: 'Set {target} video to {link}', text: '{target}.link = {link}',
    params: [obj({ kinds: ['video'] }), clickedDefault('link', 'link', '""')],
    help: 'A link to a video file, such as one on Wikimedia Commons. The name is worked out when the app runs, so a table field can hold each row\'s link.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => { rt.media(inst, 'stop'); rt.setProp(inst, 'link', fmt(rt.evalExpr(p.link, c)).trim()); }),
  },
  sendToEmbed: {
    category: 'Object', ...wordsFor('send', { param: 'message' }), says: 'Send to {target} param {message} value {value}', label: 'Send {message} = {value} to {target}',
    params: [obj({ kinds: ['embed'] }), { name: 'message', type: 'message', list: 'listens' }, expr('value', '1')],
    help: 'Sends one value (a number, text, true or false) to the Embed\'s page (list the names it listens for in its Properties). The page decides what to do with it.',
    run: (rt, ctx, p) => {
      if (!p.message) throw new ExprError('Choose what to send (list the names the Embed listens for in its Properties)');
      rt.each(ctx, p.target, (inst, c) => {
        const v = plainValue(rt.evalExpr(p.value, c) ?? 0);
        if (v === undefined) throw new ExprError('Send one value: a number, some text (up to 1000 letters), true or false');
        rt.sendToEmbed(inst, p.message, v);
      });
    },
  },
  openLink: {
    category: 'System', label: 'Open link {link} in a new tab', text: 'Open {link}',
    params: [expr('link', '"https://commons.wikimedia.org"')],
    help: 'Opens a web page in a new browser tab (the app keeps running). Only http and https links open.',
    run: (rt, ctx, p) => {
      const link = fmt(rt.evalExpr(p.link, ctx)).trim();
      if (/^(mailto|tel|sms):/i.test(link)) throw new ExprError('For this, use Open email to, Open call to or Open text to, with just the address or number');
      if (!/^https?:\/\//i.test(link)) throw new ExprError(`"${link}" isn't a web link (it should start with https://)`);
      rt.openLink(link);
    },
  },
  openEmail: {
    category: 'System', label: 'Open an email to {to} {options}', text: 'Open email to {to}: {options}',
    params: [expr('to', '"hello@example.com"'), options({ subject: 'The email\u2019s subject.', message: 'What it says. \\n starts a new line.' })],
    help: 'Opens a new email in the person\u2019s own email app, filled in and ready. Nothing is sent until they press send.',
    run: (rt, ctx, p) => { const of = (n) => (given(p.options?.[n]) ? fmt(rt.evalExpr(p.options[n], ctx)) : ''); rt.openLink(emailLink(fmt(rt.evalExpr(p.to, ctx)), { subject: of('subject'), message: of('message') })); },
  },
  openCall: {
    category: 'System', label: 'Open a phone call to {to}', text: 'Open call to {to}',
    params: [expr('to', '"0400 000 000"')],
    help: 'Opens the phone app with the number in it, on a device that can make calls. The person presses call.',
    run: (rt, ctx, p) => rt.openLink(callLink(fmt(rt.evalExpr(p.to, ctx)))),
  },
  openText: {
    category: 'System', label: 'Open a text message to {to} {options}', text: 'Open text to {to}: {options}',
    params: [expr('to', '"0400 000 000"'), options({ message: 'What it says. \\n starts a new line.' })],
    help: 'Opens the messages app with the number and the words in it. Nothing is sent until the person presses send.',
    run: (rt, ctx, p) => rt.openLink(textLink(fmt(rt.evalExpr(p.to, ctx)), given(p.options?.message) ? fmt(rt.evalExpr(p.options.message, ctx)) : '')),
  },
  classifyPicture: {
    category: 'System', label: 'Classify picture {picture} with model', text: 'Classify {picture}',
    params: [expr('picture', 'Camera.picture')],
    help: 'Runs the loaded Pattern Trainer model on a picture (Camera.picture, Pad.picture, or Pictures.cat). Fires "Model predicts" when done.',
    run: (rt, ctx, p) => rt.classifyPicture(rt.pictureValue(rt.evalExpr(p.picture, ctx))),
  },
  setSize: {
    category: 'Object', label: 'Set {target} {prop} to {value}', text: '{target}.{prop} = {value}',
    params: [obj(), { name: 'prop', type: 'posSize' }, expr()],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => {
      const v = num(rt.evalExpr(p.value, c));
      rt.setProp(inst, p.prop, p.prop === 'w' || p.prop === 'h' ? Math.max(0, v) : v);
    }),
  },
  setOn: {
    category: 'Object', label: 'Turn {target} {state}', text: '{target}.on = {state}',
    params: [obj({ kinds: ['toggle'] }), { name: 'state', type: 'onoff' }],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.setProp(inst, 'on', p.state !== 'off')),
  },
  setSlider: {
    category: 'Object', label: 'Set {target} value to {value}', text: '{target}.value = {value}',
    params: [obj({ kinds: ['slider', 'lineargraph', 'progress'] }), expr()],
    help: 'A Progress bar goes from 0 to its largest number. When it shows steps, 0 is the first one, and one past the last means all done.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.setProp(inst, 'value', clampTo(inst, num(rt.evalExpr(p.value, c))))),
  },
  highlightGridCell: {
    category: 'Object', label: 'Highlight {target} cell {row}, {col} for {seconds} seconds',
    text: 'Highlight {target}[{row}][{col}] for {seconds}', was: ['Highlight {target} cell {row}, {col} for {seconds} seconds'],
    params: [obj({ kinds: ['grid'] }), expr('row', '0'), expr('col', '0'), expr('seconds', '0.25')],
    help: 'Highlights a Grid cell for a short time. Row and column positions start at 0.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.highlightGridCell(inst,
      rt.evalExpr(p.row, c), rt.evalExpr(p.col, c), rt.evalExpr(p.seconds, c))),
  },
  highlightNote: {
    category: 'Object', label: 'Highlight {target} note {note}', text: 'Highlight {target}: note = {note}',
    params: [obj({ kinds: ['piano'] }), expr('note', '60')],
    help: 'Marks one key on a Piano with a colour, a dot and its name, until you clear it. Use its MIDI number: 60 is middle C, 61 is C#. The keys go from 60 to 83.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.highlightNote(inst, rt.evalExpr(p.note, c))),
  },
  clearHighlights: {
    category: 'Object', label: 'Clear highlights on {target}', text: 'Clear {target}',
    params: [obj({ kinds: ['piano'] })],
    help: 'Takes the highlights off every key of a Piano.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.clearHighlights(inst)),
  },
  setPianoInstrument: {
    category: 'Object', label: 'Set {target} instrument to {value}', text: '{target}.instrument = {value}',
    params: [obj({ kinds: ['piano'] }), expr('value', '"Organ"')],
    help: 'Changes the sound a Piano makes. Use an instrument name, such as "Piano" or "Organ", or a General MIDI program number from 0 to 127.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => {
      const instrument = rt.evalExpr(p.value, c);
      if (!instrumentVoice(instrument)) throw new ExprError(`Unknown instrument "${fmt(instrument)}". Use an instrument name or a General MIDI program from 0 to 127.`);
      rt.setProp(inst, 'instrument', instrument);
    }),
  },
  setGridRows: {
    category: 'Object', label: 'Show {rows} in Grid {target}', text: '{target}.rows = {rows}', was: ['Show rows {rows} in Grid {target}'],
    params: [expr('rows', '[[1, 2], [3, 4]]'), obj({ kinds: ['grid'] })],
    help: 'Gives this Grid its own rows while the app runs. Each row is a list of cells.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.setGridRows(inst, rt.evalExpr(p.rows, c))),
  },
  setChoice: {
    category: 'Object', label: 'Set {target} choice to {value}', text: '{target}.value = {value}',
    params: [obj({ kinds: ['dropdown'] }), expr('value', '"Option 1"')],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.setProp(inst, 'value', fmt(rt.evalExpr(p.value, c)))),
  },
  setTicked: {
    category: 'Object', label: 'Set what’s ticked in {target} to {value}', text: '{target}.chosen = {value}',
    params: [obj({ kinds: ['ticklist'] }), expr('value', '[]')],
    help: 'Ticks these, and clears the rest. [] clears them all, such as after a form is sent. Words with commas between them work too, such as a cell that kept the last answer.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.setTicked(inst, rt.evalExpr(p.value, c))),
  },
  setIcon: {
    category: 'Object', label: 'Show {value} on {target}\u2019s lights', text: '{target}.icon = {value}',
    params: [expr('value', '"heart"'), obj({ kinds: ['microbit'] })],
    help: `Shows a picture on the micro:bit: ${ICONS.join(', ')}. "" clears it. For words or a number, set its text.`,
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.showIcon(inst, fmt(rt.evalExpr(p.value, c)))),
  },
  setCalendarDate: {
    category: 'Object', label: 'Show {value} in {target}', text: '{target}.date = {value}',
    params: [expr('value', 'today()'), obj({ kinds: ['calendar'] })],
    help: 'Moves a Calendar to the month or week with this day in it. Write it like "2027-02-13", as today() and a date box do.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.showDay(inst, rt.evalExpr(p.value, c))),
  },
  setCalendarView: {
    category: 'Object', label: 'Show {target} as a {value}', text: '{target}.view = {value}',
    params: [obj({ kinds: ['calendar'] }), expr('value', '"week"')],
    help: '"month", "week", or "list" for one day under another.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.showAs(inst, fmt(rt.evalExpr(p.value, c)))),
  },
  setTab: {
    category: 'Object', label: 'Switch {target} to tab {value}', text: '{target}.value = {value}',
    params: [obj({ kinds: ['tabs'] }), expr('value', '"Overview"')],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => {
      const v = fmt(rt.evalExpr(p.value, c));
      const names = String(inst.props.tabs || '').split(',').map((s) => s.trim()).filter(Boolean);
      const idx = names.indexOf(v);
      rt.setProp(inst, 'value', v);
      if (idx >= 0) rt.setProp(inst, 'index', idx);
    }),
  },
  setVisible: {
    category: 'Object', label: '{visible} {target}', text: '{visible} {target}',
    params: [{ name: 'visible', type: 'showhide' }, obj()],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.setProp(inst, 'visible', p.visible !== 'hide')),
  },
  // For quizzes and forms: no second answer until the next question
  setEnabled: {
    category: 'Object', label: '{enabled} {target}', text: '{target}.enabled = {enabled}',
    params: [{ name: 'enabled', type: 'enable' }, obj({ kinds: CONTROLS })],
    help: 'Disable stops people using it: it stays on the screen, faded. Enable lets them again. Events can still change it. In an event where one of a group or its copies was clicked, this is only that one: to change them all, do it in a function.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.setProp(inst, 'disabled', p.enabled === 'disable')),
  },
  setDraggable: switchFor('draggable', 'dragging {target}', 'it stays where it is, looks the same, and can’t be dragged.'),
  setSecondsRemaining: {
    category: 'Object', label: 'Set {target} seconds remaining to {value}', text: '{target}.CountsDown.secondsRemaining = {value}',
    params: [obj({ kinds: BEHAVIOURS.countsDown.suits, behaviour: 'countsDown' }), expr('value', '30')],
    help: 'Changes how long its CountsDown behaviour has to go. At 0 it finishes. Above 0 it counts again, if it’s switched on.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.setSecondsRemaining(inst, num(rt.evalExpr(p.value, c)))),
  },
  setCountsDown: switchFor('countsDown', 'counting down {target}', 'the time stops where it is.'),
  setChosen: {
    category: 'Object', label: 'Make {target} {state}', text: '{target}.OneChosen.chosen = {state}',
    params: [obj({ kinds: BEHAVIOURS.oneChosen.suits, behaviour: 'oneChosen' }), CHOSEN],
    help: 'Chooses one for the person, or clears their choice, such as for the next question. Its clicked event doesn’t run.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.choose(inst, p.state !== 'off')),
  },
  setOneChosen: switchFor('oneChosen', 'choosing {target}', 'what’s chosen stays chosen, and people can’t change it.'),
  setMovesWithKeys: switchFor('movesWithKeys', 'moving {target} with keys', 'the keys don’t move it.'),
  setStaysInside: switchFor('staysInside', 'keeping {target} inside', 'it can go past the edges.'),
  setSnapsToGrid: switchFor('snapsToGrid', 'snapping {target}', 'it can land anywhere, and keys move it smoothly.'),
  setFlipped: {
    category: 'Object', label: 'Make {target} {state}', text: '{target}.Flips.flipped = {state}',
    params: [obj({ kinds: BEHAVIOURS.flips.suits, behaviour: 'flips' }), FLIPPED],
    help: 'Turns it to the back, or to the front again, such as for the next card. Its clicked event doesn’t run.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.flip(inst, p.state !== 'off')),
  },
  setBack: {
    category: 'Object', label: 'Set {target} back to {value}', text: '{target}.Flips.back = {value}',
    params: [obj({ kinds: ['button', 'text'], behaviour: 'flips' }), expr('value', '"Answer"')],
    help: 'Changes the words on its back. Set its text to change the front.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.setBack(inst, fmt(rt.evalExpr(p.value, c)))),
  },
  setFlips: switchFor('flips', 'flipping {target}', 'it stays on the side it’s showing.'),
  setMustBeFilledIn: switchFor('mustBeFilledIn', 'needing {target}', 'it can be left empty.'),
  setHasBlanks: switchFor('hasBlanks', 'filling in blanks in {target}', 'it’s an ordinary box, and the brackets show.'),
  setPrintedPage: switchFor('printedPage', 'the printed page of {target}', 'it prints with only the app’s name round it, and nothing left out.'),
  setReorders: switchFor('reorders', 'reordering {target}', 'the rows stay in the order they’re in.'),
  setChecksForm: switchFor('checksForm', 'checking {target}’s form', 'the boxes aren’t checked, and its form always passes.'),
  setFormPassed: {
    category: 'Object', label: 'Say {target}’s form {state}', text: '{target}.ChecksForm.passed = {state}',
    params: [obj({ kinds: BEHAVIOURS.checksForm.suits, behaviour: 'checksForm' }), { ...PASSED, default: 'off' }],
    help: 'For a check of your own, such as a name that’s already taken. Put it under the button’s clicked event, with a message that says why. When the form didn’t pass, Saves a form doesn’t save it.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.setFormPassed(inst, p.state !== 'off')),
  },
  setOpensForm: switchFor('opensForm', 'opening a form with {target}', 'tapping it doesn’t open the form.'),
  setSavesForm: switchFor('savesForm', 'saving with {target}', 'pressing it doesn’t save anything.'),
  setRemovesRow: switchFor('removesRow', 'removing with {target}', 'pressing it doesn’t remove anything.'),
  createCopy: {
    category: 'Object', label: 'Create copy of {target} at {x}, {y}', text: 'Create {target} at {x}, {y}',
    params: [obj(), expr('x', '0'), expr('y', '0')],
    help: 'Makes a new copy (instance) of this object at (x, y) and picks it, so the next actions set its text, colour or variables.',
    run: (rt, ctx, p) => rt.createCopy(ctx, p.target, num(rt.evalExpr(p.x, ctx)), num(rt.evalExpr(p.y, ctx))),
  },
  createCopyWithContents: {
    category: 'Object', label: 'Copy {target} with contents at {x}, {y}', text: 'Create {target} at {x}, {y}: contents = true', was: ['Create {target} with contents at {x}, {y}'],
    params: [obj({ kinds: ['container', 'tabs'] }), expr('x', '0'), expr('y', '0')],
    help: 'Copies a Container or Tabs and its designed contents. Subsequent actions can configure the new copies.',
    run: (rt, ctx, p) => rt.createCopy(ctx, p.target, num(rt.evalExpr(p.x, ctx)), num(rt.evalExpr(p.y, ctx)), true),
  },
  destroy: {
    category: 'Object', label: 'Destroy {target}', text: 'Destroy {target}',
    params: [obj()],
    help: 'Removes the picked copy (or copies) from the screen while the app runs.',
    run: (rt, ctx, p) => rt.destroy(ctx, p.target),
  },
  filterView: {
    category: 'Object', label: 'Filter {target} where {field} {op} {value}', text: 'Filter {target} by {field} {op} {value}', was: ['Filter {target}: {field} {op} {value}'],
    params: [
      obj({ kinds: ['table', 'repeater', 'gallery', 'map', 'calendar', 'list', 'chart', 'codebox', 'pdf'] }),
      expr('field', '"any"'),
      { name: 'op', type: 'filterOp' },
      expr('value', '""'),
    ],
    help: 'Shows only matching rows without changing the table. Filters stack across fields (AND); pass a list of values to match any (OR), or "" to clear.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) =>
      rt.setFilter(inst, rt.evalExpr(p.field, c), p.op, rt.evalExpr(p.value, c))),
  },
  setInst: {
    category: 'Object', label: 'Set {target} {var} to {value}', text: '{target}.{var} = {value}',
    params: [obj(), { name: 'var', type: 'instVar' }, expr()],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.setInstVar(inst, p.var, rt.evalExpr(p.value, c))),
  },
  addToInst: {
    category: 'Object', label: 'Add {value} to {target} {var}', text: '{target}.{var} += {value}',
    params: [expr(), obj(), { name: 'var', type: 'instVar' }],
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) =>
      rt.setInstVar(inst, p.var, num(rt.instVar(inst, p.var)) + num(rt.evalExpr(p.value, c)))),
  },
  // before setVar: when neither reads, a line in a function is taken as this one
  nameValue: {
    category: 'Functions', label: 'Name a value {name} = {value}', text: '{name} = {value}',
    params: [{ name: 'name', type: 'newName' }, expr()],
    help: 'Only inside a function. Works something out and gives it a name, so the lines below can use it. It lasts until the function ends, and nothing outside can see it. For something the app should remember, use a variable.',
    run: (rt, ctx, p) => rt.nameValue(ctx, p.name, rt.evalExpr(p.value, ctx)),
  },
  setVar: {
    category: 'Variables', label: 'Set variable {var} to {value}', text: '{var} = {value}',
    params: [{ name: 'var', type: 'variable' }, expr()],
    run: (rt, ctx, p) => rt.setVar(p.var, rt.evalExpr(p.value, ctx)),
  },
  addTo: {
    category: 'Variables', label: 'Add {value} to variable {var}', text: '{var} += {value}',
    params: [expr(), { name: 'var', type: 'variable' }],
    run: (rt, ctx, p) => rt.setVar(p.var, num(rt.getVar(p.var)) + num(rt.evalExpr(p.value, ctx))),
  },
  subtractFrom: {
    category: 'Variables', label: 'Subtract {value} from variable {var}', text: '{var} -= {value}',
    params: [expr(), { name: 'var', type: 'variable' }],
    run: (rt, ctx, p) => rt.setVar(p.var, num(rt.getVar(p.var)) - num(rt.evalExpr(p.value, ctx))),
  },
  resetVars: {
    category: 'Variables', label: 'Reset variables', text: 'Reset variables', params: [],
    help: 'Puts every variable and list back to how it started, such as for a New game button. Tables stay as they are, and so does anything remembered between visits.',
    run: (rt) => rt.resetVariables(),
  },
  listAdd: {
    category: 'Lists', label: 'Add {value} to the end of list {list}', text: 'Add {value} to {list}',
    params: [expr(), { name: 'list', type: 'list' }],
    run: (rt, ctx, p) => rt.listChange(p.list, (l) => l.push(rt.evalExpr(p.value, ctx))),
  },
  listRemoveAt: {
    category: 'Lists', label: 'Remove item {index} from list {list}', text: 'Remove {list}[{index}]',
    params: [expr('index', '0'), { name: 'list', type: 'list' }],
    run: (rt, ctx, p) => { const i = num(rt.evalExpr(p.index, ctx)); rt.listChange(p.list, (l) => { rt.checkIndex(l, i, p.list); l.splice(i, 1); }); rt.removedHere(ctx, p.list, p.index, i); },
  },
  listRemoveValue: {
    category: 'Lists', label: 'Remove {value} from list {list}', text: 'Remove {value} from {list}',
    params: [expr(), { name: 'list', type: 'list' }],
    run: (rt, ctx, p) => { const v = rt.evalExpr(p.value, ctx); rt.listChange(p.list, (l) => { const i = l.findIndex((x) => compare(x, '=', v)); if (i >= 0) l.splice(i, 1); }); },
  },
  listSet: {
    category: 'Lists', label: 'Set item {index} of list {list} to {value}', text: '{list}[{index}] = {value}',
    params: [expr('index', '0'), { name: 'list', type: 'list' }, expr()],
    run: (rt, ctx, p) => { const i = num(rt.evalExpr(p.index, ctx)); const v = rt.evalExpr(p.value, ctx); rt.listChange(p.list, (l) => { rt.checkIndex(l, i, p.list); l[i] = v; }); },
  },
  listSet2D: {
    category: 'Lists', label: 'Set cell {row}, {col} of list {list} to {value}', text: '{list}[{row}][{col}] = {value}',
    params: [expr('row', '0'), expr('col', '0'), { name: 'list', type: 'list' }, expr('value', '1')],
    help: 'Sets one cell in a 2D list (list of lists), like Grid[0][2] = 1.',
    run: (rt, ctx, p) => {
      const r = num(rt.evalExpr(p.row, ctx));
      const c = num(rt.evalExpr(p.col, ctx));
      const v = rt.evalExpr(p.value, ctx);
      rt.listChange(p.list, (l) => {
        rt.checkIndex(l, r, p.list);
        if (!Array.isArray(l[r])) throw new ExprError(`${p.list}[${r}] is not a list (make ${p.list} a 2D list first)`);
        rt.checkIndex(l[r], c, `${p.list}[${r}]`);
        l[r][c] = v;
      });
    },
  },
  listClear: {
    category: 'Lists', label: 'Clear list {list}', text: 'Clear {list}',
    params: [{ name: 'list', type: 'list' }],
    run: (rt, ctx, p) => rt.listChange(p.list, (l) => { l.length = 0; }),
  },
  listSort: {
    category: 'Lists', label: 'Sort list {list} {dir}', text: 'Sort {list}{dir}',
    params: [{ name: 'list', type: 'list' }, { name: 'dir', type: 'sortdir' }],
    help: 'Puts the items in order: numbers by size, text A to Z (capitals make no difference).',
    run: (rt, ctx, p) => rt.sortList(p.list, p.dir),
  },
  listShuffle: {
    category: 'Lists', label: 'Shuffle list {list}', text: 'Shuffle {list}',
    params: [{ name: 'list', type: 'list' }],
    help: 'Puts the items in a new random order. Nothing is added, lost or repeated.',
    run: (rt, ctx, p) => rt.listChange(p.list, (l) => rt.shuffle(l)),
  },
  listSetAll: {
    category: 'Lists', label: 'Set list {list} to {value}', text: '{list} = {value}',
    params: [{ name: 'list', type: 'list' }, expr('value', '["a", "b"]')],
    help: 'Replaces every item in the list at once, e.g. [0, 0, 4, 4] or split("a, b, c", ",").',
    run: (rt, ctx, p) => {
      const v = rt.evalExpr(p.value, ctx);
      if (!Array.isArray(v)) throw new ExprError('Set list needs a list, like [1, 2, 3] or split("a,b", ",")');
      rt.listChange(p.list, (l) => { l.splice(0, l.length, ...v); });
    },
  },
  tableAdd: {
    category: 'Tables', label: 'Add a row to table {table}: {values}', text: 'Add row to {table}: {values}',
    params: [{ name: 'table', type: 'table' }, { name: 'values', type: 'fields' }],
    run: (rt, ctx, p) => {
      const row = {};
      for (const f of rt.fieldsOf(p.table)) {
        if (f.computed && !String(p.values?.[f.name] ?? '').trim()) { row[f.name] = null; continue; } // it works out its own
        const src = p.values?.[f.name]; // a number field left out starts at 0, as it always has. One given an empty box is a blank
        row[f.name] = rt.toField(p.table, f.name, src == null || String(src).trim() === '' ? (f.type === 'number' ? 0 : f.type === 'list' ? [] : '') : rt.evalExpr(src, ctx));
      }
      rt.tableChange(p.table, (t) => t.push(row));
    },
  },
  tableSet: {
    category: 'Tables', label: 'Set {field} of row {index} in table {table} to {value}', text: '{table}[{index}].{field} = {value}',
    params: [{ name: 'field', type: 'field' }, expr('index', '0'), { name: 'table', type: 'table' }, expr()],
    run: (rt, ctx, p) => {
      const i = num(rt.evalExpr(p.index, ctx));
      const v = rt.toField(p.table, p.field, rt.evalExpr(p.value, ctx));
      rt.tableChange(p.table, (t) => { rt.checkRow(t, i, p.table); t[i] = { ...t[i], [p.field]: v }; });
    },
  },
  tableAddTo: {
    category: 'Tables', label: 'Add {value} to {field} of row {index} in table {table}', text: '{table}[{index}].{field} += {value}',
    params: [expr(), { name: 'field', type: 'field' }, expr('index', '0'), { name: 'table', type: 'table' }],
    run: (rt, ctx, p) => {
      const i = num(rt.evalExpr(p.index, ctx));
      const delta = num(rt.evalExpr(p.value, ctx));
      rt.tableChange(p.table, (t) => {
        rt.checkRow(t, i, p.table);
        const cur = num(t[i][p.field]);
        t[i] = { ...t[i], [p.field]: rt.toField(p.table, p.field, cur + delta) };
      });
    },
  },
  tableRemove: {
    category: 'Tables', label: 'Remove row {index} from table {table}', text: 'Remove {table}[{index}]',
    params: [expr('index', '0'), { name: 'table', type: 'table' }],
    run: (rt, ctx, p) => { const i = num(rt.evalExpr(p.index, ctx)); rt.tableChange(p.table, (t) => { rt.checkRow(t, i, p.table); t.splice(i, 1); }); rt.removedHere(ctx, p.table, p.index, i); },
  },
  tableRemoveWhere: {
    category: 'Tables', label: 'Remove rows from table {table} where {field} {op} {value}', text: 'Remove rows from {table} where row.{field} {op} {value}',
    params: [{ name: 'table', type: 'table' }, { name: 'field', type: 'field' }, { name: 'op', type: 'operator' }, expr('value', '""')],
    help: 'Removes every row that matches, all at once. In the value, row is the row being looked at. A blank is never less or more than anything, so rows with no date stay.',
    run: (rt, ctx, p) => {
      const goes = (row, index) => {
        const value = rt.evalExpr(p.value, { ...ctx, loop: [...ctx.loop, { kind: 'row', item: row, index }] });
        const blank = (v) => v === null || v === '';
        if (p.op !== '=' && p.op !== '≠' && (blank(row[p.field]) || blank(value))) return false;
        return compare(row[p.field] ?? null, p.op, value);
      };
      // which ones first, then all of them together, so a mistake part-way removes none
      const out = new Set(rt.tableOf(p.table).filter(goes));
      if (out.size) rt.tableChange(p.table, (t) => { t.splice(0, t.length, ...t.filter((r) => !out.has(r))); });
    },
  },
  tableClear: {
    category: 'Tables', label: 'Clear table {table}', text: 'Clear {table}',
    params: [{ name: 'table', type: 'table' }],
    run: (rt, ctx, p) => rt.tableChange(p.table, (t) => { t.length = 0; }),
  },
  tableSort: {
    category: 'Tables', label: 'Sort table {table} by {field} {dir}', text: 'Sort {table} by {field}{dir}', was: ['Sort {table} by {field}{dir}'],
    params: [{ name: 'table', type: 'table' }, { name: 'field', type: 'field' }, { name: 'dir', type: 'sortdir' }],
    run: (rt, ctx, p) => rt.sortTable(p.table, p.field, p.dir),
  },
  tableShuffle: {
    category: 'Tables', label: 'Shuffle table {table}', text: 'Shuffle {table}',
    params: [{ name: 'table', type: 'table' }],
    help: 'Puts the rows in a new random order. Nothing is added, lost or repeated.',
    run: (rt, ctx, p) => rt.shuffleTable(p.table),
  },
  refreshTable: {
    category: 'Tables', label: 'Refresh {table}', text: 'Refresh {table}',
    params: [{ name: 'table', type: 'table', online: true }],
    help: 'Gets the rows from the Google Sheet or Supabase again. When they arrive, "has loaded" runs. A search and a sort stay on.',
    run: (rt, ctx, p) => rt.refreshTable(p.table),
  },
  openForm: {
    category: 'Tables', label: 'Open the form for {table}', text: 'Open form for {table}', was: ['Open the form for {table}'],
    params: [{ name: 'table', type: 'table', sheet: true }],
    help: 'Opens the Google Form people send new rows in with, in a new browser tab.',
    run: (rt, ctx, p) => rt.openForm(p.table),
  },
  openSheet: {
    category: 'Tables', label: 'Open the sheet for {table}', text: 'Open sheet for {table}', was: ['Open the sheet for {table}'],
    params: [{ name: 'table', type: 'table', sheet: true }],
    help: 'Opens the Google Sheet its rows come from, in a new browser tab. People you’ve made editors can change it there.',
    run: (rt, ctx, p) => rt.openSheet(p.table),
  },
  callFunction: {
    category: 'Functions', label: 'Call {fn} {args}', text: '{fn}({args})',
    params: [{ name: 'fn', type: 'function' }, { name: 'args', type: 'args' }],
    help: 'Runs the function\'s actions now, then carries on with this event. Each value you give is a parameter: a plain name inside the function. Code in Python or JavaScript takes a moment, so use its answer under "finished".',
    run: (rt, ctx, p) => rt.callFunction(p.fn, rt.argValues(p.fn, p.args, ctx), ctx),
  },
  setReturn: {
    category: 'Functions', label: 'Set return value to {value}', text: 'Return {value}',
    params: [expr()],
    help: 'Only inside a function. Gives back the value and ends the function there, as return does in code: nothing after it runs. The value is what the function gives back when it is used in a value box, like Total(price, qty).',
    run: (rt, ctx, p) => rt.setReturn(ctx, rt.evalExpr(p.value, ctx)),
  },
  goToScreen: {
    category: 'Screen', label: 'Go to screen {screen}', text: 'Go to {screen}',
    params: [{ name: 'screen', type: 'screen' }],
    run: (rt, ctx, p) => rt.goTo(p.screen),
  },
  goBack: {
    category: 'Screen', label: 'Go back', text: 'Go back',
    params: [],
    help: 'Goes to the screen the person was on before this one. On the first screen there is nowhere to go back to, so nothing happens.',
    run: (rt) => rt.goBack(),
  },
  showToast: {
    category: 'System', label: 'Show toast {message}', text: 'Toast {message}',
    params: [expr('message', '"Saved"')],
    help: 'Shows a brief status banner at the bottom of the app for a few seconds.',
    run: (rt, ctx, p) => rt.toast(fmt(rt.evalExpr(p.message, ctx))),
  },
  askConfirm: {
    category: 'System', label: 'Ask confirm {message} as {tag}', text: 'Confirm {tag}: message = {message}', was: ['Confirm {tag}: {message}'],
    params: [expr('tag', '"ok"'), expr('message', '"Are you sure?"')],
    help: 'Shows an OK / Cancel dialog. If the user clicks OK, "Dialog ... is confirmed" runs.',
    run: (rt, ctx, p) => rt.askConfirm(fmt(rt.evalExpr(p.tag, ctx)), fmt(rt.evalExpr(p.message, ctx))),
  },
  askInput: {
    category: 'System', label: 'Ask input {message} as {tag}', text: 'Prompt {tag}: message = {message}', was: ['Prompt {tag}: {message}'],
    params: [expr('tag', '"note"'), expr('message', '"Enter details:"')],
    help: 'Shows a dialog with a text box. If the user clicks OK, "Dialog ... is confirmed" runs and Dialog.value holds what they typed.',
    run: (rt, ctx, p) => rt.askInput(fmt(rt.evalExpr(p.tag, ctx)), fmt(rt.evalExpr(p.message, ctx))),
  },
  copyPrompt: {
    category: 'Tables', label: 'Copy a prompt for table {table} {options}', text: 'Copy prompt for {table}: {options}',
    params: [{ name: 'table', type: 'table' }, options({
      ask: 'What you want the AI to do, in your own words.',
      using: 'The tables to send with it, like "questions, pages". Leave out anything private.',
      columns: 'The columns the AI fills in, like "code, mark". Empty: all of them, except pictures and sounds.',
    })],
    help: 'Copies a prompt for the person to paste into their own AI chat. It has what you ask, the rows of the tables you name, and how to answer so Paste answer can read it. The app itself sends nothing.',
    run: (rt, ctx, p) => { const of = (n) => (given(p.options?.[n]) ? fmt(rt.evalExpr(p.options[n], ctx)) : ''); rt.copyPrompt(p.table, { ask: of('ask'), using: of('using'), columns: of('columns') }); },
  },
  pasteAnswer: {
    category: 'Tables', label: 'Paste an answer to table {table} {options}', text: 'Paste answer to {table}: {options}',
    params: [{ name: 'table', type: 'table' }, options({ match: 'The columns that say which row an answer is for, like "code". A row that\u2019s already there is filled in, not added again. Empty: every row is added.' })],
    help: 'Opens a box to paste the AI\u2019s answer into. It shows the rows it found, or what\u2019s wrong and what to tell the AI. Nothing goes in the table until the person says so.',
    run: (rt, ctx, p) => rt.pasteAnswer(p.table, { match: given(p.options?.match) ? fmt(rt.evalExpr(p.options.match, ctx)) : '' }),
  },
  importCsv: {
    category: 'Export', label: 'Open a CSV file into table {table} {options}', text: 'Import CSV to {table}: {options}',
    params: [{ name: 'table', type: 'table' }, options({ match: 'The columns that say which row is which, like "code". A row that\u2019s already there is filled in, not added again. Empty: every row is added.' })],
    help: 'The person chooses a CSV file, such as one saved from a spreadsheet. Its first line is the column names. They see the rows, or what\u2019s wrong, before anything goes in the table.',
    run: (rt, ctx, p) => rt.importCsv(p.table, { match: given(p.options?.match) ? fmt(rt.evalExpr(p.options.match, ctx)) : '' }),
  },
  importAnswers: {
    category: 'Tables', label: 'Get new form answers for table {table} {options}', text: 'Import form answers to {table}: {options}',
    params: [{ name: 'table', type: 'table' }, options({ extra: 'The column for answers to any question the table has no column for, like "notes".' })],
    help: 'Adds the answers people have sent with a Google Form, once each. Whoever uses the app signs in to Google and picks the sheet the form fills in. Name a text column timestamp, and the rest after the form\u2019s questions: howManyPeople for "How many people?"',
    run: (rt, ctx, p) => rt.importAnswers(p.table, { extra: given(p.options?.extra) ? fmt(rt.evalExpr(p.options.extra, ctx)).trim() : '' }),
  },
  importText: {
    category: 'Export', label: 'Open a text file into {target}', text: 'Import text to {target}',
    params: [obj({ kinds: ['input'] })],
    help: 'The person chooses a text file, and its words go in the box. Use a box that takes a long answer.',
    run: (rt, ctx, p) => { const boxes = []; rt.each(ctx, p.target, (inst) => boxes.push(inst)); if (boxes.length) rt.importText(boxes[0]); },
  },
  importData: {
    category: 'Tables', label: 'Get website data for table {table} {options}', text: 'Import data to {table}: {options}',
    params: [{ name: 'table', type: 'table' }, options(WEB_OPTIONS, { from: () => SERVICE_NAMES })],
    help: 'Asks a free website, and puts its rows in the table in place of the ones there. A column is filled in when its name is one the website gives.',
    run: (rt, ctx, p) => rt.importData(p.table, Object.fromEntries(Object.entries(p.options || {}).filter(([, v]) => given(v)).map(([k, v]) => [k, rt.evalExpr(v, ctx)]))),
  },
  findLocation: {
    category: 'System', label: 'Find where this device is', text: 'Find location', params: [],
    help: 'The browser asks the person first. "Location found" runs if they say yes. If not, the app tells them why, so give another way too, such as tapping the map.',
    run: (rt) => rt.findLocation(),
  },
  runBox: {
    category: 'Object', label: 'Run the code in {target}', text: 'Run {target}',
    params: [obj({ kinds: ['codebox'] })],
    help: 'The same as pressing Run in the Code box. What happened comes a moment later, under "finished" or "failed".',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst) => rt.runBox(inst)),
  },
  centreMap: {
    category: 'Object', label: 'Centre {target} {options}', text: 'Centre {target}: {options}',
    params: [obj({ kinds: ['map'] }), options({ lat: 'The middle of the map, with lon.', lon: 'The middle of the map, with lat.', zoom: 'How close: 1 is the world, 12 a town, 17 a street.' })],
    help: 'Moves the map. With nothing filled in, it shows every pin.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => { const of = (n) => (given(p.options?.[n]) ? rt.evalExpr(p.options[n], c) : null); rt.centreMap(inst, { lat: of('lat'), lon: of('lon'), zoom: of('zoom') }); }),
  },
  openPdf: {
    category: 'Object', label: 'Open PDF {file} in {target}', text: 'Open PDF {target} with {file}',
    params: [obj({ kinds: ['pdf'] }), expr('file', '"plan"')],
    help: 'Shows another PDF in this viewer: an uploaded PDF name, a media: reference from a table cell, or an https:// link.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.openPdf(inst, fmt(rt.evalExpr(p.file, c)))),
  },
  gotoPdfMark: {
    category: 'Object', label: 'Show mark for row {row} in {target}', text: 'Show mark {target} at {row}',
    params: [obj({ kinds: ['pdf'] }), expr('row', '0')],
    help: 'Jumps the PDF to that row’s page and highlights its mark. Give it the row, such as JobTable.clickedItem, or its position in the table (starting from 0). If the row has its own PDF in a file column, that PDF opens.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => { const row = rt.evalExpr(p.row, c); rt.gotoPdfMark(inst, isRecord(row) ? row : num(row)); }),
  },
  sayAloud: {
    category: 'System', label: 'Say {words} {options}', text: 'Say {words}: {options}',
    params: [expr('words', '"Hello!"'), options({ language: 'A language code, like "fr" or "en-AU". Empty: the device\u2019s own.', speed: 'From 0.5 (slow) to 2 (fast). Empty: 1.', controls: 'true shows Pause and Stop while it reads.' })],
    help: 'Reads the words aloud with one of the device\u2019s own voices. Two in a row are read one after the other.',
    run: (rt, ctx, p) => { const of = (n) => (given(p.options?.[n]) ? rt.evalExpr(p.options[n], ctx) : null); rt.sayAloud(fmt(rt.evalExpr(p.words, ctx)), { language: of('language') == null ? '' : fmt(of('language')), speed: of('speed') == null ? 1 : num(of('speed')), controls: of('controls') === true }); },
  },
  stopSpeech: {
    category: 'System', label: 'Stop reading aloud', text: 'Stop speech', params: [],
    help: 'Stops what Say is reading, and anything waiting after it.',
    run: (rt) => rt.stopSpeech(),
  },
  pauseSpeech: {
    category: 'System', label: 'Pause reading aloud', text: 'Pause speech', params: [],
    help: 'Pauses what Say is reading. Resume speech carries on. For buttons that do this by themselves, give Say controls = true.',
    run: (rt) => rt.pauseSpeech(),
  },
  resumeSpeech: {
    category: 'System', label: 'Carry on reading aloud', text: 'Resume speech', params: [],
    help: 'Carries on after Pause speech, from the start of the sentence it was in.',
    run: (rt) => rt.resumeSpeech(),
  },
  listenFor: {
    category: 'Object', label: 'Type what\u2019s said into {target} {options}', text: 'Listen for {target}: {options}',
    params: [obj({ kinds: ['input'] }), options({ language: 'The language they\u2019ll speak, like "fr" or "en-AU". Empty: the device\u2019s own.' })],
    help: 'Types what the person says into the box, until they stop. Not every browser can, and many send the sound to the browser\u2019s maker, so the app says so first. People can always type instead.',
    run: (rt, ctx, p) => { const boxes = []; rt.each(ctx, p.target, (inst) => boxes.push(inst)); if (boxes.length) rt.listenFor(boxes[0], given(p.options?.language) ? fmt(rt.evalExpr(p.options.language, ctx)) : ''); },
  },
  importPictures: {
    category: 'Export', label: 'Add chosen pictures to table {table}: {values}', text: 'Import pictures to {table}: {values}',
    params: [{ name: 'table', type: 'table' }, { name: 'values', type: 'fields' }],
    help: 'The person chooses any number of pictures, and each gets a row, in order of file name. They go in the table\u2019s first picture column. In the other values, index is the row\u2019s place, from 0.',
    run: (rt, ctx, p) => rt.importPictures(p.table, p.values),
  },
  exportPictures: {
    category: 'Export', label: 'Download the pictures from table {table} {options}', text: 'Export pictures from {table}: {options}',
    params: [{ name: 'table', type: 'table' }, options({ as: '"PDF" for one file with a page for each picture, or "zip" for separate files. Empty: "zip".' }, { as: () => ['PDF', 'zip'] })],
    help: 'Downloads every picture in the table\u2019s first picture column. Each is named by its row\u2019s first column, or numbered if two are the same.',
    run: (rt, ctx, p) => rt.exportPictures(p.table, given(p.options?.as) ? fmt(rt.evalExpr(p.options.as, ctx)) : ''),
  },
  exportCsv: {
    category: 'Export', label: 'Download table {table} as CSV', text: 'Export CSV {table}',
    params: [{ name: 'table', type: 'table' }],
    help: 'Downloads the table as a .csv spreadsheet file.',
    run: (rt, ctx, p) => rt.exportCsv(p.table),
  },
  exportXlsx: {
    category: 'Export', label: 'Download tables {tables} as Excel', text: 'Export Excel {tables}',
    params: [expr('tables', '"Table1"')],
    help: 'One table name or a comma-separated list of table names (each becomes a sheet in the .xlsx workbook).',
    run: (rt, ctx, p) => rt.exportXlsx(fmt(rt.evalExpr(p.tables, ctx))),
  },
  exportBackup: {
    category: 'Export', label: 'Download backup (.json)', text: 'Export backup',
    params: [],
    help: 'Downloads a JSON backup of all remembered tables and variables, with their pictures and recordings.',
    run: (rt) => rt.exportBackup(),
  },
  importBackup: {
    category: 'Export', label: 'Restore backup (.json)', text: 'Import backup',
    params: [],
    help: 'Opens a file picker to restore a JSON backup (replaces remembered tables and variables after confirmation, then runs "Backup is restored").',
    run: (rt) => rt.importBackup(),
  },
  printTable: {
    category: 'Export', label: 'Print table {table} {options}', text: 'Print {table}: {options}',
    params: [{ name: 'table', type: 'table' }, options(PRINT_SETTINGS)],
    help: 'Opens the table ready to print or save as a PDF. With a title, from, to and totals it\u2019s an invoice, a quote or a receipt.',
    run: (rt, ctx, p) => rt.printTable(p.table, printSettings(rt, ctx, p)),
  },
  printShown: {
    category: 'Object', label: 'Print the rows {target} shows {options}', says: 'Print what {target} shows {options}', text: 'Print {target}: {options}',
    params: [obj({ kinds: ['table', 'repeater', 'list', 'container'] }), options(PRINT_SETTINGS)],
    help: 'Prints only the rows a Table, Cards or List is showing, so a filtered one prints one customer\u2019s lines. A Container prints everything in it as one page: words, answers, tables, photos and charts, laid out as they are on the screen. Set the title, the logo and what’s on the page in Design, with its Printed page behaviour.',
    run: (rt, ctx, p) => rt.each(ctx, p.target, (inst, c) => rt.printShown(inst, printSettings(rt, c, p))),
  },
};

const clampTo = (inst, n) => inst.kind === 'progress' ? Math.max(0, Math.min(tabNames(inst.props.steps).length || inst.props.max, n || 0)) : inst.kind === 'lineargraph' ? (Number.isFinite(n) ? Math.max(-5, Math.min(5, n)) : inst.props.value) : Math.max(inst.props.min, Math.min(inst.props.max, n));

function num(v) {
  if (v === null) return 0; // a blank number
  if (typeof v !== 'number') throw new ExprError(`Adding needs numbers, but this is ${typeof v === 'string' ? `text: "${v}"` : 'not a number'}. Turn text into a number first: int(...) for whole numbers, float(...) for decimals like 2.50.`);
  return v;
}

// ---- helpers used by the editor ----

// App Builder's catalog as event-core takes it (README › What a tool provides)
// Actions that joined another one. Never offered, but their lines still read (event-text-read.js), and an app or a lesson
// that has one gets the action it became.
export const JOINED = {
  playInstrument: { // into Play note, 2.31.0
    params: [expr('instrument'), expr('note'), expr('seconds')],
    was: ['Play instrument {instrument} note {note} for {seconds}', 'Play {instrument} note {note} for {seconds} seconds'],
    now: 'playNote', change: ({ instrument, note, seconds }) => ({ note, seconds, options: { instrument } }),
  },
  playMidiDrum: { // into Play drum, 2.31.0
    params: [expr('note'), expr('kit'), expr('velocity')],
    was: ['Hit MIDI.drum: note = {note}, kit = {kit}, velocity = {velocity}', 'Hit MIDI drum {note} with kit {kit} at velocity {velocity}'],
    now: 'playDrum', change: ({ note, kit, velocity }) => ({ drum: note, options: { kit, velocity } }),
  },
};
const joinedOne = (type) => (Object.hasOwn(JOINED, type) ? JOINED[type] : null);
export const actionNow = (type) => joinedOne(type)?.now ?? type; // an action's id today
export function itemNow(item) {
  const old = joinedOne(item?.type);
  if (!old) return item;
  const { type, ...rest } = item, extra = Object.fromEntries(Object.entries(rest).filter(([k]) => !old.params.some((p) => p.name === k)));
  return { type: old.now, ...old.change(rest), ...extra };
}
// ... for every action of a saved app
export function joinActions(project) {
  const walk = (events) => { for (const ev of events || []) { if (Array.isArray(ev.actions)) ev.actions = ev.actions.map(itemNow); walk(ev.children); } };
  for (const s of [...(project.screens || []), project.allScreens, ...(project.functions || [])]) walk(s?.events);
}

export const CATALOG = { conditions: CONDITIONS, actions: ACTIONS };
export const entryFor = (kind, type) => entryIn(CATALOG, kind, type);

// The tables a block can use. The online blocks need one whose rows come from elsewhere (own: a person's own rows in Supabase); adding or
// changing rows needs one that doesn't read a sheet.
const CHANGES_ROWS = new Set(['tableAdd', 'tableSet', 'tableAddTo', 'tableRemove', 'tableRemoveWhere', 'tableClear', 'pasteAnswer', 'importPictures', 'importCsv', 'importData', 'importAnswers'].map((id) => ACTIONS[id]));
export function tablesFor(entry, prm, scope) {
  const online = scope.onlineTables || [], sheets = scope.sheetTables || [];
  if (prm.sheet) return sheets;
  if (prm.own) return online.filter((t) => !sheets.includes(t));
  if (prm.online) return online;
  return (scope.tables || []).filter((t) => !CHANGES_ROWS.has(entry) || !sheets.includes(t));
}

// The variables or columns a block can name: one that sets a value leaves out the computed ones, which set themselves
const setsColumn = (entry) => ['tableSet', 'tableAddTo', 'tableAdd', 'importPictures'].some((id) => ACTIONS[id] === entry);
export const variablesFor = (entry, scope) => (scope.variables || []).filter((v) => !entry.run || !scope.computed?.has(v));
export const columnsFor = (entry, table, scope) => (scope.tableFields?.[table] || []).filter((f) => !setsColumn(entry) || !scope.computed?.has(`${table}.${f}`));

// scope = { objects: [{name, kind, vars:[names]}], variables:[names], screens:[{id,name}] }
// preset: params already chosen
export function defaultParams(entry, scope, preset = {}) {
  const out = { ...preset };
  for (const prm of entry.params) {
    if (prm.name in preset) continue;
    switch (prm.type) {
      case 'object': {
        const fit = scope.objects.filter((o) => objectFits(o, prm));
        // the second object of two: where the first one is dropped, if that's been said, or else any other object
        const first = prm.not && scope.objects.find((o) => o.name === out[prm.not]);
        const best = first && (fit.find((o) => o.name === first.dropOn) || fit.find((o) => o !== first));
        out[prm.name] = (best || fit[0])?.name ?? '';
        break;
      }
      case 'variable': out[prm.name] = variablesFor(entry, scope)[0] ?? ''; break;
      case 'list': out[prm.name] = scope.lists?.[0] ?? ''; break;
      case 'table': out[prm.name] = tablesFor(entry, prm, scope)[0] ?? ''; break;
      case 'field': out[prm.name] = ''; break; // filled in below, once the table is known
      case 'fields': case 'args': out[prm.name] = {}; break;
      case 'function': out[prm.name] = scope.functions?.[0]?.name ?? ''; break;
      case 'code': out[prm.name] = scope.codes?.[0] ?? ''; break;
      case 'sortdir': out[prm.name] = 'up'; break;
      case 'instVar': {
        const t = entry.params.find((x) => x.type === 'object');
        const o = scope.objects.find((x) => x.name === out[t?.name]);
        out[prm.name] = o?.vars[0] ?? '';
        break;
      }
      case 'newName': out[prm.name] = ''; break;
      case 'operator': out[prm.name] = '='; break;
      case 'screen': out[prm.name] = scope.screens[0]?.id ?? ''; break;
      case 'showhide': out[prm.name] = 'show'; break;
      case 'enable': out[prm.name] = 'disable'; break;
      case 'onoff': out[prm.name] = 'on'; break;
      case 'key': out[prm.name] = 'Enter'; break;
      case 'message': { // the first name the first Embed lists
        const t = entry.params.find((x) => x.type === 'object');
        const o = scope.objects.find((x) => x.name === out[t?.name]);
        out[prm.name] = o?.[prm.list]?.[0] ?? '';
        break;
      }
      case 'posSize': out[prm.name] = 'w'; break;
      case 'filterOp': out[prm.name] = '='; break;
      case 'picture': out[prm.name] = scope.pictures?.[0] ?? 'star'; break;
      case 'sound': out[prm.name] = scope.sounds?.[0] ?? 'chime'; break;
      default: {
        let d = prm.default ?? '';
        if (d.startsWith('LIST.')) { // the clicked item of the first List or Table: Results.clickedItem.picture
          const list = scope.objects.find((o) => o.kind === 'list' || o.kind === 'table' || o.kind === 'repeater' || o.kind === 'gallery' || o.kind === 'calendar');
          d = list ? list.name + d.slice(4) : prm.fallback ?? '';
        }
        out[prm.name] = d;
      }
    }
  }
  const t = entry.params.find((p) => p.type === 'table');
  for (const prm of entry.params.filter((p) => p.type === 'field')) out[prm.name] = columnsFor(entry, out[t?.name], scope)[0] ?? '';
  return out;
}

// each comparison in words, as Filter and an If in steps say them
export const COMPARE_WORDS = [['=', 'is'], ['≠', 'is not'], ['<', 'is less than'], ['≤', 'is at most'], ['>', 'is greater than'], ['≥', 'is at least']];
export const SORT_DIRS = [['up', 'A to Z, smallest first'], ['down', 'Z to A, biggest first']];
export const FILTER_OPS = [
  ...COMPARE_WORDS,
  ['contains', 'contains'], ['containsAll', 'contains all'],
];

// Structural checks the editor shows as warnings (event-core/events.js, with App Builder's catalog). Returns [{ id, message }].
// inFunction: the events are a function's body (no triggers there: calling it is what starts it).
export const validateSheet = (events, depth = 0, out = [], underTrigger = false, inFunction = false) =>
  coreValidateSheet(CATALOG, events, depth, out, underTrigger, inFunction);

// One line of help under each value box (like Construct's parameter descriptions).
const NUM_OR_CALC = 'A number, a variable, or a calculation like score + 1.';
const PARAM_HELP = {
  'onEvery.seconds': 'How many seconds between each time. A number like 2 or 0.5, or a variable.',
  'onAfter.seconds': 'How many seconds to wait. A number like 3, or a variable.',
  'compareVar.value': 'What to compare the variable with: a number, "text in quotes", or another variable.',
  'compareValues.left': 'The first value: a variable, a number, "text in quotes", or Object.property.',
  'compareValues.right': 'The value to compare it with.',
  'compareInst.value': 'What to compare with: a number, "text in quotes", or a variable.',
  'compareText.value': 'The text to compare with, in "quotes", e.g. "⬜".',
  'listHas.value': 'The item to look for, e.g. "Milk" or a variable.',
  'listAdd.value': 'The item to add: "text in quotes", a number, or something like Name.text.',
  'listRemoveAt.index': 'Which item: 0 is the first, count(list) - 1 is the last.',
  'listRemoveValue.value': 'The item to remove (the first one that matches).',
  'listSet.index': 'Which item: 0 is the first.',
  'listSet.value': 'The new value for that item.',
  'tableSet.index': 'Which row: 0 is the first, index inside For each row, View.clickedIndex when a row of View is clicked.',
  'tableSet.value': 'The new value for that field: a number, "text in quotes", or something like Name.text.',
  'tableAddTo.index': 'Which row: 0 is the first, index inside For each row, View.clickedIndex when a row of View is clicked.',
  'tableAddTo.value': 'How much to add to that number field. ' + NUM_OR_CALC,
  'tableRemove.index': 'Which row: 0 is the first, count(table) - 1 is the last, View.clickedIndex is the row clicked in View.',
  'tableRemoveWhere.value': 'What to compare that field with: "text in quotes", a number, a variable, or another field of the same row, like row.due.',
  'repeat.count': 'How many times: a number or a variable.',
  'setSize.value': 'A number of pixels, or a calculation like (water / goal) * 300.',
  'setText.value': 'The text to show. Put words in "quotes", with a value in curly brackets, e.g. "Total: {minutes} min"',
  'setSlider.value': "A number between the slider's smallest and largest (or −5 to 5 for a linear graph's slope). " + NUM_OR_CALC,
  'setPianoInstrument.value': 'An instrument name in quotes, such as "Organ", or a dropdown’s value, like SoundPicker.value.',
  'highlightNote.note': 'Which key to mark, by its MIDI number. 60 is middle C, and 61 is C#. The keys go from 60 to 83.',
  'highlightGridCell.row': 'Which row to highlight. The top row is 0.',
  'highlightGridCell.col': 'Which column to highlight. The leftmost column is 0.',
  'highlightGridCell.seconds': 'How long to highlight the cell. Use a positive number, such as 0.25.',
  'setChoice.value': 'One of the dropdown\'s options, in "quotes", or a variable.',
  'setTicked.value': 'A list of options, such as ["Chess", "Art"], or [] to clear them all.',
  'hasTicked.value': 'One of the options, in "quotes", or a variable.',
  'setTab.value': 'The name of the tab to switch to, in "quotes", or a variable.',
  'setInst.value': 'The new value: a number, "text in quotes", or a calculation like done + 1.',
  'addToInst.value': 'How much to add. ' + NUM_OR_CALC,
  'setVar.value': 'The new value: a number, "text in quotes", or a calculation like score + 1.',
  'addTo.value': 'How much to add. ' + NUM_OR_CALC,
  'subtractFrom.value': 'How much to take away. ' + NUM_OR_CALC,
  'nameValue.value': 'What the name stands for: a number, "text in quotes", or a calculation like price * qty.',
  'setReturn.value': 'What the function gives back: a number, "text in quotes", or a calculation like price * qty.',
  'onConfirmed.tag': 'The tag name used in Ask confirm / Ask input, e.g. "clear".',
  'showToast.message': 'The short message to flash at the bottom of the app.',
  'askConfirm.tag': 'A short name for this dialog, e.g. "clear" (matched by Dialog ... is confirmed).',
  'askConfirm.message': 'The question shown in the dialog.',
  'askInput.tag': 'A short name for this dialog, e.g. "other" (matched by Dialog ... is confirmed).',
  'askInput.message': 'The prompt shown above the text box.',
  'exportXlsx.tables': 'One table name or comma-separated names, e.g. "loans, faults".',
};
for (const table of [CONDITIONS, ACTIONS]) {
  for (const [id, e] of Object.entries(table)) {
    for (const p of e.params) if (p.type === 'args') p.help = 'One value for each parameter of the function: a number, "text in quotes", a variable, or something like Entry.text.';
    for (const p of e.params) if (p.type === 'fields' && !p.names) p.help = 'One value for each field: "text in quotes", a number, or something like Title.text. An empty box gives empty text (or 0 for a number field).';
    for (const p of e.params) if (p.type === 'expr') p.help = PARAM_HELP[`${id}.${p.name}`] || 'A value: a number, "text in quotes", a variable, or a calculation.';
  }
}

// true if any event on a screen reacts to the keyboard (the preview then asks the user to click it first)
export const objectsUseKeys = (objects = []) => objects.some((o) => (o.behaviours || []).some((b) => BEHAVIOURS[b.id]?.uses?.(b)));
export function usesKeys(events = []) {
  return events.some((ev) => (ev.conds || []).some((c) => CONDITIONS[c.type]?.keyed || c.type === 'keyHeld') || usesKeys(ev.children));
}

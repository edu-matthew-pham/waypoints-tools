// What a Text input takes (28 Dec 2026, Forms step 1). Data and rules only, no DOM; ui/component-ui.js draws each kind.
//
// Kept on each copy, and only when set, so apps made before this are saved and written exactly as they were:
//   takes   'long' | 'number' | 'date' | 'time' (left out: words, on one line)
//   label   the words above the box, which a screen reader says too
//   from, to  the smallest and biggest number, or the earliest and latest date or time
// What was typed is always text (.text). A number box also gives .value, the same thing as a number.
// Dates are kept as 2027-02-13, as today() gives them, and times as 09:30.

export const INPUT_KINDS = [
  { id: '', label: 'Words' },
  { id: 'long', label: 'A long answer' },
  { id: 'number', label: 'A number', from: 'Smallest', to: 'Biggest' },
  { id: 'date', label: 'A date', from: 'Earliest', to: 'Latest' },
  { id: 'time', label: 'A time', from: 'Earliest', to: 'Latest' },
];
export const inputKind = (takes) => INPUT_KINDS.find((k) => k.id === (takes || '')) || INPUT_KINDS[0];
export const INPUT_SETTINGS = ['label', 'takes', 'from', 'to'];

export const LABEL_ROOM = 24;  // how much taller a box is with a label above it
const LONG_ROOM = 78;          // and with room for a long answer
export const inputHeight = ({ label, takes }) => 42 + (label ? LABEL_ROOM : 0) + (takes === 'long' ? LONG_ROOM : 0);

function isDate(s) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

// What a box of this kind can hold: the text as it is, or '' if it isn't a number, date or time.
// The browser's own boxes do the same, so an app's tests and the checker see what a person would.
export function heldText(takes, text) {
  const s = String(text ?? '');
  const t = s.trim();
  switch (takes) {
    case 'number': return t !== '' && Number.isFinite(Number(t)) ? t : '';
    case 'date': return isDate(t) ? t : '';
    case 'time': { const m = /^(\d{1,2}):([0-5]\d)$/.exec(t); return m && +m[1] < 24 ? t.padStart(5, '0') : ''; }
    default: return s;
  }
}
// A number box's .value: a number, or a blank (null) while it's empty. A blank counts as 0 in sums and beside a number,
// and equals "", as an empty number cell in a table does, so nobody has to check for it first.
export const inputValue = (props) => { const t = heldText('number', props.text); return t === '' ? null : Number(t); };

// A limit as it's kept (a number, or a date or time as text), or undefined if this kind can't use it
export function limitOf(takes, v) {
  if (!inputKind(takes).from) return undefined;
  const t = heldText(takes, v);
  return t === '' ? undefined : takes === 'number' ? Number(t) : t;
}

// Settings from a file, tidied: anything that can't be used is dropped, not a reason to refuse the app
export function cleanInput(inst) {
  if ('takes' in inst && (!inst.takes || inputKind(inst.takes).id !== inst.takes)) delete inst.takes;
  if (inst.takes) inst.text = heldText(inst.takes, inst.text);
  if ('label' in inst) { inst.label = String(inst.label ?? '').trim(); if (!inst.label) delete inst.label; }
  for (const k of ['from', 'to']) if (k in inst) { const v = limitOf(inst.takes, inst[k]); if (v === undefined) delete inst[k]; else inst[k] = v; }
}

// The box now takes something else: keep what still fits, and make or give back the room for a long answer
export function changeKind(inst, takes) {
  const was = inst.takes === 'long', now = takes === 'long';
  if (takes) inst.takes = takes; else delete inst.takes;
  inst.text = heldText(takes, inst.text);
  if (!now) inst.text = inst.text.replace(/\s*\n\s*/g, ' ');
  cleanInput(inst);
  if (was !== now) inst.h = Math.max(24, inst.h + (now ? LONG_ROOM : -LONG_ROOM));
}
export function changeLabel(inst, label) {
  const had = !!inst.label;
  inst.label = label;
  cleanInput(inst);
  if (had !== !!inst.label) inst.h = Math.max(24, inst.h + (inst.label ? LABEL_ROOM : -LABEL_ROOM));
}

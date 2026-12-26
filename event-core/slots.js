// A trigger or action as plain JSON with the same slot names in every tool, and a check that it has what it needs:
//   { action: 'send', target: 'piano', param: 'showChord', value: 'G' }
// It isn't saved anywhere: a tool turns its own saved item into this and back (LANGUAGE.md, The same line as JSON).
// Something to work out is { formula: 'score + 1' }, so it can't be mistaken for the text "score + 1".
import { DICTIONARY } from './dictionary.js';

// A formula as App Builder saves it ('"G"', '5', 'score + 1') to a value, and back exactly as it was
export function valueOf(formula) {
  const s = String(formula);
  if (s === 'true' || s === 'false') return s === 'true';
  if (/^-?\d+(\.\d+)?$/.test(s) && String(Number(s)) === s) return Number(s);
  if (/^"[^"{}\\]*"$/.test(s)) return s.slice(1, -1); // text with { } in it has something to work out
  return { formula: s };
}
export const formulaOf = (value) => (typeof value === 'string' ? `"${value}"` : isFormula(value) ? value.formula : String(value));
export const isFormula = (v) => !!v && typeof v === 'object' && typeof v.formula === 'string';

const plain = (v) => typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';
const name = (v) => typeof v === 'string' && v !== '';
const thing = (v) => name(v) || (!!v && typeof v === 'object' && name(v.class) && Object.keys(v).every((k) => k === 'class' || (k === 'property' && name(v.property))));
const KINDS = {
  name: [name, 'a name'],
  target: [thing, 'a name or a class'],
  classes: [name, 'a class'],
  value: [(v) => plain(v) || isFormula(v), 'text, a number, true or false, or a formula'],
  choices: [(v) => Array.isArray(v) && v.length > 0 && v.every((c) => Array.isArray(c) && c.length === 2 && plain(c[0]) && (plain(c[1]) || thing(c[1]))), 'a list of values and what each one does'],
  'yes/no': [(v) => typeof v === 'boolean', 'true or false'],
};

// What's wrong with one, as sentences ([] when it's right)
export function checkSlots(line) {
  const id = line?.trigger ?? line?.action, entry = Object.hasOwn(DICTIONARY, id) ? DICTIONARY[id] : null;
  if (!entry || !!entry.trigger !== ('trigger' in line)) return [`There's no ${line && 'trigger' in line ? 'trigger' : 'action'} called "${id}".`];
  const out = [];
  for (const [slot, kind] of Object.entries(entry.slots)) {
    const [ok, words] = KINDS[kind.replace('?', '')];
    if (!(slot in line)) { if (!kind.endsWith('?')) out.push(`${id} needs ${slot}.`); } else if (!ok(line[slot])) out.push(`${id}: ${slot} has to be ${words}.`);
  }
  for (const k of Object.keys(line)) if (k !== 'trigger' && k !== 'action' && !(k in entry.slots)) out.push(`${id} doesn't take ${k}.`);
  return out;
}

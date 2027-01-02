// Needed only when something else is so (2 Jan 2027): MustBeFilledIn's `when` (behaviours.js), such as a reason when an amount was
// changed. It's kept as an ordinary formula, `AmountInput.changed == true`, and this turns the everyday ones into picks from
// lists and back (ui/needed-when.js), says them in words, and finds what's wrong with one. No DOM.
import { check } from '../../../event-core/expr.js';
import { COMPARE_WORDS } from './catalog.js';
import { behaviourOf } from './behaviours.js';
import { onCard } from './cards.js';
import { BOX_KINDS, columnOf } from './form-row.js';
import { exprScopeFor } from './project.js';
import { readChecks, writeChecks } from './step-condition.js';

// a formula that asks a question can be a comparison, as an event's condition is
export const asQuestion = (src) => `if(${src}, true, false)`;

// The boxes a formula asks about having been changed: 'MarkInput.changed == true' -> ['MarkInput']
export const changedIn = (src) => [...new Set([...String(src ?? '').replace(/"[^"]*"/g, '""').matchAll(/(?<![\w.])([A-Za-z_]\w*)\.changed\b/g)].map((m) => m[1]))];

const COMPARES = new Set(COMPARE_WORDS.map(([id]) => id)), EQUAL = COMPARE_WORDS.slice(0, 2);
const FILLED = [['filled', 'is filled in'], ['empty', 'is empty']];
const DATES = [...EQUAL, ['<', 'is before'], ['>', 'is after']];
const WORDS = { ...Object.fromEntries(COMPARE_WORDS), contains: 'contains', changed: 'has been changed', filled: 'is filled in', empty: 'is empty', on: 'is on', off: 'is off', true: 'is true', false: 'is false' };
// does this one need something typed or picked beside it?
export const needsMore = (how) => COMPARES.has(how) || how === 'contains';

// What can be asked about: the other boxes on the screen, and the app's variables.
// [{ id, name, label, type, prop, hows: [[how, words]], choices?, saved? }]. prop: the word after its name that holds its answer
export function thingsToAsk(project, screen, self) {
  const boxes = (screen?.objects || []).filter((o) => o !== self && BOX_KINDS.includes(o.kind) && o.instances.length === 1).map((o) => {
    const i = o.instances[0], takes = o.kind === 'input' ? i.takes || '' : '', saved = !!columnOf(i.savesTo), changed = saved ? [['changed', WORDS.changed]] : [];
    const at = { id: `box:${o.name}`, name: o.name, label: String(i.label || (o.kind === 'toggle' ? i.text : '') || o.name), saved };
    if (o.kind === 'toggle') return { ...at, type: 'toggle', prop: 'on', hows: [['on', WORDS.on], ['off', WORDS.off], ...changed] };
    if (o.kind === 'slider') return { ...at, type: 'number', prop: 'value', hows: [...changed, ...COMPARE_WORDS] };
    if (o.kind === 'ticklist') return { ...at, type: 'choice', prop: 'chosen', choices: choicesIn(i), hows: [['contains', 'has ticked'], ...changed] };
    if (o.kind === 'dropdown') return { ...at, type: 'choice', prop: 'value', choices: choicesIn(i), hows: [...changed, ...EQUAL, ...FILLED] };
    if (takes === 'number') return { ...at, type: 'number', prop: 'value', hows: [...changed, ...FILLED, ...COMPARE_WORDS] };
    return takes === 'date' || takes === 'time' ? { ...at, type: takes, prop: 'text', hows: [...changed, ...FILLED, ...DATES] } : { ...at, type: 'words', prop: 'text', hows: [...changed, ...FILLED, ...EQUAL, ['contains', WORDS.contains]] };
  });
  const vars = (project?.variables || []).filter((v) => ['string', 'number', 'boolean'].includes(typeof v.value)).map((v) => {
    const at = { id: `var:${v.name}`, name: v.name, label: v.name, prop: '' };
    if (typeof v.value === 'boolean') return { ...at, type: 'toggle', hows: [['true', WORDS.true], ['false', WORDS.false]] };
    return typeof v.value === 'number' ? { ...at, type: 'number', hows: COMPARE_WORDS } : { ...at, type: 'words', hows: [...FILLED, ...EQUAL, ['contains', WORDS.contains]] };
  });
  return [...boxes, ...vars];
}
const choicesIn = (i) => (i.source || i.filters ? null : String(i.options ?? '').split(',').map((x) => x.trim()).filter((x) => x && !/["“”]/.test(x)));

// the first thing to ask, when somebody says it's only needed sometimes
export function firstPick(things) {
  const thing = things.find((t) => t.saved) || things[0];
  return thing && { id: thing.id, how: thing.hows[0][0], value: startValue(thing) };
}
export const startValue = (thing) => (thing.type === 'number' ? '0' : thing.choices?.[0] ?? '');

// text in a formula: it can't have a quote mark in it, and { } are written twice
const inQuotes = (v) => `"${String(v ?? '').replace(/["“”]/g, '').replace(/[{}]/g, '$&$&')}"`;
const plainText = (src) => (/^"(?:[^"“”{}]|\{\{|\}\})*"$/.test(src) ? src.slice(1, -1).replace(/\{\{|\}\}/g, (two) => two[0]) : null);

// picks: [{ id, how, value }]. join: 'and' or 'or'
const ofThing = (thing, prop = thing.prop) => (prop ? `${thing.name}.${prop}` : thing.name);
function checkOf({ id, how, value }, things) {
  const thing = things.find((t) => t.id === id), left = ofThing(thing);
  switch (how) {
    case 'changed': return { left: ofThing(thing, 'changed'), how: 'yes' };
    case 'filled': case 'empty': return { left: thing.type === 'number' ? ofThing(thing, 'text') : left, how: how === 'empty' ? 'empty' : 'notEmpty' };
    case 'on': case 'true': return { left, how: 'yes' };
    case 'off': case 'false': return { left, how: 'no' };
    default: return { left, how, right: thing.type === 'number' ? String(Number(value) || 0) : inQuotes(value) };
  }
}
export const writeWhen = ({ join, picks }, things) => writeChecks({ join, checks: picks.map((p) => checkOf(p, things)) });

// The same back from a formula, or null when it says more than the lists can
export function readWhen(src, things) {
  const read = String(src ?? '').trim() ? readChecks(src) : null;
  if (!read) return null;
  const picks = read.checks.map(({ left, how, right }) => {
    for (const thing of things) {
      const has = (h) => thing.hows.some(([id]) => id === h), pick = (h, value = '') => (has(h) ? { id: thing.id, how: h, value } : null);
      if (left === ofThing(thing, 'changed') && how === 'yes') return pick('changed');
      if ((how === 'empty' || how === 'notEmpty') && left === (thing.type === 'number' ? ofThing(thing, 'text') : ofThing(thing))) return pick(how === 'empty' ? 'empty' : 'filled');
      if (left !== ofThing(thing)) continue;
      if (how === 'yes' || how === 'no') return pick(how === 'yes' ? 'on' : 'off') || pick(how === 'yes' ? 'true' : 'false');
      if (!needsMore(how)) return null;
      const value = thing.type === 'number' ? (/^-?\d+(\.\d+)?$/.test(right) ? right : null) : plainText(right);
      return value === null ? null : pick(how, value);
    }
    return null;
  });
  return picks.every(Boolean) ? { join: read.join, picks } : null;
}

// "AmountInput has been changed", or null when only the formula says it
export function sayWhen(src, project, screen) {
  const things = thingsToAsk(project, screen), read = readWhen(src, things);
  return read && read.picks.map((p) => { const t = things.find((x) => x.id === p.id); return `${t.name} ${t.hows.find(([h]) => h === p.how)[1]}${needsMore(p.how) ? ` ${t.type === 'number' ? p.value : `“${p.value}”`}` : ''}`; }).join(` ${read.join} `);
}

// What's wrong with one before the app runs, or ''. scope: exprScopeFor(project, screen)
export function whenProblem(src, screen, obj, scope) {
  if (!String(src ?? '').trim()) return '';
  const wrong = check(asQuestion(src), scope);
  if (wrong) return wrong;
  return /(^|[^\w.])(row|item|index)\b/.test(src.replace(/"[^"]*"/g, '""')) && !onCard(screen, obj) ? 'row, item and index only work for a box on a card.' : '';
}
export function neededProblems(project) {
  return (project.screens || []).flatMap((s) => {
    const some = (s.objects || []).filter((o) => behaviourOf(o, 'mustBeFilledIn')?.when);
    if (!some.length) return [];
    const scope = exprScopeFor(project, s);
    return some.flatMap((o) => { const wrong = whenProblem(behaviourOf(o, 'mustBeFilledIn').when, s, o, scope); return wrong ? [{ s, o, message: `${o.name} must be filled in only when something is so, and that can't be worked out. ${wrong}` }] : []; });
  });
}

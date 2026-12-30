// Computed values on the Data side (core/computed.js): how one is worked out, on one line or in steps, and how an answer got there.
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { sheetIcon } from './target-icon.js';
import { problemsIn, startAnswers } from '../core/computed.js';
import { allSteps, computedIn, formulasOf, hardToRead, inSteps, settleComputed, splitIntoSteps, stepNames, usesOf } from '../../../event-core/computed.js';
import { fmt, highlight, isRecord } from '../../../event-core/expr.js';
import { CHECKS, checkWords, needsValue, readChecks, writeChecks } from '../core/step-condition.js';
import { comparison, comparisonLabel, comparisonPick } from './comparison.js';
import { functionsOf, givesValue } from '../core/functions.js';

const shown = (v) => (v === null || v === undefined || v === '' ? 'blank' : Array.isArray(v) ? (v.some(isRecord) ? `${v.length} row${v.length === 1 ? '' : 's'}` : fmt(v) || 'none') : isRecord(v) ? 'a row' : v === true ? 'yes' : v === false ? 'no' : fmt(v));
const FX = () => h('span', { class: 'fx', 'aria-hidden': 'true' }, 'fx');

// a formula with the names it uses in colours: the same colour wherever that name is
export function colours(project, item) {
  const { own, outer } = usesOf(project, item), mine = stepNames(item.computed), names = [...own, ...[...outer].filter((k) => k.startsWith('var:') || k.startsWith('rows:')).map((k) => k.slice(k.indexOf(':') + 1))];
  return new Map([...[...new Set(names)].map((n, i) => [n, (i % 5) + 1]), ...[...mine].map((n) => [n, 'own'])]);
}
export const formulaWords = (src, hue = new Map()) => highlight(String(src)).map(([k, t]) => { const n = t.replace(/^row\./, '').split('.')[0]; return k === 'name' && hue.has(n) ? h('span', { class: hue.get(n) === 'own' ? 'own-name' : `uses uses-${hue.get(n)}` }, t) : t; });

// said under a step's name, the first time it's named: it isn't one of the app's variables
const ownNote = (computed, step) => ([...allSteps(computed.steps)].find((s) => 'set' in s && s.set === step.set) === step ? h('small', { class: 'own-note' }, 'Just for these steps') : null);

// a check for nothing, in words: returnedOn == "" reads as "returnedOn is empty"
const inWords = (src) => String(src).replace(/\s*==\s*""(?!")/g, ' is empty').replace(/\s*!=\s*""(?!")/g, ' isn\u2019t empty');

// The sums people start from: words with blanks to pick, which fill in an ordinary formula.
// words: text, or [which blank, its choices]. A sum is offered only when there's something to pick for every blank
function commonSums(project, table, self) {
  const cols = (t, type) => t.table.fields.filter((f) => f !== self && f.type === type).map((f) => f.name), tables = project.variables.filter((v) => v.table);
  const mine = table ? table.table.fields.map((f) => f.name) : [];
  const vars = (kind) => project.variables.filter((v) => v !== self && typeof v.value === kind && !mine.includes(v.name)).map((v) => v.name);
  const ends = (all) => [all, [...all.slice(1), all[0]]]; // the second blank starts on a different one
  if (table) {
    const [a, b] = ends([...cols(table, 'number'), ...vars('number')]), dates = [...cols(table, 'text'), ...vars('string')].sort((x, y) => DATE.test(y) - DATE.test(x));
    const two = (id, words, op) => ({ id, words: [a, words, b], ok: a.length > 1, f: (x, y) => `${x} ${op} ${y}` });
    return [two('times', 'times', '*'), two('plus', 'plus', '+'), two('minus', 'take away', '-'),
      { id: 'days', words: ['Days from', dates, 'to', [...dates.slice(1), 'today()', dates[0]].filter(Boolean)], ok: dates.length > 0, f: (x, y) => `daysBetween(${x}, ${y})` }].filter((s) => s.ok);
  }
  const numbers = tables.flatMap((t) => cols(t, 'number').map((f) => `${t.name}, "${f}"`));
  const of = (id, words, fn) => ({ id, words: [words, numbers], ok: numbers.length > 0, f: (x) => `${fn}(${x})` });
  return [of('sum', 'Total of', 'sum'), { id: 'count', words: ['How many rows in', tables.map((t) => t.name)], ok: tables.length > 0, f: (x) => `count(${x})` }, of('average', 'Average of', 'average'), of('max', 'Biggest in', 'max')].filter((s) => s.ok);
}
const DATE = /date|due|day|until|start|end|(On|By|At)$/;
const choiceWords = (c) => (c === 'today()' ? 'today' : c.replace(/^(\w+), "(.+)"$/, '$2 in $1'));

// ---------- steps as an event sheet ----------
// Conditions on the left and what they do on the right, with the event sheet's own classes (ui/event-sheet.js), as steps are
// only a small part of what events do: name a value, If, Else, Return.
// parts: { cond(step, at), act(step, list, i, at), foot(list, place, at, extra), state(what, value) }: what goes in the cells.
//   state says how a row reads when an answer is tapped: 'ran', 'skipped' or '' (reached: did the steps get here?)
function stepRows(list, parts, path, reached = true, from = 0) {
  const rows = [], simple = (s) => !('if' in s);
  // link: where an If, Else if or Else is in its decision (first, middle, last, loose), for the line that joins them
  const row = (word, cond, acts, foot, kids, cls, link) => h('div', { class: ['ev', link && `chain ${link}`, cls].filter(Boolean).join(' '), 'data-ab': 'step-row' },
    link ? [link === 'loose' ? null : h('span', { class: 'chain-line', 'aria-hidden': 'true' }), h('span', { class: 'chain-label' }, word)] : null,
    h('div', { class: 'ev-main' }, h('div', { class: 'ev-conds' }, link ? null : h('span', { class: 'muted' }, word), cond), h('div', { class: 'ev-acts' }, acts, foot)),
    kids.length ? h('div', { class: 'ev-children' }, kids) : null);
  for (let i = from; i < list.length;) {
    if (simple(list[i])) {
      const start = i; while (i < list.length && simple(list[i])) i++;
      const acts = list.slice(start, i);
      rows.push(row('(always)', null, acts.map((s, k) => parts.act(s, list, start + k, `${path}-${start + k}`)), parts.foot(list, i, path, null), [], parts.state(acts.some((s) => parts.ran(s)), reached)));
      continue;
    }
    // an If, then each Else if and Else under it
    let s = list[i], at = `${path}-${i}`, word = 'If', here = reached, home = list, place = i;
    for (;;) {
      const did = here && parts.ran(s), yes = did && parts.gave(s);
      rows.push(branch(word, parts.cond(s, home, place, at), s.then, at + '-then', yes, s.else ? null : s, word === 'If' ? (s.else ? 'first' : 'loose') : s.else ? 'middle' : 'last'));
      here = did && !yes;
      if (!s.else) break;
      if (s.else.length === 1 && !simple(s.else[0])) { home = s.else; place = 0; s = s.else[0]; at += '-else-0'; word = 'Else if'; continue; }
      rows.push(branch('Else', parts.otherwise(s), s.else, at + '-else', here, null, 'last'));
      break;
    }
    i++;
  }
  function branch(word, cond, inside, at, yes, noElse, link) {
    let lead = inside.findIndex((x) => !simple(x)); if (lead < 0) lead = inside.length;
    return row(word, cond, inside.slice(0, lead).map((x, k) => parts.act(x, inside, k, `${at}-${k}`)), parts.foot(inside, lead, at, noElse), stepRows(inside, parts, at, yes, lead), parts.state(yes, true), link);
  }
  return rows;
}

// ---------- how an answer got there ----------
// answers: startAnswers(project). row: its place, for a column. onEdit: open the editor
export function openHow({ project, item, row = null, answers, onEdit }) {
  const { value, problem, ran, used } = answers.how(item, row), hue = colours(project, item), first = item.table?.table.fields.find((f) => !f.computed);
  const who = item.table && first ? fmt(item.table.value[row]?.[first.name] ?? '') || `row ${row}` : '';
  const gaveChip = (st, words = shown(ran.get(st))) => (ran.has(st) ? h('span', { class: 'gave' }, words) : null);
  const parts = {
    ran: (st) => ran.has(st), gave: (st) => !!ran.get(st), foot: () => null, otherwise: () => null,
    state: (did, reached) => (did && reached ? 'ran' : 'skipped'),
    cond(st) {
      const read = readChecks(st.if), chip = gaveChip(st, ran.get(st) ? 'yes' : 'no');
      const block = (on, ...does) => h('div', { class: 'item cond trig cells' }, h('div', { class: 'it-on' }, sheetIcon('variables'), on), h('div', { class: 'it-do' }, does));
      if (!read) return block('Values', h('code', {}, formulaWords(inWords(st.if), hue)), chip);
      return read.checks.flatMap((c, i) => [i ? h('span', { class: 'step-join' }, read.join) : null, block(h('span', {}, formulaWords(c.left, hue)), comparison(c.how, checkWords(c.how)), needsValue(c.how) ? [' ', h('code', {}, formulaWords(c.right, hue))] : null, i === read.checks.length - 1 ? chip : null)]);
    },
    act: (st) => ('note' in st ? h('div', { class: 'es-comment' }, st.note) : h('div', { class: 'item act cells' + ('set' in st ? ' own' : '') }, h('div', { class: 'it-on' }, sheetIcon('return' in st ? 'function' : 'named'), 'return' in st ? 'Return' : h('span', { class: 'it-name' }, st.set, ownNote(item.computed, st))), h('div', { class: 'it-do' }, 'return' in st ? null : 'Set to ', h('code', {}, formulaWords(inWords(st.return ?? st.to), hue)), gaveChip(st)))),
  };
  const body = h('div', { class: 'how', 'data-ab': 'how' },
    h('p', { class: 'how-answer' }, who ? h('span', { class: 'muted' }, `${who}: `) : null, h('strong', { 'data-ab': 'how-answer' }, problem ? 'no answer' : shown(value))),
    problem ? h('p', { class: 'online-problem', role: 'alert' }, problem) : null,
    inSteps(item.computed) ? h('div', { class: 'es ro steps-sheet' }, stepRows(item.computed.steps, parts, 'how-step')) : h('p', { class: 'how-line' }, h('b', {}, `${item.name} = `), h('code', {}, formulaWords(inWords(item.computed.f), hue))),
    used.length ? [h('p', { class: 'muted small' }, item.table ? 'It uses, for this row:' : 'It uses:'), h('div', { class: 'how-used' }, used.map((u) => h('span', { class: `chip uses uses-${hue.get(u.name) ?? 1}` }, `${u.name}: ${shown(u.value)}`)))] : null,
    h('p', { class: 'muted small' }, 'These are the starting values. People using the app see only the answers.'));
  const { dlg, close } = modal(`How this ${item.name} got here`, body, h('div', { class: 'online-foot' }, h('span', { class: 'spacer' }),
    h('button', { class: 'btn', type: 'button', 'data-ab': 'how-edit', onclick: () => { close(); onEdit(); } }, 'Change how it\u2019s computed'), h('button', { class: 'btn primary', type: 'button', onclick: () => close() }, 'Close')));
  dlg.classList.add('computed-dlg');
}

// ---------- change how it's computed ----------
// target: { table: name, field: name } or { variable: name }, or { variable: '' } or { table: name, field: '' } for a new one (it asks for the name).
// onSave(name, computed). nameProblem(name): why a new one can't be called that
export function openComputed({ project, target, onSave, onTypeIn, nameProblem }) {
  const isNew = target.variable === '' || target.field === '', copy = structuredClone(project);
  let name = target.field ?? target.variable, last = null; // last: the formula box that was typed in, for the names below
  const table = target.table && copy.variables.find((v) => v.name === target.table && v.table);
  const holder = table ? (isNew ? { name: 'new value', type: 'text' } : table.table.fields.find((f) => f.name === name)) : isNew ? { name: 'new value', value: 0 } : copy.variables.find((v) => v.name === name);
  if (isNew) (table ? table.table.fields : copy.variables).push(holder);
  const typed = table && !holder.computed && table.value.some((r) => String(r[name] ?? '') !== '');
  holder.computed ||= { f: '' };
  let oneLine = inSteps(holder.computed) ? '' : holder.computed.f, steps = inSteps(holder.computed) ? holder.computed.steps : null, way = steps ? 'steps' : 'line';
  const itemNow = () => computedIn(copy).find((i) => (table ? i.field === holder : i.variable === holder));

  const problem = h('p', { class: 'online-problem', role: 'status', 'data-ab': 'computed-problem' }), look = h('div', { class: 'computed-look', 'aria-live': 'polite', 'data-ab': 'computed-look' });
  const hint = h('p', { class: 'computed-hint', 'data-ab': 'computed-hint', hidden: true }), box = h('div', { class: 'computed-way' }), starts = h('div', { class: 'computed-starts', 'data-ab': 'computed-starts' }), names = h('div', { class: 'computed-names' });
  const save = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'computed-save', onclick: () => { onSave(isNew ? holder.name : name, structuredClone(holder.computed)); close(); } }, 'Save');
  const nameBox = isNew ? h('input', { class: 'ctl', id: 'computed-name', 'data-ab': 'computed-name', spellcheck: 'false', autocomplete: 'off', placeholder: table ? 'cost' : 'totalFees', oninput: (e) => { holder.name = e.target.value.trim() || 'new value'; check(); } }) : null;

  // says what's wrong at the box it's in, and shows the answers when nothing is
  // the common sums, while the formula is still empty; picking in a blank writes the formula again, until it's changed by hand
  let sum = null, wrote = null;
  function drawStarts() {
    const sums = way === 'line' && (!oneLine.trim() || oneLine === wrote) ? commonSums(copy, table, holder) : [];
    starts.hidden = !sums.length;
    if (!sums.length) return;
    const chosen = sums.find((s) => s.id === sum);
    starts.replaceChildren(h('p', { class: 'muted' }, 'Start from a common sum, or write your own:'),
      h('div', { class: 'start-picks' }, sums.map((s) => h('button', { class: 'btn small', type: 'button', 'aria-pressed': String(s === chosen), 'data-ab': 'start:' + s.id, onclick: () => { sum = s.id; use(s, s.words.filter(Array.isArray).map((c) => c[0])); } },
        s.words.map((w, i) => (Array.isArray(w) ? (table && i === 0 ? 'One number ' : table ? (s.id === 'days' ? (i === 1 ? 'one date ' : 'another') : 'another') : 'a ' + (s.id === 'count' ? 'table' : 'column')) : w + ' '))))),
      chosen ? h('div', { class: 'start-blanks' }, blanks(chosen)) : null);
  }
  function blanks(s) {
    const picks = [], els = s.words.map((w) => { if (!Array.isArray(w)) return h('span', {}, w); const el = h('select', { class: 'ctl', 'aria-label': 'Pick what to use', 'data-ab': 'start-blank-' + picks.length, onchange: () => use(s, picks.map((p) => p.value)) }, w.map((c) => h('option', { value: c }, choiceWords(c)))); picks.push(el); return el; });
    picks.forEach((el, i) => { if (picked[i] !== undefined) el.value = picked[i]; });
    return els;
  }
  let picked = [];
  function use(s, values) { picked = values; wrote = oneLine = s.f(...values); drawWay(); }

  const marks = new Map(); // step -> its line
  function check() {
    settleComputed(copy);
    const item = itemNow(), found = problemsIn(copy).filter((p) => p.item.key === item.key);
    const naming = isNew ? (holder.name === 'new value' ? 'Give it a name.' : nameProblem(holder.name)) : '';
    for (const [step, el] of marks) { const p = found.find((x) => x.step === step); el.classList.toggle('bad', !!p); el.title = p?.message ?? ''; }
    const untouched = isNew && holder.name === 'new value' && formulasOf(holder.computed).every((x) => !x.src);
    problem.textContent = untouched ? '' : naming || unfinished(found[0]?.step) || found[0]?.message || '';
    save.disabled = !!(naming || found.length);
    hint.hidden = way !== 'line' || !hardToRead(oneLine) || !!found.length;
    if (found.length) { look.replaceChildren(); return; }
    const answers = startAnswers(copy);
    if (!table) { look.replaceChildren(h('span', { class: 'muted' }, 'Right now: '), h('strong', {}, shown(answers.valueOf(item)))); return; }
    const first = table.table.fields.find((f) => !f.computed);
    look.replaceChildren(...(table.value.length ? [h('span', { class: 'muted' }, 'Answers: '), ...table.value.slice(0, 4).map((r, i) => h('span', { class: 'chip' }, first ? `${fmt(r[first.name] ?? '') || `row ${i}`}: ` : '', h('strong', {}, shown(answers.valueOf(item, i)))))] : [h('span', { class: 'muted' }, 'Add a row to see an answer.')]));
  }
  const formula = (value, label, ab, set, wide) => {
    const el = h('textarea', { class: 'ctl expr', spellcheck: 'false', autocomplete: 'off', 'aria-label': label, 'data-ab': ab, rows: wide ? '2' : '1', value,
      oninput: () => { set(el.value.replace(/\n/g, ' ')); drawNames(); check(); }, onfocus: () => { last = el; } });
    return el;
  };

  function drawWay() {
    marks.clear(); refills.clear();
    holder.computed = way === 'line' ? { f: oneLine } : { steps };
    for (const b of ways.children) b.setAttribute('aria-pressed', String(b.dataset.way === way));
    if (way === 'line') box.replaceChildren(h('label', { class: 'computed-line' }, h('span', {}, `${isNew ? 'It' : name} =`), formula(oneLine, 'Formula', 'computed-formula', (v) => { oneLine = v; holder.computed.f = v; drawStarts(); }, true)));
    else box.replaceChildren(drawSteps(steps, 'computed-step'));
    last = box.querySelector('.expr');
    drawStarts(); drawNames(); check();
  }
  function drawSteps(all, path) {
    const redraw = (focus) => { drawWay(); if (focus) { const el = box.querySelector(`[data-ab="${focus}"]`); el?.focus(); last = el?.classList.contains('expr') ? el : last; } };
    const tool = (label, glyph, fn, ab, danger) => h('button', { class: 'icon' + (danger ? ' danger' : ''), type: 'button', title: label, 'aria-label': label, 'data-ab': ab, onclick: fn }, glyph);
    const tools = (list, i, at) => h('span', { class: 'step-tools' },
      i ? tool('Move up', '\u2191', () => { list.splice(i - 1, 0, list.splice(i, 1)[0]); redraw(); }, at + '-up') : null,
      tool('Take this step out', '\u00d7', () => { list.splice(i, 1); redraw(); }, at + '-remove', true));
    // a new step goes before a Return that ends the list, as nothing after it would run
    const add = (list, step, place, at) => { const i = place && 'return' in list[place - 1] ? place - 1 : place; list.splice(i, 0, step); redraw(`${at}-${i}`); };
    const parts = {
      ran: () => true, gave: () => true, state: () => '',
      cond: (s, list, i, at) => drawCondition(s, at, () => tools(list, i, at), tool, redraw),
      otherwise: (s) => h('span', { class: 'step-tools' }, tool('Take the Else out', '\u00d7', () => { delete s.else; redraw(); }, null, true)),
      act(s, list, i, at) {
        const el = h('div', { class: ('note' in s ? 'es-comment' : 'item act cells' + ('set' in s ? ' own' : '')) + ' step-line' });
        if ('note' in s) el.append(h('input', { class: 'ctl', value: s.note, 'aria-label': 'Note', 'data-ab': at, oninput: (e) => { s.note = e.target.value; } }));
        else if ('return' in s) el.append(h('div', { class: 'it-on' }, sheetIcon('function'), 'Return'), h('div', { class: 'it-do' }, formula(s.return, 'The answer', at, (v) => { s.return = v; })));
        else el.append(h('div', { class: 'it-on' }, sheetIcon('named'), h('span', { class: 'it-name' }, h('input', { class: 'ctl step-name', value: s.set, spellcheck: 'false', autocomplete: 'off', placeholder: 'name', 'aria-label': 'Name for this value', 'data-ab': at, oninput: (e) => { s.set = e.target.value.trim(); drawNames(); check(); } }), ownNote(holder.computed, s))), h('div', { class: 'it-do' }, h('span', {}, 'Set to'), formula(s.to, 'Its value', at + '-value', (v) => { s.to = v; })));
        el.append(tools(list, i, at)); marks.set(s, el); return el;
      },
      foot: (list, place, at, noElse) => h('div', { class: 'step-add' },
        h('button', { class: 'mini', type: 'button', 'data-ab': at + '-add-value', onclick: () => add(list, { set: '', to: '' }, place, at) }, '+ Name a value'),
        list.some((s) => 'return' in s) ? null : h('button', { class: 'mini', type: 'button', 'data-ab': at + '-add-return', onclick: () => { list.push({ return: '' }); redraw(`${at}-${list.length - 1}`); } }, '+ Return'),
        list === all ? null : h('button', { class: 'mini', type: 'button', 'data-ab': at + '-add-if', onclick: () => add(list, { if: '', then: [] }, list.length, at) }, '+ If inside'),
        noElse ? h('button', { class: 'mini', type: 'button', 'data-ab': at + '-add-else', onclick: () => { noElse.else = []; redraw(); } }, '+ Else') : null),
    };
    return h('div', {}, h('div', { class: 'es steps-sheet' }, stepRows(all, parts, path)), h('div', { class: 'step-add' },
      all.length ? null : h('button', { class: 'mini', type: 'button', 'data-ab': path + '-add-value', onclick: () => add(all, { set: '', to: '' }, 0, path) }, '+ Name a value'),
      h('button', { class: 'mini', type: 'button', 'data-ab': path + '-add-if', onclick: () => add(all, { if: '', then: [] }, all.length, path) }, '+ If'),
      all.length ? null : h('button', { class: 'mini', type: 'button', 'data-ab': path + '-add-return', onclick: () => { all.push({ return: '' }); redraw(path + '-0'); } }, '+ Return')));
  }
  // ---------- an If, picked from lists as on the event sheet: what to check, how, and the value to type ----------
  const drafts = new WeakMap(); // step -> its picks so far, { join, checks }, or 'own' while it's written as a formula
  const refills = new Map(); // a list of names -> how to fill it again, as names in the steps change
  function nameGroups() {
    const cols = (table?.table.fields || []).map((f) => f.name).filter((n) => n !== name && n !== holder.name);
    return [['Named in these steps', [...stepNames(holder.computed)].filter(Boolean)], ['Columns', cols],
      ['Variables', copy.variables.filter((v) => v !== holder && !Array.isArray(v.value) && !cols.includes(v.name)).map((v) => v.name)]].filter(([, all]) => all.length);
  }
  function drawCondition(s, at, tools, tool, redraw) {
    if (!drafts.has(s)) drafts.set(s, s.if.trim() ? readChecks(s.if) ?? 'own' : { join: 'and', checks: [{ left: '', how: 'empty', right: '' }] });
    const d = drafts.get(s), wrap = h('div', { class: 'step-cond' });
    marks.set(s, wrap);
    if (d === 'own') {
      const lists = h('button', { class: 'mini', type: 'button', 'data-ab': at + '-lists', onclick: () => { drafts.delete(s); redraw(at); } }, 'Pick from lists');
      const can = () => { lists.hidden = !!s.if.trim() && !readChecks(s.if); };
      wrap.append(h('div', { class: 'item cond trig cells step-line' }, h('div', { class: 'it-on' }, sheetIcon('variables'), 'Values'), h('div', { class: 'it-do' }, formula(s.if, 'What to check', at + '-own', (v) => { s.if = v; can(); })), tools()), lists);
      can();
      return wrap;
    }
    // with one condition its × takes the whole If out; with more, just that condition
    const checkTools = (i, ab) => {
      const all = i ? h('span', { class: 'step-tools' }) : tools();
      if (d.checks.length > 1) { if (!i) all.lastChild.remove(); all.append(tool('Take this condition out', '\u00d7', () => { d.checks.splice(i, 1); write(); redraw(at); }, ab + '-remove', true)); }
      return all;
    };
    const write = () => { s.if = d.checks.every((c) => c.left) ? writeChecks(d) : ''; check(); };
    d.checks.forEach((c, i) => {
      const ab = i ? `${at}-check-${i}` : at;
      if (i) wrap.append(i > 1 ? h('span', { class: 'step-join' }, d.join) : h('select', { class: 'ctl step-join', 'aria-label': 'All of these, or any of them', 'data-ab': at + '-join', onchange: (e) => { d.join = e.target.value; write(); redraw(at + '-join'); } }, ['and', 'or'].map((w) => h('option', { value: w, selected: w === d.join }, w))));
      const what = h('select', { class: 'ctl', 'aria-label': 'What to check', 'data-ab': ab, onchange: () => { if (what.value === ' own') { drafts.set(s, 'own'); redraw(at + '-own'); return; } c.left = what.value; write(); } });
      const fill = () => {
        const groups = nameGroups(), known = groups.some(([, all]) => all.includes(c.left));
        what.replaceChildren(...[c.left ? null : h('option', { value: '' }, 'Pick what to check'), c.left && !known ? h('option', { value: c.left }, c.left) : null,
          ...groups.map(([label, all]) => h('optgroup', { label }, all.map((n) => h('option', { value: n }, n)))), h('option', { value: ' own' }, 'Write my own\u2026')].filter(Boolean));
        what.value = c.left;
      };
      fill(); refills.set(what, fill);
      const how = h('select', { class: 'ctl', 'aria-label': 'How to check it', 'data-ab': ab + '-how', onchange: () => { c.how = how.value; write(); redraw(needsValue(c.how) ? ab + '-with' : ab + '-how'); } }, CHECKS.map(([id, words]) => h('option', { value: id, selected: id === c.how }, comparisonLabel(id, words))));
      wrap.append(h('div', { class: 'item cond trig cells step-line' }, h('div', { class: 'it-on' }, sheetIcon('variables'), what),
        h('div', { class: 'it-do' }, comparisonPick(how, CHECKS), needsValue(c.how) ? formula(c.right, 'What to compare it with', ab + '-with', (v) => { c.right = v; s.if = d.checks.every((x) => x.left) ? writeChecks(d) : ''; }) : null),
        checkTools(i, ab)));
    });
    wrap.append(h('button', { class: 'mini', type: 'button', 'data-ab': at + '-add-check', onclick: () => { d.checks.push({ left: '', how: 'empty', right: '' }); write(); redraw(`${at}-check-${d.checks.length - 1}`); } }, '+ Condition'));
    return wrap;
  }
  // what's still to pick or type in an If, said before the formula's own problem
  function unfinished(s) {
    const d = s && 'if' in s ? drafts.get(s) : null;
    if (!d || d === 'own') return '';
    return d.checks.some((c) => !c.left) ? 'Pick what the If checks.' : d.checks.some((c) => needsValue(c.how) && !c.right.trim()) ? 'Type what the If compares with, such as 0 or "late".' : '';
  }

  // what a formula can use: a tap puts it where the cursor is
  function drawNames() {
    for (const [el, fill] of refills) if (el !== document.activeElement) fill();
    const put = (text) => { if (!last?.isConnected) last = box.querySelector('.expr'); if (!last) return; const a = last.selectionStart ?? last.value.length, b = last.selectionEnd ?? a; last.setRangeText(text, a, b, 'end'); last.dispatchEvent(new Event('input')); last.focus(); };
    const chip = (text, kind) => h('button', { class: 'chip name-' + kind, type: 'button', 'data-ab': 'use:' + text, onpointerdown: (e) => e.preventDefault(), onclick: () => put(text) }, text);
    const row = (label, list) => (list.length ? h('div', {}, h('span', { class: 'muted small' }, label + ' '), list) : null);
    const mine = new Set(table?.table.fields.map((f) => f.name));
    names.replaceChildren(...[
      way === 'steps' ? row('Named in these steps', [...stepNames(holder.computed)].filter(Boolean).map((n) => chip(n, 'step'))) : null,
      table ? row('Columns', [...mine].filter((n) => n !== name).map((n) => chip(n, 'column'))) : null,
      row('Variables', copy.variables.filter((v) => v !== holder && !Array.isArray(v.value) && !mine.has(v.name)).map((v) => chip(v.name, 'variable'))),
      table ? null : row('Tables', copy.variables.filter((v) => v.table).flatMap((v) => v.table.fields.filter((f) => f.type === 'number').map((f) => chip(`sum(${v.name}, "${f.name}")`, 'table')).concat(chip(`count(${v.name})`, 'table')))),
      row('Functions', functionsOf(copy).filter(givesValue).map((f) => chip(`${f.name}(${f.params.join(', ')})`, 'function'))),
    ].filter(Boolean));
  }

  const toSteps = (from) => { try { steps = splitIntoSteps(from, [...copy.variables.map((v) => v.name), ...(table?.table.fields || []).map((f) => f.name), ...functionsOf(copy).map((f) => f.name)]); } catch { steps = [{ return: from }]; } way = 'steps'; drawWay(); };
  hint.append('This one\u2019s hard to read. ', h('button', { class: 'btn small', type: 'button', 'data-ab': 'computed-split', onclick: () => toSteps(oneLine) }, 'Split it into steps?'));
  const wayBtn = (id, label, fn) => h('button', { type: 'button', class: 'seg', 'data-way': id, 'data-ab': 'computed-way-' + id, onclick: fn }, label);
  const ways = h('div', { class: 'segs', role: 'group', 'aria-label': 'How to write it' },
    wayBtn('line', 'One line', () => { if (way === 'steps') { if (!oneLine && steps.length === 1 && 'return' in steps[0]) oneLine = steps[0].return; way = 'line'; drawWay(); } }),
    wayBtn('steps', 'In steps', () => { if (way === 'line') { if (steps) { way = 'steps'; drawWay(); } else toSteps(oneLine); } }));
  const body = h('div', { class: 'computed-edit' },
    nameBox ? h('div', { class: 'online-field' }, h('label', { for: 'computed-name' }, 'What\u2019s it called?'), nameBox) : null,
    h('p', { class: 'muted' }, table ? 'Every row uses this, and keeps its own answer up to date.' : 'One answer for the whole app. It keeps itself up to date.'),
    typed ? h('p', { class: 'muted', 'data-ab': 'computed-typed' }, `The answers take the place of what\u2019s typed in ${name} now.`) : null,
    ways, starts, box, hint, problem, look, names);
  const { dlg, close } = modal(isNew ? 'New computed value' : `How ${name} is computed`, body, h('div', { class: 'online-foot' },
    onTypeIn ? h('button', { class: 'btn', type: 'button', 'data-ab': 'computed-type-in', title: 'Keeps the answers there now, for you to change', onclick: () => { close(); onTypeIn(); } }, 'Type it in instead') : null, h('span', { class: 'spacer' }),
    h('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Cancel'), save));
  dlg.classList.add('computed-dlg');
  drawWay();
  (nameBox || last)?.focus();
}
export { FX };

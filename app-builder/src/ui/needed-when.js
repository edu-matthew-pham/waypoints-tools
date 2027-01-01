// Must be filled in: always, or only when something else is so. Picked from lists, and kept as a formula (core/needed-when.js)
import { h } from './dom.js';
import { firstPick, needsMore, readWhen, startValue, thingsToAsk, whenProblem, writeWhen } from '../core/needed-when.js';
import { exprScopeFor } from '../core/project.js';

const drafts = new WeakMap(); // behaviour -> { src, own, picks }: what the formula alone can't say, such as a value still to be typed

export function neededWhen(b, { project, screen, obj, changed }) {
  const things = thingsToAsk(project, screen, obj), ab = 'behaviour-mustBeFilledIn:when';
  const keep = (when, more = {}) => { b.when = when; drafts.set(b, { src: when, ...more }); changed(); };
  const draft = drafts.get(b)?.src === b.when ? drafts.get(b) : {};
  const state = draft.own ? null : draft.picks || readWhen(b.when, things), own = draft.own || (!!b.when && !state);
  const use = (next) => keep(next.picks.length ? writeWhen(next, things) : '', { picks: next.picks.length ? next : null });
  const always = !b.when && !own;
  const first = h('label', { class: 'f wide' }, h('span', {}, 'It’s needed'), h('select', { class: 'ctl', 'data-ab': ab, onchange: (e) => {
    if (e.target.value === 'always') return keep('');
    const pick = firstPick(things);
    return pick ? use({ join: 'and', picks: [pick] }) : keep('', { own: true });
  } }, h('option', { value: 'always', selected: always }, 'Always'), h('option', { value: 'when', selected: !always }, 'Only when…')));
  if (always) return first;

  if (own) {
    const problem = whenProblem(b.when, screen, obj, exprScopeFor(project, screen));
    return h('div', { class: 'need-when' }, first,
      h('label', { class: 'f wide' }, h('span', {}, 'This is true'), h('input', { class: 'ctl expr', value: b.when, placeholder: 'CostInput.value > 100', spellcheck: 'false', autocomplete: 'off', 'data-ab': ab + '-own', onchange: (e) => keep(e.target.value.trim(), { own: true }) })),
      problem ? h('p', { class: 'online-problem', role: 'alert' }, problem) : !b.when ? h('p', { class: 'muted small' }, 'Until you type something here, it’s always needed.') : null,
      things.length && (!b.when || readWhen(b.when, things)) ? h('button', { class: 'btn small', type: 'button', 'data-ab': ab + '-lists', onclick: () => (b.when ? keep(b.when) : use({ join: 'and', picks: [firstPick(things)] })) }, 'Pick from lists') : null);
  }

  const change = (i, next) => use({ ...state, picks: state.picks.map((p, at) => (at === i ? { ...p, ...next } : p)) });
  const row = (p, i) => {
    const thing = things.find((t) => t.id === p.id), key = `${ab}-${i}`, group = (label, kind) => { const all = things.filter((t) => t.id.startsWith(kind)); return all.length ? h('optgroup', { label }, all.map((t) => h('option', { value: t.id, selected: t === thing }, t.label === t.name ? t.name : `${t.label} (${t.name})`))) : null; };
    const what = h('select', { class: 'ctl', 'aria-label': 'What to check', 'data-ab': key, onchange: (e) => {
      if (e.target.value === 'own') return keep(b.when, { own: true });
      const to = things.find((t) => t.id === e.target.value);
      return change(i, { id: to.id, how: to.hows.some(([x]) => x === p.how) ? p.how : to.hows[0][0], value: startValue(to) });
    } }, group('Boxes on this screen', 'box:'), group('Variables', 'var:'), h('option', { value: 'own' }, 'Write my own…'));
    const how = h('select', { class: 'ctl', 'aria-label': 'How to check it', 'data-ab': key + '-how', onchange: (e) => change(i, { how: e.target.value }) }, thing.hows.map(([id, words]) => h('option', { value: id, selected: id === p.how }, words)));
    const at = { class: 'ctl flt-val', 'aria-label': 'What to compare it with', 'data-ab': key + '-with', onchange: (e) => change(i, { value: e.target.value }) };
    const value = !needsMore(p.how) ? null : thing.choices?.length ? h('select', at, [...new Set([...thing.choices, p.value])].map((c) => h('option', { value: c, selected: c === p.value }, c || '(nothing)')))
      : h('input', { ...at, type: ['number', 'date', 'time'].includes(thing.type) ? thing.type : 'text', step: 'any', value: p.value });
    return h('div', { class: 'flt-cond' }, what, how, state.picks.length > 1 ? h('button', { class: 'icon', type: 'button', 'aria-label': 'Take this condition out', title: 'Take this condition out', 'data-ab': key + '-remove', onclick: () => use({ ...state, picks: state.picks.filter((_, x) => x !== i) }) }, '×') : h('span', {}), value);
  };
  return h('div', { class: 'need-when', role: 'group', 'aria-label': 'When it’s needed' }, first,
    state.picks.flatMap((p, i) => [i === 1 ? h('select', { class: 'ctl flt-join', 'aria-label': 'All of these, or any of them', 'data-ab': ab + '-join', onchange: (e) => use({ ...state, join: e.target.value }) }, ['and', 'or'].map((w) => h('option', { value: w, selected: w === state.join }, w))) : i ? h('span', { class: 'muted small' }, state.join) : null, row(p, i)]),
    h('button', { class: 'btn small', type: 'button', 'data-ab': ab + '-add', onclick: () => use({ ...state, picks: [...state.picks, firstPick(things)] }) }, '+ Condition'),
    state.picks.some((p) => p.how === 'changed') ? h('p', { class: 'muted small' }, '“Has been changed” means it’s different from the row that was opened. On a form for a new row, nothing has been changed yet.') : null);
}

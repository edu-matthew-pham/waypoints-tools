// Matching a form's boxes to columns, on Design (rules: core/form-match.js): the tag on each box, what's offered in Properties,
// the note under the screen about boxes that were missed, and making a table from a whole form.
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { BOX_KINDS, NOT_SAVED, columnOf } from '../core/form-row.js';
import { labelOf, looksUp, looseForm, makeTable, matchFor, missedBoxes, planProblem, tablePlan, useMatch } from '../core/form-match.js';

const an = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const bold = (w) => h('strong', {}, w);
const who = (o, i) => (labelOf(o, i) ? ['The ', bold(labelOf(o, i)), ' box'] : [bold(o.name)]);

// Yes or no for one box. missed: it's in the note about boxes that were missed, so say what that means
export function offer(o, i, match, commit, project, missed) {
  const search = missed && looksUp(o, i), yes = match && h('button', { class: 'btn' + (search ? '' : ' primary'), type: 'button', 'data-ab': `match:${o.name}`, onclick: () => { if (useMatch(project, o, i, match)) commit(); } },
    match.column ? 'Yes, save it there' : `Add ${an(match.add)} column`);
  const no = h('button', { class: 'btn' + (search ? ' primary' : ''), type: 'button', 'data-ab': `match-none:${o.name}`, onclick: () => { i.savesTo = NOT_SAVED; commit(); } }, 'Don’t save this box');
  const says = match?.column ? [...who(o, i), ' looks like it belongs in ', bold(`${match.table}.${match.column}`), '.']
    : search ? [...who(o, i), ' isn’t saved. If it’s only for looking things up, that’s fine.']
    : missed ? [...who(o, i), ' isn’t saved, so what people put there will be lost.', match ? '' : ' Choose a column for it under Saves to.']
    : [match.table, ' has no ', bold(match.add), ' column yet.'];
  return h('div', { class: 'match-one' }, h('p', {}, ...says), h('div', { class: 'btn-row' }, ...(search ? [no, yes] : [yes, no]).filter(Boolean)));
}

// in Properties, under Saves to
export function matchOffer(project, screen, o, i, commit) {
  const match = matchFor(project, screen, o, i);
  return match ? h('div', { class: 'match-note', 'data-ab': 'match-offer' }, offer(o, i, match, commit, project)) : null;
}

// under the screen. inLines: Objects has them under each line instead (objects-view.js). The box that's selected has its offer in Properties instead
export function formNotes(project, screen, selId, { commit, remember, saves, inLines = false }) {
  const missed = inLines ? [] : missedBoxes(project, screen).filter(({ i }) => i.id !== selId || !matchFor(project, screen, ...boxAt(screen, selId)));
  if (missed.length) return [h('section', { class: 'match-note warn', 'data-ab': 'missed-boxes' }, h('h4', {}, missed.length === 1 ? 'One box isn’t saved anywhere' : `${missed.length} boxes aren’t saved anywhere`),
    missed.map(({ o, i }) => offer(o, i, matchFor(project, screen, o, i), commit, project, true)))];
  if (!looseForm(project, screen).length) return [];
  return [h('section', { class: 'match-note', 'data-ab': 'loose-form' }, h('h4', {}, 'Nothing on this form is saved yet'),
    h('p', {}, 'App Builder can make a table with a column for each box. Each time someone saves, it gets a new row.'),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn', type: 'button', 'data-ab': 'make-table', onclick: () => tableDialog(project, screen, { commit, remember, saves }) }, 'Make a table to keep these in')))];
}
const boxAt = (screen, id) => { const o = screen.objects.find((x) => x.instances.some((i) => i.id === id)); return [o, o?.instances.find((i) => i.id === id)]; };

function tableDialog(project, screen, { commit, remember, saves }) {
  const plan = tablePlan(project, screen), bad = h('p', { class: 'computed-bad', role: 'alert', 'data-ab': 'make-table-bad' });
  const button = saves ? plan.button : null; const adds = saves && plan.adds; let wire = !!button || adds;
  const make = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'make-table-go', onclick: () => { if (planProblem(project, plan)) return; makeTable(project, { ...plan, button: wire ? button : null, addTo: wire && adds ? screen : null }, { remember }); close(); commit(); } }, 'Make the table');
  const check = () => { const why = planProblem(project, plan); bad.textContent = why; bad.hidden = !why; make.disabled = !!why; };
  const type = (value, label, ab, set) => h('input', { class: 'ctl', value, 'aria-label': label, 'data-ab': ab, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'none', oninput: (e) => { set(e.target.value.trim()); check(); } });
  const rows = plan.columns.map((c, n) => {
    const label = labelOf(c.o, c.i) || c.o.name, row = h('div', { class: 'match-row' + (c.keep ? '' : ' off') });
    row.append(h('input', { type: 'checkbox', checked: c.keep, 'aria-label': `Keep ${label}`, 'data-ab': `make-table-keep:${n}`, onchange: (e) => { c.keep = e.target.checked; row.classList.toggle('off', !c.keep); check(); } }),
      type(c.name, `Column for ${label}`, `make-table-name:${n}`, (v) => { c.name = v; }),
      h('select', { class: 'ctl', 'aria-label': `Kind of column for ${label}`, onchange: (e) => { c.type = e.target.value; } }, [['text', 'Text'], ['number', 'Number'], ['list', 'List']].map(([v, w]) => h('option', { value: v, selected: v === c.type }, w))),
      h('small', {}, `${label} box${c.keep ? '' : ': looks like it’s for looking something up, so it’s left out'}`));
    return row;
  });
  const { close } = modal('Make a table to keep these in', h('div', {},
    h('label', { class: 'f wide' }, h('span', {}, 'Table name'), type(plan.name, 'Table name', 'make-table-table', (v) => { plan.name = v; })),
    h('p', { class: 'muted small' }, 'Untick anything you don’t want to keep. You can change the names.'), rows,
    button || adds ? h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: true, 'data-ab': 'make-table-save', onchange: (e) => { wire = e.target.checked; } }), h('span', {}, button ? `Make the ${button.instances[0].text || button.name} button save this form` : 'Add a Save button')) : null, bad),
  h('div', { class: 'btn-row' }, make, h('button', { class: 'btn', type: 'button', 'data-ab': 'cancel', onclick: () => close() }, 'Not now')));
  check();
}

// Once a form has a box that saves, each of its boxes says where it goes
export function tagBoxes(stage, project, screen) {
  const missed = new Set(missedBoxes(project, screen).map(({ i }) => i.id));
  for (const o of screen.objects) if (BOX_KINDS.includes(o.kind)) for (const i of o.instances) {
    const wrap = stage.nodes.get(i.id)?.wrap; if (!wrap) continue;
    const tag = columnOf(i.savesTo) ? `→ ${columnOf(i.savesTo)[1]}` : missed.has(i.id) ? 'not saved' : '';
    if (tag) wrap.dataset.saves = tag; else delete wrap.dataset.saves;
    wrap.classList.toggle('unsaved', missed.has(i.id));
  }
}

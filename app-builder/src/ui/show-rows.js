// How a table's rows are shown, in Properties (rules: core/show-rows.js): Show them as, and the grid with a line for each column.
// Also the offer, under a form that saves, to make the screen people see its rows on.
import { h } from './dom.js';
import { summariesFor } from '../core/table-view.js';
import { LOOKS, addRowsScreen, gridOf, lookOf, lookStops, unshownTable, useGrid, useLook, wordsOf } from '../core/show-rows.js';

const own = new Set(); // copies whose look was chosen as My own design, while they still look like lines of columns

const sumsOn = new Set(); // Tables whose summary row is ticked, while no column has a summary yet

// addComputed(done): opens the editor for a new computed column, or null
export function rowsProps(project, screen, obj, inst, { commit, notify, addComputed }) {
  const read = lookOf(screen, obj, inst), look = read !== 'table' && own.has(inst.id) ? 'own' : read, tab = look === 'table';
  const pick = h('select', { class: 'ctl', 'data-ab': 'prop:look', onchange: (e) => {
    const to = e.target.value, why = lookStops(project, screen, obj, inst, to);
    if (why) { e.target.value = look; notify(why); return; }
    if (to === 'own') own.add(inst.id); else own.delete(inst.id);
    if (to !== read) useLook(project, screen, obj, inst, to);
    commit();
  } }, LOOKS.map(([v, words]) => h('option', { value: v, selected: v === look }, words)));
  const out = [h('label', { class: 'f wide' }, h('span', {}, 'Show them as'), pick)];
  if (look === 'own') return out;
  const rows = gridOf(project, screen, obj, inst), set = (fn) => { fn(); useGrid(project, screen, obj, inst, rows, look); commit(); };
  const fields = project.variables.find((v) => v.name === inst.source).table.fields, summing = tab && (sumsOn.has(inst.id) || rows.some((r) => r.sum));
  const sumPick = (r) => h('label', { class: 'grid-sum' }, 'Summary', h('select', { class: 'ctl', 'aria-label': `Summary of ${r.name}`, 'data-ab': `sum:${r.name}`, onchange: (e) => set(() => { r.sum = e.target.value; }) },
    h('option', { value: '' }, 'None'), summariesFor(fields.find((f) => f.name === r.name)).map((k) => h('option', { value: k, selected: r.sum === k }, k))));
  // a number column can be money (2.94.0): 1450 is shown as $1,450.00, and is still 1450 to events
  const moneyTick = (r) => h('label', { class: 'check grid-money' }, h('input', { type: 'checkbox', checked: r.money, 'aria-label': `Show ${r.name} as money`, 'data-ab': `money:${r.name}`, onchange: (e) => set(() => { r.money = e.target.checked; }) }), h('span', {}, 'Money, such as $1,450.00'));
  const line = (r, n) => h('div', { class: 'grid-row' + (r.on ? '' : ' off') },
    h('input', { type: 'checkbox', checked: r.on, 'aria-label': `Show ${r.name}`, 'data-ab': (tab ? 'column:' : 'show:') + r.name, onchange: (e) => {
      if (!e.target.checked && rows.filter((x) => x.on).length === 1) { e.target.checked = true; notify('At least one column has to show.'); return; }
      set(() => { r.on = e.target.checked; });
    } }),
    h('span', { class: 'grid-name' }, r.name, r.computed ? h('b', { class: 'fx' }, ' fx') : null),
    r.picture && !tab ? h('span') : h('input', { class: 'ctl', value: tab ? r.heading : r.label, placeholder: tab ? r.name : '', disabled: !r.on, autocomplete: 'off', 'aria-label': `${tab ? 'Heading' : 'Label'} for ${r.name}`, 'data-ab': `${tab ? 'heading' : 'label'}:${r.name}`, onchange: (e) => set(() => { r[tab ? 'heading' : 'label'] = e.target.value; }) }),
    h('button', { class: 'icon', type: 'button', title: `Move ${r.name} up`, 'aria-label': `Move ${r.name} up`, 'data-ab': `up:${r.name}`, disabled: !r.on || !n, onclick: () => set(() => { rows.splice(n - 1, 0, rows.splice(n, 1)[0]); }) }, '↑'),
    tab && r.on && fields.find((f) => f.name === r.name).type === 'number' ? moneyTick(r) : null,
    summing && r.on ? sumPick(r) : null);
  out.push(h('fieldset', { class: 'f wide grid-rows', 'data-ab': 'what-to-show' }, h('legend', {}, 'Columns to show'),
    h('div', { class: 'grid-row head' }, h('span'), h('span', {}, 'Column'), h('span', {}, tab ? 'Heading' : 'Label'), h('span')), rows.map(line)));
  if (addComputed) out.push(h('button', { class: 'btn', type: 'button', 'data-ab': 'add-computed-column', onclick: () => addComputed((name) => {
    const now = gridOf(project, screen, obj, inst), r = now.find((x) => x.name === name);
    if (r && !r.on) { r.on = true; r.label = r.heading = ''; if (tab) r.heading = wordsOf(name); else r.label = `${wordsOf(name)}:`; useGrid(project, screen, obj, inst, [...now.filter((x) => x.on && x !== r), r, ...now.filter((x) => !x.on)], look); }
  }) }, '+ Computed column'));
  if (tab) out.push(h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: summing, 'data-ab': 'prop:summary', onchange: (e) => {
    const on = e.target.checked; if (on) sumsOn.add(inst.id); else sumsOn.delete(inst.id);
    set(() => { for (const r of rows) r.sum = on && r.on && fields.find((f) => f.name === r.name).type === 'number' ? 'Total' : ''; });
  } }), h('span', {}, 'Summary row at the bottom')));
  if (tab) out.push(h('label', { class: 'f check wide' }, h('input', { type: 'checkbox', checked: inst.dates === 'words', 'data-ab': 'prop:dates', onchange: (e) => { if (e.target.checked) inst.dates = 'words'; else delete inst.dates; commit(); } }), h('span', {}, 'Show dates in words, such as 4 January 2027')));
  return out;
}

// under a form whose table nothing shows yet
export function rowsNote(project, screen, { made }) {
  const name = unshownTable(project, screen);
  if (!name) return null;
  const go = (look) => () => made(addRowsScreen(project, screen, name, look));
  return h('section', { class: 'match-note', 'data-ab': 'show-rows' }, h('h4', {}, 'Show them on a screen?'),
    h('p', {}, `App Builder can add a ${wordsOf(name)} screen, where people see them all and tap one to change or remove it.`),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn primary', type: 'button', 'data-ab': 'show-rows:cards', onclick: go('stack') }, 'Show as cards'), h('button', { class: 'btn primary', type: 'button', 'data-ab': 'show-rows:table', onclick: go('table') }, 'Show as a table')));
}

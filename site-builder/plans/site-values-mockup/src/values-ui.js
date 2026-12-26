// What the mock-up adds to the screen: the list of values in Whole site, Show when on a part, the action in Behaviour, and
// what the values are now in Preview.
import { h } from '../../../src/ui/dom.js';
import { commit, page, pick, goToPage, say, state } from '../../../src/state.js';
import { find, uid } from '../../../src/core/tree.js';
import { shows } from '../../../src/core/levels.js';
import { partName } from '../../../src/core/behaviour-draft.js';
import { NAME, SIGNS, kindOf, renameValue, siteActionText, usesOf, valueNamed, whenText, written } from './values.js';
import { bindSiteValues } from './bind-values.js';

const offered = () => shows(state.set, 'behaviour') && !state.locked;
const values = () => state.project.values || [];
const KINDS = [['yes', 'true/false'], ['number', 'number'], ['text', 'text']];
const select = (label, value, options, change, more = {}) => { const s = h('select', { 'aria-label': label, onchange: (e) => change(e.target.value), ...more }, ...options.map(([v, t]) => h('option', { value: v }, t))); s.value = value; return s; };
// A box that suits the value: true or false, a number, or words
function amount(label, now, change, more = {}) {
  const kind = kindOf(now);
  if (kind === 'yes') return select(label, String(now), [['true', 'true'], ['false', 'false']], (v) => change(v === 'true'), more);
  return h('input', { type: kind === 'number' ? 'number' : 'text', step: 'any', 'aria-label': label, value: String(now), oninput: (e) => { const v = e.target.value; if (kind === 'text') change(v); else if (v !== '' && Number.isFinite(Number(v))) change(Number(v)); }, ...more });
}

// ---- Whole site ----
let showing = null; // the value whose uses are open
export function valuesSection(redraw) {
  if (!offered() && !values().length) return '';
  const row = (v, i) => {
    const uses = usesOf(state.project, v.name);
    const name = h('input', { type: 'text', class: 'sv-name', 'aria-label': 'Name', 'data-value-name': v.name, value: v.name, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', onchange: () => {
      const to = name.value.trim();
      if (to === v.name) return;
      const why = !NAME.test(to) ? 'A name is one word: letters and numbers, starting with a letter.' : valueNamed(state.project, to) ? `There’s already a value called ${to}.` : '';
      if (why) { name.value = v.name; return say(why); }
      commit(() => renameValue(state.project, v.name, to), { message: uses.length ? `Renamed. The ${uses.length === 1 ? 'place' : uses.length + ' places'} that used it changed too.` : 'Renamed.' });
      redraw();
    } });
    const kind = select('Kind', kindOf(v.start), KINDS, (k) => { if (uses.length) { say(`${v.name} is used in ${uses.length === 1 ? 'one place' : uses.length + ' places'}, so its kind can’t change.`); return redraw(); } commit(() => { state.project.values[i].start = { yes: false, number: 0, text: '' }[k]; }); redraw(); });
    return h('div', { class: 'sv-row', 'data-value-row': v.name },
      h('div', { class: 'sv-line' }, name, h('button', { type: 'button', class: 'sv-x', 'aria-label': `Delete ${v.name}`, title: 'Delete', onclick: () => {
        if (uses.length) { showing = v.name; redraw(); return say(`${v.name} is still used, so take it out of those places first.`); }
        commit(() => { state.project.values.splice(i, 1); }, { message: `Deleted ${v.name}. Undo brings it back.` }); redraw();
      } }, '×')),
      h('div', { class: 'sv-line' }, kind, h('label', { class: 'sv-start' }, 'Starts as ', amount(`${v.name} starts as`, v.start, (x) => commit(() => { state.project.values[i].start = x; }, { key: 'value ' + v.name })))),
      h('div', { class: 'sv-line' }, h('label', { class: 'sv-keep' }, h('input', { type: 'checkbox', checked: !!v.keep, 'data-keep': v.name, onchange: (e) => commit(() => { const x = state.project.values[i]; if (e.target.checked) x.keep = true; else delete x.keep; }) }), 'Remember between visits')),
      uses.length ? h('button', { type: 'button', class: 'sv-uses', 'aria-expanded': String(showing === v.name), onclick: () => { showing = showing === v.name ? null : v.name; redraw(); } }, `Used in ${uses.length === 1 ? 'one place' : uses.length + ' places'}`) : h('p', { class: 'hint sv-none' }, 'Not used yet'),
      showing === v.name && uses.length ? h('ul', { class: 'sv-list' }, ...uses.map((u) => h('li', {}, h('button', { type: 'button', onclick: () => { if (u.page && u.page.id !== page().id) goToPage(u.page.id); if (u.node) pick(u.node.id); } }, `${u.page?.name || 'Every page'}: ${u.node ? partName(u.node).slice(0, 32) : 'an event'}`), u.node ? h('span', {}, ' ' + u.how) : ''))) : '');
  };
  const add = () => {
    let n = 1; while (valueNamed(state.project, 'value' + n)) n++;
    commit(() => { state.project.valuesKey ||= uid(); state.project.values = [...values(), { name: 'value' + n, start: false }]; }, { message: 'Added a site value. Give it a name.' });
    redraw(); const box = document.querySelector(`[data-value-name=value${n}]`); box?.focus(); box?.select();
  };
  return h('details', { class: 'field sv', open: true }, h('summary', {}, 'Site values'),
    h('p', { class: 'hint' }, 'Every page shares these. Each visitor has their own, and they last until the tab is closed, or longer if you tick Remember.'),
    ...values().map(row), offered() ? h('button', { type: 'button', 'data-do': 'add-value', onclick: add }, '+ Value') : '');
}

// ---- A part ----
export function showWhenField(n, redraw) {
  if (n.type === 'navbar' || n.type === 'column' || n.type === 'footer') return '';
  const w = n.props.showWhen;
  if (!w && !offered()) return '';
  const put = (next, key) => commit(() => { const { props } = find(page(), n.id).node; if (next) props.showWhen = next; else delete props.showWhen; }, key ? { key } : {});
  const after = (what) => { redraw(); document.querySelector(`.props [data-when=${what}]`)?.focus(); };
  if (!values().length) return h('fieldset', { class: 'field sv-when' }, h('legend', {}, 'Show when'), h('p', { class: 'hint' }, 'Always. To choose when it shows, add a site value in Whole site first.'));
  const v = w && valueNamed(state.project, w.name), number = v && typeof v.start === 'number';
  return h('fieldset', { class: 'field sv-when' }, h('legend', {}, 'Show when'),
    select('Show when', w?.name || '', [['', 'Always'], ...values().map((x) => [x.name, 'Site.' + x.name]), ...(w && !v ? [[w.name, `Site.${w.name} (missing)`]] : [])], (name) => {
      const to = valueNamed(state.project, name);
      put(to ? { name, op: '==', value: typeof to.start === 'boolean' ? true : to.start } : null); after('name');
    }, { 'data-when': 'name' }),
    v ? h('div', { class: 'sv-line' }, select('Compared by', w.op, SIGNS.filter(([s]) => number || ['==', '!='].includes(s)).map(([s, t]) => [s, `${s}  ${t}`]), (op) => { put({ ...find(page(), n.id).node.props.showWhen, op }); after('op'); }, { 'data-when': 'op' }),
      amount('Value', w.value, (value) => { put({ ...find(page(), n.id).node.props.showWhen, value }, 'when ' + n.id); const c = document.querySelector('.props .sv-says'); if (c) c.textContent = whenText(find(page(), n.id).node.props.showWhen); }, { 'data-when': 'value' })) : '',
    w ? h('p', { class: 'hint' }, h('code', { class: 'sv-says' }, whenText(w))) : '',
    w ? h('p', { class: 'hint' }, 'Hidden isn’t secret: it’s still in the page’s code, where anyone can find it.') : '');
}
// Beside a paragraph's words
export function putValueIn(box, change) {
  if (!values().length) return '';
  return h('div', { class: 'sv-put' }, select('Put a site value in the words', '', [['', 'Put a site value in the words…'], ...values().map((v) => [v.name, `{Site.${v.name}}`])], (name) => {
    if (!name) return;
    const at = box.selectionStart ?? box.value.length, end = box.selectionEnd ?? at;
    box.setRangeText(`{Site.${name}}`, at, end, 'end'); change(); box.focus();
    document.querySelector('.sv-put select').value = '';
  }));
}
export const whenBadge = (n) => (n?.props?.showWhen ? h('span', { class: 'sv-badge', title: `Shows only when ${whenText(n.props.showWhen)}` }, whenText(n.props.showWhen).replace('Site.', '')) : '');

// ---- Behaviour ----
export const startSiteAction = (type) => { if (type === 'resetSite') return { type }; const v = values()[0]; return { type: 'siteValue', name: v?.name || '', op: '=', value: typeof v?.start === 'boolean' ? !v.start : v?.start ?? true }; };
export const siteActionChoices = () => (values().length ? [['Site values', [['siteValue', 'Change a site value'], ['resetSite', 'Reset Site']]]] : []);
export function siteActionFields(a, choose, draw, refresh) {
  if (a.type === 'resetSite') return h('p', { class: 'hint' }, `Puts every site value back to how it starts, even the ones that are remembered: ${values().map((v) => `${v.name} ${written(v.start)}`).join(', ')}.`);
  const v = valueNamed(state.project, a.name), number = typeof v?.start === 'number';
  const box = amount('To', a.value, (x) => { a.value = x; refresh(); const step = document.querySelector('.behaviour-order [aria-pressed=true]'); if (step) step.textContent = step.textContent.replace(/ .*/, ' ' + siteActionText(a)); });
  return h('div', {}, choose('Site value', a.name, [...(v ? [] : [[a.name, a.name || 'Choose a value']]), ...values().map((x) => [x.name, 'Site.' + x.name])], (name) => { const to = valueNamed(state.project, name); Object.assign(a, { name, op: '=', value: typeof to.start === 'boolean' ? !to.start : typeof to.start === 'number' ? 1 : to.start }); if (typeof to.start === 'number') a.op = '+='; draw(); }),
    number ? choose('Do what', a.op, [['=', '=  Set it to'], ['+=', '+=  Add'], ['-=', '-=  Subtract']], (op) => { a.op = op; draw(); }) : null,
    h('label', { class: 'behaviour-field' }, a.op === '=' ? 'Set it to' : 'How much', box));
}
export const siteActionCard = (a) => (a.type === 'resetSite' ? [['action', 'Reset Site'], ['', 'every site value goes back to its start']] : [['action', { '=': 'Set', '+=': 'Add', '-=': 'Subtract' }[a.op]], ['value', h('code', {}, siteActionText(a))]]);

// ---- Preview: stands in for a visitor's browser ----
const holder = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, clear: () => m.clear() }; };
const store = { visit: holder(), kept: holder() };
let bar, run = null;
export const mountValues = () => (bar = h('div', { class: 'sv-now', role: 'group', 'aria-label': 'Site values now', hidden: true }));
export function forgetValues() { store.visit.clear(); store.kept.clear(); }
export function runValues(doc, using) {
  run?.dispose(); run = null;
  if (!using) forgetValues(); // back in Design: the next visit starts fresh
  const on = using && values().length > 0;
  if (bar) bar.hidden = !on;
  if (!on) return;
  const start = () => { run?.dispose(); run = bindSiteValues(doc, values(), 'preview', store, show); run.draw(); show(); };
  const chip = (v) => { const x = run.now.get(v.name); return h('span', { class: 'sv-chip' + (x === v.start ? '' : ' changed'), 'data-now': v.name }, v.name, ' ', h('b', {}, written(x)), v.keep ? h('i', { title: 'Remembered between visits' }, ' kept') : ''); };
  function show() {
    bar.replaceChildren(h('strong', {}, 'Site values now'), ...values().map(chip), h('span', { class: 'sv-gap' }),
      h('button', { type: 'button', 'data-do': 'new-visit', title: 'As if the visitor closed the tab and came back. Only the remembered values stay.', onclick: () => { store.visit.clear(); start(); bar.querySelector('[data-do=new-visit]').focus(); } }, 'Close tab, come back'),
      h('button', { type: 'button', 'data-do': 'values-restart', title: 'As if it’s their first visit', onclick: () => { forgetValues(); start(); bar.querySelector('[data-do=values-restart]').focus(); } }, 'Start again'));
  }
  start();
}

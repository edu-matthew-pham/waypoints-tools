// The properties panel for what's picked, or for the page when nothing is.
import { h } from './dom.js';
import { isWritten } from '../core/generate.js';
import { TYPES, describe, holds } from '../core/types.js';
import { PICTURES } from '../core/pictures.js';
import { COLOURS, CORNERS, HEADINGS, STYLES, changed, choose, lookVars, mainShows } from '../core/looks.js';
import { find, putInRow, removeRow, rowPartners, setProp, walk } from '../core/tree.js';
import { commit, page, pickedNode, say, state } from '../state.js';
import { addNode } from './outline.js';

let area, shown;
export function mountProps(el) { area = el; }

const field = (label, input, hint) => {
  const id = 'f-' + Math.random().toString(36).slice(2, 8);
  input.id = id;
  if (hint) input.setAttribute('aria-describedby', id + '-hint');
  return h('div', { class: 'field' }, h('label', { for: id }, label), input, hint && h('p', { class: 'hint', id: id + '-hint' }, hint));
};
const textField = (label, name, get, set, hint) => field(label, h('input', { type: 'text', name, value: get(), oninput: (e) => set(e.target.value) }), hint);

// Style and colours for the whole site: start from one of each, then change parts of it
const SAME = 'Only the top of style.css changed. The HTML is the same.';
// A tiny page in a style, from the same variables style.css gets, in the site's colours now
const paint = (el, style) => { const { colours, own } = state.project.look, v = lookVars({ style, colours, own: { background: own.background, primary: own.primary, accent: own.accent } });
  for (const [k, x] of Object.entries({ ...v.colours, ...v.style })) el.style.setProperty('--' + k, x); };
const sketch = (style) => { const el = h('span', { class: 'sketch', 'data-sketch': style, 'aria-hidden': 'true' }, h('span', { class: 's-hero' }, h('b', {}, 'Aa'), h('i', {})), h('span', { class: 's-cards' }, ...[1, 2, 3].map(() => h('span', {}, h('i', {}), h('u', {}))))); paint(el, style); return el; };
function lookFields() {
  const { look } = state.project, now = lookVars(look);
  const change = (name, fn, message, key) => { commit(() => fn(state.project.look), { message, css: SAME, key }); if (!key) { renderProps(true); area.querySelector(`[name=${name}]${['style', 'colours'].includes(name) ? ':checked' : ''}`)?.focus(); } };
  const cards = (half, title, all, inside) => h('fieldset', { class: 'field looks ' + half }, h('legend', {}, title), ...Object.entries(all).map(([id, l]) => h('label', {},
    h('input', { type: 'radio', name: half, value: id, checked: look[half] === id, onchange: () => change(half, (k) => choose(k, half, id), `${title}: ${l.label}.`) }), h('span', {}, ...inside(l, id), look[half] === id && h('em', { 'data-changed': half }, 'changed')))),
    h('button', { type: 'button', class: 'back', 'data-back': half, onclick: () => change(half, (k) => choose(k, half, k[half]), `Back to ${all[look[half]].label}.`) }, `Back to ${all[look[half]].label}`));
  const colour = (label, name) => field(label, h('input', { type: 'color', name, value: now.colours[name], oninput: (e) => { change(name, (k) => { k.own[name] = e.target.value; }, `${label} changed.`, 'look' + name); note(); } }));
  const pickOne = (label, name, all, is) => field(label, h('select', { name, onchange: (e) => change(name, (k) => { k.own[name] = e.target.value; }, `${label} changed.`) },
    ...(Object.values(all).some(([, v]) => v === is) ? [] : [h('option', { value: '', selected: true, disabled: true }, 'From the style')]), ...Object.entries(all).map(([v, [text, css]]) => h('option', { value: v, selected: css === is }, text))));
  const usesAccent = Object.values(STYLES[look.style].vars).some((v) => v.includes('--accent')); // no point offering a colour that shows nowhere
  const links = h('p', { class: 'hint', 'data-note': 'links' });
  const note = () => { area.querySelectorAll('[data-sketch]').forEach((el) => paint(el, el.dataset.sketch)); const see = mainShows(state.project.look);
    for (const half of ['style', 'colours']) area.querySelectorAll(`[data-changed=${half}], [data-back=${half}]`).forEach((el) => { el.hidden = !changed(state.project.look, half); });
    links.textContent = [!see.links && 'Links use the text colour: the main colour would be hard to read on this background.', !see.shapes && 'The main colour and background are close, so other things may be hard to spot too.'].filter(Boolean).join(' '); };
  queueMicrotask(note); // once these are on the page
  return [cards('style', 'Style', STYLES, (l, id) => [sketch(id), h('span', {}, h('strong', {}, l.label), h('small', {}, l.about))]),
    cards('colours', 'Colours', COLOURS, (l) => [h('span', { class: 'dots', 'aria-hidden': 'true' }, ...['background', 'primary', 'accent'].map((k) => h('i', { style: 'background:' + l.vars[k] }))), l.label]),
    h('fieldset', { class: 'field own' }, h('legend', {}, 'Make it yours'), colour('Background', 'background'), colour('Main colour', 'primary'), usesAccent && colour('Accent colour', 'accent'),
      pickOne('Corners', 'corners', CORNERS, now.style.radius), pickOne('Headings', 'headings', HEADINGS, now.style['heading-font'])), links];
}

// Rebuilt when something else is picked or a change came from elsewhere (undo); left alone while typing in it.
export function renderProps(force = false) {
  const n = pickedNode(), key = n ? n.id : 'page';
  if (!force && shown === key && area.contains(document.activeElement)) return;
  shown = key;
  if (!n) {
    const p = page();
    return area.replaceChildren(h('h2', {}, 'Page'), h('p', { class: 'about' }, isWritten(p) ? 'You’re writing this page’s HTML. To build one from components instead, press New.' : 'Everything in the outline sits inside the page’s <body>.'),
      textField('Page title', 'title', () => p.title, (v) => commit(() => { page().title = v; }, { key: 'title' }), 'Shown on the browser tab and in search results.'),
      textField('Site name', 'name', () => state.project.name, (v) => commit(() => { state.project.name = v; }, { key: 'name' }), 'Used to name your download.'),
      ...lookFields());
  }
  const t = TYPES[n.type], id = n.id;
  const set = (name) => (v) => { let refused = ''; commit(() => { refused = setProp(page(), id, name, v); }, { key: id + name }); if (refused) say(refused); };
  const make = (f) => {
    const value = n.props[f.name];
    if (f.kind === 'long') return field(f.label, h('textarea', { name: f.name, rows: '4', value, oninput: (e) => set(f.name)(e.target.value) }));
    if (f.kind === 'tick') return h('label', { class: 'field tick' }, h('input', { type: 'checkbox', name: f.name, checked: value === 'yes', onchange: (e) => set(f.name)(e.target.checked ? 'yes' : '') }), f.label);
    if (f.kind === 'choice') return field(f.label, h('select', { name: f.name, onchange: (e) => set(f.name)(e.target.value) }, f.options.map(([v, label]) => h('option', { value: v, selected: v === value }, label))));
    if (f.kind === 'picture') return h('fieldset', { class: 'field' }, h('legend', {}, f.label), h('div', { class: 'pictures' }, Object.entries(PICTURES).map(([k, p]) => h('label', {},
      h('input', { type: 'radio', name: 'picture', value: k, checked: k === value, onchange: () => {
        // a description that still says what the old picture shows changes with it; one the student wrote stays
        commit(() => { const node = find(page(), id).node; if (node.props.alt === PICTURES[node.props.picture].alt) node.props.alt = p.alt; node.props.picture = k; });
        const alt = area.querySelector('[name=alt]'); if (alt) alt.value = find(page(), id).node.props.alt;
      } }), h('img', { src: 'data:image/svg+xml,' + encodeURIComponent(p.svg), alt: '' }), p.label))));
    if (f.kind === 'link') {
      const places = [...walk(page())].map((x) => x.node.props.anchor).filter(Boolean).map((a) => '#' + a);
      const input = textField(f.label, f.name, () => value, set(f.name), 'A web address, or # and the id of a section on this page' + (places.length ? ': ' + places.join(', ') : '') + '.');
      return input;
    }
    if (f.kind === 'anchor') return field(f.label, h('input', { type: 'text', name: f.name, value, onchange: (e) => { set(f.name)(e.target.value); e.target.value = find(page(), id).node.props[f.name]; } }), 'Lets a link jump here: name it about, then link to #about.');
    return textField(f.label, f.name, () => value, set(f.name), f.hint);
  };
  const only = holds(n.type)?.length === 1 ? holds(n.type)[0] : null;
  const inRow = ['row', 'cards'].includes(find(page(), id).parent?.type);
  const flow = inRow ? 'The row it’s in puts it beside its neighbours.' : t.flow === 'inline' ? 'Inline: sits in the line, beside its neighbours if there’s room.'
    : n.type === 'image' ? 'Block: on its own line. (Images start out inline; the CSS changes that.)' : 'Block: starts on its own line.';
  const side = rowPartners(page(), id).map(({ where, node }) => h('button', { 'data-row-with': where, onclick: () => commit(() => { state.picked = putInRow(page(), id, node.id).id; }, { message: 'Side by side, in a new row.' }) }, `Beside the one ${where}: ${describe(node)}`));
  area.replaceChildren(h('h2', {}, t.label), h('p', { class: 'about' }, t.about), h('p', { class: 'flow' }, flow), ...t.fields.map(make),
    side.length ? h('div', { class: 'field side' }, h('div', { class: 'legend' }, 'Put in a row'), ...side) : '',
    n.type === 'row' ? h('button', { 'data-do': 'unrow', onclick: () => commit(() => { state.picked = removeRow(page(), id)?.id ?? null; }, { message: 'Row removed. What was in it is stacked again.' }) }, 'Remove the row, keep what’s in it') : '',
    only ? h('button', { 'data-add': only, onclick: () => addNode(only) }, `Add a ${TYPES[only].label.toLowerCase()}`) : '');
}

// Mock-up. "Change its CSS": controls for the part that's picked. A control edits the text of Your CSS and nothing else.
import { h } from '../../../src/ui/dom.js';
import { definitionSyntax, lexer } from 'css-tree';
import { item, menuButton } from '../../../src/ui/menu.js';
import { commit, goToPage, openSettings, page, pick, state } from '../../../src/state.js';
import { find, isShared, readClasses, walk, slug, CLASS_TOKEN } from '../../../src/core/tree.js';
import { TYPES } from '../../../src/core/types.js';
import { RESERVED_CLASSES, componentById } from '../../../src/core/components.js';
import { isWritten, pageHtml, linesToText, partTag, siteCss } from '../../../src/core/generate.js';
import { analyzeCss, cssInHtml } from '../../../src/core/custom-css.js';
import { shows } from '../../../src/core/levels.js';
import { expandCss } from '../../../src/ui/css-editor.js';
import { previewElement } from '../../../src/ui/preview.js';
import { sizePictures } from '../../../src/ui/templates.js';
import { renderProps } from '../../../src/ui/props.js';
import { snapshot } from '../../../src/ui/css-why.js'; // not exported on main: build.mjs adds the word "export" to its copy
import { placeForComponent } from './looks.js';
import { addDecl, addRule, lineAt, put, removeDecl, rulesFor, slots } from './css-edit.js';

const css = () => state.project.customCss || '';
const chosen = new Map(); // part id -> selector picked for it
const names = new Map(); // part id -> the name typed for "just this one"
let last = null; // last: { selector, name, was } the change just made, to mark its line
// A button in My components changed this line
export function mark(selector, name) { last = { selector, name, was: null }; }
export function reset() { chosen.clear(); names.clear(); last = null; }

// ---- Which things a rule changes ----
const tagOf = (node) => { const t = partTag(node, state.project); return { name: /^<([\w-]+)/.exec(t)[1], classes: / class="([^"]*)"/.exec(t)?.[1].split(/\s+/) || [] }; };
const kindOf = (node) => { const t = tagOf(node), c = t.classes.find((x) => RESERVED_CLASSES.has(x)); return c ? '.' + c : t.name; };
// Every part on the site a class or tag selector fits: [{ page, id?, title }]
export function uses(selector) {
  const out = [], seen = new Set();
  for (const p of state.project.pages) {
    if (!isWritten(p)) for (const { node } of walk(p)) {
      const t = tagOf(node);
      if (selector.startsWith('.') ? t.classes.includes(selector.slice(1)) : t.name === selector) out.push({ page: p, id: node.id, title: title(node) });
    } else {
      const doc = new DOMParser().parseFromString(p.html, 'text/html');
      for (const el of doc.querySelectorAll(selector)) out.push({ page: p, title: el.textContent.trim().slice(0, 30) || el.localName });
    }
  }
  return out;
}
const firstWords = (n) => n.props.text || (n.children || []).map(firstWords).find(Boolean) || '';
const title = (n) => firstWords(n).slice(0, 34) || TYPES[n.type].label;
const label = (n) => (n.type === 'heading' ? `heading ${n.props.level}` : TYPES[n.type].label.toLowerCase());
const count = (n, one) => `${n} ${one}${n === 1 ? '' : /(s|x|ch)$/.test(one) ? 'es' : 's'}`;
const spread = (list) => { const pages = new Set(list.map((u) => u.page)).size; return `${list.length} on ${count(pages, 'page')}`; };

const nameFor = (node) => {
  if (names.has(node.id)) return names.get(node.id);
  const word = slug(firstWords(node)).split('-').slice(0, 2).join('-'), base = (word ? word + '-' : 'my-') + slug(TYPES[node.type].label);
  let name = /^\d/.test(base) ? 'my-' + base : base, n = 2;
  while (uses('.' + name).length || RESERVED_CLASSES.has(name)) name = `${base}-${n++}`;
  return name;
};
function options(node) {
  const kind = kindOf(node), comp = node.props.component && componentById(state.project, node.props.component);
  const list = [];
  for (const c of readClasses(node.props.classes)) list.push({ selector: '.' + c, own: true, text: uses('.' + c).length === 1 ? `Just this ${label(node)}` : `Everything named ${c}` });
  if (comp) list.push({ selector: '.' + comp.className, own: true, text: `Every “${comp.name}”` });
  list.push({ selector: kind, text: `Every ${label(node)}` });
  if (!isShared(node) && !list.some((o) => o.text.startsWith('Just this'))) list.push({ selector: 'new', text: `Just this ${label(node)}` });
  return list;
}
// Only a name the person has already written a rule for is taken for granted. Anything wider is asked
const target = (node) => {
  const list = options(node), kept = list.find((o) => o.selector === chosen.get(node.id));
  return kept || (chosen.get(node.id) === 'ask' ? null : list.find((o) => o.own && rulesFor(css(), o.selector)?.length !== 0)) || null;
};
const selectorOf = (node, t) => (t.selector === 'new' ? '.' + nameFor(node) : t.selector);

// ---- Making one change ----
let burst = 0, at = 0, held = false, lastKey = '';
addEventListener('pointerdown', () => { held = true; burst++; }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { held = false; at = 0; }, true);
// Dragging, or pressing an arrow key over and over, is one Undo
function undoKey(what) { const now = Date.now(); if (what !== lastKey || (!held && now - at > 1200)) burst++; at = now; lastKey = what; return `control ${what} ${burst}`; }

function write(node, t, name, make, message = '') {
  const selector = selectorOf(node, t), text = css(), was = rulesFor(text, selector)?.at(-1)?.decls.findLast((d) => d.name === name)?.value;
  const key = undoKey(node.id + selector + name);
  if (last?.key !== key) last = { key, selector, name, was };
  commit(() => {
    if (t.selector === 'new') { const n = find(page(), node.id).node; n.props.classes = [...readClasses(n.props.classes), selector.slice(1)]; }
    state.project.customCss = make(text, selector);
  }, { key, message });
  if (t.selector === 'new') chosen.set(node.id, selector);
}
const setNew = (name, value, first) => (text, selector) => {
  const rule = rulesFor(text, selector).at(-1);
  return rule ? addDecl(text, rule, name, value) : addRule(text, selector, name, value, first, (state.project.components || []).some((c) => '.' + c.className === selector) ? { at: placeForComponent(text) } : {});
};

// ---- What a control shows ----
const hexOf = (v) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = '#010203'; c.fillStyle = v; const s = c.fillStyle; return /^#/.test(s) && !(s === '#010203') ? s : null; };
const tidy = (n) => String(Math.round(n * 1000) / 1000);
const remPx = 16;
// Sizes: a number and a unit. Only the units that make sense for that property, and a slider's least, most and step for each
const SPACE = { rem: [0, 6, 0.25], px: [0, 96, 1], vw: [0, 20, 0.5] }, WIDE = { rem: [0, 64, 1], px: [0, 1024, 8], '%': [0, 100, 1], vw: [0, 100, 1] };
const SIZES = { 'font-size': { rem: [0.5, 5, 0.1], px: [8, 80, 1], em: [0.5, 5, 0.1], vw: [0.5, 10, 0.1] }, 'border-radius': { px: [0, 48, 1], rem: [0, 3, 0.125] }, border: { px: [0, 20, 1], rem: [0, 1.25, 0.0625] }, 'border-width': { px: [0, 20, 1], rem: [0, 1.25, 0.0625] },
  'letter-spacing': { em: [0, 0.5, 0.01], px: [0, 10, 0.5] }, width: WIDE, 'max-width': WIDE, gap: SPACE };
const ACROSS = /^((min-|max-)?width|padding|margin|text-indent|left$|right$)/; // where a % is a share of the width of the space it's in
const unitsFor = (name) => SIZES[name] || (/^(padding|margin)/.test(name) ? SPACE : { rem: [], px: [], ...(ACROSS.test(name) && { '%': [] }) });
const UNIT = { rem: 'Grows if the reader picks bigger text', px: 'Always the same size', em: 'Grows with the text around it', vw: 'A share of the screen’s width', '%': 'A share of the space it’s in' };
const longhand = { padding: 'padding-top', margin: 'margin-top', 'border-radius': 'border-top-left-radius', background: 'background-color', border: 'border-top-width' };
// Plain words for the common ones, and which ones get more than a text box
const PLAIN = { padding: 'space inside', margin: 'space outside', border: 'edge', 'border-radius': 'corners', color: 'text colour', background: 'behind it', 'background-color': 'behind it', 'font-size': 'text size' };
const COMMON = ['padding', 'margin', 'border', 'border-radius', 'color', 'background', 'font-size'];
const COLOURS = /color$|^(background|fill|stroke)$/;
// Which control a property gets. CSS's own grammar says what a property takes, and css-tree has that grammar, so nobody keeps a list of every property.
// Written by hand: a slider's least and most (SIZES), shorter lists where the full one is long (CHOICES), and border, which is three things on one line.
const CHOICES = { 'font-style': ['normal', 'italic'], 'text-align': ['left', 'center', 'right', 'justify'], 'text-transform': ['none', 'uppercase', 'lowercase', 'capitalize'], display: ['block', 'inline-block', 'flex', 'grid', 'none'] };
const kinds = new Map();
function kindOfValue(name) {
  if (kinds.has(name)) return kinds.get(name);
  const takes = (v) => !lexer.matchProperty(name, v).error;
  let kind = 'text';
  if (name.startsWith('--') || !lexer.getProperty(name)) kind = 'text';
  else if (name === 'background' || (takes('#123456') && !takes('1px'))) kind = 'colour';
  else if (takes('1px') && !takes('#123456')) kind = 'size';
  else if (takes('2') && !takes('#123456')) kind = 'number';
  else if (words(name)) kind = 'list';
  kinds.set(name, kind); return kind;
}
// Every word a property takes, or null if it takes anything else too, such as a size or a picture
function words(name) {
  const out = new Set(), seen = new Set(); let only = true;
  const look = (found) => { if (!found?.syntax) { only = false; return; }
    definitionSyntax.walk(found.syntax, (n) => {
      if (n.type === 'Keyword') out.add(n.name);
      else if (n.type === 'Function') only = false;
      else if (n.type === 'Type' || n.type === 'Property') { const id = n.type + n.name; if (seen.has(id)) return; seen.add(id); look(n.type === 'Type' ? lexer.getType(n.name) : lexer.getProperty(n.name)); }
    }); };
  look(lexer.getProperty(name));
  return only ? [...out].filter((w) => CSS.supports(name, w) && !w.startsWith('-')) : null;
}
const listFor = (name) => CHOICES[name] || (kindOfValue(name) === 'list' && words(name)) || [];
const EXAMPLES = { 'letter-spacing': ['0.05em', '1px'], 'font-weight': ['400', '700'], 'line-height': ['1.4', '1.8'], 'max-width': ['30rem', '100%'], opacity: ['0.8'], 'box-shadow': ['0 4px 12px gray'], 'text-shadow': ['1px 1px 2px gray'], transform: ['rotate(2deg)'] };
const EVERYTHING = () => shows(state.set, 'local-css'); // Any property is only in Everything
let names_;
const NAMES = () => (names_ ||= [...getComputedStyle(document.body)].filter((n) => !n.startsWith('-') && !/block|inline/.test(n)).concat(COMMON, 'gap', 'font', 'outline', 'text-decoration', 'overflow').filter((n, k, all) => all.indexOf(n) === k).sort());
const SOURCE = { generated: 'Site Builder’s own CSS', site: 'Your CSS', page: 'this page’s CSS', inline: 'the CSS on the part itself' };

export function controls(node, area) {
  if (!shows(state.set, 'custom-css')) return '';
  const box = h('section', { class: 'field vc', 'aria-label': 'Change its CSS' });
  const now = () => find(page(), node.id)?.node || node;
  const again = (focus) => { const scroll = area.scrollTop, key = focus || document.activeElement?.dataset?.vc, was = document.activeElement, sel = was?.type === 'text' && [was.selectionStart, was.selectionEnd]; renderProps(true); area.scrollTop = scroll;
    const next = key && area.querySelector(`[data-vc="${CSS.escape(key)}"]`); next?.focus({ preventScroll: true }); if (sel && next?.type === 'text') next.setSelectionRange(...sel); seeNote(area); };
  const el = () => previewElement(node.id), computed = (p) => { const e = el(); return e ? e.ownerDocument.defaultView.getComputedStyle(e).getPropertyValue(p) : ''; };
  const t = target(node), selector = t && selectorOf(node, t), rules = t ? rulesFor(css(), selector) : [];
  const hits = t && t.selector !== 'new' ? uses(selector) : [];

  // Which ones?
  const which = () => {
    const list = options(node), name = h('input', { type: 'text', 'data-vc': 'name', 'aria-label': 'A name for it', value: nameFor(node), spellcheck: 'false', autocomplete: 'off' });
    const say = h('p', { class: 'hint', 'aria-live': 'polite' }, 'Its name in the code. Give another part the same name and it changes too.');
    const go = (o) => { chosen.set(node.id, o.selector); last = null; showOn([]); again('which'); };
    const useName = () => {
      const v = name.value.trim().replace(/^\./, '');
      if (!CLASS_TOKEN.test(v)) { say.textContent = 'Use letters, numbers and dashes, with no spaces.'; return name.focus(); }
      if (RESERVED_CLASSES.has(v) || (state.project.components || []).some((c) => c.className === v)) { say.textContent = 'That name is already used for something else.'; return name.focus(); }
      names.set(node.id, v); go({ selector: 'new' });
    };
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); useName(); } });
    return h('div', { class: 'vc-which', role: 'group', 'aria-label': 'What should change?' }, h('p', { class: 'vc-ask' }, 'What should change?'),
      ...list.map((o) => {
        const fits = o.selector === 'new' ? [{ page: page(), id: node.id }] : uses(o.selector), ids = fits.filter((u) => u.page.id === page().id).map((u) => u.id);
        const choice = h('button', { type: 'button', class: 'vc-choice', 'data-vc': 'choice ' + o.selector, onclick: () => (o.selector === 'new' ? useName() : go(o)), onpointerenter: () => showOn(ids), onpointerleave: () => showOn([]), onfocus: () => showOn(ids), onblur: () => showOn([]) },
          h('strong', {}, o.text), h('span', {}, o.selector === 'new' ? 'only this one' : spread(fits)), h('code', {}, o.selector === 'new' ? '.' + nameFor(node) : o.selector));
        if (o.selector !== 'new') return choice;
        name.addEventListener('input', () => { choice.querySelector('code').textContent = '.' + name.value.trim().replace(/^\./, ''); });
        return h('div', { class: 'vc-new' }, choice, h('label', {}, 'Name ', name), say);
      }));
  };
  const chosenLine = () => h('div', { class: 'vc-target' },
    h('div', {}, h('span', {}, 'Changing '), h('strong', {}, t.text[0].toLowerCase() + t.text.slice(1)), ' ', h('code', {}, selector)),
    h('div', { class: 'vc-row' }, hits.length > 1
      ? h('button', { type: 'button', class: 'vc-link', 'data-vc': 'show', onclick: () => showAll(node, selector, t.text), onpointerenter: () => showOn(hits.filter((u) => u.page.id === page().id).map((u) => u.id)), onpointerleave: () => showOn([]) }, `${spread(hits)} · Show`)
      : h('span', { class: 'hint' }, 'Only this one'),
      h('button', { type: 'button', class: 'vc-link', 'data-vc': 'which', onclick: () => { chosen.set(node.id, 'ask'); again('choice ' + t.selector); } }, 'Choose again…')));

  const fresh = () => { const x = target(now()) || t, sel = selectorOf(now(), x), all = rulesFor(css(), sel); return { x, sel, all, r: all?.at(-1) }; };

  // ---- The CSS, to read or type in. The table and this are the same text ----
  const code = h('div', { class: 'vc-code', role: 'group', 'aria-label': 'The CSS' });
  const head = h('div', { class: 'vc-code-head' }), after = h('p', { class: 'hint', 'aria-live': 'polite' }), back = h('div', { class: 'vc-back', 'aria-hidden': 'true' });
  const typed = h('textarea', { 'data-vc': 'code', 'aria-label': 'This rule in Your CSS', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', wrap: 'off' });
  let from = 0, length = 0; // where the rule is in the whole text, so it can be half-typed for a while
  const drawBack = (line = 0, first = 1) => back.replaceChildren(...typed.value.split('\n').map((_, k) => h('i', { 'data-changed': line === first + k }, String(first + k))));
  const drawCode = () => {
    const { sel, r } = fresh();
    if (!r) {
      typed.value = `${sel} {\n\n}`; typed.disabled = true; from = -1; drawBack();
      head.replaceChildren(h('strong', {}, 'Your CSS'), h('span', {}, 'nothing for this yet')); after.textContent = 'Add a property and its rule starts here.';
    } else {
      const text = css(), first = lineAt(text, r.start), changed = last?.selector === sel ? r.decls.findLast((d) => d.name === last.name) : null;
      typed.disabled = false; from = r.start; length = r.end - r.start; if (typed.value !== text.slice(r.start, r.end)) typed.value = text.slice(r.start, r.end);
      drawBack(changed?.line, first);
      head.replaceChildren(h('strong', {}, 'Your CSS'), h('span', {}, `line ${changed ? changed.line : first}`), h('button', { type: 'button', class: 'vc-link', 'data-vc': 'edit', onclick: () => expandCss({ start: changed?.start ?? r.start, end: changed?.end ?? r.start }) }, 'See all of it'));
      after.replaceChildren(...(changed && last.was !== null ? [last.was ? 'It was ' : 'New line.', last.was ? h('code', {}, last.was) : '', last.was ? '.' : '', hits.length > 1 ? ` Changes ${spread(hits)}.` : ''] : []));
    }
    typed.rows = Math.min(9, Math.max(3, typed.value.split('\n').length));
  };
  typed.addEventListener('scroll', () => { back.scrollTop = typed.scrollTop; });
  typed.addEventListener('input', () => {
    const text = css(), whole = text.slice(0, from) + typed.value + text.slice(from + length);
    length = typed.value.length; last = null;
    commit(() => { state.project.customCss = whole; }, { key: undoKey(node.id + ' typed') });
    drawBack(0, lineAt(whole, from)); typed.rows = Math.min(9, Math.max(3, typed.value.split('\n').length));
    after.textContent = ''; drawTable(); area.querySelector('.vc-looks')?.refresh();
  });
  typed.addEventListener('change', () => requestAnimationFrame(() => { if (box.isConnected) again(); }));

  // ---- The table: one row for each line in the rule ----
  const table = h('table', { class: 'vc-table' }), addBox = h('div', { class: 'vc-add' });
  let live = []; // notes to bring up to date while a slider is still moving
  const settled = () => requestAnimationFrame(() => { if (box.isConnected) again(); });
  const drawTable = () => {
    const { all, r } = fresh(); live = [];
    if (!all) return table.replaceChildren(h('tbody', {}, h('tr', {}, h('td', {}, h('p', { class: 'hint' }, 'The CSS below isn’t finished yet. The table comes back when it is.')))));
    const seen = {};
    table.replaceChildren(h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Property'), h('th', { scope: 'col' }, 'Value'), h('td', { class: 'vc-end' }))),
      ...(r?.decls || []).map((d, k) => { seen[d.name] = (seen[d.name] || 0) + 1; return line(d, k, d.name + (seen[d.name] > 1 ? '#' + seen[d.name] : '')); }),
      ...(r?.decls.length ? [] : [h('tbody', {}, h('tr', {}, h('td', { colspan: '3' }, h('p', { class: 'hint' }, 'Nothing here yet.'))))]));
  };
  // Change line k. A value that would break the rule waits until it's finished
  const change = (k, name, value, kind) => {
    const text = css(), { x, sel, r } = fresh(), d = r?.decls[k];
    if (!d || d.name !== name) return 'This line has moved.';
    const slot = kind && slots(d)?.find((s) => s.kind === kind), at = slot || { start: d.node.loc.start.offset, end: d.node.loc.start.offset + d.value.length };
    const next = put(text, at, value), then = rulesFor(next, sel)?.at(-1)?.decls;
    if (!value.trim() || !then || then.length !== r.decls.length || (!slot && then[k].value !== value.trim())) return 'Not finished yet.';
    if (analyzeCss(next).issues.some((i) => i.unsafe) && !analyzeCss(text).issues.some((i) => i.unsafe)) return 'CSS can’t load files or web addresses here.';
    write(now(), x, name, () => next);
    drawCode(); live.forEach((f) => f(k)); area.querySelector('.vc-looks')?.refresh();
    return name.startsWith('--') || CSS.supports(name, then[k].value) || /var\(/.test(then[k].value) ? '' : 'Browsers don’t know this value for ' + name + '.';
  };
  function line(d, k, key) {
    const parts = slots(d), one = (kind) => { const f = parts?.filter((s) => s.kind === kind); return f?.length === 1 ? f[0] : null; };
    const note = h('div', { 'aria-live': 'polite' }), oops = h('p', { class: 'hint vc-oops', 'aria-live': 'polite' }), tell = (message) => { oops.textContent = message; };
    const cell = h('td', {}), about = PLAIN[d.name];
    // How many pixels one of a unit is, just here, so a size looks the same when its unit changes
    const pixels = (unit) => {
      const e = el(), win = e?.ownerDocument.defaultView, of = (x, p) => parseFloat(win.getComputedStyle(x)[p]) || 0;
      if (!e) return 0;
      if (unit === 'em') return of(d.name === 'font-size' ? e.parentElement : e, 'fontSize');
      if (unit === '%') { const up = e.parentElement; return (up.clientWidth - of(up, 'paddingLeft') - of(up, 'paddingRight')) / 100; }
      return { px: 1, rem: of(e.ownerDocument.documentElement, 'fontSize'), vw: win.innerWidth / 100 }[unit] || 0;
    };
    // now: the unit it has, or 'expression'. slot: the number in the line to swap, or none for the whole value
    const unitMenu = (now, slot, tag) => {
      const list = Object.keys(unitsFor(d.name)); if (now !== 'expression' && !list.includes(now)) list.unshift(now);
      const pickUnit = (unit) => {
        if (unit === now) return;
        const is = computed(longhand[d.name] || d.name), size = /^-?[\d.e-]+px$/.test(is) ? parseFloat(is) : /^-?[\d.]+%$/.test(is) && ACROSS.test(d.name) ? parseFloat(is) * pixels('%') : NaN, each = pixels(unit), key = tag + ' unit';
        burst++;
        if (unit === 'expression') tell(change(k, d.name, `calc(${slot.value}${slot.unit || now})`, 'number')); // the same size, ready to add to
        else if (!Number.isFinite(size) || !each) return tell('That can’t be worked out here. Type a new value instead.');
        else tell(change(k, d.name, String(Math.round(size / each * (unit === 'px' ? 10 : 1000)) / (unit === 'px' ? 10 : 1000)) + unit, slot && 'number'));
        again(unit === 'expression' ? tag + ' type' : key);
        if (unit === 'expression') { const next = area.querySelector(`[data-vc="${CSS.escape(tag + ' type')}"]`); next?.setSelectionRange(next.value.length - 1, next.value.length - 1); }
      };
      const menu = menuButton('unit', now, 'Change the unit', () => [
        ...list.map((u) => item({ role: 'menuitemradio', 'aria-checked': String(u === now), 'data-unit': u, onclick: () => pickUnit(u) }, u, h('small', {}, UNIT[u] || ''))),
        ...(d.name === 'border' ? [] : [h('hr'), item({ role: 'menuitemradio', 'aria-checked': String(now === 'expression'), 'data-unit': 'expression', onclick: () => pickUnit('expression') }, 'expression', h('small', {}, 'Mix units, such as calc(1rem + 2vw)'))])], { atEnd: true });
      const button = menu.querySelector('.opens'); button.type = 'button'; button.dataset.vc = tag + ' unit'; button.setAttribute('aria-label', `Unit: ${now}`);
      return menu;
    };
    const number = (slot, kind, label, tag) => {
      const units = unitsFor(d.name), unit = slot.unit || (Number(slot.value) === 0 ? Object.keys(units)[0] : ''), v = Number(slot.value), range = kindOfValue(d.name) === 'number' ? (d.name === 'opacity' ? [0, 1, 0.05] : []) : units[unit] || [], [lo, hi, step] = range;
      const slide = h('input', { type: 'range', min: Math.min(lo ?? 0, v), max: Math.max(hi ?? 0, v), step: step || 'any', value: v, 'data-vc': tag + ' slide', 'aria-label': label, 'aria-valuetext': `${v} ${unit}` });
      const type = h('input', { type: 'number', step: step || (Number.isInteger(v) ? 1 : 0.1), value: v, 'data-vc': tag + ' type', 'aria-label': `${label}, in ${unit || 'no unit'}` });
      slide.addEventListener('pointerdown', () => slide.focus());
      slide.addEventListener('input', () => { type.value = tidy(slide.value); slide.setAttribute('aria-valuetext', `${type.value} ${unit}`); tell(change(k, d.name, tidy(slide.value) + unit, kind)); });
      type.addEventListener('input', () => { if (type.value === '' || !Number.isFinite(type.valueAsNumber)) return; if (type.valueAsNumber > slide.max) slide.max = type.value; slide.value = type.value; tell(change(k, d.name, tidy(type.value) + unit, kind)); });
      for (const i of [slide, type]) i.addEventListener('change', settled);
      return h('div', { class: 'vc-number' }, type, unit ? unitMenu(unit, slot, tag) : '', range.length ? slide : ''); // a slider only where there's a sensible least and most
    };
    const colour = (slot, kind, label, tag, raw) => {
      const well = h('input', { type: 'color', value: hexOf(slot.value && !/var\(/.test(slot.value) ? slot.value : computed(d.name.startsWith('border') ? 'border-top-color' : longhand[d.name] || d.name)) || '#ffffff', 'data-vc': tag + ' pick', 'aria-label': label });
      const type = h('input', { type: 'text', value: raw, 'data-vc': tag + ' type', 'aria-label': `${label}, as a name or code`, spellcheck: 'false', autocomplete: 'off' });
      well.addEventListener('input', () => { type.value = well.value; tell(change(k, d.name, well.value, kind)); });
      type.addEventListener('input', () => { const v = type.value.trim(), as = /^(#[0-9a-f]+|[a-z]+)$/i.test(v) && CSS.supports('color', v) && hexOf(v); if (!as) return tell('Not a colour yet.'); well.value = as; tell(change(k, d.name, v, kind)); });
      for (const i of [well, type]) i.addEventListener('change', settled);
      return h('div', { class: 'vc-colour' }, well, type);
    };
    if (d.name === 'border' && parts && one('number') && one('style') && (one('colour') || one('variable'))) {
      const c = one('colour') || one('variable'), text = css().slice(c.start, c.end);
      const s = h('select', { 'data-vc': key + ' style', 'aria-label': 'Border line', onchange: () => { tell(change(k, d.name, s.value, 'style')); settled(); } }, ...[...new Set(['solid', 'dashed', 'dotted', 'double', 'none', one('style').value])].map((x) => h('option', { value: x, selected: x === one('style').value }, x)));
      cell.append(number(one('number'), 'number', 'Border width', key + ' width'), s, colour({ value: c.kind === 'colour' ? c.value : text }, c.kind, 'Border colour', key + ' color', text));
    } else if (['size', 'number'].includes(kindOfValue(d.name)) && parts?.length === 1 && one('number')) cell.append(number(one('number'), 'number', about || d.name, key));
    else if (kindOfValue(d.name) === 'colour' && parts?.length === 1 && one('colour')) cell.append(colour(one('colour'), 'colour', about || d.name, key, one('colour').value));
    else if (listFor(d.name).includes(d.value)) {
      const s = h('select', { 'data-vc': key + ' type', 'aria-label': d.name, onchange: () => { tell(change(k, d.name, s.value)); settled(); } }, ...listFor(d.name).map((x) => h('option', { value: x, selected: x === d.value }, x)));
      cell.append(s);
    } else {
      const type = h('input', { type: 'text', class: 'vc-any', value: d.value, 'data-vc': key + ' type', 'aria-label': `Value of ${d.name}`, spellcheck: 'false', autocomplete: 'off' });
      const sum = h('p', { class: 'hint' }), work = () => { const v = /\(/.test(type.value) && computed(longhand[d.name] || d.name); sum.textContent = v && v.length < 24 ? `${/px$/.test(v) ? Math.round(parseFloat(v)) + 'px' : v} now` : ''; };
      type.addEventListener('input', () => { tell(change(k, d.name, type.value)); work(); }); type.addEventListener('change', settled);
      type.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); type.blur(); addBox.querySelector('input')?.focus(); } });
      work(); cell.append(type, ...(kindOfValue(d.name) === 'size' && /\(/.test(d.value) && !/\)\s+\S/.test(d.value) ? [unitMenu('expression', null, key)] : []), sum);
    }
    cell.append(oops);
    const out = h('button', { type: 'button', class: 'vc-out', 'data-vc': key + ' usual', title: `Take out line ${d.line}`, 'aria-label': `Take out ${d.name}`, onclick: () => { const { x, r } = fresh(); write(now(), x, d.name, (text) => removeDecl(text, r.decls[k])); last = null; again('add'); } }, '×');
    const name = d.name.startsWith('--') ? h('code', {}, d.name) : h('a', { href: 'https://developer.mozilla.org/en-US/docs/Web/CSS/' + d.name, target: '_blank', rel: 'noopener', title: `Read about ${d.name} on MDN` }, h('code', {}, d.name));

    // It's in this rule, but does it show on this one?
    const check = () => {
      const { sel, r } = fresh(), mineNow = r?.decls[k], e = el();
      if (!mineNow || !e || mineNow.name.startsWith('--')) return note.replaceChildren();
      const p = longhand[d.name] === 'border-top-width' ? 'border-top-color' : longhand[d.name] || d.name, trace = snapshot(e, p), w = trace.winner;
      if (!w || (w.scope === 'site' && w.selector === sel && w.start === mineNow.start)) return note.replaceChildren();
      const others = hits.length - 1, who = node.props.component ? componentById(state.project, node.props.component)?.name || label(node) : label(node);
      const reason = { page: `A rule for ${page().name} only comes after yours.`, inline: 'The CSS on the part itself comes first.', site: w.line > mineNow.line ? 'A line further down has the last word.' : 'A rule with a more exact selector comes first.', generated: 'Site Builder’s own rule has a more exact selector.' }[w.scope];
      note.replaceChildren(h('div', { class: 'vc-loses' }, h('p', {}, h('strong', {}, `This ${who} doesn’t show ${/color$/.test(p) && p.startsWith('border') ? 'this colour' : 'it'}.`), ' ' + reason),
        h('p', {}, h('code', {}, `${w.name}: ${w.value}`), ` · ${w.scope === 'page' ? page().name + ' CSS' : SOURCE[w.scope]}, line ${w.line}`),
        others > 0 && w.scope === 'page' && h('p', {}, 'The ones on other pages do change.'),
        h('div', { class: 'vc-row' }, w.scope !== 'generated' && h('button', { type: 'button', class: 'vc-link', 'data-vc': key + ' winner', onclick: () => expandCss(w, w.source) }, 'Go to that line'),
          h('button', { type: 'button', class: 'vc-link', 'data-vc': key + ' why', onclick: () => { const why = area.querySelector('.css-why'); if (!why) return; const s = why.querySelector('select'); if ([...s.options].some((o) => o.value === p)) s.value = p; why.open = true; why.refresh(); why.scrollIntoView({ block: 'center' }); why.querySelector('summary').focus({ preventScroll: true }); } }, 'Why?'))));
    };
    queueMicrotask(check); live.push((j) => { if (j === k) check(); });
    return h('tbody', { 'data-prop': key }, h('tr', {}, h('th', { scope: 'row' }, name, about && h('small', {}, about)), cell, h('td', { class: 'vc-end' }, out)), h('tr', { class: 'vc-under' }, h('td', { colspan: '3' }, note)));
  }

  // ---- + Add a property ----
  const usual = (name) => { // what it looks like now, so adding the line changes nothing until its control moves
    const px = (p) => parseFloat(computed(p)) || 0;
    if (name === 'border') return px('border-top-width') && computed('border-top-style') !== 'none' ? `${tidy(px('border-top-width'))}px ${computed('border-top-style')} ${hexOf(computed('border-top-color')) || 'black'}` : '1px solid black';
    if (name === 'color') return hexOf(computed('color')) || 'black';
    if (name === 'background') return /rgba\(0, 0, 0, 0\)/.test(computed('background-color')) ? 'white' : hexOf(computed('background-color')) || 'white';
    if (name === 'border-radius') return tidy(px('border-top-left-radius')) + 'px';
    if (name === 'margin') { const v = ['top', 'right', 'bottom', 'left'].map((s) => tidy(px('margin-' + s) / remPx)), f = (n) => (n === '0' ? '0' : n + 'rem'); return new Set(v).size === 1 ? v[0] + 'rem' : v.map(f).join(' '); }
    return tidy(px(longhand[name] || name) / remPx) + 'rem';
  };
  const addLine = (name, value) => { const { x } = fresh(); write(now(), x, name, setNew(name, value, x.selector === kindOf(node))); };
  const drawAdd = () => {
    const { all, r } = fresh(); if (!all) return addBox.replaceChildren();
    const has = (n) => r?.decls.some((d) => d.name === n || (n === 'background' && d.name === 'background-color'));
    const name = h('input', { type: 'text', 'data-vc': 'add', list: 'vc-names', placeholder: 'Any property', 'aria-label': 'Add a property', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' });
    const value = h('input', { type: 'text', 'data-vc': 'add value', placeholder: 'Value', 'aria-label': 'Its value', list: 'vc-values', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' });
    const values = h('datalist', { id: 'vc-values' }), say = h('p', { class: 'hint', 'aria-live': 'polite' });
    const clean = () => name.value.trim().toLowerCase().replace(/:$/, '');
    const known = () => clean().startsWith('--') || CSS.supports(clean(), 'initial');
    const see = () => { const n = clean(); values.replaceChildren(...(EXAMPLES[n] || listFor(n)).map((v) => h('option', { value: v }))); say.textContent = !n || known() ? (n && !n.startsWith('--') && computed(n) && computed(n).length < 30 ? `It’s ${computed(n)} now.` : '') : /colour/.test(n) ? `CSS spells it ${n.replace('colour', 'color')}.` : ''; };
    const done = () => {
      const n = clean(), v = value.value.trim().replace(/;$/, '');
      if (!n) return name.focus();
      if (!known()) { say.textContent = /colour/.test(n) ? `CSS spells it ${n.replace('colour', 'color')}.` : `Browsers don’t know “${n}”.`; return name.focus(); }
      if (!v) return value.focus();
      const test = `.x { ${n}: ${v}; }`, d = rulesFor(test, '.x')?.[0]?.decls;
      if (d?.length !== 1 || d[0].value !== v) { say.textContent = 'That value isn’t finished.'; return value.focus(); }
      if (analyzeCss(test).issues.some((i) => i.unsafe)) { say.textContent = 'CSS can’t load files or web addresses here.'; return value.focus(); }
      if (!n.startsWith('--') && !CSS.supports(n, v)) { say.textContent = `Browsers don’t know “${v}” for ${n}.`; return value.focus(); }
      addLine(n, v); again('add');
    };
    name.addEventListener('input', see);
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ':') { e.preventDefault(); if (known()) value.focus(); else done(); } });
    value.addEventListener('keydown', (e) => { if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey && value.value.trim())) { e.preventDefault(); done(); } });
    // Several lines copied from somewhere else, all at once
    name.addEventListener('paste', (e) => { const text = e.clipboardData.getData('text'); if (!text.includes(':')) return; e.preventDefault();
      const lines = rulesFor(`.x {${text}\n}`, '.x')?.[0]?.decls.filter((d) => d.name.startsWith('--') || CSS.supports(d.name, d.value)) || [];
      if (!lines.length || analyzeCss(`.x {${text}\n}`).issues.some((i) => i.unsafe)) { say.textContent = 'That couldn’t be read as CSS lines.'; return; }
      const { x } = fresh(); write(now(), x, lines[0].name, (t0, sel) => lines.reduce((t1, d) => setNew(d.name, d.value, x.selector === kindOf(node))(t1, sel), t0)); again('add'); });
    addBox.replaceChildren(h('div', { class: 'vc-common' }, ...COMMON.filter((n) => !has(n)).map((n) => h('button', { type: 'button', 'data-vc': 'add ' + n, title: PLAIN[n], onclick: () => { addLine(n, usual(n)); again(n === 'border' ? 'border width slide' : COLOURS.test(n) ? n + ' type' : n + ' slide'); } }, '+ ' + n))),
      ...(!EVERYTHING() ? [] : [h('div', { class: 'vc-any-row' }, name, value, h('button', { type: 'button', 'data-vc': 'add it', onclick: done }, 'Add')), say, values,
      h('datalist', { id: 'vc-names' }, ...NAMES().map((n) => h('option', { value: n })))]));
  };

  box.append(h('div', { class: 'legend' }, 'Change its CSS'));
  if (!t) box.append(which());
  else {
    code.append(head, h('div', { class: 'vc-type' }, back, typed), after);
    drawCode(); drawTable(); drawAdd();
    box.append(chosenLine(), table, addBox, h('p', { class: 'hint vc-style' }, 'For the whole site’s colours, use ', h('button', { type: 'button', class: 'vc-link', onclick: () => openSettings('site') }, 'Style'), '.'), code);
    if (!rules) { typed.disabled = true; head.replaceChildren(h('strong', {}, 'Your CSS')); after.replaceChildren(h('button', { type: 'button', class: 'vc-link', onclick: () => expandCss() }, 'Something in it isn’t finished. Open it')); }
  }
  return box;
}

// A note about a change that doesn't show mustn't sit behind the CSS at the bottom
export function seeNote(area) { requestAnimationFrame(() => { const note = area.querySelector('.vc-loses'), code = area.querySelector('.vc-code'); if (!note || !code) return; area.style.scrollPaddingBottom = code.offsetHeight + 'px'; note.scrollIntoView({ block: 'nearest' }); }); }

// ---- Showing them on the page, before anything changes ----
function showOn(ids) {
  const cover = document.querySelector('.cover');
  cover.querySelectorAll('.vc-mark').forEach((m) => m.remove());
  for (const id of ids) { const e = previewElement(id); if (!e) continue; const r = e.getBoundingClientRect(); cover.append(h('div', { class: 'vc-mark', style: `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px` })); }
}
// Every page that has one, drawn small, with them marked
export function showAll(node, selector, text) {
  const list = uses(selector), pages = [...new Set(list.map((u) => u.page))];
  const win = h('dialog', { class: 'window vc-all', 'aria-labelledby': 'vc-all-title', onclick: (e) => { if (e.target === win) win.close(); }, onclose: () => win.remove() });
  const mark = `${selector} { outline: 6px solid #e07b00 !important; outline-offset: 4px; }`; // in these pictures only, never in the site
  const drawn = (p) => { const src = linesToText(pageHtml(p, state.project, { preview: true }).lines).replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${cssInHtml(linesToText(siteCss(state.project, { preview: true })))}</style>`).replace('</head>', () => `<style>${mark}</style></head>`);
    return h('div', { class: 'thumb-page', 'aria-hidden': 'true' }, h('iframe', { srcdoc: src, sandbox: '', tabindex: '-1', title: '' })); };
  win.append(h('div', { class: 'window-in' }, h('header', {}, h('h2', { id: 'vc-all-title' }, `${text}: ${spread(list)}`), h('button', { type: 'button', onclick: () => win.close() }, 'Close')),
    h('p', { class: 'hint' }, 'A change to ', h('code', {}, selector), ' changes all of these. Looking changes nothing.'),
    h('div', { class: 'vc-pages' }, ...pages.map((p) => h('figure', {}, drawn(p), h('figcaption', {}, h('strong', {}, p.name), ...list.filter((u) => u.page === p).map((u) => (u.id === node.id ? h('span', {}, `${u.title} (this one)`)
      : h('button', { type: 'button', class: 'vc-link', onclick: () => { win.close(); if (p.id !== page().id) goToPage(p.id); if (u.id) pick(u.id); } }, u.title)))))))));
  document.body.append(win); win.showModal(); sizePictures(win);
  return win;
}

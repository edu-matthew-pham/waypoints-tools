// Mock-up. "Change its CSS": controls for the part that's picked. A control edits the text of Your CSS and nothing else.
import { h } from '../../../src/ui/dom.js';
import { commit, goToPage, openSettings, page, pick, state } from '../../../src/state.js';
import { find, isShared, readClasses, walk, slug, CLASS_TOKEN } from '../../../src/core/tree.js';
import { TYPES } from '../../../src/core/types.js';
import { RESERVED_CLASSES, componentById } from '../../../src/core/components.js';
import { isWritten, pageHtml, linesToText, partTag, siteCss } from '../../../src/core/generate.js';
import { cssInHtml } from '../../../src/core/custom-css.js';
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
const sides = new Map(); // which side Space inside and Space outside are on
let openGroups = new Set(['Border']), last = null; // last: { selector, name, was } the change just made, to mark its line
// A button in My components changed this line
export function mark(selector, name) { last = { selector, name, was: null }; }
export function reset({ open = ['Border'] } = {}) { chosen.clear(); names.clear(); sides.clear(); last = null; openGroups = new Set(open); }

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
const RANGE = { rem: [0, 6, 0.25], em: [0, 6, 0.25], px: [0, 80, 1], '%': [0, 100, 1], '': [0, 10, 1] };
const longhand = { padding: 'padding-top', margin: 'margin-top', 'border-radius': 'border-top-left-radius', background: 'background-color', border: 'border-top-width' };
const SOURCE = { generated: 'Site Builder’s own CSS', site: 'Your CSS', page: 'this page’s CSS', inline: 'the CSS on the part itself' };

export function controls(node, area) {
  if (!shows(state.set, 'custom-css')) return '';
  const box = h('section', { class: 'field vc', 'aria-label': 'Change its CSS' });
  const now = () => find(page(), node.id)?.node || node;
  const again = (focus) => { const scroll = area.scrollTop, key = focus || document.activeElement?.dataset?.vc, was = document.activeElement, sel = was?.type === 'text' && [was.selectionStart, was.selectionEnd]; renderProps(true); area.scrollTop = scroll;
    const next = key && area.querySelector(`[data-vc="${CSS.escape(key)}"]`); next?.focus({ preventScroll: true }); if (sel && next?.type === 'text') next.setSelectionRange(...sel); seeNote(area); };
  const el = () => previewElement(node.id), computed = (p) => { const e = el(); return e ? e.ownerDocument.defaultView.getComputedStyle(e).getPropertyValue(p) : ''; };
  const t = target(node), selector = t && selectorOf(node, t), rules = t ? rulesFor(css(), selector) : [], rule = rules?.at(-1);
  const hits = t && t.selector !== 'new' ? uses(selector) : [];
  const live = []; // things to bring up to date while a slider is still moving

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

  // The rule itself, always in sight
  const code = h('div', { class: 'vc-code', role: 'group', 'aria-label': 'The CSS' });
  const drawCode = () => {
    if (!t) { code.hidden = true; return; }
    const text = css(), sel = selectorOf(now(), target(now()) || t), r = rulesFor(text, sel)?.at(-1);
    if (!r) {
      code.replaceChildren(h('div', { class: 'vc-code-head' }, h('strong', {}, 'Your CSS'), h('span', {}, 'nothing for this yet')), h('pre', {}, h('span', { class: 'vc-ghost' }, sel + ' {\n  \n}')), h('p', { class: 'hint' }, 'Move a control and the rule is written here.'));
      return;
    }
    const from = lineAt(text, r.start), changed = last?.selector === sel ? r.decls.findLast((d) => d.name === last.name) : null;
    code.replaceChildren(h('div', { class: 'vc-code-head' }, h('strong', {}, 'Your CSS'), h('span', {}, `line ${changed ? changed.line : from}`), h('button', { type: 'button', class: 'vc-link', 'data-vc': 'edit', onclick: () => expandCss({ start: changed?.start ?? r.start, end: changed?.end ?? r.start }) }, 'Edit CSS')),
      h('pre', {}, ...text.slice(r.start, r.end).split('\n').map((line, i) => h('span', { class: 'vc-line', 'data-changed': changed?.line === from + i }, h('i', { 'aria-hidden': 'true' }, String(from + i)), h('span', {}, line)))),
      changed && last.was !== null && h('p', { class: 'hint', 'aria-live': 'polite' }, last.was ? ['Changed. It was ', h('code', {}, last.was), '.'] : 'New line.', hits.length > 1 && ` Changes ${spread(hits)}.`) || '');
    code.querySelector('[data-changed]')?.scrollIntoView({ block: 'nearest' });
  };

  // One property. `usual`: what it shows when this rule doesn't say
  function property(title, name, kind, { part, start } = {}) {
    const same = rule?.decls.filter((d) => d.name === name || (name === 'background' && d.name === 'background-color')) || [];
    const decl = same.at(-1), key = part ? name + ' ' + part : name;
    const row = h('div', { class: 'vc-prop', 'data-prop': key });
    const own = () => { const x = target(now()) || t; return { x, d: rulesFor(css(), selectorOf(now(), x))?.at(-1)?.decls.findLast((d) => d.name === (decl?.name || name)) }; };
    const change = (value) => {
      const { x, d } = own(), slot = d && slots(d)?.find((s) => s.kind === kind);
      write(now(), x, d?.name || name, slot ? (text) => put(text, slot, value) : setNew(start?.name || name, start ? start.make(value) : value, x.selector === kindOf(node)));
      drawCode(); live.forEach((f) => f(key)); area.querySelector('.vc-looks')?.refresh();
    };
    const settled = () => requestAnimationFrame(() => { if (box.isConnected) again(); });
    const found = decl ? slots(decl)?.filter((s) => s.kind === kind) : null;
    const reset = decl && h('button', { type: 'button', class: 'vc-usual', 'data-vc': key + ' usual', title: `Take out line ${decl.line}, and go back to the usual`, onclick: () => {
      write(now(), t, decl.name, (text) => removeDecl(text, rulesFor(text, selector).at(-1).decls.findLast((d) => d.name === decl.name))); last = null; again();
    } }, 'Usual');
    row.append(h('div', { class: 'vc-head' }, h('span', { class: 'vc-title' }, title), h('code', {}, decl?.name || (part ? `${name}-${part}` : name)),
      part && part !== 'width' ? '' : reset || h('span', { class: 'hint' }, 'the usual')));

    // Something a control shouldn't touch: say what it is, what it comes to, and where it is
    if (decl && (!found || found.length !== 1 || same.length > 1)) {
      const safe = slots(decl), why = same.length > 1 ? 'This is set twice here.' : safe?.some((s) => s.kind === 'variable') ? 'This is one of the site’s own colours or sizes.' : !safe ? (/var\(/.test(decl.value) ? 'This comes from a variable.' : /\(/.test(decl.value) ? 'The browser works this out.' : 'A control can’t change this safely.') : found.length > 1 ? 'This has a value for each side.' : 'This has no value for that.';
      const sum = kind === 'number' ? `${Math.round(parseFloat(computed(longhand[name] || name)))}px now` : '';
      row.append(h('div', { class: 'vc-locked' }, h('code', {}, part && safe?.filter((s) => s.kind === 'variable').length === 1 ? decl.value.slice(...['start', 'end'].map((k) => safe.find((s) => s.kind === 'variable')[k] - decl.node.loc.start.offset)) : decl.value), h('span', {}, why, sum && ` It’s ${sum}.`),
        h('button', { type: 'button', class: 'vc-link', 'data-vc': key + ' line', onclick: () => expandCss({ start: decl.start, end: decl.end }) }, `Change it on line ${decl.line}`)));
      return row;
    }
    const slot = found?.[0], id = 'vc-' + key.replace(/\W/g, '-');
    if (kind === 'style') row.classList.add('vc-inline');
    if (kind === 'number') {
      const shown = computed(part ? `border-top-${part}` : longhand[name] || name), rem = !/^border/.test(name), unit = slot ? slot.unit : rem ? 'rem' : 'px';
      const v = slot ? Number(slot.value) : Number(tidy((parseFloat(shown) || 0) / (rem ? remPx : 1)));
      const [lo, hi, step] = name === 'font-size' && rem ? [0.5, 5, 0.1] : RANGE[unit] || [0, Math.max(100, v * 2), 1];
      const top = name.startsWith('border') && unit === 'px' ? (name === 'border-radius' ? 48 : 20) : hi;
      const slide = h('input', { type: 'range', min: Math.min(lo, v), max: Math.max(top, v), step, value: v, 'data-vc': key + ' slide', 'aria-label': title, 'aria-valuetext': `${v} ${unit}` });
      const type = h('input', { type: 'number', step, value: v, id, 'data-vc': key + ' type', 'aria-label': `${title}, in ${unit || 'no unit'}` });
      slide.addEventListener('pointerdown', () => slide.focus());
      slide.addEventListener('input', () => { type.value = tidy(slide.value); slide.setAttribute('aria-valuetext', `${type.value} ${unit}`); change(tidy(slide.value) + unit); });
      type.addEventListener('input', () => { if (type.value === '' || !Number.isFinite(type.valueAsNumber)) return; if (type.valueAsNumber > slide.max) slide.max = type.value; slide.value = type.value; change(tidy(type.value) + unit); });
      for (const i of [slide, type]) i.addEventListener('change', settled);
      row.append(h('div', { class: 'vc-number' }, slide, type, h('span', {}, unit)));
    } else if (kind === 'style') {
      const v = slot?.value || computed('border-top-style');
      const s = h('select', { 'data-vc': key, 'aria-label': title, onchange: () => { change(s.value); settled(); } }, ...[...new Set(['solid', 'dashed', 'dotted', 'double', 'none', v])].map((x) => h('option', { value: x, selected: x === v }, x)));
      row.append(s);
    } else {
      const raw = slot?.value || computed(part ? 'border-top-color' : longhand[name] || name), clear = /rgba\(0, 0, 0, 0\)/.test(raw), hex = hexOf(raw);
      const well = h('input', { type: 'color', value: hex || '#ffffff', 'data-vc': key + ' pick', 'aria-label': title });
      const type = h('input', { type: 'text', value: slot ? slot.value : clear ? '' : hex || raw, placeholder: 'see-through', 'data-vc': key + ' type', 'aria-label': `${title}, as a name or code`, spellcheck: 'false', autocomplete: 'off' });
      well.addEventListener('input', () => { type.value = well.value; change(well.value); });
      type.addEventListener('input', () => { const v = type.value.trim(), as = CSS.supports('color', v) && /^(#[0-9a-f]+|[a-z]+)$/i.test(v) && hexOf(v); if (as) { well.value = as; change(v); } });
      for (const i of [well, type]) i.addEventListener('change', settled);
      row.append(h('div', { class: 'vc-colour' }, well, type));
    }
    // It's in this rule, but does it show on this one?
    const note = h('div', { 'aria-live': 'polite' });
    const check = () => {
      const { d } = own(), e = el();
      if (!d || !e) return note.replaceChildren();
      const p = part ? `border-top-${part}` : longhand[name] || name, trace = snapshot(e, p), w = trace.winner;
      const mine = w && w.scope === 'site' && w.selector === selector && w.start === d.start;
      if (mine || (!w && !trace.candidates.length)) return note.replaceChildren();
      if (!w) return note.replaceChildren(h('p', { class: 'hint' }, 'We can’t tell which rule sets this one. Check it on the page.'));
      const others = hits.length - 1;
      const reason = { page: `a rule for ${page().name} only comes after yours`, inline: 'the CSS on the part itself comes first', site: w.line > d.line ? 'a rule further down has the last word' : 'a rule with a more exact selector comes first', generated: 'Site Builder’s own rule has a more exact selector' }[w.scope];
      note.replaceChildren(h('div', { class: 'vc-loses' }, h('p', {}, h('strong', {}, `This ${node.props.component ? componentById(state.project, node.props.component)?.name || label(node) : label(node)} doesn’t show it.`), ` Your CSS ${last?.selector === selector && last.name === d.name ? 'changed' : 'says ' + (slots(d)?.find((s) => s.kind === kind)?.value ?? d.value)}, but ${reason}:`),
        h('p', {}, h('code', {}, `${w.name}: ${w.value}`), ` · ${w.scope === 'page' ? page().name + ' CSS' : SOURCE[w.scope]}, line ${w.line}`),
        others > 0 && w.scope !== 'generated' && h('p', {}, w.scope === 'page' ? 'The ones on other pages do change.' : 'It can still change the others.'),
        h('div', { class: 'vc-row' }, w.scope !== 'generated' && h('button', { type: 'button', class: 'vc-link', 'data-vc': key + ' winner', onclick: () => expandCss(w, w.source) }, 'Go to that line'),
          h('button', { type: 'button', class: 'vc-link', 'data-vc': key + ' why', onclick: () => { const d = area.querySelector('.css-why'); if (!d) return; d.querySelector('select').value = p; d.open = true; d.refresh(); d.scrollIntoView({ block: 'center' }); d.querySelector('summary').focus({ preventScroll: true }); } }, 'Why?'))));
    };
    queueMicrotask(check); live.push((k) => { if (k === key) check(); });
    row.append(note);
    return row;
  }
  const spacing = (title, name) => {
    const e = el(), all = ['top', 'right', 'bottom', 'left'], set = rule?.decls.filter((d) => d.name.startsWith(name + '-')).at(-1);
    const values = e ? all.map((s) => computed(`${name}-${s}`)) : [], even = new Set(values).size < 2;
    const side = sides.get(node.id + name) ?? (set ? set.name.slice(name.length + 1) : rule?.decls.some((d) => d.name === name) || even ? '' : 'bottom');
    const row = property(title, side ? `${name}-${side}` : name, 'number');
    const s = h('select', { class: 'vc-side', 'data-vc': name + ' side', 'aria-label': `${title}: which side`, onchange: () => { sides.set(node.id + name, s.value); again(); } }, h('option', { value: '' }, 'All sides'), ...all.map((x) => h('option', { value: x, selected: x === side }, x[0].toUpperCase() + x.slice(1))));
    const code = row.querySelector('.vc-head code'); row.querySelector('.vc-head').after(h('div', { class: 'vc-sides' }, s, code));
    return row;
  };
  const border = () => {
    const decls = rule?.decls || [], whole = decls.findLast((d) => d.name === 'border'), none = computed('border-top-style') === 'none' || !el();
    const one = (title, part, kind) => {
      const long = decls.some((d) => d.name === `border-${part}`);
      if (whole && !long) return property(title, 'border', kind, { part });
      // With no border there yet, a width alone would show nothing, so the first change writes the whole line
      if (none && !long) return property(title, 'border-' + part, kind, { start: { name: 'border', make: (v) => ({ width: `${v} solid black`, style: `1px ${v} black`, color: `1px solid ${v}` })[part] } });
      return property(title, 'border-' + part, kind);
    };
    return [one('Width', 'width', 'number'), one('Line', 'style', 'style'), one('Colour', 'color', 'colour'), property('Corners', 'border-radius', 'number')];
  };
  const group = (name, make) => {
    const d = h('details', { class: 'vc-group', open: openGroups.has(name) }, h('summary', { 'data-vc': 'group ' + name }, name));
    const fill = () => { if (d.open && d.children.length === 1) d.append(...[make()].flat()); };
    d.addEventListener('toggle', () => { if (d.open) openGroups.add(name); else openGroups.delete(name); fill(); });
    fill(); return d;
  };
  box.append(h('div', { class: 'legend' }, 'Change its CSS'));
  if (!t) box.append(which());
  else if (!rules) box.append(chosenLine(), h('p', { class: 'hint' }, 'Your CSS has something unfinished in it. Fix that line and the controls come back.'), h('button', { type: 'button', onclick: () => expandCss() }, 'Open Your CSS'));
  else {
    drawCode();
    box.append(chosenLine(), group('Space', () => [spacing('Space inside', 'padding'), spacing('Space outside', 'margin')]), group('Border', border),
      group('Colour and text', () => [property('Text colour', 'color', 'colour'), property('Background', 'background', 'colour'), property('Text size', 'font-size', 'number'), h('p', { class: 'hint vc-style' }, 'For the whole site’s colours, use ', h('button', { type: 'button', class: 'vc-link', onclick: () => openSettings('site') }, 'Style'), '.')]), code);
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

// "Change its CSS": visual controls for the picked part in Layout and Everything.
// Every control edits the text of Your CSS directly — never a separate copy, and one drag or key run is one Undo.
import { h } from './dom.js';
import { item, menuButton } from './menu.js';
import { commit, goToPage, onChange, openSettings, page, pick, state } from '../state.js';
import { CLASS_TOKEN, find, isShared, readClasses, slug } from '../core/tree.js';
import { TYPES } from '../core/types.js';
import { RESERVED_CLASSES, componentById } from '../core/components.js';
import { placeForComponent } from '../core/component-looks.js';
import { isWritten } from '../core/generate.js';
import { analyzeCss } from '../core/custom-css.js';
import { addDecl, addRule, lineAt, put, removeDecl, rulesFor, setValue, slots } from '../core/css-edit.js';
import {
  ACROSS, COMMON, LONGHAND, PLAIN, UNIT, builtUses, kindOfValue, kindSelector,
  linkedDecl, listFor, nodeTitle, unitsFor, wrapLinked,
} from '../core/css-controls.js';
import { shows } from '../core/levels.js';
import { expandCss } from './css-editor.js';
import { snapshot } from './css-why.js';
import { previewElement } from './preview.js';
import { pagePicture, sizePictures } from './templates.js';

const css = () => state.project.customCss || '';
const chosen = new Map(); // part id -> selector picked for it
const names = new Map(); // part id -> the name typed for "just this one"
let last = null; // { key?, selector, name, was } the change just made, to mark its line
let projectKey = null;

// A button in My components changed this line
export function markVisualCss(selector, name) { last = { selector, name, was: null }; }
export function resetVisualCss() { chosen.clear(); names.clear(); last = null; }

onChange(() => {
  if (state.key !== projectKey) { projectKey = state.key; resetVisualCss(); }
});

// ---- Which things a rule changes ----
export function uses(selector) {
  const out = builtUses(state.project, selector);
  if (!selector) return out;
  for (const p of state.project.pages) {
    if (!isWritten(p)) continue;
    const doc = new DOMParser().parseFromString(p.html, 'text/html');
    try {
      for (const el of doc.querySelectorAll(selector)) {
        out.push({ page: p, title: el.textContent.trim().slice(0, 30) || el.localName });
      }
    } catch { /* ignore invalid selector */ }
  }
  return out;
}

const label = (n) => (n.type === 'heading' ? `heading ${n.props.level}` : TYPES[n.type].label.toLowerCase());
const count = (n, one) => `${n} ${one}${n === 1 ? '' : /(s|x|ch)$/.test(one) ? 'es' : 's'}`;
const spread = (list) => {
  const pages = new Set(list.map((u) => u.page)).size;
  return `${list.length} on ${count(pages, 'page')}`;
};

const nameFor = (node) => {
  if (names.has(node.id)) return names.get(node.id);
  const words = nodeTitle(node);
  const word = slug(words).split('-').slice(0, 2).join('-');
  const base = (word ? word + '-' : 'my-') + slug(TYPES[node.type].label);
  let name = /^\d/.test(base) ? 'my-' + base : base, n = 2;
  while (uses('.' + name).length || RESERVED_CLASSES.has(name)) name = `${base}-${n++}`;
  return name;
};

function options(node) {
  const kind = kindSelector(node, state.project);
  const comp = node.props.component && componentById(state.project, node.props.component);
  const list = [];
  for (const c of readClasses(node.props.classes)) {
    list.push({ selector: '.' + c, own: true, text: uses('.' + c).length === 1 ? `Just this ${label(node)}` : `Everything named ${c}` });
  }
  if (comp) list.push({ selector: '.' + comp.className, own: true, text: `Every “${comp.name}”` });
  if (kind) list.push({ selector: kind, text: `Every ${label(node)}` });
  if (!isShared(node) && !list.some((o) => o.text.startsWith('Just this'))) list.push({ selector: 'new', text: `Just this ${label(node)}` });
  return list;
}

// Only a name the person has already written a rule for is taken for granted. Anything wider is asked
const target = (node) => {
  const list = options(node), kept = list.find((o) => o.selector === chosen.get(node.id));
  return kept || (chosen.get(node.id) === 'ask' ? null : list.find((o) => o.own && rulesFor(css(), o.selector)?.length)) || null;
};
const selectorOf = (node, t) => (t.selector === 'new' ? '.' + nameFor(node) : t.selector);

// ---- Making one change ----
let burst = 0, at = 0, held = false, lastKey = '';
addEventListener('pointerdown', () => { held = true; burst++; }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { held = false; at = 0; }, true);
// Dragging, or pressing an arrow key over and over, is one Undo
function undoKey(what) {
  const now = Date.now();
  if (what !== lastKey || (!held && now - at > 1200)) burst++;
  at = now; lastKey = what;
  return `control ${what} ${burst}`;
}

function write(node, t, name, make, message = '', undoPart = '') {
  const selector = selectorOf(node, t), text = css();
  const was = rulesFor(text, selector)?.at(-1)?.decls.findLast((d) => d.name === name)?.value;
  const key = undoKey(node.id + selector + name + (undoPart ? ' ' + undoPart : ''));
  if (last?.key !== key) last = { key, selector, name, was };
  const addedClass = t.selector === 'new';
  commit(() => {
    if (addedClass) {
      const n = find(page(), node.id).node;
      n.props.classes = [...readClasses(n.props.classes), selector.slice(1)];
    }
    state.project.customCss = make(text, selector);
  }, { key, message });
  if (addedClass) chosen.set(node.id, selector);
  return addedClass;
}

const setNew = (name, value, first) => (text, selector) => {
  const rule = rulesFor(text, selector)?.at(-1);
  if (rule) return addDecl(text, rule, name, value);
  const isComp = (state.project.components || []).some((c) => '.' + c.className === selector);
  return addRule(text, selector, name, value, first, isComp ? { at: placeForComponent(state.project, text) } : {});
};

// ---- Helpers for controls ----
const hexOf = (v) => {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = '#010203'; c.fillStyle = v;
  const s = c.fillStyle;
  return /^#/.test(s) && s !== '#010203' ? s : null;
};
const tidy = (n) => String(Math.round(Number(n) * 1000) / 1000);
const remPx = 16;
const COLOURS = /color$|^(background|fill|stroke)$/;
const EXAMPLES = {
  'letter-spacing': ['0.05em', '1px'], 'font-weight': ['400', '700'], 'line-height': ['1.4', '1.8'],
  'max-width': ['30rem', '100%'], opacity: ['0.8'], 'box-shadow': ['0 4px 12px gray'],
  'text-shadow': ['1px 1px 2px gray'], transform: ['rotate(2deg)'],
};
const EVERYTHING = () => shows(state.set, 'local-css'); // Any property is only in Everything
let names_;
const NAMES = () => (names_ ||= [...getComputedStyle(document.body)]
  .filter((n) => !n.startsWith('-') && !/block|inline/.test(n))
  .concat(COMMON, 'gap', 'font', 'outline', 'text-decoration', 'overflow')
  .filter((n, k, all) => all.indexOf(n) === k)
  .sort());
const SOURCE = { generated: 'Site Builder’s own CSS', site: 'Your CSS', page: 'this page’s CSS', inline: 'Inline style' };

// Parse slots from a standalone value (used for event-linked var(--name-prop, start) fallbacks)
const valueSlots = (prop, val) => {
  const d = rulesFor(`.x { ${prop}: ${val}; }`, '.x')?.[0]?.decls[0];
  return d ? slots(d) : null;
};

export function visualCssSection(node, area, onFullRedraw) {
  if (!shows(state.set, 'custom-css')) return '';
  const box = h('section', { class: 'field vc', 'aria-label': 'Change its CSS' });
  const now = () => find(page(), node.id)?.node || node;

  function draw(focusKey = null) {
    const scroll = area.scrollTop;
    const was = document.activeElement;
    const key = focusKey || (box.contains(was) ? was?.dataset?.vc : null);
    const selRange = was && box.contains(was) && was.type === 'text' ? [was.selectionStart, was.selectionEnd] : null;
    const current = now();
    const el = () => previewElement(current.id);
    const computed = (p) => { const e = el(); return e ? e.ownerDocument.defaultView.getComputedStyle(e).getPropertyValue(p) : ''; };
    const t = target(current), selector = t && selectorOf(current, t), rules = t ? rulesFor(css(), selector) : [];
    const hits = t && t.selector !== 'new' ? uses(selector) : [];
    const kind = kindSelector(current, state.project);

    const again = (nextKey, full = false) => {
      if (full && onFullRedraw) {
        onFullRedraw();
        area.scrollTop = scroll;
        const next = nextKey && area.querySelector(`[data-vc="${CSS.escape(nextKey)}"]`);
        next?.focus({ preventScroll: true });
        seeNote(area);
        return;
      }
      draw(nextKey);
      area.querySelector('.comp-looks')?.refresh?.();
      seeNote(area);
    };

    // ---- Which ones? ----
    const which = () => {
      const list = options(current);
      const name = h('input', { type: 'text', 'data-vc': 'name', 'aria-label': 'A name for it', value: nameFor(current), spellcheck: 'false', autocomplete: 'off' });
      const say = h('p', { class: 'hint', 'aria-live': 'polite' }, 'Its name in the code. Give another part the same name and it changes too.');
      const go = (o) => { chosen.set(current.id, o.selector); last = null; showOn([]); again('which'); };
      const useName = () => {
        const v = name.value.trim().replace(/^\./, '');
        if (!CLASS_TOKEN.test(v)) { say.textContent = 'Use letters, numbers and dashes, with no spaces.'; return name.focus(); }
        if (RESERVED_CLASSES.has(v) || (state.project.components || []).some((c) => c.className === v)) { say.textContent = 'That name is already used for something else.'; return name.focus(); }
        names.set(current.id, v); go({ selector: 'new' });
      };
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); useName(); } });
      return h('div', { class: 'vc-which', role: 'group', 'aria-label': 'What should change?' },
        h('p', { class: 'vc-ask' }, 'What should change?'),
        ...list.map((o) => {
          const fits = o.selector === 'new' ? [{ page: page(), id: current.id }] : uses(o.selector);
          const ids = fits.filter((u) => u.page.id === page().id).map((u) => u.id);
          const choice = h('button', {
            type: 'button', class: 'vc-choice', 'data-vc': 'choice ' + o.selector,
            onclick: () => (o.selector === 'new' ? useName() : go(o)),
            onpointerenter: () => showOn(ids), onpointerleave: () => showOn([]),
            onfocus: () => showOn(ids), onblur: () => showOn([]),
          },
          h('strong', {}, o.text),
          h('span', {}, o.selector === 'new' ? 'only this one' : spread(fits)),
          h('code', {}, o.selector === 'new' ? '.' + nameFor(current) : o.selector));
          if (o.selector !== 'new') return choice;
          name.addEventListener('input', () => { choice.querySelector('code').textContent = '.' + name.value.trim().replace(/^\./, ''); });
          return h('div', { class: 'vc-new' }, choice, h('label', {}, 'Name ', name), say);
        }));
    };

    const chosenLine = () => h('div', { class: 'vc-target' },
      h('div', {}, h('span', {}, 'Changing '), h('strong', {}, t.text[0].toLowerCase() + t.text.slice(1)), ' ', h('code', {}, selector)),
      h('div', { class: 'vc-row' }, hits.length > 1
        ? h('button', {
          type: 'button', class: 'vc-link', 'data-vc': 'show',
          onclick: () => showAll(current, selector, t.text),
          onpointerenter: () => showOn(hits.filter((u) => u.page.id === page().id).map((u) => u.id)),
          onpointerleave: () => showOn([]),
        }, `${spread(hits)} · Show`)
        : h('span', { class: 'hint' }, 'Only this one'),
        h('button', { type: 'button', class: 'vc-link', 'data-vc': 'which', onclick: () => { chosen.set(current.id, 'ask'); again('choice ' + t.selector); } }, 'Choose again…')));

    const fresh = () => { const x = target(now()) || t, sel = selectorOf(now(), x), all = rulesFor(css(), sel); return { x, sel, all, r: all?.at(-1) }; };

    // ---- The CSS, to read or type in. The table and this are the same text ----
    const code = h('div', { class: 'vc-code', role: 'group', 'aria-label': 'The CSS' });
    const head = h('div', { class: 'vc-code-head' }), after = h('p', { class: 'hint', 'aria-live': 'polite' }), back = h('div', { class: 'vc-back', 'aria-hidden': 'true' });
    const typed = h('textarea', { 'data-vc': 'code', 'aria-label': 'This rule in Your CSS', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', wrap: 'off' });
    let from = 0, length = 0;
    const drawBack = (line = 0, first = 1) => back.replaceChildren(...typed.value.split('\n').map((_, k) => h('i', { 'data-changed': line === first + k }, String(first + k))));
    const drawCode = () => {
      const { sel, r } = fresh();
      if (!r) {
        typed.value = `${sel} {\n\n}`; typed.disabled = true; from = -1; drawBack();
        head.replaceChildren(h('strong', {}, 'Your CSS'), h('span', {}, 'nothing for this yet'));
        after.textContent = 'Add a property and its rule starts here.';
      } else {
        const text = css(), first = lineAt(text, r.start), changed = last?.selector === sel ? r.decls.findLast((d) => d.name === last.name) : null;
        typed.disabled = false; from = r.start; length = r.end - r.start;
        if (typed.value !== text.slice(r.start, r.end)) typed.value = text.slice(r.start, r.end);
        drawBack(changed?.line, first);
        head.replaceChildren(h('strong', {}, 'Your CSS'), h('span', {}, `line ${changed ? changed.line : first}`),
          h('button', { type: 'button', class: 'vc-link', 'data-vc': 'edit', onclick: () => expandCss({ start: changed?.start ?? r.start, end: changed?.end ?? r.start }) }, 'See all of it'));
        after.replaceChildren(...(changed && last.was !== null ? [last.was ? 'It was ' : 'New line.', last.was ? h('code', {}, last.was) : '', last.was ? '.' : '', hits.length > 1 ? ` Changes ${spread(hits)}.` : ''] : []));
      }
      typed.rows = Math.min(9, Math.max(3, typed.value.split('\n').length));
    };
    typed.addEventListener('scroll', () => { back.scrollTop = typed.scrollTop; });
    typed.addEventListener('input', () => {
      if (from < 0) return;
      const text = css(), whole = text.slice(0, from) + typed.value + text.slice(from + length);
      length = typed.value.length; last = null;
      commit(() => { state.project.customCss = whole; }, { key: undoKey(current.id + ' typed') });
      drawBack(0, lineAt(whole, from)); typed.rows = Math.min(9, Math.max(3, typed.value.split('\n').length));
      after.textContent = ''; drawTable(); area.querySelector('.comp-looks')?.refresh?.();
    });
    typed.addEventListener('change', () => requestAnimationFrame(() => { if (box.isConnected) again(); }));

    // ---- The table: one row for each line in the rule ----
    const table = h('table', { class: 'vc-table' }), addBox = h('div', { class: 'vc-add' });
    let live = [];
    const settled = () => requestAnimationFrame(() => { if (box.isConnected) again(); });
    const drawTable = () => {
      const { all, r } = fresh(); live = [];
      if (!all) return table.replaceChildren(h('tbody', {}, h('tr', {}, h('td', {}, h('p', { class: 'hint' }, 'The CSS below isn’t finished yet. The table comes back when it is.')))));
      const seen = {};
      table.replaceChildren(
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Property'), h('th', { scope: 'col' }, 'Value'), h('td', { class: 'vc-end' }))),
        ...(r?.decls || []).map((d, k) => { seen[d.name] = (seen[d.name] || 0) + 1; return line(d, k, d.name + (seen[d.name] > 1 ? '#' + seen[d.name] : '')); }),
        ...(r?.decls.length ? [] : [h('tbody', {}, h('tr', {}, h('td', { colspan: '3' }, h('p', { class: 'hint' }, 'Nothing here yet.'))))]),
      );
    };

    // Change line k. A value that would break the rule waits until it's finished.
    // Preserves event-linked var(--class-prop, start) wrappers from core/class-style.js.
    const change = (k, name, value, kind) => {
      const text = css(), { x, sel, r } = fresh(), d = r?.decls[k];
      if (!d || d.name !== name) return 'This line has moved.';
      const linked = linkedDecl(d, sel);
      let next;
      if (linked) {
        if (!value.trim() || /[;{}!]/.test(value)) return 'Not finished yet.';
        next = setValue(text, d, wrapLinked(linked, value.trim()));
      } else {
        const slot = kind && slots(d)?.find((s) => s.kind === kind);
        const atPos = slot || { start: d.node.loc.start.offset, end: d.node.loc.start.offset + d.value.length };
        next = put(text, atPos, value);
      }
      const then = rulesFor(next, sel)?.at(-1)?.decls;
      if (!value.trim() || !then || then.length !== r.decls.length || (!linked && !kind && then[k].value !== value.trim())) return 'Not finished yet.';
      if (analyzeCss(next).issues.some((i) => i.unsafe) && !analyzeCss(text).issues.some((i) => i.unsafe)) return 'CSS can’t load files or web addresses here.';
      write(now(), x, name, () => next, '', kind || '');
      drawCode(); live.forEach((f) => f(k)); area.querySelector('.comp-looks')?.refresh?.();
      const checkVal = linked ? value.trim() : then[k].value;
      return name.startsWith('--') || CSS.supports(name, checkVal) || /var\(/.test(checkVal) ? '' : 'Browsers don’t know this value for ' + name + '.';
    };

    function line(d, k, key) {
      const linked = linkedDecl(d, selector);
      const shownValue = linked ? linked.start : d.value;
      const parts = linked ? valueSlots(d.name, shownValue) : slots(d);
      const one = (kind) => { const f = parts?.filter((s) => s.kind === kind); return f?.length === 1 ? f[0] : null; };
      const note = h('div', { 'aria-live': 'polite' }), oops = h('p', { class: 'hint vc-oops', 'aria-live': 'polite' }), tell = (message) => { oops.textContent = message; };
      const cell = h('td', {}), about = PLAIN[d.name];

      const pixels = (unit) => {
        const e = el(), win = e?.ownerDocument.defaultView, of = (x, p) => parseFloat(win.getComputedStyle(x)[p]) || 0;
        if (!e) return 0;
        if (unit === 'em') return of(d.name === 'font-size' ? e.parentElement : e, 'fontSize');
        if (unit === '%') {
          const up = e.parentElement;
          const upStyle = win.getComputedStyle(up);
          if (upStyle.display.includes('grid')) {
            const cols = upStyle.gridTemplateColumns.split(/\s+/).map(parseFloat).filter((n) => n > 0);
            if (cols.length > 1) {
              const rect = e.getBoundingClientRect(), upRect = up.getBoundingClientRect();
              const padL = parseFloat(upStyle.paddingLeft) || 0, gap = parseFloat(upStyle.columnGap) || 0;
              let x = upRect.left + padL;
              for (const w of cols) {
                if (rect.left <= x + w / 2) return w / 100;
                x += w + gap;
              }
            }
          }
          return (up.clientWidth - of(up, 'paddingLeft') - of(up, 'paddingRight')) / 100;
        }
        return { px: 1, rem: of(e.ownerDocument.documentElement, 'fontSize'), vw: win.innerWidth / 100 }[unit] || 0;
      };

      const unitMenu = (nowUnit, slot, tag) => {
        const list = Object.keys(unitsFor(d.name)); if (nowUnit !== 'expression' && !list.includes(nowUnit)) list.unshift(nowUnit);
        const pickUnit = (unit) => {
          if (unit === nowUnit) return;
          const is = computed(LONGHAND[d.name] || d.name);
          const size = /^-?[\d.e-]+px$/.test(is) ? parseFloat(is) : /^-?[\d.]+%$/.test(is) && ACROSS.test(d.name) ? parseFloat(is) * pixels('%') : NaN;
          const each = pixels(unit), focusTag = tag + ' unit';
          burst++;
          if (unit === 'expression') tell(change(k, d.name, `calc(${slot.value}${slot.unit || nowUnit})`, 'number'));
          else if (!Number.isFinite(size) || !each) return tell('That can’t be worked out here. Type a new value instead.');
          else tell(change(k, d.name, String(Math.round(size / each * (unit === 'px' ? 10 : 1000)) / (unit === 'px' ? 10 : 1000)) + unit, slot && 'number'));
          again(unit === 'expression' ? tag + ' type' : focusTag);
          if (unit === 'expression') { const next = box.querySelector(`[data-vc="${CSS.escape(tag + ' type')}"]`); next?.setSelectionRange(next.value.length - 1, next.value.length - 1); }
        };
        const menu = menuButton('unit', nowUnit, 'Change the unit', () => [
          ...list.map((u) => item({ role: 'menuitemradio', 'aria-checked': String(u === nowUnit), 'data-unit': u, onclick: () => pickUnit(u) }, u, h('small', {}, UNIT[u] || ''))),
          ...(d.name === 'border' || linked ? [] : [h('hr'), item({ role: 'menuitemradio', 'aria-checked': String(nowUnit === 'expression'), 'data-unit': 'expression', onclick: () => pickUnit('expression') }, 'expression', h('small', {}, 'Mix units, such as calc(1rem + 2vw)'))]),
        ], { atEnd: true });
        const button = menu.querySelector('.opens'); button.type = 'button'; button.dataset.vc = tag + ' unit'; button.setAttribute('aria-label', `Unit: ${nowUnit}`);
        return menu;
      };

      const number = (slot, kind, lbl, tag) => {
        const units = unitsFor(d.name), unit = slot.unit || (Number(slot.value) === 0 ? Object.keys(units)[0] : ''), v = Number(slot.value);
        const range = kindOfValue(d.name) === 'number' ? (d.name === 'opacity' ? [0, 1, 0.05] : []) : units[unit] || [];
        const [lo, hi, step] = range;
        const slide = h('input', { type: 'range', min: Math.min(lo ?? 0, v), max: Math.max(hi ?? 0, v), step: step || 'any', value: v, 'data-vc': tag + ' slide', 'aria-label': lbl, 'aria-valuetext': `${v} ${unit}` });
        const type = h('input', { type: 'number', step: step || (Number.isInteger(v) ? 1 : 0.1), value: v, 'data-vc': tag + ' type', 'aria-label': `${lbl}, in ${unit || 'no unit'}` });
        slide.addEventListener('pointerdown', () => slide.focus());
        slide.addEventListener('input', () => { type.value = tidy(slide.value); slide.setAttribute('aria-valuetext', `${type.value} ${unit}`); tell(change(k, d.name, tidy(slide.value) + unit, kind)); });
        type.addEventListener('input', () => { if (type.value === '' || !Number.isFinite(type.valueAsNumber)) return; if (type.valueAsNumber > slide.max) slide.max = type.value; slide.value = type.value; tell(change(k, d.name, tidy(type.value) + unit, kind)); });
        return h('div', { class: 'vc-number' }, type, unit ? unitMenu(unit, slot, tag) : '', range.length ? slide : '');
      };

      const colour = (slot, kind, lbl, tag, raw) => {
        const well = h('input', { type: 'color', value: hexOf(slot.value && !/var\(/.test(slot.value) ? slot.value : computed(d.name.startsWith('border') ? 'border-top-color' : LONGHAND[d.name] || d.name)) || '#ffffff', 'data-vc': tag + ' pick', 'aria-label': lbl });
        const type = h('input', { type: 'text', value: raw, 'data-vc': tag + ' type', 'aria-label': `${lbl}, as a name or code`, spellcheck: 'false', autocomplete: 'off' });
        well.addEventListener('input', () => { type.value = well.value; tell(change(k, d.name, well.value, kind)); });
        type.addEventListener('input', () => { const v = type.value.trim(), as = /^(#[0-9a-f]+|[a-z]+)$/i.test(v) && CSS.supports('color', v) && hexOf(v); if (!as) return tell('Not a colour yet.'); well.value = as; tell(change(k, d.name, v, kind)); });
        return h('div', { class: 'vc-colour' }, well, type);
      };

      if (!linked && d.name === 'border' && parts && one('number') && one('style') && (one('colour') || one('variable'))) {
        const c = one('colour') || one('variable'), rawColor = css().slice(c.start, c.end);
        const s = h('select', { 'data-vc': key + ' style', 'aria-label': 'Border line', onchange: () => { tell(change(k, d.name, s.value, 'style')); settled(); } },
          ...[...new Set(['solid', 'dashed', 'dotted', 'double', 'none', one('style').value])].map((x) => h('option', { value: x, selected: x === one('style').value }, x)));
        cell.append(number(one('number'), 'number', 'Border width', key + ' width'), s, colour({ value: c.kind === 'colour' ? c.value : rawColor }, c.kind, 'Border colour', key + ' color', rawColor));
      } else if (['size', 'number'].includes(kindOfValue(d.name)) && parts?.length === 1 && one('number')) {
        cell.append(number(one('number'), 'number', about || d.name, key));
      } else if (kindOfValue(d.name) === 'colour' && parts?.length === 1 && one('colour')) {
        cell.append(colour(one('colour'), 'colour', about || d.name, key, one('colour').value));
      } else if (listFor(d.name).includes(shownValue)) {
        const s = h('select', { 'data-vc': key + ' type', 'aria-label': d.name, onchange: () => { tell(change(k, d.name, s.value)); settled(); } },
          ...listFor(d.name).map((x) => h('option', { value: x, selected: x === shownValue }, x)));
        cell.append(s);
      } else {
        const type = h('input', { type: 'text', class: 'vc-any', value: shownValue, 'data-vc': key + ' type', 'aria-label': `Value of ${d.name}`, spellcheck: 'false', autocomplete: 'off' });
        const sum = h('p', { class: 'hint' });
        const work = () => { const v = /\(/.test(type.value) && computed(LONGHAND[d.name] || d.name); sum.textContent = v && v.length < 24 ? `${/px$/.test(v) ? Math.round(parseFloat(v)) + 'px' : v} now` : ''; };
        type.addEventListener('input', () => { tell(change(k, d.name, type.value)); work(); });
        type.addEventListener('change', settled);
        type.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); type.blur(); addBox.querySelector('input')?.focus(); } });
        work();
        cell.append(type, ...(!linked && kindOfValue(d.name) === 'size' && /\(/.test(shownValue) && !/\)\s+\S/.test(shownValue) ? [unitMenu('expression', null, key)] : []), sum);
      }
      if (linked) cell.append(h('p', { class: 'hint vc-linked' }, 'An event changes this.'));
      cell.append(oops);

      const out = h('button', {
        type: 'button', class: 'vc-out', 'data-vc': key + ' usual', title: `Take out line ${d.line}`, 'aria-label': `Take out ${d.name}`,
        onclick: () => { const { x, r } = fresh(); write(now(), x, d.name, (text) => removeDecl(text, r.decls[k])); last = null; again('add'); },
      }, '×');
      const propLabel = d.name.startsWith('--') ? h('code', {}, d.name) : h('a', { href: 'https://developer.mozilla.org/en-US/docs/Web/CSS/' + d.name, target: '_blank', rel: 'noopener', title: `Read about ${d.name} on MDN` }, h('code', {}, d.name));

      // Check whether this rule wins on the picked part
      const check = () => {
        const { sel, r } = fresh(), mineNow = r?.decls[k], e = el();
        if (!mineNow || !e || mineNow.name.startsWith('--')) return note.replaceChildren();
        const p = LONGHAND[d.name] === 'border-top-width' ? 'border-top-color' : LONGHAND[d.name] || d.name;
        const trace = snapshot(e, p), w = trace.winner;
        if (!w || (w.scope === 'site' && w.selector === sel && w.start === mineNow.start)) return note.replaceChildren();
        const others = hits.length - 1;
        const who = current.props.component ? componentById(state.project, current.props.component)?.name || label(current) : label(current);
        const reason = {
          page: `A rule for ${page().name} only comes after yours.`,
          inline: 'Inline style on the part itself comes first.',
          site: w.line > mineNow.line ? 'A line further down has the last word.' : 'A rule with a more exact selector comes first.',
          generated: 'Site Builder’s own rule has a more exact selector.',
        }[w.scope];
        note.replaceChildren(h('div', { class: 'vc-loses' },
          h('p', {}, h('strong', {}, `This ${who} doesn’t show ${/color$/.test(p) && p.startsWith('border') ? 'this colour' : 'it'}.`), ' ' + reason),
          h('p', {}, h('code', {}, `${w.name}: ${w.value}`), ` · ${w.scope === 'page' ? page().name + ' CSS' : SOURCE[w.scope]}, line ${w.line}`),
          others > 0 && w.scope === 'page' && h('p', {}, 'The ones on other pages do change.'),
          h('div', { class: 'vc-row' },
            w.scope !== 'generated' && h('button', { type: 'button', class: 'vc-link', 'data-vc': key + ' winner', onclick: () => expandCss(w, w.source) }, 'Go to that line'),
            h('button', {
              type: 'button', class: 'vc-link', 'data-vc': key + ' why',
              onclick: () => {
                const why = area.querySelector('.css-why');
                if (!why) return;
                const s = why.querySelector('select');
                if ([...s.options].some((o) => o.value === p)) s.value = p;
                why.open = true; why.refresh(); why.scrollIntoView({ block: 'center' }); why.querySelector('summary').focus({ preventScroll: true });
              },
            }, 'Why?'))));
      };
      queueMicrotask(check); live.push((j) => { if (j === k) check(); });
      return h('tbody', { 'data-prop': key },
        h('tr', {}, h('th', { scope: 'row' }, propLabel, about && h('small', {}, about)), cell, h('td', { class: 'vc-end' }, out)),
        h('tr', { class: 'vc-under' }, h('td', { colspan: '3' }, note)));
    }

    // ---- + Add a property ----
    const usual = (name) => {
      const px = (p) => parseFloat(computed(p)) || 0;
      if (name === 'border') return px('border-top-width') && computed('border-top-style') !== 'none' ? `${tidy(px('border-top-width'))}px ${computed('border-top-style')} ${hexOf(computed('border-top-color')) || 'black'}` : '1px solid black';
      if (name === 'color') return hexOf(computed('color')) || 'black';
      if (name === 'background') return /rgba\(0, 0, 0, 0\)/.test(computed('background-color')) ? 'white' : hexOf(computed('background-color')) || 'white';
      if (name === 'border-radius') return tidy(px('border-top-left-radius')) + 'px';
      if (name === 'margin') {
        const v = ['top', 'right', 'bottom', 'left'].map((s) => tidy(px('margin-' + s) / remPx));
        const f = (n) => (n === '0' ? '0' : n + 'rem');
        return new Set(v).size === 1 ? v[0] + 'rem' : v.map(f).join(' ');
      }
      return tidy(px(LONGHAND[name] || name) / remPx) + 'rem';
    };

    const addLine = (name, value) => {
      const { x } = fresh();
      return write(now(), x, name, setNew(name, value, Boolean(kind && x.selector === kind)));
    };

    const drawAdd = () => {
      const { all, r } = fresh(); if (!all) return addBox.replaceChildren();
      const has = (n) => r?.decls.some((d) => d.name === n || (n === 'background' && d.name === 'background-color'));
      const name = h('input', { type: 'text', 'data-vc': 'add', list: 'vc-names', placeholder: 'Any property', 'aria-label': 'Add a property', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' });
      const value = h('input', { type: 'text', 'data-vc': 'add value', placeholder: 'Value', 'aria-label': 'Its value', list: 'vc-values', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' });
      const values = h('datalist', { id: 'vc-values' }), say = h('p', { class: 'hint', 'aria-live': 'polite' });
      const clean = () => name.value.trim().toLowerCase().replace(/:$/, '');
      const known = () => clean().startsWith('--') || CSS.supports(clean(), 'initial');
      const see = () => {
        const n = clean();
        values.replaceChildren(...(EXAMPLES[n] || listFor(n)).map((v) => h('option', { value: v })));
        say.textContent = !n || known() ? (n && !n.startsWith('--') && computed(n) && computed(n).length < 30 ? `It’s ${computed(n)} now.` : '') : /colour/.test(n) ? `CSS spells it ${n.replace('colour', 'color')}.` : '';
      };
      const done = () => {
        const n = clean(), v = value.value.trim().replace(/;$/, '');
        if (!n) return name.focus();
        if (!known()) { say.textContent = /colour/.test(n) ? `CSS spells it ${n.replace('colour', 'color')}.` : `Browsers don’t know “${n}”.`; return name.focus(); }
        if (!v) return value.focus();
        const test = `.x { ${n}: ${v}; }`, d = rulesFor(test, '.x')?.[0]?.decls;
        if (d?.length !== 1 || d[0].value !== v) { say.textContent = 'That value isn’t finished.'; return value.focus(); }
        if (analyzeCss(test).issues.some((i) => i.unsafe)) { say.textContent = 'CSS can’t load files or web addresses here.'; return value.focus(); }
        if (!n.startsWith('--') && !CSS.supports(n, v)) { say.textContent = `Browsers don’t know “${v}” for ${n}.`; return value.focus(); }
        const addedClass = addLine(n, v);
        again('add', addedClass);
      };
      name.addEventListener('input', see);
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ':') { e.preventDefault(); if (known()) value.focus(); else done(); } });
      value.addEventListener('keydown', (e) => { if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey && value.value.trim())) { e.preventDefault(); done(); } });
      // Several lines copied from somewhere else, all at once
      name.addEventListener('paste', (e) => {
        const text = e.clipboardData.getData('text');
        if (!text.includes(':')) return;
        e.preventDefault();
        const lines = rulesFor(`.x {${text}\n}`, '.x')?.[0]?.decls.filter((d) => d.name.startsWith('--') || CSS.supports(d.name, d.value)) || [];
        if (!lines.length || analyzeCss(`.x {${text}\n}`).issues.some((i) => i.unsafe)) { say.textContent = 'That couldn’t be read as CSS lines.'; return; }
        const { x } = fresh();
        const addedClass = write(now(), x, lines[0].name, (t0, sel) => lines.reduce((t1, d) => setNew(d.name, d.value, Boolean(kind && x.selector === kind))(t1, sel), t0));
        again('add', addedClass);
      });
      addBox.replaceChildren(
        h('div', { class: 'vc-common' }, ...COMMON.filter((n) => !has(n)).map((n) => h('button', {
          type: 'button', 'data-vc': 'add ' + n, title: PLAIN[n],
          onclick: () => {
            const addedClass = addLine(n, usual(n));
            again(n === 'border' ? 'border width slide' : COLOURS.test(n) ? n + ' type' : n + ' slide', addedClass);
          },
        }, '+ ' + n))),
        ...(!EVERYTHING() ? [] : [
          h('div', { class: 'vc-any-row' }, name, value, h('button', { type: 'button', 'data-vc': 'add it', onclick: done }, 'Add')),
          say, values,
          h('datalist', { id: 'vc-names' }, ...NAMES().map((n) => h('option', { value: n }))),
        ]),
      );
    };

    box.replaceChildren(h('div', { class: 'legend' }, 'Change its CSS'));
    if (!t) {
      box.append(which());
    } else {
      code.append(head, h('div', { class: 'vc-type' }, back, typed), after);
      drawCode(); drawTable(); drawAdd();
      box.append(
        chosenLine(), table, addBox,
        h('p', { class: 'hint vc-style' }, 'For the whole site’s colours, use ', h('button', { type: 'button', class: 'vc-link', onclick: () => openSettings('site') }, 'Style'), '.'),
        code,
      );
      if (!rules) {
        typed.disabled = true;
        head.replaceChildren(h('strong', {}, 'Your CSS'));
        after.replaceChildren(h('button', { type: 'button', class: 'vc-link', onclick: () => expandCss() }, 'Something in it isn’t finished. Open it'));
      }
    }

    area.scrollTop = scroll;
    const next = key && box.querySelector(`[data-vc="${CSS.escape(key)}"]`);
    if (next) {
      next.focus({ preventScroll: true });
      if (selRange && next.type === 'text') next.setSelectionRange(...selRange);
    }
  }

  box.refresh = (focusKey = null) => draw(focusKey);
  draw();
  return box;
}

// A note about a change that doesn't show mustn't sit behind the sticky CSS at the bottom
export function seeNote(area) {
  requestAnimationFrame(() => {
    const note = area.querySelector('.vc-loses'), code = area.querySelector('.vc-code');
    if (!note || !code) return;
    area.style.scrollPaddingBottom = code.offsetHeight + 'px';
    note.scrollIntoView({ block: 'nearest' });
  });
}

// ---- Showing them on the page, before anything changes ----
function showOn(ids) {
  const cover = document.querySelector('.cover');
  if (!cover) return;
  cover.querySelectorAll('.vc-mark').forEach((m) => m.remove());
  for (const id of ids) {
    const e = previewElement(id);
    if (!e) continue;
    const r = e.getBoundingClientRect();
    cover.append(h('div', { class: 'vc-mark', style: `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px` }));
  }
}

// Every page that has one, drawn small, with them marked
export function showAll(node, selector, text) {
  const list = uses(selector), pages = [...new Set(list.map((u) => u.page))];
  const win = h('dialog', { class: 'window vc-all', 'aria-labelledby': 'vc-all-title', onclick: (e) => { if (e.target === win) win.close(); }, onclose: () => win.remove() });
  const mark = `${selector} { outline: 6px solid #e07b00 !important; outline-offset: 4px; }`; // in these pictures only, never in the site
  const drawn = (p) => {
    const thumb = pagePicture(state.project, p);
    const iframe = thumb.firstChild;
    iframe.srcdoc = iframe.srcdoc.replace('</head>', () => `<style>${mark}</style></head>`);
    return thumb;
  };
  win.append(h('div', { class: 'window-in' },
    h('header', {}, h('h2', { id: 'vc-all-title' }, `${text}: ${spread(list)}`), h('button', { type: 'button', onclick: () => win.close() }, 'Close')),
    h('p', { class: 'hint' }, 'A change to ', h('code', {}, selector), ' changes all of these. Looking changes nothing.'),
    h('div', { class: 'vc-pages' }, ...pages.map((p) => h('figure', {}, drawn(p), h('figcaption', {},
      h('strong', {}, p.name),
      ...list.filter((u) => u.page === p).map((u) => (u.id === node.id
        ? h('span', {}, `${u.title} (this one)`)
        : h('button', { type: 'button', class: 'vc-link', onclick: () => { win.close(); if (p.id !== page().id) goToPage(p.id); if (u.id) pick(u.id); } }, u.title)))))))));
  document.body.append(win); win.showModal(); sizePictures(win);
  return win;
}

// A Dropdown people type in to find a choice (search on), while an app runs. core/pick-list.js has the rules.
//   on.input(id, 'Mary Chen')     a choice was made, or the box was emptied ('')
// The keys are the usual ones for this kind of box: down and up move through the list, Enter chooses, Escape puts back what
// was there. The keyboard stays in the box all along, and a screen reader is told which choice it's on (W3C's combobox pattern).
import { h } from './dom.js';
import { MOST, matching, settled } from '../core/pick-list.js';

let lists = 0;
export const pickUi = {
  make: (design) => {
    const id = `pick${++lists}`;
    const text = h('input', { type: 'text', class: 'pick-text', role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': id, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'Type to find', disabled: design ? true : null });
    // a popover is drawn above everything, so a Container or the edge of the screen can't cut it off
    const list = h('div', { class: 'pick-list', id, role: 'listbox', popover: 'manual' });
    const el = h('div', { class: 'pick' }, text, list, h('span', { class: 'sr-only', role: 'status' }));
    return el;
  },
  // choices: [{ value, note }]; value: the one it's on, or ''
  write: (el, choices, value) => {
    el._choices = choices; el._value = value;
    const text = el.firstChild;
    if (!el._typing && text.value !== value) text.value = value;
    if (el._open) fill(el);
  },
};

function fill(el) {
  const [text, list, status] = el.children, all = matching(el._choices, el._typing ? text.value : ''), some = all.slice(0, MOST);
  const key = JSON.stringify([some, all.length, el._value]);
  if (list._key === key) return;
  list._key = key;
  list.replaceChildren(...some.map((c, i) => h('div', { class: 'pick-row', role: 'option', id: `${list.id}-${i}`, 'aria-selected': 'false', 'data-value': c.value },
    h('span', { class: 'pick-name' }, c.value), c.note ? h('span', { class: 'pick-note' }, c.note) : null)),
  ...(all.length > some.length ? [h('div', { class: 'pick-more', 'aria-hidden': 'true' }, `and ${all.length - some.length} more. Keep typing to find one.`)] : []),
  ...(all.length ? [] : [h('div', { class: 'pick-more', 'aria-hidden': 'true' }, el._choices.length ? 'Nothing matches' : 'Nothing to choose from yet')]));
  status.textContent = all.length ? `${all.length} to choose from` : 'Nothing matches';
  // while typing, Enter takes the best match; before that, the list opens on the one it's on
  go(el, el._typing && text.value.trim() ? 0 : some.findIndex((c) => c.value === el._value));
}
function go(el, at) {
  const [text, list] = el.children, rows = list.querySelectorAll('.pick-row');
  el._at = rows[at] ? at : -1;
  rows.forEach((r, i) => { r.classList.toggle('on', i === el._at); r.setAttribute('aria-selected', String(i === el._at)); });
  if (el._at < 0) { text.removeAttribute('aria-activedescendant'); return; }
  text.setAttribute('aria-activedescendant', rows[at].id);
  const r = rows[at]; // not scrollIntoView, which would move the page as well
  if (r.offsetTop < list.scrollTop) list.scrollTop = r.offsetTop; else if (r.offsetTop + r.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = r.offsetTop + r.offsetHeight - list.clientHeight;
}
// Under the box, or above it when there's more room there: a phone's keyboard takes the bottom half
function place(el) {
  const [text, list] = el.children, b = text.getBoundingClientRect(), scale = b.width / text.offsetWidth || 1, view = window.visualViewport;
  const top = view?.offsetTop || 0, bottom = top + (view?.height || window.innerHeight), wide = document.documentElement.clientWidth;
  const under = bottom - b.bottom - 8, above = b.top - top - 8, up = under < 180 && above > under;
  Object.assign(list.style, { minWidth: `${b.width}px`, maxWidth: `${wide - 16}px`, maxHeight: `${Math.max(90, Math.min(320 * scale, up ? above : under))}px`, fontSize: `${Math.max(12, 16 * scale)}px`,
    top: up ? 'auto' : `${b.bottom + 3}px`, bottom: up ? `${window.innerHeight - b.top + 3}px` : 'auto' });
  list.style.left = `${Math.max(8, Math.min(b.left, wide - list.offsetWidth - 8))}px`;
}
function open(el) {
  if (el._open) return;
  const [text, list] = el.children;
  el._open = true; list._key = null;
  list.classList.add('open'); list.showPopover?.();
  text.setAttribute('aria-expanded', 'true');
  fill(el); place(el); go(el, el._at);
  el._move = () => (el.isConnected ? place(el) : shut(el));
  window.addEventListener('scroll', el._move, true); window.addEventListener('resize', el._move); window.visualViewport?.addEventListener('resize', el._move);
}
function shut(el) {
  if (!el._open) return;
  const [text, list, status] = el.children;
  el._open = false; el._at = -1;
  list.classList.remove('open'); if (list.isConnected) list.hidePopover?.();
  text.setAttribute('aria-expanded', 'false'); text.removeAttribute('aria-activedescendant'); status.textContent = '';
  window.removeEventListener('scroll', el._move, true); window.removeEventListener('resize', el._move); window.visualViewport?.removeEventListener('resize', el._move);
}

export function wirePick(stage) {
  const { el: root, on } = stage;
  const pickOf = (t) => t.closest?.('.pick');
  function choose(el, value) {
    const was = el._value;
    el._typing = false; el._value = value; el.firstChild.value = value;
    shut(el);
    if (value !== was) on.input?.(el.closest('.w').dataset.id, value);
  }
  const leave = (el) => { const to = el._typing ? settled(el._choices, el.firstChild.value) : null; choose(el, to ?? el._value); };
  root.addEventListener('mousedown', (e) => { if (e.target.closest('.pick-list')) e.preventDefault(); }); // the keyboard stays in the box
  root.addEventListener('click', (e) => {
    const el = !stage.pick && pickOf(e.target), row = el && e.target.closest('.pick-row');
    if (!el) return;
    if (row) choose(el, row.dataset.value);
    else if (e.target === el.firstChild && !el._open) { open(el); if (!el._typing) el.firstChild.select(); }
  });
  root.addEventListener('input', (e) => {
    const el = pickOf(e.target);
    if (!el) return;
    e.stopImmediatePropagation(); // half a name isn't a choice
    el._typing = true;
    if (el._open) { fill(el); place(el); } else open(el);
  });
  root.addEventListener('focusin', (e) => { if (e.target.matches('.pick-text')) e.target.select(); });
  root.addEventListener('focusout', (e) => { const el = pickOf(e.target); if (el) leave(el); });
  root.addEventListener('keydown', (e) => {
    const el = pickOf(e.target);
    if (!el || stage.pick) return;
    if (e.isComposing) { e.stopImmediatePropagation(); return; }
    const rows = el.children[1].querySelectorAll('.pick-row').length, step = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[e.key];
    if (step && !e.altKey) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!el._open) { open(el); if (el._at < 0) go(el, step > 0 ? 0 : el.children[1].querySelectorAll('.pick-row').length - 1); return; }
      go(el, Math.abs(step) > 1 ? Math.max(0, Math.min(rows - 1, el._at + step)) : (el._at + step + (el._at < 0 && step < 0 ? 1 : 0) + rows) % rows);
    } else if (e.key === 'Enter' && el._open) {
      e.preventDefault(); e.stopImmediatePropagation();
      const row = el.children[1].querySelectorAll('.pick-row')[el._at];
      if (row) choose(el, row.dataset.value); else leave(el);
    } else if (e.key === 'Escape' && (el._open || el._typing)) {
      e.preventDefault(); e.stopImmediatePropagation(); choose(el, el._value);
    }
  });
}

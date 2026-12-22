// Bold, italic and links while typing a sentence on the page: a small bar over the selected words. It only adds or takes off
// Markdown symbols (core/markdown.js), so it does nothing a student couldn't type.
import { h } from './dom.js';
import { linkTouching, removeLink, setLink, toggleMark } from '../core/markdown.js';
import { followLink, linkPlaces } from '../core/pages.js';
import { page, say, state } from '../state.js';

const KEYS = { b: '**', i: '*' };
// Ctrl + B or I in any box that holds a sentence. `change` gets { text, from, to }
export function markKey(e, input, change) {
  const mark = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && KEYS[e.key.toLowerCase()];
  if (!mark) return false;
  e.preventDefault(); e.stopPropagation();
  const r = toggleMark(input.value, input.selectionStart, input.selectionEnd, mark);
  if (r) change(r); else say('Select some words first.');
  return true;
}

// words(): the element on the page with the same text laid out the same way, to find where the selection is
export function formatBar(cover, input, { words, change, leave }) {
  let box = null;
  const sel = () => [input.value, input.selectionStart, input.selectionEnd];
  const apply = (r) => { if (r) change(r); place(); };
  const button = (id, label, title, fn, look) => h('button', { type: 'button', tabindex: '-1', 'data-format': id, 'aria-label': label, title, onclick: fn }, look);
  const bar = h('div', { class: 'fbar', role: 'group', 'aria-label': 'Selected words', hidden: true, onpointerdown: (e) => e.preventDefault() }, // the words stay selected
    button('bold', 'Bold', 'Bold (Ctrl + B)', () => apply(toggleMark(...sel(), '**')), h('b', {}, 'B')),
    button('italic', 'Italic', 'Italic (Ctrl + I)', () => apply(toggleMark(...sel(), '*')), h('i', {}, 'I')),
    button('link', 'Link', 'Link (Ctrl + K)', () => openLink(), 'Link'));
  cover.append(bar);

  function where() { // the first line of what's selected, on the page
    const text = words()?.firstChild; if (!text) return null;
    const most = text.length, range = text.ownerDocument.createRange(); range.setStart(text, Math.min(input.selectionStart, most)); range.setEnd(text, Math.min(input.selectionEnd, most));
    const all = [...range.getClientRects()].filter((r) => r.width); return all.length ? { first: all[0], last: all.at(-1) } : null;
  }
  const fitIn = (el, left, top, below) => { el.style.left = Math.max(4, Math.min(left, cover.clientWidth - el.offsetWidth - 4)) + 'px'; el.style.top = (top < 2 ? below : top) + 'px'; };
  function place() {
    const at = input.selectionStart !== input.selectionEnd && where();
    bar.hidden = !at && !box; if (!at) return;
    fitIn(bar, at.first.left + at.first.width / 2 - bar.offsetWidth / 2, at.first.top - bar.offsetHeight - 6, at.last.bottom + 6);
    if (box) { const top = at.last.bottom + 8; fitIn(box, at.first.left - 40, top + box.offsetHeight > cover.clientHeight ? at.first.top - box.offsetHeight - bar.offsetHeight - 12 : top, top); }
  }
  function openLink() {
    if (box) return closeLink();
    const old = linkTouching(...sel());
    if (!old && input.selectionStart === input.selectionEnd) return say('Select some words first.');
    if (old) input.setSelectionRange(...old.inner);
    const places = linkPlaces(state.project, page()).filter((p) => p.href !== page().file), now = old?.href ?? '';
    const set = (href) => { apply(setLink(...sel(), href)); note.textContent = followLink(state.project, page(), href).why || ''; off.hidden = !linkTouching(...sel()); };
    const note = h('p', { class: 'hint' }), known = places.some((p) => p.href === now);
    const address = h('input', { type: 'text', 'aria-label': 'Address', value: now, hidden: !old || known, placeholder: 'https://', oninput: () => set(address.value) });
    const list = h('select', { 'aria-label': 'Goes to', onchange: () => {
      address.hidden = list.value !== '?';
      if (list.value === '?') { address.value = known ? '' : now; address.focus(); } else if (list.value) { address.value = list.value; set(list.value); }
    } }, !old && h('option', { value: '' }, 'Choose where it goes'), ...places.map((p) => h('option', { value: p.href }, p.label)), h('option', { value: '?' }, 'Another address…'));
    list.value = !old ? '' : known ? now : '?'; if (old) note.textContent = followLink(state.project, page(), now).why || '';
    const off = h('button', { type: 'button', 'data-format': 'unlink', hidden: !old, onclick: () => { const r = removeLink(...sel()); closeLink(); apply(r); } }, 'Remove link');
    box = h('div', { class: 'linkbox', role: 'dialog', 'aria-label': 'Link', tabindex: '-1',
      onkeydown: (e) => { if (e.key === 'Escape' || (e.key === 'Enter' && e.target === address)) { e.preventDefault(); e.stopPropagation(); closeLink(); } },
      onfocusout: (e) => { if (box && !box.contains(e.relatedTarget) && e.relatedTarget !== input) leave(); } },
    h('strong', {}, 'Goes to'), list, address, note, h('div', {}, off, h('button', { type: 'button', class: 'main-button', 'data-format': 'done', onclick: () => closeLink() }, 'Done')));
    cover.append(box); place(); (old && !known ? address : list).focus({ preventScroll: true });
  }
  function closeLink() { const was = box; box = null; input.focus({ preventScroll: true }); was?.remove(); place(); }

  for (const type of ['select', 'keyup', 'pointerup', 'input']) input.addEventListener(type, place);
  return {
    place, has: (el) => !!el && (bar.contains(el) || !!box?.contains(el)),
    key(e) { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); e.stopPropagation(); openLink(); return true; } return markKey(e, input, apply); },
    remove() { const was = box; box = null; was?.remove(); bar.remove(); },
  };
}

// Beside the text in the settings: the same idea in two languages
const OPEN = 'site-builder.markdown';
export function markdownHelp() {
  let open = true; try { open = localStorage.getItem(OPEN) !== 'folded'; } catch { /* open */ }
  const row = (md, html) => h('tr', {}, h('td', {}, h('code', {}, md)), h('td', {}, h('code', {}, html)));
  const el = h('details', { class: 'md-help', open }, h('summary', { onclick: () => { try { localStorage.setItem(OPEN, el.open ? 'folded' : 'open'); } catch { /* this visit only */ } } }, /* the click comes just before it folds */ 'Bold, italic and links'),
    h('p', {}, 'This is Markdown: a quick way to write that turns into HTML.'),
    h('table', {}, h('tr', {}, h('th', {}, 'Markdown'), h('th', {}, 'HTML')), row('**wow**', '<strong>wow</strong>'), row('*wow*', '<em>wow</em>'), row('[go](a.html)', '<a href="a.html">go</a>')),
    h('p', {}, 'Chat apps, notes and coding sites use Markdown too. The symbols aren’t the same in all of them.'));
  return el;
}

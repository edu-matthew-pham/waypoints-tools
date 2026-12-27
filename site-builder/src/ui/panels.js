// The left panel: Add at the top (built pages only), then its tabs: Outline and Code, and at Everything, the whole site as Text.
// The same on every page: a built page's
// outline can be changed and its code only read; on a page typed by hand it's the other way round. The code can fill the screen.
import { h } from './dom.js';
import { isWritten } from '../core/generate.js';
import { inLesson, page, setView, state } from '../state.js';
import { shows } from '../core/levels.js';
import { mountOutline } from './outline.js';
import { mountTips, renderTips } from './tips.js';
import { mountCode, renderCode, show, showPickedCode } from './code.js';
import { mountTypedOutline } from './typed-outline.js';
import { checkNow } from './write.js';
import { markPicked, mountText, renderText } from './text-view.js';

// The last tab used, kept apart for the two kinds of page, so typing one page doesn't open Code on the others
const KEY = 'site-builder.tab.', last = { built: 'outline', typed: 'code' };
const kind = () => (isWritten(page()) ? 'typed' : 'built');
const TABS = ['outline', 'code', 'text'];
let big = 'code'; // which tab fills the screen
const textOffered = () => shows(state.set, 'text', { locked: state.locked, lesson: inLesson });
const current = () => { const id = state.view === 'code' ? big : last[kind()]; return id !== 'text' || textOffered() ? id : state.view === 'code' || kind() === 'typed' ? 'code' : 'outline'; };
let bar, full, outline, typed, code, text;

export function mountPanels(area) {
  try { for (const k of Object.keys(last)) if (TABS.includes(localStorage.getItem(KEY + k))) last[k] = localStorage.getItem(KEY + k); } catch { /* as they start */ }
  const tab = (id, text) => h('button', { role: 'tab', id: 'panel-' + id, 'data-tab': id, 'aria-controls': id + '-panel', onclick: () => openTab(id) }, text);
  bar = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Outline, code or text', onkeydown: (e) => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    const open = TABS.filter((id) => id !== 'text' || textOffered()), at = open.indexOf(current()) + (e.key === 'ArrowRight' ? 1 : -1); openTab(open[(at + open.length) % open.length]); bar.querySelector('[aria-selected=true]').focus();
  } }, tab('outline', 'Outline'), tab('code', 'Code'), tab('text', 'Text'));
  full = h('button', { 'data-do': 'full', onclick: () => { if (state.view !== 'code') big = current(); setView(state.view === 'code' ? 'edit' : 'code'); } });
  outline = h('div', { class: 'outline', id: 'outline-panel', role: 'tabpanel', 'aria-labelledby': 'panel-outline' });
  typed = h('div', { class: 'typed-outline', id: 'typed-outline-panel', role: 'tabpanel', 'aria-labelledby': 'panel-outline' });
  code = h('div', { class: 'codebox', id: 'code-panel', role: 'tabpanel', 'aria-labelledby': 'panel-code' });
  mountOutline(area, outline); mountTips(outline); mountTypedOutline(typed); mountCode(code);
  text = h('div', { class: 'textbox', id: 'text-panel', role: 'tabpanel', 'aria-labelledby': 'panel-text' }); mountText(text, () => current() === 'text');
  area.append(h('div', { class: 'panel-bar' }, bar, full), outline, typed, code, text);
}
function openTab(id) {
  if (state.view === 'code' && id === 'outline') setView('edit'); else if (id !== 'outline') big = id;
  last[kind()] = id;
  try { localStorage.setItem(KEY + kind(), id); } catch { /* this visit only */ }
  showTab(); if (id === 'text') renderText();
  if (id === 'outline' && kind() === 'typed') checkNow(); // it's read at each pause in typing, so it may be a moment behind
}
export function openCode(file) { openTab('code'); show(file); }
// A calm mark on the Outline tab: a mistake in typed HTML put something inside the wrong thing, even if the page looks fine
export function markOutline(on) {
  const tab = bar.firstChild, mark = tab.querySelector('.inside-mark');
  if (on && !mark) tab.append(h('span', { class: 'inside-mark', role: 'img', 'aria-label': ': something is inside the wrong thing', title: 'Something is inside the wrong thing' }, '↳'));
  if (!on) mark?.remove();
}
// After Escape leaves the typing box in full screen, or leaves full screen
export const focusFull = () => full.focus();

function showTab() {
  const on = current(), hand = kind() === 'typed', filled = state.view === 'code';
  bar.lastChild.hidden = !textOffered();
  for (const t of bar.children) { const is = t.dataset.tab === on; t.setAttribute('aria-selected', String(is)); t.tabIndex = is ? 0 : -1; }
  bar.firstChild.setAttribute('aria-controls', hand ? 'typed-outline-panel' : 'outline-panel');
  outline.hidden = on !== 'outline' || hand; typed.hidden = on !== 'outline' || !hand; code.hidden = on !== 'code'; text.hidden = on !== 'text'; bar.closest('.left')?.classList.toggle('as-text', on === 'text');
  full.hidden = on === 'outline'; full.setAttribute('aria-pressed', String(filled)); full.textContent = filled ? 'Leave full screen' : 'Full screen'; full.title = filled ? 'Back to the page and its settings (Escape)' : `Only the ${on}, as wide as the screen`;
  if (on === 'code') showPickedCode(); // it can't be scrolled to while it's hidden
  if (on === 'text') markPicked();
}
export function renderPanels() { renderCode(); renderTips(); if (!isWritten(page())) markOutline(false); showTab(); renderText(); }

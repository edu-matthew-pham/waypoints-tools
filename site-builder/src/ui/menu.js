// A button in the top bar that opens a menu: File, and Options.
//   fill()   what's in it, asked for each time it opens: buttons made with item(), headings, lines and notes
// The buttons are there while it's closed too, so what fill() gives at the start is what it has until it's opened.
// Arrow keys, Home and End move in it. Escape closes it and goes back to its button, and Tab leaves it.
import { h } from './dom.js';

let shut = null; // closes the one that's open

export function menuButton(name, label, title, fill, { atEnd = false } = {}) {
  const menu = h('div', { class: 'menu' + (atEnd ? ' at-end' : ''), role: 'menu', 'aria-label': label, hidden: true, tabindex: '-1', onkeydown: keys });
  menu.addEventListener('click', (e) => { if (e.target.closest('button')) hide(true); }, true); // before the thing itself runs, so a window it opens gives the focus back to this button
  const button = h('button', { class: 'opens', 'data-do': name, 'aria-haspopup': 'menu', 'aria-expanded': 'false', title, onclick: () => (menu.hidden ? show() : hide(true)), onkeydown: (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); show(); } } }, label);
  const all = () => [...menu.querySelectorAll('button:not([hidden])')];
  function show() {
    shut?.();
    menu.replaceChildren(...fill()); menu.hidden = false; button.setAttribute('aria-expanded', 'true'); shut = hide;
    menu.style.translate = ''; const { left, right } = menu.getBoundingClientRect(), over = Math.max(0, right - innerWidth + 6); // kept on the screen, where the bar has wrapped
    menu.style.translate = `${left - over < 6 ? 6 - left : -over}px`;
    (menu.querySelector('[aria-checked=true]') || all()[0] || menu).focus();
  }
  function hide(back) { menu.hidden = true; button.setAttribute('aria-expanded', 'false'); shut = null; if (back) button.focus(); }
  function keys(e) {
    const list = all(), at = list.indexOf(document.activeElement), to = { ArrowDown: list[(at + 1) % list.length], ArrowUp: list.at(at - 1), Home: list[0], End: list.at(-1) }[e.key];
    if (e.key === 'Tab') return hide(true); // Tab goes on from the button
    if (e.key === 'Escape') hide(true); else if (to) to.focus(); else return;
    e.preventDefault(); e.stopPropagation();
  }
  addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target) && e.target !== button) hide(); }, true);
  menu.replaceChildren(...fill());
  return h('span', { class: 'menu-at' }, button, menu);
}
// One thing in a menu. data-keys: its shortcut, shown beside it but not part of its name
export const item = (props, ...words) => h('button', { role: 'menuitem', type: 'button', tabindex: '-1', ...props }, ...words);

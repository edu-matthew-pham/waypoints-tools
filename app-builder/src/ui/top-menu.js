// A button in the top bar that opens a menu: File, Options, and Create.
// Based on site-builder/src/ui/menu.js (kept local so each tool uses its own ui/dom.js;
// a fix or keyboard improvement in one can be copied to the other).
//   fill()   what's in it, asked for each time it opens: buttons/links made with item()/linkItem(), headings, notes
// The items are there while it's closed too, so tests and guiding can find them before the menu opens.
// Arrow keys, Home and End move in it. Escape closes it and goes back to its button, and Tab leaves it.
import { h } from './dom.js';

let current = null; // { menu, button, hide } for whichever top-bar menu is open
addEventListener('pointerdown', (e) => {
  if (current && !current.menu.contains(e.target) && e.target !== current.button) current.hide();
}, true);

export function menuButton(name, label, title, fill, { atEnd = false } = {}) {
  const menu = h('div', {
    class: 'menu' + (atEnd ? ' at-end' : ''), role: 'menu', 'aria-label': label, hidden: true, tabindex: '-1',
    onkeydown: keys,
    onclick: (e) => { if (e.target.closest('button, a[role=menuitem]')) hide(true); },
  });
  const button = h('button', {
    class: 'btn opens', type: 'button', 'data-ab': name, 'aria-haspopup': 'menu', 'aria-expanded': 'false', title,
    onclick: () => (menu.hidden ? show() : hide(true)),
    onkeydown: (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); show(); } },
  }, label);
  const all = () => [...menu.querySelectorAll('button:not([hidden]):not(:disabled), a[role=menuitem]:not([hidden])')];
  function show() {
    current?.hide();
    menu.replaceChildren(...fill().flat(Infinity).filter(Boolean));
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    current = { menu, button, hide };
    menu.style.translate = '';
    const { left, right } = menu.getBoundingClientRect();
    const over = Math.max(0, right - document.documentElement.clientWidth + 6); // kept on the screen, where the bar has wrapped (innerWidth grows on a phone when something sticks out)
    menu.style.translate = `${left - over < 6 ? 6 - left : -over}px`;
    (menu.querySelector('[aria-checked=true]') || all()[0] || menu).focus();
  }
  function hide(back) {
    if (menu.hidden) return;
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (current?.menu === menu) current = null;
    if (back) button.focus();
  }
  function keys(e) {
    const list = all();
    const at = list.indexOf(document.activeElement);
    const to = { ArrowDown: list[(at + 1) % list.length], ArrowUp: list.at(at - 1), Home: list[0], End: list.at(-1) }[e.key];
    if (e.key === 'Tab') return hide(true); // Tab goes on from the button
    if (e.key === 'Escape') hide(true);
    else if (to) to.focus();
    else return;
    e.preventDefault();
    e.stopPropagation();
  }
  menu.replaceChildren(...fill().flat(Infinity).filter(Boolean));
  return h('span', { class: 'menu-at' }, button, menu);
}

// One button in a menu. data-keys: its shortcut, shown beside it but not part of its name
export const item = (props, ...words) => h('button', { role: 'menuitem', type: 'button', tabindex: '-1', ...props }, ...words);
// One link in a menu (e.g. For teachers)
export const linkItem = (props, ...words) => h('a', { class: 'm-item', role: 'menuitem', tabindex: '-1', ...props }, ...words);

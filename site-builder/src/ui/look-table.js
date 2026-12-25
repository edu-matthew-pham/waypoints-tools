// The starting look in the window for a class action: the class's own rule in Your CSS, as a table. Nothing is kept
// anywhere else. It edits a copy of the CSS, which is saved with the event, as one Undo.
import { h } from './dom.js';
import { analyzeCss } from '../core/custom-css.js';
import { addDecl, addRule, removeDecl, rulesFor, setValue } from '../core/css-edit.js';
import { classRule, linked, readable } from '../core/class-style.js';
import { state } from '../state.js';
import { CLASS_TOKEN } from '../core/tree.js';

const START = { background: 'gold', color: 'black', outline: '2px solid black', 'border-radius': '6px', 'font-weight': 'bold' };
const COLOURS = /^(color|background|background-color|border(-(top|right|bottom|left))?-color|outline-color)$/;
// Something you can see without telling colours apart
const SHAPES = /^(outline|outline-(width|style)|border(-(top|right|bottom|left))?(-(width|style))?|font-weight|font-style|font-size|text-decoration.*|box-shadow|opacity|transform|padding.*|margin.*|width|height|display)$/;
export const cssNow = (draft) => draft.css ?? state.project.customCss ?? '';
export const lookOf = (name, css = state.project.customCss) => classRule(css, name)?.decls.map((d) => d.name).join(', ') || 'no CSS yet';
const colourOnly = (decls) => decls.some((d) => COLOURS.test(d.name)) && !decls.some((d) => SHAPES.test(d.name));
const colourIn = (v) => (CSS.supports('color', v) ? v : v.split(/\s+/).find((w) => CSS.supports('color', w)));

// A value the table can't save: broken CSS, or something that would load a file
export function checkLook(draft) {
  if (draft.css === undefined) return;
  const before = analyzeCss(state.project.customCss || '').issues.length, issues = analyzeCss(draft.css).issues;
  const bad = issues.find((i) => i.unsafe) || (issues.length > before && issues[0]);
  if (bad) throw new Error(`Check how the class looks. ${bad.message}`);
}

export function drawLook(area, draft, names, changed) {
  area.replaceChildren(...(names.length ? names : ['']).map((name) => block(area, draft, name, names, changed)));
}
function block(area, draft, name, names, changed) {
  const css = cssNow(draft), ok = CLASS_TOKEN.test(name), rule = ok ? classRule(css, name) : null, decls = rule?.decls || [];
  const at = () => classRule(cssNow(draft), name);
  const again = (focus) => { drawLook(area, draft, names, changed); changed(); if (focus) area.querySelector(`[aria-label="${focus} of class ${name}"]`)?.focus(); };
  const warn = h('p', { class: 'look-warn', 'aria-live': 'polite' });
  const warning = () => { warn.textContent = colourOnly(at()?.decls || []) ? 'Some people can’t see this colour change. Add an outline or bold too.' : ''; };
  const row = (d, i) => {
    const is = linked(d.value), shown = is ? is.start : d.value;
    const swatch = h('span', { class: 'look-swatch', 'aria-hidden': 'true' });
    swatch.style.background = colourIn(shown) || 'transparent';
    const input = h('input', { value: shown, 'aria-label': `${d.name} of class ${name}`, oninput: (e) => {
      const now = at()?.decls[i], v = e.target.value.trim(), wrong = !v || /[;{}!]/.test(v) || !CSS.supports(d.name, v);
      e.target.setAttribute('aria-invalid', String(wrong));
      if (wrong || !now) return; // a half-typed value waits
      draft.css = setValue(cssNow(draft), now, is ? `var(${is.variable}, ${v})` : v);
      swatch.style.background = colourIn(v) || 'transparent';
      warning(); changed();
    } });
    return h('div', { class: 'look-row' }, h('code', {}, d.name), h('span', { class: 'look-value' }, colourIn(shown) ? swatch : null, input, is ? h('span', { class: 'look-note' }, 'an event changes this') : null),
      h('button', { type: 'button', 'aria-label': `Remove ${d.name} from class ${name}`, onclick: () => { const now = at()?.decls[i]; if (now) draft.css = removeDecl(cssNow(draft), now); again(); } }, '×'));
  };
  const add = (p) => h('button', { type: 'button', onclick: () => {
    const now = at();
    if (now) draft.css = addDecl(cssNow(draft), now, p, START[p]);
    else {
      draft.css = addRule(cssNow(draft), '.' + name, p, START[p]);
      // A new look never starts as a colour alone
      if (COLOURS.test(p)) draft.css = addDecl(draft.css, rulesFor(draft.css, '.' + name).at(-1), 'outline', START.outline);
    }
    again(p);
  } }, `+ ${p}`);
  warning();
  return h('section', { class: 'look-block' },
    h('h4', {}, '1. Set how ', h('code', {}, `class ${name || '…'}`), ' looks at the start'),
    !ok ? h('p', { class: 'hint' }, 'Type the class first.') : !readable(css) ? h('p', { class: 'hint' }, 'Your CSS has something to fix first.') : null,
    decls.length ? h('div', { class: 'look-table' }, ...decls.map(row)) : null,
    ok && readable(css) ? h('div', { class: 'look-add' }, ...Object.keys(START).filter((p) => !decls.some((d) => d.name === p)).map(add)) : null,
    warn,
    h('p', { class: 'hint' }, 'This is its rule in Your CSS. It’s written once, when you save, and changes every part with this class.'));
}

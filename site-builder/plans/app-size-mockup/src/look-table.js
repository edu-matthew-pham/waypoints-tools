// Mock-up. Step 1 of Change a class: what the class looks like, as a table. The table is the class's own rule in Your CSS, so nothing is kept
// anywhere else, and it's written once, when the event is saved. The exact edits to the text are the ones from the visual CSS mock-up.
import { h } from '../../../src/ui/dom.js';
import { state } from '../../../src/state.js';
import { analyzeCss } from '../../../src/core/custom-css.js';
import { STYLES, styleVar } from './behaviour-part.js';
import { addDecl, addRule, put, removeDecl, rulesFor } from '../../visual-css-mockup/src/css-edit.js';

// A line an event can change is written background: var(--chosen-background, gold). The table shows and edits only the start, gold
const startOf = (d) => /^(var\(\s*--[\w-]+\s*,\s*)([\s\S]+)\)$/.exec(d.value);
const START = { background: 'gold', color: 'black', outline: '2px solid black', 'border-radius': '6px', 'font-weight': 'bold' };
const canName = (name) => /^[a-z_][\w-]*$/i.test(name || '');
const now = () => state.project.customCss || '';
const ruleOf = (text, name) => (canName(name) ? rulesFor(text, '.' + name)?.at(-1) : null);

// For the list of events: "background, outline, border-radius"
export const lookOf = (name) => ruleOf(now(), name)?.decls.map((d) => d.name).join(', ') || 'no CSS yet';
export const lookChanged = (draft) => savedCss(draft) !== now();
export function checkLook(draft) {
  const bad = lookChanged(draft) && analyzeCss(savedCss(draft)).issues[0];
  if (bad) throw new Error(`Check how the class looks. ${bad.message}`);
}
export function drawLook(area, draft, name) {
  draft.css ??= now();
  const again = () => drawLook(area, draft, name), rule = ruleOf(draft.css, name), decls = rule?.decls || [];
  const readable = rulesFor(draft.css, '.x') !== null;
  const row = (d, i) => {
    const linked = startOf(d), shown = linked ? linked[2].trim() : d.value;
    const colourOf = (v) => (CSS.supports('color', v) ? v : v.split(/\s+/).find((w) => CSS.supports('color', w))), colour = colourOf(shown);
    const swatch = h('span', { class: 'look-swatch', 'aria-hidden': 'true' });
    swatch.style.background = colour || 'transparent';
    const change = (e) => {
      const at = ruleOf(draft.css, name)?.decls[i], v = e.target.value.trim(), wrong = !v || /[;{}]/.test(v) || (linked && !CSS.supports(STYLES[d.name], v)) || !CSS.supports(d.name, v);
      e.target.setAttribute('aria-invalid', String(wrong));
      if (wrong || !at) return; // a half-typed value waits
      const from = at.node.loc.start.offset, full = linked ? `${linked[1]}${v})` : v;
      draft.css = put(draft.css, { start: from, end: from + at.value.length }, full);
      swatch.style.background = colourOf(v) || 'transparent';
    };
    return h('div', { class: 'look-row' }, h('code', {}, d.name), h('span', { class: 'look-value' }, colour ? swatch : null, h('input', { value: shown, 'aria-label': `${d.name} of class ${name}`, oninput: change }), linked ? h('span', { class: 'look-note' }, 'an event changes this') : null),
      h('button', { type: 'button', 'aria-label': `Remove ${d.name}`, onclick: () => { draft.css = removeDecl(draft.css, ruleOf(draft.css, name).decls[i]); again(); } }, '×'));
  };
  const add = (p) => h('button', { type: 'button', onclick: () => { const r = ruleOf(draft.css, name); draft.css = r ? addDecl(draft.css, r, p, START[p]) : addRule(draft.css, '.' + name, p, START[p]); again(); area.querySelector(`[aria-label="${p} of class ${name}"]`)?.focus(); } }, `+ ${p}`);
  area.replaceChildren(...[h('h4', {}, '1. Set how ', h('code', {}, `class ${name || '…'}`), ' looks at the start'),
    !canName(name) ? h('p', { class: 'hint' }, 'Type the state class first.') : !readable ? h('p', { class: 'hint' }, 'Your CSS has something to fix first.') : null,
    decls.length ? h('div', { class: 'look-table' }, ...decls.map(row)) : null,
    canName(name) && readable ? h('div', { class: 'look-add' }, ...Object.keys(START).filter((p) => !decls.some((d) => d.name === p)).map(add)) : null,
    h('p', { class: 'hint' }, 'This is its rule in Your CSS. It’s written once, when you save, and changes every part with this class.')].filter(Boolean));
}
// Your CSS as it will be saved: each line an event changes gets its variable, and keeps its value as the start
export function savedCss(draft) {
  let css = draft.css ?? now();
  for (const a of draft.actions) if (a.type === 'classStyle' && canName(a.target.value)) {
    const name = a.target.value, d = ruleOf(css, name)?.decls.findLast((x) => x.name === a.property);
    if (d && !startOf(d) && CSS.supports(STYLES[a.property], d.value)) css = put(css, { start: d.node.loc.start.offset, end: d.node.loc.start.offset + d.value.length }, `var(${styleVar(name, a.property)}, ${d.value})`);
  }
  return css;
}
export const withCss = (project, draft) => (savedCss(draft) === (project.customCss || '') ? project : { ...project, customCss: savedCss(draft) });
// What an event can change: the lines in the table that hold one plain value
export const changeable = (draft, name) => (ruleOf(draft.css ?? now(), name)?.decls || []).filter((d) => STYLES[d.name] && CSS.supports(STYLES[d.name], startOf(d)?.[2] || d.value)).map((d) => d.name);
export const ruleLines = (name) => (ruleOf(now(), name)?.decls || []).map((d) => `${d.name}: ${d.value}`);

// What a class looks like: its own rule in Your CSS, and Set class style, which changes one line of it while the page
// runs. The line keeps its value as the start: background: var(--chosen-background, gold). No DOM.
import { rulesFor, setValue } from './css-edit.js';
import { CLASS_TOKEN } from './tree.js';

// The properties an event can change, and the CSS property that says whether a value is right for it.
// A background is checked as a colour, so a message can never make the page load a picture from somewhere
export const STYLES = { background: 'color', 'background-color': 'color', color: 'color', 'border-color': 'color', 'font-size': 'font-size', 'border-radius': 'border-radius', opacity: 'opacity' };
// One plain value: nothing that loads a file, reads something else, or ends the line it's in
export const plainCss = (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 100 && !/[;{}\\!]|\/\*|(var|env|attr|url|src|image|image-set)\s*\(/i.test(v);
export const styleVar = (name, property) => `--${name}-${property}`;
// Asks the browser. Without one (the unit tests) only the plain check is made
export const fitsStyle = (property, v) => plainCss(v) && !(/^(font-size|border-radius)$/.test(property) && /\s/.test(v.trim())) && (globalThis.CSS?.supports(STYLES[property], v) ?? true);
// A line an event can change, split into its variable and its start
export const linked = (value) => { const m = /^var\(\s*(--[\w-]+)\s*,\s*([\s\S]+?)\s*\)$/.exec(value); return m && { variable: m[1], start: m[2] }; };
// The last rule with exactly this class. null when there is none, or the CSS can't be read
export const classRule = (css, name) => (CLASS_TOKEN.test(name || '') ? rulesFor(css || '', '.' + name)?.at(-1) || null : null);
export const readable = (css) => rulesFor(css || '', '.x') !== null;
const declOf = (css, name, property) => classRule(css, name)?.decls.findLast((d) => d.name === property);
export const changesStyle = (css, name, property) => linked(declOf(css, name, property)?.value || '')?.variable === styleVar(name, property);
// What an event can change: the lines in the rule that hold one plain value, or already have this class's own variable
export function changeable(css, name) {
  return [...new Set((classRule(css, name)?.decls || []).map((d) => d.name))].filter((p) => {
    if (!Object.hasOwn(STYLES, p)) return false;
    const d = declOf(css, name, p), is = linked(d.value);
    return is ? is.variable === styleVar(name, p) && fitsStyle(p, is.start) : fitsStyle(p, d.value);
  });
}
// The start value of a line, whether or not an event changes it
export const startValue = (css, name, property) => { const v = declOf(css, name, property)?.value || ''; return linked(v)?.start ?? v; };
// The CSS as it will be saved: each line an event changes gets its variable, and keeps its value as the start
export function linkedCss(css, actions) {
  let out = css || '';
  for (const a of actions) if (a.type === 'classStyle' && Object.hasOwn(STYLES, a.property)) {
    const d = declOf(out, a.target.value, a.property);
    if (d && !linked(d.value) && plainCss(d.value)) out = setValue(out, d, `var(${styleVar(a.target.value, a.property)}, ${d.value})`);
  }
  return out;
}

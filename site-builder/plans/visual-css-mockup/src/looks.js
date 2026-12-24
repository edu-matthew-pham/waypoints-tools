// Mock-up. My components' Surface, Align and Border buttons, writing ordinary rules into Your CSS. Which button is on is read
// back from the rule, so there's no second copy of the choice. The lines are the ones core/components.js writes today.
import { h } from '../../../src/ui/dom.js';
import { commit, state } from '../../../src/state.js';
import { COMPONENT_ALIGNS, COMPONENT_BORDERS, COMPONENT_SURFACES } from '../../../src/core/components.js';
import { cssSyntax } from '../../../src/core/custom-css.js';
import { addDecl, addRule, put, removeDecl, rulesFor } from './css-edit.js';

const SURFACE = { tinted: { background: 'var(--soft)', color: 'var(--text)', '--link': 'var(--primary)' }, solid: { background: 'var(--primary)', color: 'var(--on-primary)', '--link': 'var(--on-primary)' } };
const BORDER = { yes: '1px solid var(--line)', no: 'none' }, BOX = { padding: '1.5rem', 'border-radius': 'var(--radius)' };
const IMG = { 'margin-left': 'auto', 'margin-right': 'auto' };
const ABOUT = { surface: (n) => n === 'background' || n === 'background-color', border: (n) => /^border(-(top|right|bottom|left|width|style|color))*$/.test(n), align: (n) => n === 'text-align' };
const boxed = (comp) => ['section', 'row', 'cards', 'gallery', 'footer'].includes(comp.baseType);
const css = () => state.project.customCss || '';
const ruleOf = (text, selector) => { const all = rulesFor(text, selector); return all && (all.length > 1 ? null : all[0] || { decls: [] }); };
// Lines a button could have written, and nothing else
const ours = (d) => !d.important && (Object.values(SURFACE).some((s) => s[d.name] === d.value) || (d.name === 'border' && Object.values(BORDER).includes(d.value)) || BOX[d.name] === d.value || (d.name === 'text-align' && d.value === 'center'));

// { surface, align, border } from the rule: a button's name, or { own: 'what it says' }. null if it can't be read safely
export function readLook(comp, text = css()) {
  const rule = ruleOf(text, '.' + comp.className);
  if (!rule) return null;
  const say = (key, match) => {
    const mine = rule.decls.filter((d) => ABOUT[key](d.name));
    return !mine.length ? 'default' : (mine.length === 1 && !mine[0].important && match(mine[0])) || { own: mine.map((d) => (d.name === 'border' || d.name.startsWith('background') || d.name === 'text-align' ? d.value : `${d.name}: ${d.value}`)).join('; ') };
  };
  return { surface: say('surface', (d) => Object.keys(SURFACE).find((k) => SURFACE[k].background === d.value)), border: say('border', (d) => d.name === 'border' && Object.keys(BORDER).find((k) => BORDER[k] === d.value)),
    align: say('align', (d) => d.value === 'center' && 'centred') };
}
// Does Your CSS hold anything the buttons didn't write? In Components, that's when it shows (as existing CSS always does)
export function handWritten() {
  const text = css(), names = (state.project.components || []).map((c) => '.' + c.className);
  if (!text.trim()) return false;
  const ast = cssSyntax(text, false, () => {});
  return !ast || [...ast.children].some((n) => {
    if (n.type === 'Comment') return false;
    const selector = n.prelude && text.slice(n.prelude.loc.start.offset, n.prelude.loc.end.offset).trim(), img = / img$/.test(selector);
    if (n.type !== 'Rule' || !names.includes(selector.replace(/ img$/, ''))) return true;
    return (rulesFor(text, selector) || [null]).some((r) => !r || r.decls.some((d) => (img ? IMG[d.name] !== d.value : !ours(d))));
  });
}

// Your CSS runs from general to particular: every card, then saved components, then just this one. A tie goes to the later rule
export function placeForComponent(text) {
  const names = (state.project.components || []).map((c) => '.' + c.className), ast = text.trim() && cssSyntax(text, false, () => {});
  let end = 0;
  for (const n of ast ? ast.children : []) {
    if (n.type === 'Comment') continue;
    const selector = n.prelude ? text.slice(n.prelude.loc.start.offset, n.prelude.loc.end.offset).trim() : '', first = selector.split(' ')[0];
    if (n.type === 'Rule' && first.startsWith('.') && !names.includes(first) && !/^\.(card|hero|text-section|row|gallery|site-footer|button)\b/.test(first)) return end;
    end = n.loc.end.offset;
  }
  return null;
}
export function press(comp, key, value, text = css()) {
  const selector = '.' + comp.className, rule = () => ruleOf(text, selector), has = (n) => rule().decls.findLast((d) => d.name === n);
  const set = (name, v, sel = selector) => {
    const r = ruleOf(text, sel), d = r.decls.findLast((x) => x.name === name);
    if (d) text = put(text, { start: d.node.loc.start.offset, end: d.node.loc.start.offset + d.value.length }, v);
    else if (r.start !== undefined) text = addDecl(text, r, name, v);
    else text = addRule(text, sel, name, v, false, { at: placeForComponent(text), note: sel === selector ? `/* My component: ${comp.name.replace(/\*\//g, '* /')} */\n` : '' });
  };
  const drop = (test, sel = selector) => { for (let d; (d = ruleOf(text, sel).decls.findLast(test));) text = removeDecl(text, d); };
  const lines = key === 'surface' ? SURFACE[value] || {} : key === 'border' ? (BORDER[value] ? { border: BORDER[value] } : {}) : value === 'centred' ? { 'text-align': 'center' } : {};
  drop((d) => ABOUT[key](d.name) && !(d.name in lines));
  if (key === 'surface') drop((d) => ['color', '--link'].includes(d.name) && ours(d) && !(d.name in lines));
  for (const [name, v] of Object.entries(lines)) set(name, v);
  if (key === 'align' && value === 'centred') for (const [n, v] of Object.entries(IMG)) set(n, v, selector + ' img');
  if (key === 'align' && value !== 'centred') drop((d) => IMG[d.name] === d.value, selector + ' img');
  const now = readLook(comp, text), wantsBox = boxed(comp) && ((now.surface !== 'default') || (now.border !== 'default' && now.border !== 'no'));
  for (const [n, v] of Object.entries(BOX)) if (wantsBox && !has(n)) set(n, v); else if (!wantsBox && boxed(comp)) drop((d) => d.name === n && d.value === v);
  // A rule with nothing left in it goes, and its own comment with it
  for (const sel of [selector + ' img', selector]) { const r = ruleOf(text, sel);
    if (r.start !== undefined && !text.slice(r.open, r.close).trim()) text = (text.slice(0, r.start).replace(/\/\* My component: [^\n]* \*\/\n$/, '').trimEnd() + '\n\n' + text.slice(r.end).trimStart()).trim(); }
  return text && !text.endsWith('\n') ? text + '\n' : text;
}

// refresh: brings the buttons up to date while a control is still moving
export function looks(comp, count, done) {
  const box = h('div', { class: 'vc-looks' });
  box.refresh = () => box.replaceChildren(...rows(comp, count, done));
  box.refresh();
  return box;
}
function rows(comp, count, done) {
  const now = readLook(comp);
  if (!now) return [h('p', { class: 'hint' }, `The buttons are waiting: the CSS for .${comp.className} has something unfinished, or is there twice.${state.set < 3 ? ' Set Parts to Layout to fix it.' : ' Fix it in Your CSS.'}`)];
  const row = (label, key, options) => {
    const own = now[key].own;
    return h('div', { class: 'comp-row vc-look' }, h('span', { class: 'comp-label' }, label),
      h('div', { class: 'comp-pills', role: 'radiogroup', 'aria-label': label }, ...options.map(([v, text]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(now[key] === v), 'data-comp-look': `${key}:${v}`, onclick: () => {
        const text2 = press(comp, key, v);
        commit(() => { if (text2) state.project.customCss = text2; else delete state.project.customCss; }, own ? { message: `Took the place of your own ${label.toLowerCase()}, ${own}. Undo brings it back.` } : { css: `Updated .${comp.className} in style.css.` });
        done(comp, key, `${key}:${v}`);
      } }, text))),
      own && h('p', { class: 'vc-own' }, 'Your own: ', h('code', {}, own)));
  };
  return [row('Surface', 'surface', COMPONENT_SURFACES), row('Align', 'align', COMPONENT_ALIGNS), row('Border', 'border', COMPONENT_BORDERS),
    h('p', { class: 'hint' }, count > 1 ? `Changing this updates all ${count} copies in style.css.` : `Changing this writes .${comp.className} in style.css.`)];
}

// My components' Surface, Align and Border buttons, reading from and writing to ordinary rules in Your CSS.
// Which button is on is read back from the rule, never saved separately. No DOM.
import { cssSyntax } from './custom-css.js';
import { addDecl, addRule, put, removeDecl, rulesFor } from './css-edit.js';

export const SURFACE = {
  tinted: { background: 'var(--soft)', color: 'var(--text)', '--link': 'var(--primary)' },
  solid: { background: 'var(--primary)', color: 'var(--on-primary)', '--link': 'var(--on-primary)' },
};
export const BORDER = { yes: '1px solid var(--line)', no: 'none' };
export const BOX = { padding: '1.5rem', 'border-radius': 'var(--radius)' };
export const IMG = { 'margin-left': 'auto', 'margin-right': 'auto' };
const BOXED_TYPES = ['section', 'row', 'cards', 'gallery', 'footer', 'container'];
const ABOUT = {
  surface: (n) => n === 'background' || n === 'background-color',
  border: (n) => /^border(-(top|right|bottom|left|width|style|color))*$/.test(n),
  align: (n) => n === 'text-align',
};
const boxed = (comp) => BOXED_TYPES.includes(comp.baseType);
const ruleOf = (text, selector) => {
  const all = rulesFor(text, selector);
  return all && (all.length > 1 ? null : all[0] || { decls: [] });
};
// Lines a button could have written, and nothing else
export const isButtonDecl = (d) => !d.important && (
  Object.values(SURFACE).some((s) => s[d.name] === d.value)
  || (d.name === 'border' && Object.values(BORDER).includes(d.value))
  || BOX[d.name] === d.value
  || (d.name === 'text-align' && d.value === 'center')
);

const safeComment = (name) => `/* My component: ${String(name).replace(/\*\//g, '* /').replace(/<(?=\/style)/gi, '< ')} */\n`;

// { surface, align, border } from the rule: a button's name, or { own: 'what it says' }. null if it can't be read safely
export function readComponentCssLook(comp, text = '') {
  const rule = ruleOf(text || '', '.' + comp.className);
  const image = ruleOf(text || '', '.' + comp.className + ' img');
  const duplicate = (decls, managed) => {
    const seen = new Set();
    for (const d of decls) {
      if (!managed(d.name)) continue;
      if (seen.has(d.name)) return true;
      seen.add(d.name);
    }
    return false;
  };
  const managed = (n) => Object.values(ABOUT).some((about) => about(n)) || ['color', '--link', ...Object.keys(BOX)].includes(n);
  if (!rule || !image || duplicate(rule.decls, managed) || duplicate(image.decls, (n) => n in IMG)) return null;
  const say = (key, match) => {
    const mine = rule.decls.filter((d) => ABOUT[key](d.name));
    if (!mine.length) return 'default';
    return (mine.length === 1 && !mine[0].important && match(mine[0]))
      || { own: mine.map((d) => (d.name === 'border' || d.name.startsWith('background') || d.name === 'text-align' ? d.value : `${d.name}: ${d.value}`)).join('; ') };
  };
  return {
    surface: say('surface', (d) => Object.keys(SURFACE).find((k) => SURFACE[k].background === d.value)),
    border: say('border', (d) => d.name === 'border' && Object.keys(BORDER).find((k) => BORDER[k] === d.value)),
    align: say('align', (d) => d.value === 'center' && 'centred'),
  };
}

// Does Your CSS hold anything the My components buttons didn't write?
// In Components set, Your CSS is shown only when hand-written CSS is present.
export function hasHandWrittenCss(project) {
  const text = project?.customCss || '';
  if (!text.trim()) return false;
  const names = (project?.components || []).map((c) => '.' + c.className);
  let bad = false;
  const ast = cssSyntax(text, false, () => { bad = true; });
  if (bad || !ast) return true;
  return [...ast.children].some((n) => {
    if (n.type === 'Comment') return false;
    const selector = n.prelude && text.slice(n.prelude.loc.start.offset, n.prelude.loc.end.offset).trim();
    if (n.type !== 'Rule' || !selector) return true;
    const img = / img$/.test(selector);
    if (!names.includes(selector.replace(/ img$/, ''))) return true;
    const all = rulesFor(text, selector);
    return !all || all.some((r) => r.decls.some((d) => (img ? (d.important || IMG[d.name] !== d.value) : !isButtonDecl(d))));
  });
}

// Your CSS runs from general to particular: every card, then saved components, then just this one.
export function placeForComponent(project, text = '') {
  const names = (project?.components || []).map((c) => '.' + c.className);
  const ast = text.trim() && cssSyntax(text, false, () => {});
  let end = 0;
  for (const n of ast ? ast.children : []) {
    if (n.type === 'Comment') continue;
    const selector = n.prelude ? text.slice(n.prelude.loc.start.offset, n.prelude.loc.end.offset).trim() : '';
    const first = selector.split(' ')[0];
    if (n.type === 'Rule' && first.startsWith('.') && !names.includes(first)
      && !/^\.(card|card-row|hero|text-section|row|gallery|table-wrap|data-table|site-form|site-footer|button|navbar)\b/.test(first)) {
      return end;
    }
    end = n.loc.end.offset;
  }
  return null;
}

function stripEmptyRule(text, selector) {
  const r = ruleOf(text, selector);
  if (!r || r.start === undefined || text.slice(r.open, r.close).trim()) return text;
  const before = text.slice(0, r.start).replace(/\/\* My component: [^\n]* \*\/\n$/, '').trimEnd();
  const after = text.slice(r.end).trimStart();
  return [before, after].filter(Boolean).join('\n\n');
}

export function applyComponentLook(project, comp, key, value) {
  let text = project?.customCss || '';
  const selector = '.' + comp.className;
  const rule = () => ruleOf(text, selector);
  if (!readComponentCssLook(comp, text)) return text;
  const has = (n) => rule().decls.findLast((d) => d.name === n);
  const set = (name, v, sel = selector) => {
    const r = ruleOf(text, sel);
    if (!r) return;
    const d = r.decls.findLast((x) => x.name === name);
    if (d) text = put(text, { start: d.node.loc.start.offset, end: d.node.loc.start.offset + d.value.length }, v);
    else if (r.start !== undefined) text = addDecl(text, r, name, v);
    else text = addRule(text, sel, name, v, false, { at: placeForComponent(project, text), note: sel === selector ? safeComment(comp.name) : '' });
  };
  const drop = (test, sel = selector) => {
    for (let d; (d = ruleOf(text, sel)?.decls.findLast(test));) text = removeDecl(text, d);
  };
  const lines = key === 'surface' ? SURFACE[value] || {}
    : key === 'border' ? (BORDER[value] ? { border: BORDER[value] } : {})
    : value === 'centred' ? { 'text-align': 'center' } : {};
  drop((d) => ABOUT[key](d.name) && !(d.name in lines) && (value !== 'default' || isButtonDecl(d)));
  if (key === 'surface') drop((d) => ['color', '--link'].includes(d.name) && isButtonDecl(d) && !(d.name in lines));
  for (const [name, v] of Object.entries(lines)) set(name, v);
  if (key === 'align' && value === 'centred') for (const [n, v] of Object.entries(IMG)) set(n, v, selector + ' img');
  if (key === 'align' && value !== 'centred') drop((d) => !d.important && IMG[d.name] === d.value, selector + ' img');
  const now = readComponentCssLook(comp, text);
  const wantsBox = now && boxed(comp) && (now.surface !== 'default' || (now.border !== 'default' && now.border !== 'no'));
  for (const [n, v] of Object.entries(BOX)) {
    if (wantsBox && !has(n)) set(n, v);
    else if (!wantsBox && boxed(comp)) drop((d) => d.name === n && !d.important && d.value === v);
  }
  for (const sel of [selector + ' img', selector]) text = stripEmptyRule(text, sel);
  if (text === (project?.customCss || '')) return text;
  return text ? (text.endsWith('\n') ? text : text + '\n') : '';
}

// When a component is deleted, take its rule out only if it's still just what the buttons wrote.
export function removeUntouchedComponentRule(project, comp) {
  let text = project?.customCss || '';
  if (!text.trim() || !comp) return;
  const selector = '.' + comp.className;
  const main = ruleOf(text, selector), img = ruleOf(text, selector + ' img');
  if (!main || !img) return;
  if (main.start !== undefined && main.decls.some((d) => !isButtonDecl(d))) return;
  if (img.start !== undefined && img.decls.some((d) => d.important || IMG[d.name] !== d.value)) return;
  for (const [sel, r] of [[selector + ' img', img], [selector, main]]) {
    if (r.start === undefined) continue;
    for (let d; (d = ruleOf(text, sel)?.decls.at(-1));) text = removeDecl(text, d);
    text = stripEmptyRule(text, sel);
  }
  if (text.trim()) project.customCss = text.endsWith('\n') ? text : text + '\n';
  else delete project.customCss;
}

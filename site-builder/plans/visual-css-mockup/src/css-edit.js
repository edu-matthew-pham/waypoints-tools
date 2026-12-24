// Mock-up. Small, exact edits to CSS text. Everything here takes the text and gives back new text, so the person's own
// spacing, comments, units and order stay as they were. No DOM.
import { cssSyntax } from '../../../src/core/custom-css.js';

const STYLES = ['none', 'solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'inset', 'outset', 'hidden'];
const WORDS = ['inherit', 'initial', 'unset', 'revert', 'auto', 'normal', 'currentcolor'];
const lineAt = (text, at) => text.slice(0, at).split('\n').length;

// The rules at the top level of the text with exactly this selector: [{ line, start, end, decls }]. null if it can't be read safely
export function rulesFor(text, selector) {
  let bad = false;
  const ast = text.trim() ? cssSyntax(text, false, () => { bad = true; }) : { children: [] };
  if (bad || !ast) return null;
  if ([...ast.children].some((n) => n.block && text[n.block.loc.end.offset - 1] !== '}')) return null; // the last brace is missing
  return [...ast.children].filter((n) => n.type === 'Rule' && text.slice(n.prelude.loc.start.offset, n.prelude.loc.end.offset).trim() === selector).map((n) => ({
    line: n.loc.start.line, start: n.loc.start.offset, end: n.loc.end.offset, open: n.block.loc.start.offset + 1, close: n.block.loc.end.offset - 1,
    decls: [...n.block.children].filter((d) => d.type === 'Declaration').map((d) => ({ name: d.property, value: text.slice(d.value.loc.start.offset, d.value.loc.end.offset).trim(), node: d.value,
      start: d.loc.start.offset, end: d.loc.start.offset + text.slice(d.loc.start.offset, d.loc.end.offset).trimEnd().length, line: d.loc.start.line, important: !!d.important })),
  }));
}
// The parts of a value a control can change, each with its place in the text. null when it holds something a control must leave alone
export function slots(decl) {
  const out = [];
  if (!decl.node.children) return null;
  for (const n of decl.node.children) {
    const at = { start: n.loc.start.offset, end: n.loc.end.offset };
    if (n.type === 'Dimension') out.push({ ...at, kind: 'number', value: n.value, unit: n.unit });
    else if (n.type === 'Percentage') out.push({ ...at, kind: 'number', value: n.value, unit: '%' });
    else if (n.type === 'Number') out.push({ ...at, kind: 'number', value: n.value, unit: '' });
    else if (n.type === 'Hash') out.push({ ...at, kind: 'colour', value: '#' + n.value });
    else if (n.type === 'Function' && n.name === 'var') out.push({ ...at, kind: 'variable', value: '' });
    else if (n.type === 'Identifier' && !WORDS.includes(n.name.toLowerCase())) out.push({ ...at, kind: STYLES.includes(n.name) ? 'style' : 'colour', value: n.name });
    else return null;
  }
  return out;
}
export const put = (text, slot, value) => text.slice(0, slot.start) + value + text.slice(slot.end);

export function addDecl(text, rule, name, value) {
  const body = text.slice(rule.open, rule.close), last = rule.decls.at(-1);
  if (!last) return text.slice(0, rule.open) + '\n  ' + name + ': ' + value + ';' + (body.trim() ? body : '\n') + text.slice(rule.close);
  const semi = text.slice(last.end).match(/^\s*;/), indent = /(?:^|\n)([ \t]*)$/.exec(text.slice(0, last.start))?.[1] ?? '  ';
  let head = text.slice(0, last.end) + (semi ? '' : ';'), rest = text.slice(last.end);
  const eol = rest.indexOf('\n'); // after the whole line, so a comment stays beside what it's about
  if (eol >= 0 && last.end + eol < rule.close) return head + rest.slice(0, eol) + '\n' + indent + name + ': ' + value + ';' + rest.slice(eol);
  if (semi) { head += semi[0]; rest = rest.slice(semi[0].length); }
  return head + ' ' + name + ': ' + value + ';' + rest;
}
export function removeDecl(text, decl) {
  let { start, end } = decl;
  end += text.slice(end).match(/^\s*;/)?.[0].length ?? 0;
  const from = text.lastIndexOf('\n', start - 1), to = text.indexOf('\n', end); // the whole line goes if nothing else is on it
  if (from >= 0 && to >= 0 && !text.slice(from + 1, start).trim() && !text.slice(end, to).trim()) return text.slice(0, from) + text.slice(to);
  return text.slice(0, start) + text.slice(end);
}
// A new rule. One for a whole kind of thing goes above the rest, and one for a name goes last, so the name's rule wins a tie
export function addRule(text, selector, name, value, first, { at = null, note = '' } = {}) {
  const rule = `${note}${selector} {\n  ${name}: ${value};\n}`;
  if (!text.trim()) return rule + '\n';
  if (at !== null) return (at ? text.slice(0, at) + '\n\n' : '') + rule + '\n\n' + text.slice(at).replace(/^\s+/, '');
  return first ? rule + '\n\n' + text.replace(/^\n+/, '') : text.trimEnd() + '\n\n' + rule + '\n';
}
export { lineAt };

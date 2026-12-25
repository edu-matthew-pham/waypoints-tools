// Small, exact edits to CSS text. Everything here takes the text and gives back new text, so the person's own
// spacing, comments, units and order stay as they were. No DOM.
import { cssSyntax } from './custom-css.js';

// The rules at the top level of the text with exactly this selector: [{ line, start, end, decls }]. null if it can't be read safely
export function rulesFor(text, selector) {
  let bad = false;
  const ast = text.trim() ? cssSyntax(text, false, () => { bad = true; }) : { children: [] };
  if (bad || !ast) return null;
  const nodes = [...ast.children];
  if (nodes.some((n) => n.block && text[n.block.loc.end.offset - 1] !== '}')) return null; // the last brace is missing
  return nodes.filter((n) => n.type === 'Rule' && text.slice(n.prelude.loc.start.offset, n.prelude.loc.end.offset).trim() === selector).map((n) => ({
    line: n.loc.start.line, start: n.loc.start.offset, end: n.loc.end.offset, open: n.block.loc.start.offset + 1, close: n.block.loc.end.offset - 1,
    decls: [...n.block.children].filter((d) => d.type === 'Declaration').map((d) => ({
      name: d.property, value: text.slice(d.value.loc.start.offset, d.value.loc.end.offset).trim(), valueStart: d.value.loc.start.offset, valueEnd: d.value.loc.end.offset,
      start: d.loc.start.offset, end: d.loc.start.offset + text.slice(d.loc.start.offset, d.loc.end.offset).trimEnd().length,
    })),
  }));
}
// Replace one declaration's value, keeping the space around it
export function setValue(text, decl, value) {
  const old = text.slice(decl.valueStart, decl.valueEnd), at = decl.valueStart + old.indexOf(old.trim());
  return text.slice(0, at) + value + text.slice(at + old.trim().length);
}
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
// A new rule goes last, so it wins a tie
export function addRule(text, selector, name, value) {
  const rule = `${selector} {\n  ${name}: ${value};\n}`;
  return text.trim() ? text.trimEnd() + '\n\n' + rule + '\n' : rule + '\n';
}

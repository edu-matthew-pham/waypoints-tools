// Only Your CSS belongs to this policy. Existing HTML has its own rules.
// Token scanning is independent of syntax recovery: malformed CSS can still contain a valid URL.
import { parse, walk, tokenize, tokenNames, ident, definitionSyntax, lexer } from 'css-tree';
export { definitionSyntax, lexer };

const lower = name => ident.decode(name).toLowerCase();
const lineAt = (source, offset) => source.slice(0, offset).split('\n').length;
const resourceFunctions = new Set(['url', 'src', 'image', 'image-set', '-webkit-image-set', '-moz-image-set']);
const spelling = { colour: 'color', 'background-colour': 'background-color', 'border-colour': 'border-color', 'font-colour': 'color' };
let cachedSource, cachedResult, cachedInline;
export function analyzeCss(input, inline = false) {
  const source = String(input ?? '');
  if (source === cachedSource && cachedInline === inline) return cachedResult;
  const issues = [], rules = [], stack = [];
  const issue = (message, start = 0, end = start + 1, unsafe = false) => {
    start = Math.max(0, Math.min(source.length, start));
    // Never drop a safety issue because an earlier warning filled the diagnostics.
    issues.push({ message, start, end: Math.max(start, Math.min(source.length, end)), line: lineAt(source, start), unsafe });
  };
  const at = (node, message) => issue(message, node.loc?.start?.offset, node.loc?.end?.offset);
  const resource = (start, end) => issue('CSS can’t load files or web addresses here.', start, end, true);
  // CSS input preprocessing: CR/FF become LF and NUL becomes replacement character.
  // Preserve offsets by replacing one character with one character.
  const scanned = source.replace(/\r|\f/g, '\n').replace(/\0/g, '\ufffd');
  tokenize(scanned, (type, start, end) => {
    const token = tokenNames[type], raw = scanned.slice(start, end);
    if (token === 'url-token' || token === 'bad-url-token') resource(start, end);
    if (token === 'at-keyword-token' && lower(raw.slice(1)) === 'import') resource(start, end);
    if (token === 'function-token' && resourceFunctions.has(lower(raw.slice(0, -1)))) resource(start, end);
    if (token === 'comment-token' && !raw.endsWith('*/')) issue('Close this comment with */.', start, end);
    if (token === 'bad-string-token' || token === 'string-token' && (raw.length < 2 || raw[0] !== raw.at(-1))) issue('Close this string.', start, end);
    const open = {'{-token':'}', '(-token':')', '[-token':']', 'function-token':')'}[token];
    if (open) stack.push({ close: open, start });
    if (['}-token', ')-token', ']-token'].includes(token) && stack.pop()?.close !== raw) issue('This closing bracket has no matching opening bracket.', start, end);
  });
  if (stack.length) issue('Add the missing ' + stack.at(-1).close + '.', stack.at(-1).start);
  // Bound parser work in very large/piled-up drafts, but always scan all the tokens for loads.
  if (source.length <= 50000) {
    try {
      const ast = parse(scanned, { context: inline ? 'declarationList' : 'stylesheet', positions: true, parseCustomProperty: true, onParseError: (e, node) => at(node, 'Check this CSS: ' + e.message + '.') });
      walk(ast, {
        enter(node) {
          if (node.type === 'Declaration' && Object.hasOwn(spelling, lower(node.property))) at(node, 'Browsers use ' + spelling[lower(node.property)] + ' here.');
          if (node.type === 'Rule' && node.prelude.type === 'SelectorList') {
            const classes = new Set();
            walk(node.prelude, { visit: 'ClassSelector', enter: n => classes.add(ident.decode(n.name)) });
            rules.push({ start: node.prelude.loc.start.offset, end: node.prelude.loc.end.offset, line: node.loc.start.line, classes: [...classes] });
          }
        }
      });
    } catch (e) { issue('Check this CSS: ' + e.message + '.', e.offset); }
  } else issue('This is a long stylesheet. Line checks and class lookup are limited to shorter sheets.');
  issues.sort((a, b) => a.start - b.start);
  cachedInline = inline;
  cachedSource = source;
  return cachedResult = { ok: !issues.some(i => i.unsafe), issues, rules };
}
export function blockedCss(project) {
  const check = (text, target) => {
    if (!text) return;
    const issue = analyzeCss(text, !!target.nodeId).issues.find(i => i.unsafe);
    if (issue) return { ...issue, ...target };
  };
  const site = check(project?.customCss, {});
  if (site) return site;
  function parts(nodes, pageId) {
    for (const n of nodes || []) {
      const issue = check(n.props?.inlineCss, { pageId, nodeId: n.id }) || parts(n.children, pageId);
      if (issue) return issue;
    }
  }
  for (const p of project?.pages || []) {
    const issue = check(p.customCss, { pageId: p.id }) || parts(p.children, p.id);
    if (issue) return issue;
  }
}
// Keep a literal closing style tag inside authored CSS from turning into HTML
// when making a thumbnail. In strings this CSS escape represents the same character.
export const cssInHtml = source => source.replace(/<(?=\/style)/gi, '\\3c ');

// The cascade reader needs individual selectors and exact declaration spans.
// Keep the parser dependency here. Recovery is useful advice but cannot prove a winner.
export function cssSyntax(text, inline, uncertain) {
  if (text.length > 50000) return uncertain();
  try {
    return parse(text, { context: inline ? 'declarationList' : 'stylesheet', positions: true, onParseError: uncertain });
  } catch { uncertain(); }
}

// For Preview: if a stylesheet has a resource-loading rule (such as url() or @import), leave out only the unsafe
// top-level rules so safe rules (including My components' looks) still show. If the sheet can't be parsed cleanly,
// fail closed and leave all of it out. Export and sharing still block on any unsafe issue via blockedCss().
export function safePreviewCss(input, inline = false) {
  const source = String(input ?? '');
  if (!source.trim()) return '';
  const { ok, issues } = analyzeCss(source, inline);
  if (ok) return source;
  if (inline || source.length > 50000) return '';
  const unsafe = issues.filter((i) => i.unsafe);
  let bad = false;
  const ast = cssSyntax(source, false, () => { bad = true; });
  if (bad || !ast) return '';
  const nodes = [...ast.children];
  if (nodes.some((n) => n.block && source[n.block.loc.end.offset - 1] !== '}')) return '';
  const ranges = nodes
    .filter((n) => n.loc && unsafe.some((u) => u.start < n.loc.end.offset && u.end > n.loc.start.offset))
    .map((n) => [n.loc.start.offset, n.loc.end.offset]);
  if (!ranges.length) return '';
  let out = '', at = 0;
  for (const [start, end] of ranges) {
    if (start > at) out += source.slice(at, start);
    at = Math.max(at, end);
  }
  out += source.slice(at);
  out = out.trim();
  if (!out || !analyzeCss(out, false).ok) return '';
  return out;
}

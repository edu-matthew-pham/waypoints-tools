// Rank declarations against a snapshot of the page. The caller supplies browser facts:
// nearest matching ancestor (0 = self), active conditions, shorthand expansion and
// an independent check of the winning declaration against the rendered property.
import { cssSyntax } from './custom-css.js';

const inherits = p => p.startsWith('--') || /^(color|font-.+|line-height|text-align|letter-spacing|visibility|cursor)$/.test(p);
function specificity(selector, uncertain) {
  const score = [0, 0, 0];
  for (const token of selector.children) {
    switch (token.type) {
      case 'IdSelector': score[0]++; break;
      case 'ClassSelector': case 'AttributeSelector': score[1]++; break;
      case 'PseudoClassSelector':
        if (token.children || token.name === 'visited') uncertain();
        score[1]++; break;
      case 'TypeSelector': if (token.name !== '*') score[2]++; break;
      case 'Combinator': break;
      default: uncertain();
    }
  }
  return score;
}

export function traceProperty({ property, computed, sources, matches, active, expands, verify, incomplete = false }) {
  const candidates = [];
  const uncertain = () => { incomplete = true; };
  for (const source of sources) {
    const { text, scope } = source;
    if (!text) continue;
    const slice = n => text.slice(n.loc.start.offset, n.loc.end.offset);
    const inline = scope === 'inline';
    function visit(block, selectors) {
      for (const n of block.children) {
        if (n.type === 'Atrule') {
          if (n.name === 'media' && n.prelude) {
            if (!active(slice(n.prelude))) continue;
          } else uncertain();
          if (n.block) visit(n.block, selectors);
        } else if (n.type === 'Rule' && n.prelude.type === 'SelectorList') {
          if (selectors) uncertain(); // nesting
          const list = [];
          for (const s of n.prelude.children) {
            const selector = slice(s);
            let depth;
            try { depth = matches(selector); } catch { uncertain(); continue; }
            if (depth >= 0) list.push({ selector, depth, score: specificity(s, uncertain) });
          }
          visit(n.block, list);
        } else if (n.type === 'Declaration' && selectors) {
          const name = n.property.startsWith('--') ? n.property : n.property.toLowerCase();
          const value = slice(n.value);
          if (name === 'all' || /\\/.test(name)) uncertain();
          if (!expands(name, value, property)) continue;
          for (const match of selectors) {
            if (match.depth && !inherits(property)) continue;
            const { start, end } = n.loc;
            candidates.push({ ...match, source, scope, inline, name, value, important: !!n.important,
              line: start.line, start: start.offset, end: end.offset, order: candidates.length });
          }
        } else if (n.type !== 'Comment') uncertain();
      }
    }
    const ast = cssSyntax(text, inline, uncertain);
    if (ast) visit(ast, inline ? [{ selector: 'style', depth: source.depth, score: [0,0,0] }] : null);
  }
  const rank = c => [-c.depth, +c.important, +c.inline, ...c.score, c.order];
  const difference = (a,b) => rank(a).findIndex((v,i) => v !== rank(b)[i]);
  candidates.sort((a,b) => {
    const i = difference(a,b);
    return i < 0 ? 0 : rank(b)[i] - rank(a)[i];
  });
  const seen = new Map();
  const unique = candidates.filter(c => {
    if (!seen.has(c.source)) seen.set(c.source, new Set());
    const offsets = seen.get(c.source);
    if (offsets.has(c.start)) return false;
    offsets.add(c.start);
    return true;
  });
  const [first] = unique;
  const winner = first && !incomplete && verify(first) ? first : null;
  if (winner) for (const c of unique.slice(1)) {
    const i = difference(first,c);
    c.reason = i === 0 ? 'A closer rule takes priority over inheritance.' : i === 1 ? 'The other declaration uses !important.' :
      i === 2 ? 'The inline style takes priority.' : i < 6 ? 'The other selector is more specific.' : 'Same priority. The later rule wins.';
  }
  return { property, computed, candidates: unique, winner };
}

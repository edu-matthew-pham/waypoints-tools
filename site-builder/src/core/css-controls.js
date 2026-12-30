// Grammar, units, and target helpers for visual CSS controls. No DOM.
// Uses css-tree's published CSS grammar so almost every property gets a suitable control without a hand-made list.
import { definitionSyntax, lexer } from './custom-css.js';
import { RESERVED_CLASSES } from './components.js';
import { linked, styleVar } from './class-style.js';
import { isWritten, partTag } from './generate.js';
import { walk } from './tree.js';
import { TYPES } from './types.js';

export const COMMON = ['padding', 'margin', 'border', 'border-radius', 'color', 'background', 'font-size'];
export const PLAIN = {
  padding: 'space inside', margin: 'space outside', border: 'edge', 'border-radius': 'corners',
  color: 'text colour', background: 'behind it', 'background-color': 'behind it', 'font-size': 'text size',
};
export const CHOICES = {
  'font-style': ['normal', 'italic'],
  'text-align': ['left', 'center', 'right', 'justify'],
  'text-transform': ['none', 'uppercase', 'lowercase', 'capitalize'],
  display: ['block', 'inline-block', 'flex', 'grid', 'none'],
};
export const LONGHAND = {
  padding: 'padding-top', margin: 'margin-top', 'border-radius': 'border-top-left-radius',
  background: 'background-color', border: 'border-top-width',
};
export const UNIT = {
  rem: 'Grows if the reader picks bigger text',
  px: 'Always the same size',
  em: 'Grows with the text around it',
  vw: 'A share of the screen’s width',
  '%': 'A share of the space it’s in',
};

const SPACE = { rem: [0, 6, 0.25], px: [0, 96, 1], vw: [0, 20, 0.5] };
const WIDE = { rem: [0, 64, 1], px: [0, 1024, 8], '%': [0, 100, 1], vw: [0, 100, 1] };
export const SIZES = {
  'font-size': { rem: [0.5, 5, 0.1], px: [8, 80, 1], em: [0.5, 5, 0.1], vw: [0.5, 10, 0.1] },
  'border-radius': { px: [0, 48, 1], rem: [0, 3, 0.125] },
  border: { px: [0, 20, 1], rem: [0, 1.25, 0.0625] },
  'border-width': { px: [0, 20, 1], rem: [0, 1.25, 0.0625] },
  'letter-spacing': { em: [0, 0.5, 0.01], px: [0, 10, 0.5] },
  width: WIDE,
  'max-width': WIDE,
  gap: SPACE,
};
export const ACROSS = /^((min-|max-)?width|padding|margin|text-indent|left$|right$)/;
export const unitsFor = (name) => SIZES[name] || (/^(padding|margin)/.test(name) ? SPACE : { rem: [], px: [], ...(ACROSS.test(name) && { '%': [] }) });

// Every word a property takes, or null if it takes anything else too (such as a size or a picture).
export function words(name, supports = globalThis.CSS?.supports) {
  const out = new Set(), seen = new Set();
  let only = true;
  const look = (found) => {
    if (!found?.syntax) { only = false; return; }
    definitionSyntax.walk(found.syntax, (n) => {
      if (n.type === 'Keyword') out.add(n.name);
      else if (n.type === 'Function') only = false;
      else if (n.type === 'Type' || n.type === 'Property') {
        const id = n.type + n.name;
        if (seen.has(id)) return;
        seen.add(id);
        look(n.type === 'Type' ? lexer.getType(n.name) : lexer.getProperty(n.name));
      }
    });
  };
  look(lexer.getProperty(name));
  if (!only) return null;
  const list = [...out].filter((w) => !w.startsWith('-'));
  return supports ? list.filter((w) => supports(name, w)) : list;
}

const kinds = new Map();
export function kindOfValue(name) {
  if (kinds.has(name)) return kinds.get(name);
  const takes = (v) => !lexer.matchProperty(name, v).error;
  let kind = 'text';
  if (name.startsWith('--') || !lexer.getProperty(name)) kind = 'text';
  else if (name === 'background' || (takes('#123456') && !takes('1px'))) kind = 'colour';
  else if (takes('1px') && !takes('#123456')) kind = 'size';
  else if (takes('2') && !takes('#123456')) kind = 'number';
  else if (words(name, null)) kind = 'list';
  kinds.set(name, kind);
  return kind;
}

export const listFor = (name, supports = globalThis.CSS?.supports) => CHOICES[name] || (kindOfValue(name) === 'list' && words(name, supports)) || [];

// ---- Targets & event-linked variables ----
const GENERIC_TAGS = new Set(['div', 'span']);
export function tagOf(node, project) {
  const t = partTag(node, project);
  return { name: /^<([\w-]+)/.exec(t)?.[1] || '', classes: / class="([^"]*)"/.exec(t)?.[1].split(/\s+/).filter(Boolean) || [] };
}
// The selector for "Every <kind>". Bare wrapper tags with no reserved class (such as Container, which is a plain <div>)
// return null so visual controls never write a bare `div { ... }` rule that styles cards, rows, and columns too.
export function kindSelector(node, project) {
  const t = tagOf(node, project);
  const reserved = t.classes.find((x) => RESERVED_CLASSES.has(x));
  if (reserved) return '.' + reserved;
  return GENERIC_TAGS.has(t.name) ? null : t.name;
}

const firstWords = (n) => n.props?.text || (n.children || []).map(firstWords).find(Boolean) || '';
export const nodeTitle = (n) => firstWords(n).slice(0, 34) || TYPES[n.type].label;

// Every built-page part matching a class (.foo) or tag (h1) selector: [{ page, id, title }]
export function builtUses(project, selector) {
  const out = [];
  if (!selector) return out;
  for (const p of project?.pages || []) {
    if (isWritten(p)) continue;
    for (const { node } of walk(p)) {
      const t = tagOf(node, project);
      if (selector.startsWith('.') ? t.classes.includes(selector.slice(1)) : t.name === selector) {
        out.push({ page: p, id: node.id, title: nodeTitle(node) });
      }
    }
  }
  return out;
}

// If a declaration belongs to a class selector and is linked to an event's Set class style action
// (e.g. `background: var(--chosen-background, gold)`), keep the variable wrapper intact when editing its start value.
export function linkedDecl(decl, selector) {
  if (!decl || !selector?.startsWith('.')) return null;
  const info = linked(decl.value);
  return info && info.variable === styleVar(selector.slice(1), decl.name) ? info : null;
}
export const wrapLinked = (info, value) => (info ? `var(${info.variable}, ${value})` : value);

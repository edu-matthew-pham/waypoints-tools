// Authored CSS is never tested by inserting it in a document. Parse it here first.
// A deliberately limited visual vocabulary, not a list of all CSS the browser supports.
import { parse, walk, tokenize, tokenNames, ident } from 'css-tree';
import { parse as parseHtml } from 'parse5';

const words = s => new Set(s.split(/\s+/));
const properties = words(`color background background-color background-image background-size background-position background-repeat background-attachment background-clip background-origin
  font font-size font-family font-weight font-style font-variant line-height letter-spacing word-spacing text-align text-decoration text-decoration-color text-decoration-line text-decoration-style text-transform text-indent text-shadow text-overflow white-space overflow-wrap word-break
  margin margin-top margin-right margin-bottom margin-left margin-inline margin-block margin-inline-start margin-inline-end margin-block-start margin-block-end
  padding padding-top padding-right padding-bottom padding-left padding-inline padding-block padding-inline-start padding-inline-end padding-block-start padding-block-end
  border border-width border-style border-color border-top border-right border-bottom border-left border-top-width border-right-width border-bottom-width border-left-width border-top-style border-right-style border-bottom-style border-left-style border-top-color border-right-color border-bottom-color border-left-color border-radius border-top-left-radius border-top-right-radius border-bottom-left-radius border-bottom-right-radius border-collapse border-spacing outline outline-color outline-width outline-style outline-offset box-shadow box-sizing
  width height min-width max-width min-height max-height aspect-ratio display visibility opacity overflow overflow-x overflow-y object-fit object-position
  gap row-gap column-gap flex flex-direction flex-wrap flex-flow flex-grow flex-shrink flex-basis align-content align-items align-self justify-content justify-items justify-self place-items place-content place-self order
  grid grid-template grid-template-areas grid-template-columns grid-template-rows grid-auto-columns grid-auto-rows grid-auto-flow grid-area grid-column grid-column-start grid-column-end grid-row grid-row-start grid-row-end
  position top right bottom left inset z-index float clear vertical-align list-style list-style-type list-style-position list-style-image cursor pointer-events
  transform transform-origin scale rotate translate filter backdrop-filter clip-path mask mask-image
  fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset stroke-opacity stop-color stop-opacity flood-color flood-opacity lighting-color color-interpolation color-interpolation-filters paint-order vector-effect marker marker-start marker-mid marker-end
  content counter-reset counter-increment counter-set resize table-layout caption-side empty-cells`);
const functions = words(`var calc min max clamp abs sign round mod rem rgb rgba hsl hsla hwb lab lch oklab oklch color color-mix light-dark
  linear-gradient repeating-linear-gradient radial-gradient repeating-radial-gradient conic-gradient repeating-conic-gradient
  repeat minmax fit-content
  translate translatex translatey translatez translate3d rotate rotatex rotatey rotatez rotate3d scale scalex scaley scalez scale3d skew skewx skewy matrix matrix3d perspective
  blur brightness contrast grayscale hue-rotate invert opacity saturate sepia drop-shadow
  inset circle ellipse polygon path counter counters`);
const pseudos = words('root hover focus focus-visible focus-within active checked disabled enabled first-child last-child only-child first-of-type last-of-type only-of-type nth-child nth-last-child nth-of-type nth-last-of-type empty link not is where');
const pseudoElements = words('before after first-letter first-line marker selection placeholder');
const lower = name => ident.decode(name).toLowerCase();
const MAX_SOURCE = 50000, MAX_TOKENS = 12000, MAX_DEPTH = 12;
const lineAt = (text, offset) => text.slice(0, offset).split('\n').length;
const endOf = node => node.loc?.end?.offset;

export function analyzeCss(input, context = 'stylesheet') {
  const source = String(input ?? ''), issues = [], rules = [];
  function issue(message, start = 0, end = start + 1) {
    if (issues.length < 20) {
      start = Math.max(0, Math.min(source.length, start));
      issues.push({ message, start, end: Math.max(start, Math.min(source.length, end)), line: lineAt(source, start) });
    }
  }
  const problem = (node, message) => issue(message, node.loc?.start?.offset, endOf(node));
  const result = () => ({ ok: !issues.length, issues, rules });
  if (source.length > MAX_SOURCE) { issue('This CSS is too long. Keep it under 50,000 characters.'); return result(); }
  const close = /<\/style/i.exec(source);
  if (close) { issue('Leave HTML style tags out of CSS.', close.index, close.index + close[0].length); return result(); }
  if (/[\0\u0001-\u0008\u000b\u000c\u000e-\u001f]/.test(source)) { issue('Remove the hidden control character.'); return result(); }

  // CSS parsers recover from incomplete blocks at EOF; the editor needs a draft diagnostic instead.
  const stack = []; let count = 0;
  try {
    tokenize(source, (type, start, end) => {
      if (++count > MAX_TOKENS) throw Error('This CSS has too many tokens.');
      const token = tokenNames[type], raw = source.slice(start, end);
      if (token === 'bad-string-token' || token === 'bad-url-token' || token === 'url-token') issue('CSS can’t load files or web addresses here.', start, end);
      if (token === 'comment-token' && !raw.endsWith('*/')) issue('Close this comment with */.', start, end);
      if (token === 'string-token' && (raw.length < 2 || raw[0] !== raw.at(-1))) issue('Close this string.', start, end);
      const open = {'{-token':'}', '(-token':')', '[-token':']', 'function-token':')'}[token];
      if (open) {
        stack.push({ close: open, start });
        if (stack.length > MAX_DEPTH) throw Error('This CSS is nested too deeply.');
      }
      if (['}-token', ')-token', ']-token'].includes(token)) {
        if (stack.pop()?.close !== raw) issue('This closing bracket has no matching opening bracket.', start, end);
      }
    });
  } catch (e) { issue(e.message); }
  if (stack.length) issue('Add the missing ' + stack.at(-1).close + '.', stack.at(-1).start);
  if (issues.length) return result();

  let ast;
  try {
    ast = parse(source, { context, positions: true, parseCustomProperty: true, onParseError: (e, node) => problem(node, 'Check this CSS: ' + e.message + '.') });
  } catch (e) { issue('Check this CSS: ' + e.message + '.', e.offset); return result(); }
  if (issues.length) return result();
  walk(ast, {
    enter(node) {
      switch (node.type) {
        case 'Raw': problem(node, 'This CSS could not be checked.'); break;
        case 'Url': problem(node, 'CSS can’t load files or web addresses here.'); break;
        case 'Function':
          if (!functions.has(lower(node.name))) problem(node, 'This CSS function isn’t supported here: ' + node.name + '().');
          break;
        case 'Declaration':
          if (!ident.decode(node.property).startsWith('--') && !properties.has(lower(node.property))) {
            const name = lower(node.property);
            problem(node, name === 'colour' ? 'Browsers use color here, not colour.' : 'This CSS property isn’t supported here: ' + node.property + '.');
          }
          break;
        case 'Atrule':
          if (lower(node.name) !== 'media' || !node.block || !node.prelude || this.rule) problem(node, 'Use ordinary rules or a width media query. Other @ rules aren’t supported here.');
          break;
        case 'Feature':
          if (!['width', 'min-width', 'max-width'].includes(lower(node.name))) problem(node, 'Use width, min-width or max-width in a media query.');
          break;
        case 'FeatureRange': case 'GeneralEnclosed':
          problem(node, 'Use a simple width media query.'); break;
        case 'PseudoClassSelector':
          if (!pseudos.has(lower(node.name))) problem(node, 'This selector isn’t supported here: :' + node.name + '.');
          break;
        case 'PseudoElementSelector':
          if (!pseudoElements.has(lower(node.name))) problem(node, 'This selector isn’t supported here: ::' + node.name + '.');
          break;
        case 'Rule': {
          if (this.rule || node.prelude.type !== 'SelectorList') { problem(node, 'Use ordinary selectors.'); break; }
          const classes = new Set();
          walk(node.prelude, { visit: 'ClassSelector', enter: n => classes.add(ident.decode(n.name)) });
          rules.push({ start: node.prelude.loc.start.offset, end: node.prelude.loc.end.offset, line: node.loc.start.line, classes: [...classes] });
          break;
        }
      }
    }
  });
  return result();
}

// Inspect CSS where it already occurs in hand-written HTML. HTML entities are decoded by
// the HTML parser, not by a regular expression; source locations stay in the original HTML.
const svgCss = words('fill stroke filter clip-path mask marker marker-start marker-mid marker-end cursor color stop-color flood-color lighting-color stroke-width stroke-dasharray stroke-dashoffset');
export function inspectHtmlCss(html) {
  const source = String(html ?? ''), found = [];
  const document = parseHtml(source, { sourceCodeLocationInfo: true, scriptingEnabled: false });
  function inspect(node) {
    const loc = node.sourceCodeLocation;
    const attrs = Object.fromEntries((node.attrs || []).map(a => [a.name, a.value]));
    function report(message, range = loc) {
      const start = range?.startOffset ?? 0, end = range?.endOffset ?? start;
      found.push({ message, start, end, line: lineAt(source, start) });
    }
    function check(text, context, range) {
      for (const issue of analyzeCss(text, context).issues) report(issue.message, range);
    }
    if (node.tagName === 'style') check((node.childNodes || []).map(n => n.value || '').join(''), 'stylesheet', loc);
    if (attrs.style !== undefined) check(attrs.style, 'declarationList', loc?.attrs?.style);
    if (node.tagName === 'link' && /(?:^|\s)stylesheet(?:\s|$)/i.test(attrs.rel || '')) report('External stylesheets aren’t supported here.');
    if (node.namespaceURI === 'http://www.w3.org/2000/svg') {
      for (const name of svgCss) if (attrs[name] !== undefined) check(name + ': ' + attrs[name], 'declarationList', loc?.attrs?.[name]);
      if (['animate', 'set', 'animateTransform', 'animateMotion'].includes(node.tagName)) report('SVG animation can change CSS after its checks. It isn’t supported here.');
    }
    for (const child of node.childNodes || []) inspect(child);
    if (node.content) inspect(node.content);
  }
  inspect(document);
  return found.sort((a, b) => a.start - b.start);
}

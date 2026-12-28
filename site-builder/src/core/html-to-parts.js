// Turns a typed page's HTML into built parts, where Site Builder would write DOM-equivalent HTML back.
// Anything else stays as typed, in a Custom HTML block. One-way; no DOM globals here (pass `parse` as in structure.js).
//
//   htmlToParts(html, project, parse) -> { children, parts, kept, needsAlt, behaviours? }
//     children  built tree nodes with ids, ready for a new built page (menu: false is set by the caller)
//     behaviours  what goes on the new page's classes (behaviours.js)
//     parts     how many built (non-html) parts were created
//     kept      [{ id, line, tag, reason, mistake }] for each Custom HTML block, for the summary note
//     needsAlt  [{ id, line, picture }] for each converted Image that had no alt attribute
import { FULL_BUTTON } from './full-screen-script.js';
import { analyzeCss } from './custom-css.js';
import { RESERVED_CLASSES } from './components.js';
import { membersOf } from './behaviours.js';
import { APP_SIZES, GROW, appPath } from './apps.js';
import { NOT_SENT, cleanEntry, cleanGoogle } from './google-form.js';
import { checkHtml } from './check.js';
import { CHOOSE, cleanHref, sentence } from './generate.js';
import { pictureFile, pictureNamed } from './pictures.js';
import { structureOf } from './structure.js';
import { cleanOptions, readClasses, slug, uid } from './tree.js';
import { holds, whyNot } from './types.js';

const inPage = (html) => `<!DOCTYPE html>\n<html lang="en">\n<head>\n</head>\n<body>\n${html}\n</body>\n</html>\n`;
const oneLine = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const classList = (v) => String(v ?? '').trim().split(/\s+/).filter(Boolean);
const attrNames = (el) => [...el.attributes].map((a) => a.name);
const onlyAttrs = (el, allowed) => attrNames(el).every((a) => allowed.includes(a));
const nonEmptyId = (el) => (!el.hasAttribute('id') ? '' : el.getAttribute('id').trim() || null); // '' if absent, null if empty id=""

// Check whether a parsed DOM element or its structure subtree has any structural mistake
function firstMistake(s) {
  if (s.unclosed || s.copyOf || s.added) return s;
  for (const c of s.children || []) { const m = firstMistake(c); if (m) return m; }
  return null;
}

// Convert inline children of <p> or <li> to Site Builder Markdown, or null if anything can't round-trip
function domToMarkdown(el, parse) {
  const esc = (t) => t.replace(/([*[\]\\])/g, '\\$1');
  const walk = (node, inLink) => {
    let out = '';
    for (const c of node.childNodes) {
      if (c.nodeType === 3) { out += esc(c.nodeValue); continue; }
      if (c.nodeType === 8) continue; // ignore comments
      if (c.nodeType !== 1) return null;
      const tag = c.localName;
      if (tag === 'strong' || tag === 'em') {
        if (c.attributes.length) return null;
        const inner = walk(c, inLink);
        if (inner === null || !inner.trim()) return null;
        const mark = tag === 'strong' ? '**' : '*';
        out += mark + inner + mark;
      } else if (tag === 'a') {
        if (inLink || !onlyAttrs(c, ['href']) || !c.hasAttribute('href')) return null;
        const href = c.getAttribute('href');
        if (cleanHref(href) !== href || /[\s()]/.test(href)) return null;
        const inner = walk(c, true);
        if (inner === null || !inner.trim()) return null;
        out += `[${inner}](${href})`;
      } else {
        return null;
      }
    }
    return out;
  };
  const raw = walk(el, false);
  if (raw === null) return null;
  const md = oneLine(raw);
  // Round-trip check: sentence(md) parsed back must match el's inline DOM
  const check = parse(inPage(`<p>${sentence(md)}</p>`)).body.firstElementChild;
  if (!sameInline(el, check)) return null;
  return md;
}

function sameInline(a, b) {
  const norm = (n) => {
    const out = [];
    for (const c of n.childNodes) {
      if (c.nodeType === 8) continue;
      if (c.nodeType === 3) {
        const t = c.nodeValue.replace(/\s+/g, ' ');
        if (out.at(-1)?.type === 't') out.at(-1).v += t; else out.push({ type: 't', v: t });
      } else if (c.nodeType === 1) {
        out.push({ type: 'e', tag: c.localName, href: c.getAttribute('href') ?? null, kids: norm(c) });
      } else return null;
    }
    if (out[0]?.type === 't') { out[0].v = out[0].v.replace(/^ +/, ''); if (!out[0].v) out.shift(); }
    if (out.at(-1)?.type === 't') { out.at(-1).v = out.at(-1).v.replace(/ +$/, ''); if (!out.at(-1).v) out.pop(); }
    return out;
  };
  const eq = (x, y) => x && y && x.length === y.length && x.every((xi, i) => {
    const yi = y[i];
    if (xi.type !== yi.type) return false;
    return xi.type === 't' ? xi.v === yi.v : xi.tag === yi.tag && xi.href === yi.href && eq(xi.kids, yi.kids);
  });
  return eq(norm(a), norm(b));
}

// Match saved component class (at most one) on a container that supports My components
function matchClasses(el, required, optional, baseType, project) {
  const list = classList(el.getAttribute('class'));
  const seen = new Set();
  for (const c of list) { if (seen.has(c)) return null; seen.add(c); }
  for (const r of required) if (!seen.has(r)) return null;
  const rest = list.filter((c) => !required.includes(c) && !optional.includes(c));
  if (!rest.length) return { extras: list.filter((c) => optional.includes(c)), component: '' };
  if (rest.length === 1 && baseType) {
    const comp = (project.components || []).find((c) => c.baseType === baseType && c.className === rest[0]);
    if (comp) return { extras: list.filter((c) => optional.includes(c)), component: comp.id };
  }
  return null;
}

// Plain reason why an element stayed as Custom HTML
function whyKept(el, s, checks, project, parentType, nestedReason) {
  if (nestedReason) return nestedReason;
  const m = firstMistake(s);
  if (m) {
    const line = m.unclosed?.line ?? m.copyOf ?? m.line;
    const hit = checks.find((c) => !c.tip && (c.line === line || c.lines?.includes(line)));
    if (hit) return { reason: hit.text, mistake: true };
    if (m.unclosed) return { reason: `Unclosed <${m.tag}> tag.`, mistake: true };
    return { reason: 'HTML mistake on this line.', mistake: true };
  }
  const tag = el.localName;
  if (tag === 'details') return { reason: 'Show more needs a plain summary first, supported children and only supported attributes (open, simple classes, and a name that’s also a class).', mistake: false };
  if (tag === 'nav') return { reason: 'typed menu (a built Navbar fills itself in from your pages)', mistake: false };
  if (/^h[4-6]$/.test(tag)) return { reason: 'Site Builder headings are h1, h2 and h3', mistake: false };
  if (tag === 'img') {
    if (!onlyAttrs(el, ['src', 'alt'])) return { reason: extraAttrReason(el, ['src', 'alt']), mistake: false };
    const pic = pictureNamed(el.getAttribute('src'), project.uploads);
    if (!pic || pictureFile(pic) !== el.getAttribute('src')) return { reason: 'picture isn’t in Site Builder’s built-in or uploaded pictures', mistake: false };
  }
  if (tag === 'p' || tag === 'li') {
    if (el.attributes.length) return { reason: extraAttrReason(el, []), mistake: false };
    const bad = [...el.querySelectorAll('*')].find((c) => !['strong', 'em', 'a'].includes(c.localName));
    if (bad) return { reason: `uses <${bad.localName}> inside text`, mistake: false };
    const badAttr = [...el.querySelectorAll('strong, em, a')].find((c) => (c.localName === 'a' ? !onlyAttrs(c, ['href']) : c.attributes.length));
    if (badAttr) return { reason: extraAttrReason(badAttr, badAttr.localName === 'a' ? ['href'] : []), mistake: false };
  }
  if (tag === 'a') {
    const allowed = classList(el.getAttribute('class')).length === 1 && classList(el.getAttribute('class'))[0] === 'button' ? ['href', 'class'] : ['href'];
    if (!onlyAttrs(el, allowed)) return { reason: extraAttrReason(el, allowed), mistake: false };
    if (el.children.length) return { reason: 'has tags inside the link', mistake: false };
  }
  if (/^h[1-3]$/.test(tag)) {
    if (!onlyAttrs(el, ['id'])) return { reason: extraAttrReason(el, ['id']), mistake: false };
    if (el.children.length) return { reason: 'has tags inside the heading', mistake: false };
  }
  if (el.hasAttribute('style')) return { reason: 'has an inline style', mistake: false };
  const classes = classList(el.getAttribute('class'));
  if (classes.length && ['section', 'div', 'article', 'footer', 'form'].includes(tag)) {
    const known = new Set(['hero', 'hero-centred', 'text-section', 'card-row', 'card', 'gallery', 'row', 'row-middle', 'column', 'table-wrap', 'site-form', 'site-footer', 'custom-html']);
    const unknown = classes.filter((c) => !known.has(c));
    if (tag === 'div' && unknown.length === classes.length && onlyAttrs(el, ['class', 'id'])) return { reason: 'something straight inside it has no matching part', mistake: false };
    if (unknown.length) return { reason: unknown.length === 1 ? `has its own class (.${unknown[0]})` : `has its own classes (${unknown.map((c) => '.' + c).join(', ')})`, mistake: false };
  }
  if (parentType && !holds(parentType)?.includes(tag === 'article' ? 'card' : tag)) {
    return { reason: 'no matching part here', mistake: false };
  }
  return { reason: 'no matching part', mistake: false };
}

function extraAttrReason(el, allowed) {
  const extras = attrNames(el).filter((a) => !allowed.includes(a));
  if (extras.includes('class')) {
    const cls = classList(el.getAttribute('class'));
    if (cls.length === 1) return `has its own class (.${cls[0]})`;
    if (cls.length > 1) return `has its own classes (${cls.map((c) => '.' + c).join(', ')})`;
  }
  if (extras.includes('style')) return 'has an inline style';
  if (extras.length === 1) return `has an extra attribute (${extras[0]})`;
  if (extras.length > 1) return `has extra attributes (${extras.join(', ')})`;
  return 'no matching part';
}

// Slice raw source lines for a broken or clean element so a student's exact typing is preserved
function sliceLines(lines, fromLine, toLineExclusive) {
  const from = Math.max(0, (fromLine || 1) - 1);
  const to = toLineExclusive ? Math.max(from + 1, toLineExclusive - 1) : lines.length;
  return lines.slice(from, to).join('\n').trim();
}

export const generatedAppId = (id, slug) => id.startsWith('app-' + slug) && /^(-\d+)?$/.test(id.slice(4 + slug.length));

const FULL_HTML = FULL_BUTTON.replace(' hidden>', ' hidden="">'); // as a browser writes it back

export function htmlToParts(html, project = {}, parse, localCss = false) {
  const source = String(html ?? '').replace(/\r\n?/g, '\n');
  const lines = source.split('\n');
  const kept = [], needsAlt = [];
  let parts = 0;

  if (!source.trim()) return { children: [], parts: 0, kept: [], needsAlt: [] };

  const struct = structureOf(source, parse);
  const checks = checkHtml(source, undefined, project.uploads, project.sounds);

  // If line tracing failed (half-typed tag broke DOM parsing), keep the whole page as one Custom HTML block
  if (!struct.traced) {
    const id = uid();
    const hit = checks.find((c) => !c.tip);
    kept.push({ id, line: hit?.line ?? 1, tag: struct.children[0]?.tag || 'html', reason: hit?.text || 'A tag isn’t finished.', mistake: true });
    return { children: [{ id, type: 'html', props: { html: source.trim() } }], parts: 0, kept, needsAlt: [] };
  }

  const doc = parse(inPage(source));

  // A pasted whole HTML page (<!DOCTYPE>, <html>, <head>, <body>) or head-only tags (<meta>, <title>): keep as Custom HTML with the mistake message
  if (doc.head.children.length || /<!doctype|<\/?(?:html|head|body)\b/i.test(source)) {
    const id = uid();
    const hit = checks.find((c) => !c.tip);
    kept.push({ id, line: hit?.line ?? 1, tag: 'html', reason: hit?.text || 'This looks like a whole HTML page — leave out <!DOCTYPE>, <html>, <head> and <body>.', mistake: true });
    return { children: [{ id, type: 'html', props: { html: source.trim() } }], parts: 0, kept, needsAlt: [] };
  }

  const behaviours = [];
  const oneSet = (c) => [...doc.querySelectorAll('details')].every((d) => (d.getAttribute('name') === c) === classList(d.getAttribute('class')).includes(c));
  const makeHtml = (raw, line, tag, info) => {
    const id = uid();
    kept.push({ id, line: line ?? null, tag, reason: info.reason, mistake: !!info.mistake });
    return { id, type: 'html', props: { html: raw } };
  };

  // Convert a container's children, grouping adjacent unrecognised siblings into one Custom HTML block.
  // If `allowHtml` is false, any single unrecognised child fails the whole container (returns null).
  function convertList(domParent, structChildren, ancestors, allowHtml, endLine) {
    const parentNode = ancestors.at(-1) || null;
    const parentType = parentNode ? parentNode.type : 'page';
    const out = [];
    let pending = null; // { chunks: [string], line, tag, info }
    const flush = () => {
      if (!pending) return;
      out.push(makeHtml(pending.chunks.join('\n'), pending.line, pending.tag, pending.info));
      pending = null;
    };

    let elemIdx = 0;
    const domChildren = [...domParent.childNodes];
    for (let i = 0; i < domChildren.length; i++) {
      const c = domChildren[i];
      if (c.nodeType === 8) continue; // ignore comments
      if (c.nodeType === 3) {
        const text = c.nodeValue.trim();
        if (!text) continue;
        if (!allowHtml) return null;
        if (pending) pending.chunks.push(text);
        else pending = { chunks: [text], line: structChildren[elemIdx]?.line ?? null, tag: 'text', info: { reason: 'plain text outside a tag', mistake: false } };
        continue;
      }
      if (c.nodeType !== 1) continue;

      const s = structChildren[elemIdx++];
      const nextS = structChildren[elemIdx];
      const nextLine = nextS?.line && nextS.line > (s?.line || 0) ? nextS.line : endLine;

      // Special case: an existing <div class="custom-html"> unwraps cleanly without double-wrapping
      if (allowHtml && c.localName === 'div' && onlyAttrs(c, ['class']) && classList(c.getAttribute('class')).length === 1 && classList(c.getAttribute('class'))[0] === 'custom-html' && !firstMistake(s)) {
        flush();
        out.push(makeHtml(c.innerHTML.trim(), s.line, 'div', { reason: 'custom HTML block', mistake: false }));
        continue;
      }

      const converted = tryElement(c, s, ancestors, nextLine);
      if (converted) {
        flush();
        out.push(converted);
        continue;
      }

      if (!allowHtml) return null;

      // Keep raw source slice for mistakes (so browser repair never alters student typing), or outerHTML when clean and sharing a line
      const hasErr = !!firstMistake(s);
      const distinctLine = s?.line && (!nextS?.line || nextS.line > s.line) && (elemIdx === 1 || (structChildren[elemIdx - 2]?.line ?? 0) < s.line);
      const raw = (hasErr || (distinctLine && !parentNode)) ? sliceLines(lines, s.line, nextS?.line || endLine) : c.outerHTML;
      const info = whyKept(c, s, checks, project, parentType);
      if (pending) {
        pending.chunks.push(raw);
        if (info.mistake && !pending.info.mistake) pending.info = info;
      } else {
        pending = { chunks: [raw], line: s?.line ?? null, tag: c.localName, info };
      }
    }
    flush();
    return out;
  }

  function tryElement(el, s, ancestors, endLine) {
    // Only lift a style when the normal converter can reproduce its outer element.
    // Leave loads in their original HTML so conversion never changes the HTML policy.
    if (!localCss || !el.hasAttribute('style')) return plainElement(el, s, ancestors, endLine);
    const inlineCss = el.getAttribute('style');
    if (!analyzeCss(inlineCss, true).ok) return null;
    const original = el.getAttribute('class'), names = classList(original);
    const extra = names.filter(c => !RESERVED_CLASSES.has(c) && !project.components?.some(x => x.className === c));
    if (readClasses(extra).length !== extra.length) return null;
    const structural = names.filter(c => !extra.includes(c));
    el.removeAttribute('style');
    if (structural.length) el.setAttribute('class', structural.join(' '));
    else el.removeAttribute('class');
    try {
      const node = plainElement(el, s, ancestors, endLine);
      if (!node) return null;
      node.props.inlineCss = inlineCss;
      if (extra.length) node.props.classes = extra;
      return node;
    } finally {
      el.setAttribute('style', inlineCss);
      if (original !== null) el.setAttribute('class', original);
    }
  }

  function plainElement(el, s, ancestors, endLine) {
    if (!s || firstMistake(s)) return null;
    const parentNode = ancestors.at(-1) || null;
    const parentType = parentNode ? parentNode.type : 'page';
    const tag = el.localName;
    const canPlace = (type) => {
      if (whyNot(parentType, type)) return false;
      // A Container is only a box: what goes in it also depends on what the Container is in (cantHold in tree.js)
      const around = ancestors.filter((a) => a.type !== 'container'), up = around.at(-1);
      if (parentType === 'container' && up && type !== 'container' && whyNot(up.type, type)) return false;
      if (type === 'row' && up?.type === 'column') {
        if (around.slice(0, -1).some((a) => a.type === 'column')) return false;
        const outerRow = around.at(-2);
        if (outerRow && outerRow._childCount > 2) return false;
      }
      return true;
    };

    // A native disclosure: all children must convert, or the whole block stays as HTML.
    if (tag === 'details') {
      if (!canPlace('details') || !onlyAttrs(el, ['open', 'class', 'name']) || hasNonWsText(el)) return null;
      const classes = classList(el.getAttribute('class'));
      if (el.hasAttribute('class') && (!classes.length || readClasses(classes).length !== classes.length)) return null;
      // A name is Only one open's when it's also a class, on every <details> with either. Any other name stays as HTML.
      const set = el.getAttribute('name');
      if (set !== null && !classes.includes(set) || classes.some((c) => [...doc.querySelectorAll('details')].some((d) => d.getAttribute('name') === c) && !oneSet(c))) return null;
      const [summary, ...children] = el.children;
      if (!summary || summary.localName !== 'summary' || summary.attributes.length || summary.children.length || !oneLine(summary.textContent)) return null;
      if (children.some(c => c.localName === 'summary')) return null;
      const node = { id: uid(), type: 'details', props: { label: oneLine(summary.textContent), open: el.hasAttribute('open') ? 'yes' : '', ...(classes.length ? { classes } : {}) }, children: [] };
      const before = parts, altBefore = needsAlt.length;
      for (let i = 0; i < children.length; i++) {
        const child = tryElement(children[i], s.children[i + 1], [...ancestors, node], endLine);
        if (!child) { parts = before; needsAlt.length = altBefore; return null; }
        node.children.push(child);
      }
      if (set !== null && !behaviours.some((b) => b.class === set)) behaviours.push({ id: 'onlyOneOpen', class: set });
      parts++;
      return node;
    }

    // Heading: h1, h2, h3
    if (/^h[1-3]$/.test(tag)) {
      if (!onlyAttrs(el, ['id']) || el.children.length) return null;
      const anchor = nonEmptyId(el);
      if (anchor === null || !canPlace('heading')) return null;
      parts++;
      return { id: uid(), type: 'heading', props: { text: oneLine(el.textContent), level: tag[1], anchor } };
    }

    // Paragraph: p
    if (tag === 'p') {
      if (el.attributes.length || !canPlace('paragraph')) return null;
      const text = domToMarkdown(el, parse);
      if (text === null) return null;
      parts++;
      return { id: uid(), type: 'paragraph', props: { text } };
    }

    // Image: img
    if (tag === 'img') {
      if (!onlyAttrs(el, ['src', 'alt']) || !el.hasAttribute('src') || !canPlace('image')) return null;
      const src = el.getAttribute('src');
      const picture = pictureNamed(src, project.uploads);
      if (!picture || pictureFile(picture) !== src) return null;
      const hasAlt = el.hasAttribute('alt');
      const altVal = hasAlt ? oneLine(el.getAttribute('alt')) : '';
      const decorative = hasAlt && altVal === '' ? 'yes' : '';
      const id = uid();
      parts++;
      if (!hasAlt) needsAlt.push({ id, line: s.line ?? null, picture });
      return { id, type: 'image', props: { picture, alt: altVal, decorative } };
    }

    // List: ul / ol (only <li> children)
    if (tag === 'ul' || tag === 'ol') {
      if (el.attributes.length || !canPlace('list')) return null;
      const items = [];
      let liIdx = 0;
      for (const c of el.childNodes) {
        if (c.nodeType === 8) continue;
        if (c.nodeType === 3) { if (c.nodeValue.trim()) return null; continue; }
        if (c.nodeType !== 1 || c.localName !== 'li' || c.attributes.length) return null;
        const ls = s.children[liIdx++];
        if (!ls || firstMistake(ls)) return null;
        const text = domToMarkdown(c, parse);
        if (text === null) return null;
        items.push({ id: uid(), type: 'item', props: { text } });
      }
      parts += 1 + items.length;
      return { id: uid(), type: 'list', props: { kind: tag === 'ol' ? 'numbers' : 'bullets' }, children: items };
    }

    // Link (<a>) or Button (<a class="button">)
    if (tag === 'a') {
      if (!el.hasAttribute('href') || el.children.length) return null;
      const href = el.getAttribute('href');
      if (cleanHref(href) !== href) return null;
      if (onlyAttrs(el, ['href'])) {
        if (!canPlace('link')) return null;
        parts++;
        return { id: uid(), type: 'link', props: { text: oneLine(el.textContent), href } };
      }
      if (onlyAttrs(el, ['href', 'class'])) {
        const cls = classList(el.getAttribute('class'));
        if (cls.length === 1 && cls[0] === 'button' && canPlace('button')) {
          parts++;
          return { id: uid(), type: 'button', props: { text: oneLine(el.textContent), href } };
        }
      }
      return null;
    }

    // Hero: section.hero (.hero-centred)
    if (tag === 'section' && onlyAttrs(el, ['class', 'id'])) {
      const anchor = nonEmptyId(el);
      if (anchor === null) return null;
      const heroMatch = matchClasses(el, ['hero'], ['hero-centred'], 'hero', project);
      if (heroMatch && canPlace('hero')) {
        const node = { id: uid(), type: 'hero', props: { layout: heroMatch.extras.includes('hero-centred') ? 'centred' : 'left', anchor, ...(heroMatch.component ? { component: heroMatch.component } : {}) }, children: [] };
        node.children = convertList(el, s.children, [...ancestors, node], true, endLine);
        parts++;
        return node;
      }
      const secMatch = matchClasses(el, ['text-section'], ['can-fill'], 'section', project);
      if (secMatch && canPlace('section')) {
        const button = secMatch.extras.includes('can-fill') ? fullButton(el) : null;
        if (secMatch.extras.includes('can-fill') && !button) return null;
        const node = { id: uid(), type: 'section', props: { anchor, ...(button ? { fill: 'yes' } : {}), ...(secMatch.component ? { component: secMatch.component } : {}) }, children: [] };
        button?.remove(); // the tick makes it again
        try { node.children = convertList(el, button ? s.children.slice(1) : s.children, [...ancestors, node], true, endLine); }
        finally { if (button) el.prepend(button); }
        parts++;
        return node;
      }
      return null;
    }

    // Card: article.card (inside card-row)
    if (tag === 'article' && onlyAttrs(el, ['class'])) {
      const cardMatch = matchClasses(el, ['card'], [], 'card', project);
      if (!cardMatch || !canPlace('card')) return null;
      const node = { id: uid(), type: 'card', props: { ...(cardMatch.component ? { component: cardMatch.component } : {}) }, children: [] };
      node.children = convertList(el, s.children, [...ancestors, node], true, endLine);
      parts++;
      return node;
    }

    // Footer: footer.site-footer (never auto-shared)
    if (tag === 'footer' && onlyAttrs(el, ['class', 'id'])) {
      const anchor = nonEmptyId(el);
      const footMatch = anchor !== null && matchClasses(el, ['site-footer'], [], 'footer', project);
      if (!footMatch || !canPlace('footer')) return null;
      const node = { id: uid(), type: 'footer', props: { anchor, shared: '', ...(footMatch.component ? { component: footMatch.component } : {}) }, children: [] };
      node.children = convertList(el, s.children, [...ancestors, node], true, endLine);
      parts++;
      return node;
    }

    // Div containers: card-row, gallery, row, column, table-wrap
    if (tag === 'div' && onlyAttrs(el, ['class', 'id'])) {
      const anchor = nonEmptyId(el);
      if (anchor === null) return null;

      // The box round an app with a size on the page, or one kept in view: read back as one App part
      const boxClasses = classList(el.getAttribute('class'));
      if (boxClasses.includes('app-part')) return canPlace('app') ? tryAppBox(el, boxClasses, !ancestors.length) : null;

      // Column (no id, only inside a row)
      if (!el.hasAttribute('id')) {
        const colMatch = matchClasses(el, ['column'], [], null, project);
        if (colMatch && canPlace('column')) {
          const node = { id: uid(), type: 'column', props: {}, children: [] };
          node.children = convertList(el, s.children, [...ancestors, node], true, endLine);
          parts++;
          return node;
        }
      }

      // Card row (strict: only cards inside)
      const cardsMatch = matchClasses(el, ['card-row'], [], 'cards', project);
      if (cardsMatch && canPlace('cards')) {
        const snap = { parts, kept: kept.length, alt: needsAlt.length };
        const node = { id: uid(), type: 'cards', props: { anchor, ...(cardsMatch.component ? { component: cardsMatch.component } : {}) }, children: [] };
        const kids = convertList(el, s.children, [...ancestors, node], false, endLine);
        if (kids === null) { parts = snap.parts; kept.length = snap.kept; needsAlt.length = snap.alt; return null; }
        node.children = kids;
        parts++;
        return node;
      }

      // Gallery (strict: only images inside)
      const galMatch = matchClasses(el, ['gallery'], [], 'gallery', project);
      if (galMatch && canPlace('gallery')) {
        const snap = { parts, kept: kept.length, alt: needsAlt.length };
        const node = { id: uid(), type: 'gallery', props: { anchor, ...(galMatch.component ? { component: galMatch.component } : {}) }, children: [] };
        const kids = convertList(el, s.children, [...ancestors, node], false, endLine);
        if (kids === null) { parts = snap.parts; kept.length = snap.kept; needsAlt.length = snap.alt; return null; }
        node.children = kids;
        parts++;
        return node;
      }

      // Row: div.row (.row-middle)
      const rowMatch = matchClasses(el, ['row'], ['row-middle'], 'row', project);
      if (rowMatch && canPlace('row')) {
        const node = { id: uid(), type: 'row', props: { align: rowMatch.extras.includes('row-middle') ? 'middle' : 'top', anchor, ...(rowMatch.component ? { component: rowMatch.component } : {}) }, children: [] };
        const ctx = Object.assign({ _childCount: el.children.length }, node);
        node.children = convertList(el, s.children, [...ancestors, ctx], true, endLine);
        parts++;
        return node;
      }

      // Table: div.table-wrap > table.data-table
      const tableMatch = matchClasses(el, ['table-wrap'], [], null, project);
      if (tableMatch && canPlace('table')) {
        const t = tryTable(el, anchor);
        if (t) { parts++; return t; }
      }
      return tryContainer(el, s, anchor, ancestors, endLine, canPlace);
    }

    // Form: form.site-form
    if (tag === 'form' && onlyAttrs(el, ['class', 'action', 'id', 'method', 'onsubmit'])) {
      const anchor = nonEmptyId(el);
      if (anchor === null) return null;
      const formMatch = matchClasses(el, ['site-form'], [], null, project);
      if (formMatch && canPlace('form')) {
        const f = tryForm(el, anchor);
        if (f) { parts++; return f; }
      }
      return null;
    }

    // Embedded App: iframe.app-frame
    if (tag === 'iframe') return canPlace('app') ? tryApp(el, '') : null;

    return null;
  }

  // Container: any other div, with only an id and classes of their own. One with a class has to convert whole, as their CSS may
  // depend on what's straight inside it, and Custom HTML adds a div. One with nothing in it that's a part stays as it was typed.
  function tryContainer(el, s, anchor, ancestors, endLine, canPlace) {
    const names = classList(el.getAttribute('class')), own = names.filter((c) => (project.components || []).some((x) => x.className === c));
    if (!canPlace('container') || anchor !== slug(anchor) || /^\d/.test(anchor) || (el.hasAttribute('class') && !names.length)) return null;
    if (names.some((c) => RESERVED_CLASSES.has(c) || c.startsWith('app-fit-')) || readClasses(names).length !== names.length) return null;
    const component = own.length === 1 && project.components.find((x) => x.className === own[0] && x.baseType === 'container');
    if (own.length && !component) return null;
    const classes = names.filter((c) => c !== component?.className);
    const node = { id: uid(), type: 'container', props: { anchor, ...(component ? { component: component.id } : {}), ...(classes.length ? { classes } : {}) }, children: [] };
    const snap = { parts, kept: kept.length, alt: needsAlt.length, behaviours: behaviours.length };
    const kids = convertList(el, s.children, [...ancestors, node], !names.length, endLine);
    if (!kids?.some((n) => n.type !== 'html')) { parts = snap.parts; kept.length = snap.kept; needsAlt.length = snap.alt; behaviours.length = snap.behaviours; return null; }
    node.children = kids;
    parts++;
    return node;
  }

  // The button Site Builder puts first in a part that can go full screen
  function fullButton(el) {
    const first = el.firstElementChild;
    return first?.outerHTML === FULL_HTML ? first : null;
  }
  // One box, one app in it. A size or Keep in view is only for one straight on the page
  function tryAppBox(el, classes, top) {
    const sizes = APP_SIZES.filter((s) => classes.includes(`app-part-${s}`)), keep = classes.includes('app-part-keep'), full = classes.includes('can-fill');
    const known = 1 + sizes.length + (keep ? 1 : 0) + (full ? 1 : 0);
    if (el.hasAttribute('id') || sizes.length > 1 || classes.length !== known || known === 1 || (keep && sizes[0] === 'whole') || (!top && (keep || sizes.length))) return null;
    if (hasNonWsText(el) || (full && !fullButton(el)) || el.children.length !== (full ? 2 : 1) || el.lastElementChild.localName !== 'iframe') return null;
    const node = tryApp(el.lastElementChild, sizes[0] ? GROW : '');
    if (!node) return null;
    if (sizes[0]) node.props.size = sizes[0];
    if (keep) node.props.keep = 'yes';
    if (full) node.props.fill = 'yes';
    return node;
  }

  function tryApp(el, grow) {
    if (onlyAttrs(el, ['class', 'src', 'title','id'])) {
      if (!el.hasAttribute('src') || !el.hasAttribute('title') || el.childNodes.length) return null;
      const app = (project.apps || []).find((a) => appPath(a.slug) + grow === el.getAttribute('src'));
      if (!app) return null;
      // An event gives an app this id, and makes it again when it's needed. One somebody typed has to stay in the HTML
      if (el.hasAttribute('id') && !generatedAppId(el.getAttribute('id'), app.slug)) return null;
      const wantClass = ['app-frame', ...(app.device === 'wide' ? ['app-frame-wide'] : app.device === 'phone' ? ['app-frame-phone'] : [])];
      // The fitted shape's class comes and goes with the app's own setting, so it isn't one somebody typed
      const got = classList(el.getAttribute('class')).filter((c) => c !== `app-fit-${app.slug}`);
      if (got.length !== wantClass.length || !wantClass.every((c) => got.includes(c))) return null;
      parts++;
      return { id: uid(), type: 'app', props: { app: app.slug, title: oneLine(el.getAttribute('title')) } };
    }

    return null;
  }

  function tryTable(wrap, anchor) {
    if (wrap.children.length !== 1 || hasNonWsText(wrap)) return null;
    const tbl = wrap.firstElementChild;
    if (tbl.localName !== 'table' || !onlyAttrs(tbl, ['class']) || hasNonWsText(tbl)) return null;
    const cls = classList(tbl.getAttribute('class'));
    if (cls.length !== 1 || cls[0] !== 'data-table') return null;
    if (tbl.children.length !== 2 || tbl.children[0].localName !== 'thead' || tbl.children[1].localName !== 'tbody') return null;
    const [thead, tbody] = tbl.children;
    if (thead.attributes.length || tbody.attributes.length || hasNonWsText(thead) || hasNonWsText(tbody)) return null;
    if (thead.children.length !== 1 || thead.firstElementChild.localName !== 'tr' || thead.firstElementChild.attributes.length || hasNonWsText(thead.firstElementChild)) return null;
    const headers = [];
    for (const th of thead.firstElementChild.children) {
      if (th.localName !== 'th' || th.attributes.length || th.children.length) return null;
      headers.push(oneLine(th.textContent));
    }
    if (!headers.length) return null;
    const rows = [];
    for (const tr of tbody.children) {
      if (tr.localName !== 'tr' || tr.attributes.length || hasNonWsText(tr) || tr.children.length !== headers.length) return null;
      const row = [];
      for (const td of tr.children) {
        if (td.localName !== 'td' || td.attributes.length || td.children.length) return null;
        row.push(oneLine(td.textContent));
      }
      rows.push(row);
    }
    return { id: uid(), type: 'table', props: { anchor, headers, rows } };
  }

  // The three ways the builder writes one: sending nowhere now, sending nowhere before 0.72.0, and sending to a Google Form
  function tryForm(form, anchor) {
    if (hasNonWsText(form) || form.children.length < 2) return null;
    const kids = [...form.children], at = (name) => form.getAttribute(name), action = at('action'), google = /^https:\/\/docs\.google\.com\/forms\/d\/e\/([\w-]+)\/formResponse$/.exec(action || '')?.[1];
    if (google) { if (at('method') !== 'post' || at('onsubmit') !== null) return null; }
    else if (action === null) {
      if (at('method') !== 'dialog' || at('onsubmit') !== 'this.lastElementChild.hidden = false') return null;
      const says = kids.pop(); if (says.localName !== 'p' || !onlyAttrs(says, ['role', 'hidden']) || says.getAttribute('role') !== 'status' || !says.hasAttribute('hidden') || says.children.length || oneLine(says.textContent) !== NOT_SENT) return null;
    } else if (action !== '#' || at('method') !== null || at('onsubmit') !== null) return null;
    const btn = kids.pop(); if (!btn) return null;
    if (btn.localName !== 'button' || !onlyAttrs(btn, ['class', 'type']) || btn.getAttribute('type') !== 'submit' || btn.children.length) return null;
    const bcls = classList(btn.getAttribute('class'));
    if (bcls.length !== 1 || bcls[0] !== 'button') return null;
    const fields = [], usedNames = new Set();
    for (const labelEl of kids) {
      if (labelEl.localName !== 'label' || labelEl.attributes.length || hasNonWsText(labelEl) || labelEl.children.length !== 2) return null;
      const [span, ctrl] = labelEl.children;
      if (span.localName !== 'span' || span.attributes.length || span.children.length) return null;
      const label = oneLine(span.textContent);
      const base = slug(label) || 'field';
      let fname = base;
      for (let k = 2; usedNames.has(fname); k++) fname = `${base}-${k}`;
      usedNames.add(fname);
      const entry = google && ctrl.getAttribute('name'), sends = google ? cleanEntry({ entry }) : {}; if (google) fname = entry; // (no name: it isn't sent)
      if (google && entry !== null && !sends.entry) return null;
      const by = ctrl.getAttribute('data-filled-by'), [, app, message] = /^([a-z0-9-]+)\.([A-Za-z][A-Za-z0-9_]{0,31})$/.exec(by || '') || [], from = app ? { from: { app, message } } : {}; if (by !== null && !app) return null;
      if (ctrl.localName === 'textarea') {
        if (!onlyAttrs(ctrl, ['name', 'rows', 'data-filled-by']) || ctrl.getAttribute('name') !== fname || ctrl.getAttribute('rows') !== '4' || ctrl.textContent) return null;
        fields.push({ label, kind: 'long', ...from, ...sends });
      } else if (ctrl.localName === 'input') {
        const type = ctrl.getAttribute('type');
        if (!onlyAttrs(ctrl, ['type', 'name', 'data-filled-by', ...(type === 'number' ? ['step'] : [])]) || !['text', 'email', 'number'].includes(type) || type === 'number' && ctrl.getAttribute('step') !== 'any' || ctrl.getAttribute('name') !== fname) return null;
        fields.push({ label, kind: type, ...from, ...sends });
      } else if (ctrl.localName === 'select') {
        const [first, ...rest] = ctrl.children, options = rest.map((o) => oneLine(o.textContent));
        if (!onlyAttrs(ctrl, ['name', 'data-filled-by']) || ctrl.getAttribute('name') !== fname || hasNonWsText(ctrl) || first?.localName !== 'option' || !onlyAttrs(first, ['value']) || first.getAttribute('value') !== '' || oneLine(first.textContent) !== CHOOSE
          || rest.some((o) => o.localName !== 'option' || o.attributes.length) || cleanOptions(options).join('\n') !== options.join('\n')) return null;
        fields.push({ label, kind: 'choice', options, ...from, ...sends });
      } else return null;
    }
    return { id: uid(), type: 'form', props: { anchor, fields, submit: oneLine(btn.textContent), ...(google ? { google: cleanGoogle({ form: google, questions: [] }, fields) } : {}) } };
  }

  const children = convertList(doc.body, struct.children, [], true, lines.length + 1);
  if (!children.length && source.trim()) {
    const hit = checks.find((c) => !c.tip);
    children.push(makeHtml(source.trim(), hit?.line ?? 1, 'html', { reason: hit?.text || 'no matching part', mistake: !!hit }));
  }
  const used = behaviours.filter((b) => membersOf({ children, behaviours }, b).length);
  return { children, parts, kept, needsAlt, ...(used.length ? { behaviours: used } : {}) };
}

const hasNonWsText = (el) => [...el.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim());

// A site's text read back (site-text.js writes it), from a whole reply pasted from an AI chat.
//   readSiteText(text) -> { project, errors, notes }
//     errors   [{ line, text, message }]   a line that can't be read: no site is made
//     notes    [{ line, text, message }]   it reads, but look at it: a link that goes nowhere, a picture with no description
// Opening a saved site leaves out what it doesn't know. Here that would lose part of what was asked for without a word, so
// everything is checked first, and what was read is counted against what was made.
import { COLOURS, STYLES } from './looks.js';
import { TYPES, whyNot } from './types.js';
import { PICTURES } from './pictures.js';
import { VERSION, CLASS_TOKEN, cantHold, fileFor, isShared, readProject, slug, uid, walk } from './tree.js';
import { followLink } from './pages.js';
import { RICH, linksIn } from './markdown.js';
import { FORMS, hasId } from './site-text.js';
import { pageHtml } from './generate.js';
import { tagsIn } from './check.js';
import { analyzeCss } from './custom-css.js';

const low = (s) => s.trim().toLowerCase();
const NAMES = Object.fromEntries(Object.entries(TYPES).map(([type, t]) => [low(t.label), type]));
const USUAL = ['left', 'tops', 'top', 'bullets', 'bullet points']; // the usual ones, if they're written anyway
const SAME = { centered: 'centred', center: 'centred', centre: 'centred', numbered: 'numbers', middle: 'middles', decorative: 'decoration' };

// How many letters apart two words are, to say "Did you mean…?"
function apart(a, b) {
  let row = [...b].map((_, i) => i + 1);
  [...a].forEach((x, i) => { let left = i + 1, up = i; row = row.map((above, j) => { const now = Math.min(above + 1, left + 1, up + (x === b[j] ? 0 : 1)); up = above; left = now; return now; }); });
  return row.at(-1) ?? a.length;
}
export function near(word, list) {
  const [best] = list.map((name) => [apart(low(word), low(name)), name]).sort((a, b) => a[0] - b[0]);
  return best && best[0] <= Math.max(1, Math.floor(best[1].length / 3)) ? best[1] : '';
}
const meant = (word, list) => { const n = near(word, list); return n ? ` Did you mean ${n}?` : ''; };
const oneOf = (list) => `Use one of these: ${list.join(', ')}.`;

// The part of a reply that's the site, with each line's own number in what was pasted: its code block if it has one
// CSS bodies keep the exact extra indentation, including prefixed empty lines.
const cssHead = /^( *)(?:- css:|@inline-css:)\s*$/i;
function cssBody(lines, at, indent) {
  const prefix = ' '.repeat(indent + 2), body = [];
  let i = at + 1;
  for (; i < lines.length; i++) {
    const words = lines[i].words;
    if (words.startsWith(prefix)) body.push({ ...lines[i], words: words.slice(prefix.length) });
    else if (!words.trim() && lines.slice(i + 1).find(l => l.words.trim())?.words.startsWith(prefix)) body.push({ ...lines[i], words: '' });
    else break;
  }
  return { body, end: i };
}

function siteLines(text, { allowApp = false } = {}) {
  const all = String(text ?? '').replace(/\r\n?/g, '\n').split('\n').map((words, i) => ({ words, line: i + 1 }));
  const isStart = l => /^\s*#+\s*(site|every page|page)\b/i.test(l.words);
  const blocks = []; let block = null, fence = '';
  for (const l of all) {
    const marker = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(l.words);
    if (block) {
      if (marker && marker[2][0] === fence[0] && marker[2].length >= fence.length && !marker[3].trim()) {
        blocks.push(block); block = null;
      } else block.push(l);
    } else if (marker) { block = []; fence = marker[2]; }
  }
  if (block) blocks.push(block);
  const inBlock = blocks.find(b => b.some(isStart)), from = inBlock || all, at = from.findIndex(isStart);
  if (at < 0) return { from: [], after: [] };
  let end = from.length;
  if (allowApp && !inBlock) {
    const appAt = from.findIndex((l, i) => i > at && /^#\s+App\b/i.test(l.words));
    if (appAt > at) end = appAt;
  }
  const sectionEnd = end;
  if (!inBlock) {
    let last = at;
    for (let i = at; i < end; i++) {
      const words = from[i].words, css = cssHead.exec(words);
      if (css) { const next = cssBody(from.slice(0, end), i, css[1].length).end; last = next - 1; i = last; }
      else if (/^\s*(#|[-*•+]\s|\d+[.)]\s|@(?:classes|inline-css):)/.test(words)) last = i;
    }
    if (!/^\s*#/.test(from[last].words)) end = last + 1;
  }
  return { from: from.slice(at, end), after: inBlock ? [] : from.slice(end, sectionEnd).filter(l => l.words.trim()) };
}

export function readSiteText(text, { allowApp = false } = {}) {
  const errors = [], notes = [], appRefs = [], cssReview = [], { from, after } = siteLines(text, { allowApp }), links = [], lineOf = new Map();
  const raw = { tool: 'site-builder', version: VERSION, name: 'My site', look: { style: 'clean', colours: 'ocean', own: {} }, navbar: null, footer: null, pages: [] };
  if (!from.length) return { project: null, notes, errors: [{ line: 1, text: '', message: 'There’s no site here. It starts with a line like # Site My site, then # Page Home.' }], ...(allowApp ? { appRefs } : {}) };
  if (after.length) notes.push({ line: after[0].line, text: after[0].words.trim(), message: 'The words from here on come after the site, so they’re left out. If they belong to its last line, put them on the end of that line.' });
  let place = null, stack = [], page = null;
  let lastOwner = null;
  function review(source, body, scope, inline, pageId) {
    const check = analyzeCss(source, inline);
    cssReview.push({ scope, source, line: body[0].line, rules: check.rules.length, inline, pageId });
    for (const issue of check.issues) {
      const item = body[issue.line - 1] || body.at(-1);
      (issue.unsafe ? errors : notes).push({ line: item.line, text: item.words, message: scope + ': ' + issue.message });
    }
  }
  for (let i = 0; i < from.length; i++) {
    const { words: original, line } = from[i];
    const full = original.replace(/\u00a0/g, ' ');
    const wrong = (message) => { errors.push({ line, text: full.trim(), message }); return null; };
    if (!full.trim() || /^\s*(-{3,}|\*{3,})\s*$/.test(full)) continue;
    const css = cssHead.exec(full);
    const meta = /^( *)@(classes|inline-css):\s*(.*)$/i.exec(full);
    const listItem = css && stack.findLast(n => n.indent < css[1].length)?.type === 'list';
    if (css && !listItem || meta) {
      const inline = Boolean(meta), indent = (css || meta)[1].length;
      const isClasses = meta && low(meta[2]) === 'classes';
      const target = inline ? lastOwner : place === 'site' ? raw : place === 'page' ? page : null;
      const label = inline ? (page?.name || 'Every page') + ' / ' + (target && TYPES[target.type]?.label || 'Part') : place === 'site' ? 'Whole site' : page?.name || 'Every page';
      const key = isClasses ? 'classes' : inline ? 'inlineCss' : 'customCss';
      let body = [];
      if (!isClasses) {
        const block = cssBody(from, i, indent); body = block.body; i = block.end - 1;
      }
      if (!target || inline && (indent !== target.indent + 2 || target.bad || !target.props) || !inline && (indent !== 0 || place === 'page' && page.children.length)) {
        wrong(inline ? 'Put @classes or @inline-css two spaces inside its part, before children.' : 'Put - css: under # Site or # Page, after settings and before parts.'); continue;
      }
      const props = inline ? target.props : target;
      if (Object.hasOwn(props, key)) { wrong('There is already ' + key + ' for this ' + label + '.'); continue; }
      if (isClasses) {
        const tokens = meta[3].trim().split(/\s+/).filter(Boolean);
        if (!tokens.length || tokens.some(t => !CLASS_TOKEN.test(t))) { wrong('Write class names separated by spaces, without a leading dot.'); continue; }
        props.classes = [...new Set(tokens)];
        continue;
      }
      if (meta?.[3].trim() || !body.length) { wrong('Put the CSS on the following lines, two more spaces in (a prefixed blank line for empty CSS).'); continue; }
      const source = body.map(l => l.words).join('\n');
      props[key] = source;
      review(source, body, label, inline, page?.id);
      if (!inline) { stack = []; lastOwner = null; }
      continue;
    }
    if (/^\s*#/.test(full)) {
      const head = full.replace(/^\s*#+\s*/, '').trim(), [, kind, , name] = /^(site|every page|page)\b(\s*:)?\s*(.*)$/i.exec(head) || [];
      stack = []; lastOwner = null; page = null; place = kind && low(kind);
      if (!kind) { place = 'lost'; wrong(`A line that starts with # begins the site, every page or a page.${meant(head.split(' ')[0], ['Site', 'Page'])} For a heading on the page, write - Heading 2: ${head}`); } else if (place === 'site') { if (name) raw.name = name; } else if (place === 'page') {
        page = { id: uid(), name: name || `Page ${raw.pages.length + 1}`, line, text: full.trim(), children: [] };
        const same = raw.pages.find((p) => slug(p.name) === slug(page.name)); if (same) wrong(`There’s already a page called ${same.name}. Each page needs its own name.`);
        raw.pages.push(page);
      }
      continue;
    }
    lastOwner = null;
    const [, space, said] = /^(\s*)(?:[-*•+]|\d+[.)])(?:\s+(.*))?$/.exec(full) || [];
    if (space === undefined) { wrong('Each line starts with - and what it is. If this belongs to the line above, put it on the end of that line.'); continue; }
    if (place === 'lost') continue; // its # line has been pointed out
    const indent = space.replace(/\t/g, '    ').length, what = (said || '').trim(), node = { id: uid(), line, indent };
    let deeper = null; while (stack.length && stack.at(-1).indent > indent) deeper = stack.pop();
    const beside = stack.at(-1)?.indent === indent && stack.pop();
    if (deeper && !beside) { stack.push(node); node.bad = true; wrong('The spaces at the start of this line don’t match any line above it. Use two for each step in.'); continue; }
    const parent = stack.at(-1) || null; stack.push(node);
    if (parent?.bad) { node.bad = true; continue; } // one message is enough
    if (!parent && place !== 'every page') { const done = setting(what, wrong); if (done) { node.bad = done === 'bad'; node.type = 'setting'; continue; } }
    if (parent?.type === 'setting') { node.bad = true; wrong('Nothing goes inside a setting.'); continue; }
    if (place === 'site') { node.bad = true; wrong('Under # Site there’s only style and colours. Parts go under a # Page line.'); continue; }
    const made = part(what, parent, wrong, node); if (!made) { node.bad = true; continue; }
    Object.assign(node, made); lastOwner = node; lineOf.set(node.id, { line, text: full.trim() });
    if (TYPES[node.type].holds) node.children = [];
    if (parent) parent.children.push(node);
    else if (place === 'page') page.children.push(node);
    else if (raw[node.type]) wrong(`There’s already a ${node.type} for every page.`);
    else { raw[node.type] = node; if (node.type === 'footer') node.props.shared = 'yes'; }
  }

  // "- style: Clean": true if it's a setting, 'bad' if it's one with a mistake, or nothing if it's a part
  function setting(what, wrong) {
    const [, key, , value = ''] = /^([a-z ]+?)(\s*:\s*(.*))?$/i.exec(what) || [], name = key && low(key).replace(/^colou?rs?$/, 'colours');
    if (place === 'site' && (name === 'style' || name === 'colours')) {
      if (Object.hasOwn(raw, 'customCss')) { wrong('Put style and colours before CSS.'); return 'bad'; }
      const list = Object.entries(name === 'style' ? STYLES : COLOURS), found = list.find(([id, l]) => [id, low(l.label)].includes(low(value)));
      if (!found) { wrong(`There’s no ${name === 'style' ? 'style' : 'set of colours'} called ${value || 'that'}.${meant(value, list.map(([, l]) => l.label)) || ' ' + oneOf(list.map(([, l]) => l.label))}`); return 'bad'; }
      raw.look[name] = found[0]; return true;
    }
    if (place !== 'page') return null;
    if (['title','not in the menu','file'].includes(name) && Object.hasOwn(page, 'customCss')) { wrong('Put page settings before CSS.'); return 'bad'; }
    if (name === 'title') { page.title = value; return true; }
    if (name === 'not in the menu') { page.menu = false; return true; }
    if (name === 'file') { if (raw.pages.length > 1 && /^[a-z0-9]+(-[a-z0-9]+)*\.html$/.test(value)) page.file = value; else { wrong('A page’s file is like about-us.html, and the first page is always index.html.'); return 'bad'; } return true; }
    return null;
  }

  // One part: its type and settings, or nothing if it has a mistake
  function part(what, parent, wrong, node) {
    if (parent?.type === 'list') return { type: 'item', props: { text: what } };
    const cut = /:(\s|$)/.exec(what);
    let words = cut ? what.slice(cut.index + 1).trim() : '';
    let head = (cut ? what.slice(0, cut.index) : what).trim(), href = '';
    const go = /^(link|button)\s+to\s+(.+)$/i.exec(head); if (go) [, head, href] = go;
    const [first, ...settings] = head.split(/\s*,\s*/).filter(Boolean), lower = low(first || ''), name = Object.keys(NAMES).filter((n) => lower === n || lower.startsWith(n + ' ')).sort((a, b) => b.length - a.length)[0], type = NAMES[name];
    const labels = Object.keys(FORMS).filter((t) => t !== 'item').map((t) => TYPES[t].label);
    if (!type) return wrong(`There’s no part called ${(first || 'that').split(/ to /i)[0].slice(0, 30)}.${meant(first?.split(' ')[0] || '', labels) || meant(first || '', labels) || ' If these are words, start with - Paragraph: or - Heading 2:'}`);
    const { label, fields } = TYPES[type], form = FORMS[type];
    let rest = first.slice(name.length).trim();
    if (type === 'image' && !rest && words) {
      const m = /^([^:,]+)((?:\s*,\s*[^:]+)*):(?:\s*(.*))?$/.exec(words);
      if (m) { rest = m[1].trim(); settings.push(...m[2].split(/\s*,\s*/).filter(Boolean)); words = (m[3] || '').trim(); }
    }
    if (type === 'app' && allowApp) {
      if (place === 'every page' && !parent) return wrong('Only a Navbar and a Footer go under # Every page.');
      const why = whyNot(parent ? parent.type : 'page', type); if (why) return wrong(why);
      let wanted = rest;
      let title = words;
      if (!wanted && title) {
        const m = /^([^:,]+):(?:\s*(.*))?$/.exec(title);
        if (m) { wanted = m[1].trim(); title = (m[2] || '').trim(); }
      }
      const sized = {};
      for (const s of settings) {
        const is = low(s);
        if (is === 'wide') sized.size = 'wide'; else if (is === 'whole page') sized.size = 'whole'; else if (is === 'keep in view') sized.keep = 'yes'; else if (is === 'full screen') sized.fill = 'yes';
        else return wrong(`App has no setting called ${s.slice(0, 30)}. It can have: wide, whole page, keep in view, full screen.`);
        if (parent && is !== 'full screen') return wrong('Only an app straight on the page can have a size or be kept in view.');
      }
      appRefs.push({ id: node.id, slug: slug(wanted), raw: wanted, title, line: node.line, text: what });
      return { type: 'app', props: { app: '', title, ...sized } };
    }
    if (!form) return wrong(`${label} can’t be made from text yet. Leave it out, and add it afterwards.`);
    if (type === 'item') return wrong('A list item is only its words, under a List line.');
    if (type === 'navbar' && place !== 'every page') return wrong('The navbar is on every page, so it goes under # Every page.');
    if (place === 'every page' && !parent && !['navbar', 'footer'].includes(type)) return wrong('Only a Navbar and a Footer go under # Every page.');
    const why = type !== 'navbar' && whyNot(parent ? parent.type : 'page', type); if (why) return wrong(why);
    const props = structuredClone(TYPES[type].start().props); for (const f of fields) if (f.kind === 'anchor' || f.kind === 'tick') props[f.name] = '';
    if (form.words) props[form.words] = words; else if (words) return wrong(type === 'navbar'
      ? 'A navbar makes its own menu from your pages, so leave out the words after it: write - Navbar or - Navbar, site name first.'
      : `A ${label.toLowerCase()} has no words of its own. Put them inside it, such as - Paragraph: ${words.slice(0, 40)}`);
    if (type === 'details' && !words.trim()) return wrong('Give Show more a label after the colon.');
    if (type === 'heading') { if (!/^[123]$/.test(rest)) return wrong('Say which level: Heading 1, 2 or 3.'); props.level = rest; }
    else if (type === 'image') { const p = low(rest).replace(/\.svg$/, ''); if (!Object.hasOwn(PICTURES, p)) return wrong(`${rest ? `There’s no picture called ${rest.slice(0, 30)}.` : 'Say which picture.'}${rest && near(rest, Object.keys(PICTURES)) ? meant(rest, Object.keys(PICTURES)) : ' ' + oneOf(Object.keys(PICTURES))}`); props.picture = p; }
    else if (form.says === 'href') { if (!href) return wrong(`Say where it goes: - ${label} to about.html: ${words || 'About us'}`); props.href = href; links.push({ node, href, page }); }
    else if (rest) return wrong(`I can’t read “${rest.slice(0, 30)}” after ${label}.${parent || !form.words ? '' : ' Put a colon before the words.'}`);
    for (const s of settings) {
      const id = /^id\s+(.+)$/i.exec(s)?.[1], is = SAME[low(s)] || low(s), extra = Object.entries(form.extra || {}).find(([k]) => k === is);
      if (id && hasId(type)) {
        if (id !== slug(id) || /^\d/.test(id)) return wrong(`An id is small letters, numbers and dashes, and starts with a letter: id ${slug(id).replace(/^(?=\d)/, 'section-') || 'prices'}`);
        const there = page && [...walk(page)].find((f) => f.node.props.anchor === id); if (there) return wrong(`The id ${id} is already used on this page, on line ${there.node.line}. Each one can only be used once.`);
        props.anchor = id;
      } else if (id) return wrong(`A ${label.toLowerCase()} can’t have an id. Put it on a heading, or on what it’s in.`);
      else if (extra) props[extra[1][0]] = extra[1][1];
      else if (!USUAL.includes(is)) return wrong(`${label} has no setting called ${s.slice(0, 30)}.${form.extra ? ` It can have: ${Object.keys(form.extra).join(', ')}.` : ''}`);
    }
    if (type === 'image' && !words && !props.decorative) notes.push({ line: node.line, text: what, message: 'This picture has no description for people who can’t see it.' });
    if (RICH.includes(type)) for (const to of linksIn(props.text)) links.push({ node, href: to, page });
    return { type, props };
  }

  if (!raw.pages.length) errors.push({ line: from[0].line, text: from[0].words.trim(), message: 'There are no pages. Start one with a line like # Page Home.' });
  // Rows inside columns: only as deep as the tool itself allows
  for (const p of raw.pages) for (const { node, parent } of walk(p)) if (node.type === 'row' && parent) { const why = cantHold(p, parent, { type: 'row', node }); if (why) errors.push({ ...lineOf.get(node.id), message: why }); }
  if (errors.length) return { project: null, notes, ...(cssReview.length ? { cssReview } : {}), errors: errors.sort((a, b) => a.line - b.line), ...(allowApp ? { appRefs } : {}) };

  raw.pages.forEach((p, i) => { p.file = i ? p.file || fileFor(raw.pages.slice(0, i), p.name) : 'index.html'; p.title ||= i ? p.name : raw.name; });
  const project = readProject(raw), count = (pages) => pages.flatMap((p) => [...walk(p)]).filter((f) => !isShared(f.node) && !(f.parent && isShared(f.parent))).length;
  if (count(raw.pages) !== count(project.pages) || Boolean(raw.navbar) !== Boolean(project.navbar) || Boolean(raw.footer) !== Boolean(project.footer)) throw new Error('Part of the site was left out.'); // a mistake in here, never in the text
  if (cssReview.length) {
    const classes = new Map(project.pages.map(p => [p.id, new Set([...tagsIn(pageHtml(p, project, { preview: true }).lines.map(l => l.text).join('\n'))].flatMap(t => (t.attrs.class || '').split(/\s+/)))]));
    for (const item of cssReview.filter(i => !i.inline)) {
      const used = item.pageId ? classes.get(item.pageId) : new Set([...classes.values()].flatMap(set => [...set]));
      for (const rule of analyzeCss(item.source).rules) {
        for (const c of rule.classes) if (!used?.has(c)) notes.push({
          line: item.line + rule.line - 1, text: '.' + c,
          message: item.scope + ': No starting part uses class ' + c + '. Check whether this is intended.',
        });
      }
    }
  }
  for (const { node, href, page: p } of links) {
    const why = lineOf.has(node.id) && followLink(project, project.pages[raw.pages.indexOf(p)] || project.pages[0], href).why;
    if (why) notes.push({ ...lineOf.get(node.id), message: `This link won’t work yet. ${why}` });
  }
  if (raw.footer) {
    for (const p of raw.pages) {
      for (const own of p.children.filter((n) => n.type === 'footer' && lineOf.has(n.id))) {
        notes.push({ ...lineOf.get(own.id), message: 'This page has its own footer as well as the shared footer under # Every page. Remove one so the page doesn’t end with two footers.' });
      }
    }
  }
  return { project, errors, ...(cssReview.length ? { cssReview } : {}), notes: notes.sort((a, b) => a.line - b.line), ...(allowApp ? { appRefs } : {}) };
}

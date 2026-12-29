// A site's text read back (site-text.js writes it), from a whole reply pasted from an AI chat.
//   readSiteText(text, { base }) -> { project, errors, notes, places }
//     base     the site that's open, when its own text is being changed: what a text can only name (uploads, sounds, My components, app
//              files) comes from it, and every part that's still there keeps its id (site-text-keep.js)
//     places   [{ line, node, page }]   which part each line made
//     errors   [{ line, text, message }]   a line that can't be read: no site is made
//     notes    [{ line, text, message }]   it reads, but look at it: a link that goes nowhere, a picture with no description
// Opening a saved site leaves out what it doesn't know. Here that would lose part of what was asked for without a word, so
// everything is checked first, and what was read is counted against what was made.
import { COLOURS, STYLES } from './looks.js';
import { BEHAVIOURS, BEHAVIOUR_LIST, CHOSEN, CHOSEN_TAKEN, behaviourNamed, chosenAtStart, membersOf } from './behaviours.js';
import { TYPES, whyNot } from './types.js';
import { PICTURES, uploadId, webPictureId } from './pictures.js';
import { VERSION, CLASS_TOKEN, cantHold, fileFor, isShared, readProject, slug, uid, walk } from './tree.js';
import { followLink } from './pages.js';
import { RICH, linksIn } from './markdown.js';
import { FORMS, FORM_BOXES, OWN_LOOK, OWN_NAMES, hasId } from './site-text.js';
import { EVENT_TEXT_NUMBER, isEventLine, readEvents } from './events-text.js';
import { keepEvents, keepFrom } from './site-text-keep.js';
import { connect, readGoogleLink } from './google-form.js';
import { meant, near, oneOf } from './near.js';
import { parseWebImageUrl } from './web-pictures.js';
import { pageHtml } from './generate.js';
import { tagsIn } from './check.js';
import { analyzeCss } from './custom-css.js';
import { talkingApps } from './behaviour-messages.js';
import { NAME, parseWhen, readPlain, valueNamed } from './site-values.js';

export { near };
const low = (s) => s.trim().toLowerCase();
const NAMES = Object.fromEntries(Object.entries(TYPES).map(([type, t]) => [low(t.label), type]));
const USUAL = ['left', 'tops', 'top', 'bullets', 'bullet points']; // the usual ones, if they're written anyway
const SAME = { centered: 'centred', center: 'centred', centre: 'centred', numbered: 'numbers', middle: 'middles', decorative: 'decoration' };

// The part of a reply that's the site, with each line's own number in what was pasted: its code block if it has one
// CSS bodies keep the exact extra indentation, including prefixed empty lines.
const cssHead = /^( *)(?:- css:|@inline-css:)\s*$/i;
const htmlHead = /^( *)- (?:custom )?html:\s*$/i; // HTML is kept exactly too
const isSection = (words) => /^\s*#+\s*(site|every page|page)\b/i.test(words) && !isEventLine(words);
// One row of a table: | a | b |, with \| for a bar and \n for a new line inside a cell
const cells = (row) => row.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\([\\|n])/g, (m, k) => (k === 'n' ? '\n' : k)));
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
  const isStart = l => isSection(l.words);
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
  if (at < 0) return { from: [], after: [], before: [] };
  const taken = new Set(from.slice(at)), before = all.filter((l) => !taken.has(l) && l.words.trim() && !/^\s*(`{3,}|~{3,}|-{3,}|\*{3,}|\/\/)/.test(l.words));
  let end = from.length;
  if (allowApp && !inBlock) {
    const appAt = from.findIndex((l, i) => i > at && /^#\s+App\b/i.test(l.words));
    if (appAt > at) end = appAt;
  }
  const sectionEnd = end;
  if (!inBlock) {
    let last = at;
    for (let i = at; i < end; i++) {
      const words = from[i].words, css = cssHead.exec(words) || htmlHead.exec(words);
      if (css) { const next = cssBody(from.slice(0, end), i, css[1].length).end; last = next - 1; i = last; }
      else if (/^\s*(#|[-*•+]\s|\d+[.)]\s|@(?:classes|inline-css|made-by|from|show when|answers go to|filled in by):|\|)/.test(words)) last = i;
    }
    if (!/^\s*#/.test(from[last].words)) end = last + 1;
  }
  return { from: from.slice(at, end), before, after: inBlock ? [] : from.slice(end, sectionEnd).filter(l => l.words.trim()) };
}

// Each page's event lines, read onto the project. -> what's wrong with them
// @filled in by: the app has to be on the box's page, and send that message
function checkFills(project, page, fills, errors, notes) {
  const talks = talkingApps(project, page);
  for (const { line, text, app, message, options } of fills) {
    const found = talks.find((a) => a.app.slug === app), wrong = (says) => errors.push({ line, text, message: says });
    if (![...walk(page)].some(({ node: n }) => n.type === 'app' && n.props.app === app)) wrong(`There’s no app called ${app} on this page, so it can’t fill this in.${meant(app, [...walk(page)].filter(({ node: n }) => n.type === 'app').map(({ node: n }) => n.props.app))}`);
    else if (!found?.messages.sends.includes(message)) wrong(`The app ${app} doesn’t send ${message}.${meant(message, found?.messages.sends || [])} In the app’s own text, it needs the line - sends to the page: param ${message}`);
    else if (options) {
      const odd = (found.messages.choices[message] || []).filter((v) => !options.some((o) => low(o) === low(v)));
      if (odd.length) notes.push({ line, text, message: `The app can send ${odd.map((v) => `“${v}”`).join(', ')}, which isn’t one of this box’s choices, so it won’t fill it in.` });
    }
  }
}
export function addEvents(project, eventText, notes = []) {
  const errors = [];
  for (const { page: id, rows, fills = [] } of eventText) {
    checkFills(project, project.pages.find((p) => p.id === id), fills, errors, notes);
    const page = project.pages.find((p) => p.id === id), read = readEvents(project, page, rows);
    errors.push(...read.errors); notes.push(...read.notes);
    if (read.errors.length) continue;
    if (read.customCss !== undefined) project.customCss = read.customCss;
    if (read.events.length) page.events = read.events;
  }
  return errors.sort((a, b) => a.line - b.line);
}

export function readSiteText(text, { allowApp = false, base = null } = {}) {
  const errors = [], notes = [], appRefs = [], cssReview = [], { from, after, before } = siteLines(text, { allowApp }), links = [], answersTo = [], lineOf = new Map(), boxLines = new Map();
  const raw = { tool: 'site-builder', version: VERSION, name: 'My site', look: { style: 'clean', colours: 'ocean', own: {} }, navbar: null, footer: null, pages: [],
    ...(base ? { uploads: base.uploads, sounds: base.sounds, components: base.components, apps: base.apps } : {}) };
  if (!from.length) return { project: null, notes, errors: [{ line: 1, text: '', message: 'There’s no site here. It starts with a line like # Site My site, then # Page Home.' }], ...(allowApp ? { appRefs } : {}) };
  // The open site's own text: a slip in # Site must not leave out its look and CSS without a word. (A chat's reply has words around it)
  if (base && before.length) errors.push({ line: before[0].line, text: before[0].words.trim(), message: 'This isn’t in the site yet. The text starts with a line like # Site My site, and everything goes under it.' });
  if (after.length) notes.push({ line: after[0].line, text: after[0].words.trim(), message: 'The words from here on come after the site, so they’re left out. If they belong to its last line, put them on the end of that line.' });
  let place = null, stack = [], page = null;
  let lastOwner = null, inEvents = null; // inEvents: the page's lines from its first event on
  const eventRows = [], behaviourLines = [];
  // What can only be checked once the page has all its parts and its app: its events, and the boxes an app fills in
  const waiting = (p) => { let it = eventRows.find((r) => r.page === p); if (!it) eventRows.push(it = { page: p, rows: [], fills: [] }); return it; };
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
    const full = base ? original.replace(/^\s+/, (lead) => lead.replace(/\u00a0/g, ' ')) : original.replace(/\u00a0/g, ' '); // a chat's odd spaces, but their own are kept
    const wrong = (message, more) => { errors.push({ line, text: full.trim(), message, ...more }); return null; };
    const heading = /^\s*#/.test(full) && full.replace(/^\s*#+\s*/, '').trim();
    if (heading && place === 'page' && page && isEventLine(full)) {
      if (typeof page.html === 'string') { wrong('Events only work on pages made from parts, not on a page of typed HTML.'); continue; }
      if (!inEvents) inEvents = waiting(page);
    } else if (heading && inEvents && (isSection(full) || /^\s*#\s/.test(full))) inEvents = null;
    if (inEvents) { inEvents.rows.push({ line, text: full }); continue; }
    if (/^\s*\/\//.test(full)) { notes.push({ line, text: full.trim(), message: 'Notes aren’t kept in a site’s text, so this one is left out.' }); continue; }
    if (!full.trim() || /^\s*(-{3,}|\*{3,})\s*$/.test(full)) continue;
    const css = cssHead.exec(full);
    const meta = /^( *)@(classes|inline-css|made-by|from):\s*(.*)$/i.exec(full);
    const when = /^( *)@show when:\s*(.*)$/i.exec(full);
    if (when) {
      const check = parseWhen(when[2]);
      if (!lastOwner?.props || lastOwner.bad || when[1].length !== lastOwner.indent + 2) wrong('Put @show when two spaces inside its part, straight under it.');
      else if (!check) wrong('Write what to check, such as @show when: Site.found >= 6');
      else if (!valueNamed(raw, check.name)) wrong('There’s no site value called ' + check.name + '.' + meant(check.name, (raw.values || []).map((v) => v.name)) + ' Add it under # Site: - value ' + check.name + ' = false');
      else if (typeof check.value !== typeof valueNamed(raw, check.name).start) wrong(check.name + ' starts as ' + JSON.stringify(valueNamed(raw, check.name).start) + ', so it can’t be compared with ' + JSON.stringify(check.value) + '.');
      else lastOwner.props.showWhen = check;
      continue;
    }
    const filled = /^( *)@filled in by:\s*(.*)$/i.exec(full);
    if (filled) {
      const box = stack.findLast((n) => n.type === 'field'), [, app, message] = /^(?:param\s+)?([a-z0-9]+(?:-[a-z0-9]+)*)\.([A-Za-z][A-Za-z0-9_]{0,31})$/.exec(filled[2].trim()) || [];
      if (!box || filled[1].length !== box.indent + 2) { if (!stack.some((n) => n.bad)) wrong('Put @filled in by two spaces inside a form’s box, straight under it.'); }
      else if (!app) wrong('Write the app and what it sends, such as @filled in by: class-finder.classChosen');
      else { box.field.from = { app, message }; waiting(page).fills.push({ line, text: full.trim(), app, message, ...(box.field.options ? { options: box.field.options } : {}) }); }
      continue;
    }
    const sends = /^( *)@answers go to:\s*(.*)$/i.exec(full);
    if (sends) {
      if (lastOwner?.type !== 'form' || lastOwner.bad || sends[1].length !== lastOwner.indent + 2) wrong('Put @answers go to two spaces inside a Form, straight under it.');
      else answersTo.push({ node: lastOwner, link: sends[2], line, text: full.trim() });
      continue;
    }
    const typed = htmlHead.exec(full), row = /^( *)\|/.exec(full);
    const listItem = (css || typed) && stack.findLast(n => n.indent < (css || typed)[1].length)?.type === 'list';
    if (typed && /- html:/i.test(full) && !listItem && !typed[1]) { // a page typed by hand
      const block = cssBody(from, i, 0); i = block.end - 1;
      if (!base) wrong('A page of typed HTML can’t be made from text yet.');
      else if (place !== 'page' || page.children.length || Object.hasOwn(page, 'html')) wrong('Put - html: under # Page, after its settings, on a page with no parts.');
      else page.html = block.body.map((l) => l.words).join('\n');
      continue;
    }
    if (row) {
      if (lastOwner?.type !== 'table' || lastOwner.bad) { wrong('Rows like | a | b | go under a - Table line, two spaces in.'); continue; }
      const list = cells(full), { props } = lastOwner;
      if (list.every((c) => /^:?-{2,}:?$/.test(c))) continue; // |---|---|, as some write under the first row
      if (!props.headers.length) { if (list.length > 12) wrong('A table can have up to 12 columns.'); else props.headers = list; }
      else if (list.length > props.headers.length) wrong(`This row has ${list.length} columns, and the first row has ${props.headers.length}.`);
      else if (props.rows.length === 50) wrong('A table can have up to 50 rows, and its first row.');
      else props.rows.push(list);
      continue;
    }
    if (css && !listItem || meta) {
      const inline = Boolean(meta), indent = (css || meta)[1].length;
      const isClasses = meta && low(meta[2]) === 'classes', credit = { 'made-by': 'creditBy', from: 'creditFrom' }[meta && low(meta[2])];
      if (credit) {
        if (lastOwner?.type !== 'image' || indent !== lastOwner.indent + 2) wrong('@made-by and @from go two spaces inside an Image, straight under it.');
        else lastOwner.props[credit] = meta[3].trim();
        continue;
      }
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
        const same = !base && raw.pages.find((p) => slug(p.name) === slug(page.name)); if (same) wrong(`There’s already a page called ${same.name}. Each page needs its own name.`);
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
    if (!parent && place !== 'every page') { const done = setting(what, wrong, line, full); if (done) { node.bad = done === 'bad'; node.type = 'setting'; continue; } }
    if (parent?.type === 'field' && parent.field.options) {
      node.type = 'option';
      if (!what) wrong('Write the words of this choice.');
      else if (parent.field.options.some((o) => low(o) === low(what))) wrong(`The choice ${what.slice(0, 40)} is here twice.`);
      else if (parent.field.options.length === 30) wrong('A box can have up to 30 choices.');
      else parent.field.options.push(what);
      continue;
    }
    if (parent?.type === 'option') { node.bad = true; wrong('Nothing goes inside a choice.'); continue; }
    if (parent?.type === 'field') { node.bad = true; wrong('Nothing goes inside a form’s box.'); continue; }
    if (parent?.type === 'setting') { node.bad = true; wrong('Nothing goes inside a setting.'); continue; }
    if (place === 'site') { node.bad = true; wrong('Under # Site there’s only style and colours. Parts go under a # Page line.'); continue; }
    if (page && typeof page.html === 'string') { node.bad = true; wrong('This page is typed HTML, so it has no parts. Put this in its HTML.'); continue; }
    if (typed && !listItem) node.body = cssBody(from, i, typed[1].length);
    const made = part(what, parent, wrong, node); if (node.body) { i = node.body.end - 1; delete node.body; } if (!made) { node.bad = true; continue; }
    Object.assign(node, made); if (node.type === 'field') continue;
    lastOwner = node; lineOf.set(node.id, { line, text: full.trim() });
    if (TYPES[node.type].holds) node.children = [];
    if (parent) parent.children.push(node);
    else if (place === 'page') page.children.push(node);
    else if (raw[node.type]) wrong(`There’s already a ${node.type} for every page.`);
    else { raw[node.type] = node; if (node.type === 'footer') node.props.shared = 'yes'; }
  }

  // "- style: Clean": true if it's a setting, 'bad' if it's one with a mistake, or nothing if it's a part
  function setting(what, wrong, line, full) {
    const [, key, , value = ''] = /^([a-z ]+?)(\s*:\s*(.*))?$/i.exec(what) || [], name = key && low(key).replace(/^colou?rs?$/, 'colours');
    if (place === 'site' && (name === 'style' || name === 'colours')) {
      if (Object.hasOwn(raw, 'customCss')) { wrong('Put style and colours before CSS.'); return 'bad'; }
      const list = Object.entries(name === 'style' ? STYLES : COLOURS), found = list.find(([id, l]) => [id, low(l.label)].includes(low(value)));
      if (!found) { wrong(`There’s no ${name === 'style' ? 'style' : 'set of colours'} called ${value || 'that'}.${meant(value, list.map(([, l]) => l.label)) || ' ' + oneOf(list.map(([, l]) => l.label))}`); return 'bad'; }
      raw.look[name] = found[0]; return true;
    }
    const own = place === 'site' && /^value\s+(\S+)\s*=\s*(.+?)(\s*\(remembered\))?$/i.exec(what);
    if (own) {
      const start = readPlain(own[2]);
      if (!NAME.test(own[1])) { wrong('A value’s name is one word: letters and numbers, starting with a letter.'); return 'bad'; }
      if (start === undefined) { wrong('A value starts as true, false, a number or words in quotes: - value ' + own[1] + ' = "red"'); return 'bad'; }
      if (valueNamed(raw, own[1])) { wrong('There’s already a value called ' + own[1] + '.'); return 'bad'; }
      raw.values = [...(raw.values || []), { name: own[1], start, ...(own[3] ? { keep: true } : {}) }]; raw.valuesKey = base?.valuesKey;
      return true;
    }
    if (place === 'site' && name === 'event text') {
      if (!/^v?\d+$/i.test(value)) { wrong(`This is the version of the rules for events: - event text: ${EVENT_TEXT_NUMBER}`); return 'bad'; }
      if (Number(value.replace(/^v/i, '')) > EVENT_TEXT_NUMBER) { wrong(`This text is from a newer Site Builder (event text ${value}; this one reads up to ${EVENT_TEXT_NUMBER}). Reload the page to get the newest one.`); return 'bad'; }
      return true;
    }
    const look = place === 'site' && Object.keys(OWN_LOOK).find((k) => k === low(key || '').replace('color', 'colour'));
    if (look) {
      if (Object.hasOwn(raw, 'customCss')) { wrong('Put the look before CSS.'); return 'bad'; }
      const names = OWN_NAMES[look], found = names ? Object.keys(names).find((id) => [id, low(names[id][0])].includes(low(value))) : /^#[0-9a-f]{6}$/i.test(value) && value;
      if (!found) { wrong(names ? `There are no ${look} called ${value || 'that'}. ${oneOf(Object.values(names).map(([l]) => l))}` : `Write the ${look} as # and six numbers or letters, such as - ${look}: #1f4e5f`); return 'bad'; }
      raw.look.own[OWN_LOOK[look]] = found; return true;
    }
    const onClass = /^class\s+(.+?)\s*:\s*behaviours?\s+(.+)$/i.exec(what);
    if (onClass) {
      const list = BEHAVIOUR_LIST.map((b) => b.name), found = behaviourNamed(onClass[2]), cls = onClass[1].replace(/^\./, '');
      if (place !== 'page') { wrong('Put a class’s behaviour under # Page, before its parts.'); return 'bad'; }
      if (page.children.length || Object.hasOwn(page, 'customCss')) { wrong('Put a class’s behaviour after the page’s title, before its CSS and its parts.'); return 'bad'; }
      if (!CLASS_TOKEN.test(cls)) { wrong('Write one class name, without a dot or spaces, such as - class questions: behaviour OnlyOneOpen'); return 'bad'; }
      if (!found) { wrong(`There’s no behaviour called ${onClass[2]}.${meant(onClass[2], list) || ` ${list.length > 1 ? oneOf(list) : `Site Builder has ${list[0]}.`}`}`); return 'bad'; }
      if (found.id === 'oneChosen' && cls === CHOSEN) { wrong(CHOSEN_TAKEN); return 'bad'; }
      if ((page.behaviours || []).some((b) => b.id === found.id && b.class === cls)) { wrong(`Class ${cls} already has ${found.name}.`); return 'bad'; }
      (page.behaviours ||= []).push({ id: found.id, class: cls }); behaviourLines.push({ page, line, text: full.trim(), b: page.behaviours.at(-1) });
      return true;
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
    if (parent?.type === 'form') {
      const [, box, label = ''] = /^([^:]+?)\s*(?::\s*(.*))?$/.exec(what) || [], names = Object.values(FORM_BOXES), kind = Object.keys(FORM_BOXES).find((k) => low(FORM_BOXES[k]) === low(box || ''));
      if (!kind) return wrong(`There’s no box called ${(box || 'that').slice(0, 30)}.${meant(box || '', names) || ` ${oneOf(names)} Then a colon and its label, such as - Email: Your email`}`);
      if (parent.props.fields.length === 20) return wrong('A form can have up to 20 boxes.');
      const field = { label, kind, ...(kind === 'choice' ? { options: [] } : {}) };
      parent.props.fields.push(field); boxLines.set(field, node.line);
      return { type: 'field', field };
    }
    const cut = /:(\s|$)/.exec(what);
    let words = cut ? what.slice(cut.index + 1).trim() : '';
    let head = (cut ? what.slice(0, cut.index) : what).trim(), href = null, web = '';
    if (base) head = head.replace(/^(image)\s+(https?:\/\/\S+?)(?=,\s|$)/i, (m, name, url) => { web = url; return name + ' web'; }); // an address can have commas in it
    const go = /^(link|button)\s+to\s+(.+)$/i.exec(head); if (go) { [, head, href] = go; if (href === '""') href = ''; }
    const [first, ...settings] = head.split(/\s*,\s*/).filter(Boolean), lower = low(first || ''), name = Object.keys(NAMES).filter((n) => lower === n || lower.startsWith(n + ' ')).sort((a, b) => b.length - a.length)[0], type = NAMES[name];
    const labels = Object.keys(FORMS).filter((t) => t !== 'item').map((t) => TYPES[t].label);
    if (!type) return wrong(`There’s no part called ${(first || 'that').split(/ to /i)[0].slice(0, 30)}.${meant(first?.split(' ')[0] || '', labels) || meant(first || '', labels) || ' If these are words, start with - Paragraph: or - Heading 2:'}`);
    const { label, fields } = TYPES[type], form = FORMS[type];
    let rest = first.slice(name.length).trim();
    if (type === 'image' && !rest && words) {
      const m = /^([^:,]+)((?:\s*,\s*[^:]+)*):(?:\s*(.*))?$/.exec(words);
      if (m) { rest = m[1].trim(); settings.push(...m[2].split(/\s*,\s*/).filter(Boolean)); words = (m[3] || '').trim(); }
    }
    if (type === 'app' && (allowApp || base)) {
      if (place === 'every page' && !parent) return wrong('Only a Navbar and a Footer go under # Every page.');
      const why = whyNot(parent ? parent.type : 'page', type); if (why) return wrong(why);
      let wanted = rest;
      let title = words;
      if (!wanted && title && !base) {
        const m = /^([^:,]+):(?:\s*(.*))?$/.exec(title);
        if (m) { wanted = m[1].trim(); title = (m[2] || '').trim(); }
      }
      const sized = {};
      for (const s of settings) {
        const is = low(s);
        if (is === 'wide') sized.size = 'wide'; else if (is === 'whole page') sized.size = 'whole'; else if (is === 'keep in view') sized.keep = 'yes'; else if (is === 'full screen') sized.fill = 'yes';
        else return wrong(`App has no setting called ${s.slice(0, 30)}. It can have: wide, whole page, keep in view, full screen.`);
        const idless = /^id\s/i.test(s); if (idless) return wrong('An app doesn’t need an id: events use its name.');
        if (parent && is !== 'full screen') return wrong('Only an app straight on the page can have a size or be kept in view.');
      }
      const there = base && wanted && (base.apps || []).find((a) => a.slug === slug(wanted));
      if (base && wanted && !there) return wrong(`There’s no app called ${wanted} in this site.${meant(wanted, (base.apps || []).map((a) => a.slug)) || ((base.apps || []).length ? ' ' + oneOf(base.apps.map((a) => a.slug)) : ' Add an App part first, and choose its file.')}`);
      if (base) return { type: 'app', props: { app: there?.slug || '', title, ...sized } };
      appRefs.push({ id: node.id, slug: slug(wanted), raw: wanted, title, line: node.line, text: what });
      return { type: 'app', props: { app: '', title, ...sized } };
    }
    if (type === 'app') return wrong('This line puts an app on the page. Keep it, tick Include an app, and give the app’s own text too. It starts with # App.');
    if (!form || (type === 'html' && !base)) return wrong(`${label} can’t be made from text yet. Leave it out, and add it afterwards.`);
    if (type === 'item') return wrong('A list item is only its words, under a List line.');
    if (type === 'navbar' && place !== 'every page') return wrong('The navbar is on every page, so it goes under # Every page.');
    if (place === 'every page' && !parent && !['navbar', 'footer'].includes(type)) return wrong('Only a Navbar and a Footer go under # Every page.');
    const why = type !== 'navbar' && whyNot(parent ? parent.type : 'page', type); if (why) return wrong(why);
    const props = structuredClone(TYPES[type].start().props); for (const f of fields) if (f.kind === 'anchor' || f.kind === 'tick') props[f.name] = '';
    if (form.words) props[form.words] = words || (type === 'form' && !base ? 'Send' : ''); else if (words && type === 'html') return wrong('Put the HTML on the lines below, two more spaces in.'); else if (words) return wrong(type === 'navbar'
      ? 'A navbar makes its own menu from your pages, so leave out the words after it: write - Navbar or - Navbar, site name first.'
      : `A ${label.toLowerCase()} has no words of its own. Put them inside it, such as - Paragraph: ${words.slice(0, 40)}`);
    if (type === 'details' && !words.trim()) return wrong('Give Show more a label after the colon.');
    if (type === 'heading') { if (!/^[123]$/.test(rest)) return wrong('Say which level: Heading 1, 2 or 3.'); props.level = rest; }
    else if (type === 'html') { if (!node.body) return wrong('Write - Custom HTML: and put the HTML on the lines below, two more spaces in.'); props.html = node.body.body.map((l) => l.words).join('\n'); }
    else if (type === 'table') { props.headers = []; props.rows = []; }
    else if (type === 'form') props.fields = [];
    else if (web) { if (!parseWebImageUrl(web).ok) return wrong('That address isn’t one for a picture: it starts with https:// and goes straight to the picture.'); props.picture = webPictureId(web); }
    else if (type === 'image' && base?.uploads?.some((u) => u.file === low(rest))) props.picture = uploadId(low(rest));
    else if (type === 'image' && (/\.(png|jpe?g|gif|webp)$/i.test(rest) || (base && !rest && words))) { // a picture still to add: the Text tab lists these, each with its description
      const like = rest && meant(rest, (base?.uploads || []).map((u) => u.file));
      return wrong(rest ? `There’s no picture called ${rest.slice(0, 60)} in this site.${like || ' Upload it first, or use one of these: ' + Object.keys(PICTURES).join(', ') + '.'}` : `This needs a picture: ${words}`, base && !like ? { picture: rest, alt: words } : {});
    }
    else if (type === 'image') { const p = low(rest).replace(/\.svg$/, ''); if (!Object.hasOwn(PICTURES, p)) return wrong(`${rest ? `There’s no picture called ${rest.slice(0, 30)}.` : 'Say which picture.'}${rest && near(rest, Object.keys(PICTURES)) ? meant(rest, Object.keys(PICTURES)) : ' ' + oneOf(Object.keys(PICTURES))}`); props.picture = p; }
    else if (form.says === 'href') { if (href === null || (!href && !base)) return wrong(`Say where it goes: - ${label} to about.html: ${words || 'About us'}`); props.href = href; if (href) links.push({ node, href, page }); }
    else if (rest) return wrong(`I can’t read “${rest.slice(0, 30)}” after ${label}.${parent || !form.words ? '' : ' Put a colon before the words.'}`);
    for (const s of settings) {
      const mine = /^component\s+(\S+)$/i.exec(s)?.[1];
      if (mine) {
        const c = (base?.components || []).find((x) => x.className === mine && x.baseType === type);
        if (!c) return wrong(`There’s no My component called ${mine} for a ${label.toLowerCase()} in this site.${meant(mine, (base?.components || []).filter((x) => x.baseType === type).map((x) => x.className))}`);
        props.component = c.id; continue;
      }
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

  for (const { node, link, line, text } of answersTo) try { const to = readGoogleLink(link, node.props.fields); connect(node.props, to.google, to.entries); } catch (e) { errors.push({ line, text, message: e.message.replace(/ \(step 3\)/, '') }); }
  if (!raw.pages.length) errors.push({ line: from[0].line, text: from[0].words.trim(), message: 'There are no pages. Start one with a line like # Page Home.' });
  for (const { node } of [...raw.pages, { children: [raw.footer].filter(Boolean) }].flatMap((p) => [...walk(p)])) {
    if (node.type === 'table' && !node.props.headers.length) errors.push({ ...lineOf.get(node.id), message: 'A table needs its rows on the lines below, two spaces in: | Day | Activity |' });
    if (node.type === 'form') for (const f of node.props.fields) if (f.options && !f.options.length) errors.push({ line: boxLines.get(f), text: `- Choices: ${f.label}`, message: 'Choices needs what people can pick on the lines below, two more spaces in: - Yes' });
    if (node.type === 'form' && !node.props.fields.length) errors.push({ ...lineOf.get(node.id), message: 'A form needs its boxes on the lines below, two spaces in: - Short text: Your name' });
  }
  // Rows inside columns: only as deep as the tool itself allows
  for (const p of raw.pages) for (const { node, parent } of walk(p)) if (parent && (node.type === 'row' || parent.type === 'container') && node.type !== 'container') { const why = cantHold(p, parent, { type: node.type, node }); if (why) errors.push({ ...lineOf.get(node.id), message: why }); }
  if (errors.length) return { project: null, notes, ...(cssReview.length ? { cssReview } : {}), errors: errors.sort((a, b) => a.line - b.line), ...(allowApp ? { appRefs } : {}) };

  raw.pages.forEach((p, i) => { p.file = i ? p.file || fileFor(raw.pages.slice(0, i), p.name) : 'index.html'; if (!base || p.title === undefined) p.title ||= i ? p.name : raw.name; });
  const project = readProject(raw), count = (pages) => pages.flatMap((p) => [...walk(p)]).filter((f) => !isShared(f.node) && !(f.parent && isShared(f.parent))).length;
  if (count(raw.pages) !== count(project.pages) || Boolean(raw.navbar) !== Boolean(project.navbar) || Boolean(raw.footer) !== Boolean(project.footer)) throw new Error('Part of the site was left out.'); // a mistake in here, never in the text
  // Which part each line made, now that the parts have their own ids for good
  const own = (p) => [...walk(p)].filter((f) => !isShared(f.node) && !(f.parent && isShared(f.parent))).map((f) => f.node), all = (n) => (n ? [n, ...[...walk(n)].map((f) => f.node)] : []);
  const parts = [[raw.navbar, project.navbar], [raw.footer, project.footer]].flatMap(([a, b]) => all(a).map((n, i) => [n, all(b)[i], null]))
    .concat(raw.pages.flatMap((p, i) => own(p).map((n, j) => [n, own(project.pages[i])[j], project.pages[i]])));
  if (base) keepFrom(base, project);
  const places = parts.map(([n, made, p]) => ({ line: n.line, node: made.id, page: p?.id ?? null }));
  raw.pages.forEach((p, i) => places.push({ line: p.line, node: null, page: project.pages[i].id }));
  places.sort((a, b) => a.line - b.line);
  // Events come last, as they name the parts. With an app still to come in the same reply, they wait for it (site-app-ai.js)
  const eventText = eventRows.map(({ page: p, rows, fills }) => ({ page: project.pages[raw.pages.indexOf(p)].id, rows, ...(fills.length ? { fills } : {}) }));
  if (base || !allowApp) {
    const wrong = addEvents(project, eventText, notes);
    if (wrong.length) return { project: null, notes, errors: wrong, ...(cssReview.length ? { cssReview } : {}), ...(allowApp ? { appRefs } : {}) };
    if (base) keepEvents(base, project);
  }
  for (const { page: p, b, line, text: said } of behaviourLines) {
    const in_ = membersOf(project.pages[raw.pages.indexOf(p)], b), { label } = BEHAVIOURS[b.id], kind = TYPES[BEHAVIOURS[b.id].suits[0]].label;
    if (in_.length < 2) notes.push({ line, text: said, message: `${label} needs at least two ${kind} parts with @classes: ${b.class}, and this page has ${in_.length || 'none'}.` });
    else if (in_.filter((n) => n.props.open === 'yes').length > 1) notes.push({ line, text: said, message: `Only one ${kind} in class ${b.class} can start open, so it’s the first one.` });
    else if (b.id === 'oneChosen' && chosenAtStart(project.pages[raw.pages.indexOf(p)], b).length > 1) notes.push({ line, text: said, message: `Only one ${kind} in class ${b.class} can start chosen, so it’s the first one.` });
  }
  if (cssReview.length) {
    const classes = new Map(project.pages.map(p => [p.id, new Set([...tagsIn(pageHtml(p, project, { preview: true }).lines.map(l => l.text).join('\n'))].flatMap(t => (t.attrs.class || '').split(/\s+/)))]));
    // A class the page's events add isn't on any part yet, so its rule is no mistake
    const later = new Set(eventRows.flatMap(({ rows }) => rows.flatMap(r => [...r.text.matchAll(/\bclass\s+([A-Za-z_][\w-]*)/g)].map(m => m[1]))));
    if (behaviourLines.some(({ b }) => b.id === 'oneChosen')) later.add(CHOSEN);
    for (const item of cssReview.filter(i => !i.inline)) {
      const used = item.pageId ? classes.get(item.pageId) : new Set([...classes.values()].flatMap(set => [...set]));
      for (const rule of analyzeCss(item.source).rules) {
        for (const c of rule.classes) if (!used?.has(c) && !later.has(c)) notes.push({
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
  return { project, errors, places, ...(cssReview.length ? { cssReview } : {}), ...(allowApp && !base && eventText.length ? { eventText } : {}), notes: notes.sort((a, b) => a.line - b.line), ...(allowApp ? { appRefs } : {}) };
}

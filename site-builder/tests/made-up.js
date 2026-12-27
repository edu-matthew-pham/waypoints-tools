// Made-up sites and slips for the tests of a site as text. The same number always makes the same one, so a failure can be made again.
import { TYPES } from '../src/core/types.js';
import { resolvePageEvents } from '../src/core/behaviour.js';
import { add, fileFor, linkShared, newProject, packed, readProject, walk } from '../src/core/tree.js';

export function luck(seed) { // the same run of numbers from the same start (mulberry32)
  let s = seed >>> 0;
  const next = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { chance: (p) => next() < p, pick: (list) => list[Math.floor(next() * list.length)], below: (n) => Math.floor(next() * n) };
}

// Words that look like the text's own marks, so they have to be told apart
const WORDS = ['Hi', 'a: b', '- x', '# y', '"q"', '**b** [l](a.html)', 'x, id z', '//n', 'a | b', '@classes: x', 'css:', '| r |', '```', '---', '1. one', 'full screen', '“s”', 'Row', 'é\u00a0f', ''];
const LINKS = ['', '#a', 'https://a.b/c,d:e', 'x y'], HTML = ['', '<p>a</p>\n\n  b', '# x\n- y\n\n', '@classes: q'], CSS = ['color: red;', '', 'a: b;\n\n  c: d;'];
const VALUES = ['easy', 'a, "b" = c', 3, '', 'param x'], COLOURS = ['gold', 'rgb(1, 2, 3)', '#abc'], APP = 'data:application/json;base64,e30=';

export function madeUpSite(seed) {
  const { chance, pick, below } = luck(seed), p = newProject(); let n = 0;
  p.apps = [{ slug: 'kite-maker', name: 'Kite maker', device: 'web', data: APP, messages: { sends: ['level', 'mood'], listens: ['colour', 'speed'] } }, { slug: 'quiet', name: 'Quiet', device: 'phone', data: APP }];
  for (let i = below(3); i > 0; i--) { const name = 'P' + i + pick(['', ' x', ' clicked', ': y']); p.pages.push({ id: 'page' + i, name, file: fileFor(p.pages, name), title: pick(WORDS), children: [] }); }
  for (const page of p.pages) for (let i = 0; i < 12; i++) {
    const all = [...walk(page)].map((f) => f.node), node = add(page, chance(0.6) && all.length ? pick(all).id : null, pick(Object.keys(TYPES)));
    if (!node) continue;
    n++;
    for (const f of TYPES[node.type].fields) {
      if (['text', 'long'].includes(f.kind) && f.name !== 'label') node.props[f.name] = pick(WORDS);
      if (f.kind === 'choice') node.props[f.name] = pick(f.options)[0];
      if (f.kind === 'tick') node.props[f.name] = pick(['', 'yes']);
      if (f.kind === 'link') node.props[f.name] = pick(LINKS);
      if (f.kind === 'html') node.props.html = pick(HTML);
    }
    if (node.type === 'app') node.props.app = pick(['kite-maker', 'kite-maker', 'quiet', '']);
    if (node.props.anchor !== undefined && (chance(0.5) || node.type === 'actionButton')) node.props.anchor = 'part-' + n;
    if (node.type !== 'html') { if (chance(0.2)) node.props.classes = ['kind-' + (i % 4)]; if (chance(0.1)) node.props.inlineCss = pick(CSS); }
  }
  linkShared(p);
  p.customCss = '.chosen { background: var(--chosen-background, #fff); }';
  const site = readProject(packed(p)); site.pages.forEach((page, i) => addEvents(site, page, luck(seed * 31 + i)));
  return readProject(packed(site));
}

// Events that work: each is kept only if Behaviour finds nothing wrong with it beside the others
function addEvents(site, page, { chance, pick, below }) {
  const nodes = [...walk(page)].map((f) => f.node), named = nodes.filter((x) => x.props.anchor), buttons = named.filter((x) => x.type === 'actionButton'), apps = nodes.filter((x) => x.type === 'app' && x.props.app === 'kite-maker'), sections = named.filter((x) => ['container', 'section', 'hero'].includes(x.type));
  const classes = [...new Set(nodes.flatMap((x) => x.props.classes || []))], groups = [...new Set(buttons.flatMap((x) => x.props.classes || []))];
  if (!buttons.length && !apps.length) return;
  const where = () => (!classes.length || chance(0.5) ? { kind: 'part', value: pick(named.length ? named : nodes).id } : { kind: 'class', value: pick(classes) });
  const starts = [...(buttons.length ? [() => ({ type: 'pressed', target: pick(buttons).id })] : []), ...(groups.length ? [() => ({ type: 'pressedAny', target: pick(groups) })] : []), ...(apps.length ? [() => ({ type: 'appSends', target: pick(apps).id, message: pick(['level', 'mood']) })] : [])];
  const action = (start) => pick([
    () => ({ type: 'changeClass', operation: pick(['add', 'remove', 'toggle']), stateClass: pick(['on', 'big bold']), target: where() }),
    () => ({ type: 'changeClass', operation: 'clear', target: where() }),
    () => ({ type: 'classStyle', target: { kind: 'class', value: 'chosen' }, property: 'background', value: pick(COLOURS) }),
    () => (start.type === 'pressed' ? null : { type: 'classStyle', target: { kind: 'class', value: 'chosen' }, property: 'background', choices: [['easy', pick(COLOURS)], ['a, "b"', pick(COLOURS)]] }),
    () => (start.type === 'pressed' ? null : { type: 'changeClass', operation: 'match', stateClass: 'chosen', choices: [['Red', where()], ['Blue, "or" = green', where()]] }),
    () => (apps.length ? { type: 'send', target: pick(apps).id, message: pick(['colour', 'speed']), ...(start.type === 'pressed' || chance(0.5) ? { value: pick(VALUES) } : {}) } : null),
    () => (sections.length ? { type: 'disclosure', target: pick(sections).id, startOpen: chance(0.5), name: 'Menu' } : null),
  ])();
  for (let i = 0; i < 12; i++) {
    const start = pick(starts)(), before = page.events, row = { id: `event-${i}`, else: false, conds: [start], actions: Array.from({ length: 1 + below(3) }, () => action(start)).filter(Boolean), children: [] };
    page.events = [...(before || []), row]; let fine; try { fine = resolvePageEvents(site, page).every((r) => !r.errors.length); } catch { fine = false; }
    if (!fine) { if (before) page.events = before; else delete page.events; }
  }
}

// One to three slips in a text, of the kinds people make: a line left out, twice, moved, pushed in or out, or cut short, and wrong letters
export function slip(text, { chance, pick, below }) {
  const lines = text.split('\n'), marks = [':', ',', '"', '-', '#', '|', '=', '.', ' ', '(', '@', '\t', '”', '\\', '{', '0', 'é'];
  for (let i = 1 + below(3); i > 0; i--) {
    const at = below(lines.length), line = lines[at] ?? '', c = below(line.length + 1), words = line.split(' ');
    pick([
      () => lines.splice(at, 1), () => lines.splice(at, 0, line), () => lines.splice(below(lines.length), 0, ...lines.splice(at, 1 + below(4))),
      () => { lines[at] = '  ' + line; }, () => { lines[at] = line.replace(/^ {1,2}/, ''); }, () => { lines[at] = line.slice(0, c); }, () => { lines[at] = line.slice(0, c) + '\n' + line.slice(c); },
      () => { lines[at] = line.slice(0, c) + pick(marks) + line.slice(c); }, () => { lines[at] = line.slice(0, c) + line.slice(c + 1); }, () => { lines[at] = line.slice(0, c) + line.slice(c, c + 2).split('').reverse().join('') + line.slice(c + 2); },
      () => { words.splice(below(words.length), 1); lines[at] = words.join(' '); }, () => { words[below(words.length)] = pick(lines).trim().split(' ')[0]; lines[at] = words.join(' '); },
      () => { lines[at] = chance(0.5) ? line.toUpperCase() : line.toLowerCase(); }, () => { lines.length = Math.max(1, at); }, () => { lines[at] = pick(['constructor', '- __proto__: x', '## toString clicked', '- hasOwnProperty', '@valueOf: 1', '# Page', '- App', '- Match', '## clicked', '```']); },
    ])();
  }
  return lines.join('\n');
}

// Plan an app with an AI before it's built (2.64.0, plans/design-first-plan.md). The AI writes a plan as a few plain lines, App
// Builder draws it, makes real starter screens from it, and later checks the finished app against it. Pure, no DOM.
//
//   # Plan Set lists
//   - For: a school band that keeps a list of songs for each rehearsal
//   ## Screen Rehearsals
//   - List rehearsals: day, place
//   - Tap a rehearsal: goes to Set list
//   ## Saved
//   - rehearsals: day, place
//     - Tue 9 Feb, Music room
//
// readPlan(text) -> { name, about, screens: [{ name, items: [{ kind, name, note, go, save: [], remove: [] }] }], saved: [{ name, columns, rows }] }
// An AI's reply is never exact, so names are matched whatever their capitals and spaces, and a line that isn't one of the kinds is
// shown as words. Nothing here can fail to read: what's odd shows up in the picture and in planGaps.
import { screenMap } from './map.js';
import { sharedEventsFor } from './shared.js';
import { menuScreens } from './every-screen.js';
import { functionsOf, findFunction } from './functions.js';
import { DEVICES, THEMES } from './project.js';
import { EVENT_TEXT_NUMBER } from './event-text.js';
import { FUNCTION_NAMES } from '../../../event-core/expr.js';

export const PLAN_KINDS = ['list', 'button', 'tap', 'box', 'choice', 'words'];
const PLAN_LINE = /^[ \t]*#[ \t]+Plan\b/im;
const LONGEST = 20000;
const key = (s) => String(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const same = (a, b) => key(a) === key(b);
const listed = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const bare = (s) => s.replace(/\*\*|__|`/g, '').trim();
const screenName = (s) => bare(s).replace(/^["“]|["”]$/g, '').replace(/^(the|a) (?=.* (screen|page)$)/i, '').replace(/\s+(screen|page)$/i, '').replace(/[.;]+$/, '').trim();

// A reply can have the plan in a code block, with a flow chart in another. An app in it wins: that's the next step
export function planIn(raw) {
  const src = String(raw ?? '').replace(/\r\n?/g, '\n');
  if (!PLAN_LINE.test(src) || /^[ \t]*#[ \t]+App\b/im.test(src)) return null;
  const blocks = [...src.matchAll(/^[ \t]*```[^\n]*\n([\s\S]*?)^[ \t]*```/gm)].map((m) => m[1]).filter((b) => PLAN_LINE.test(b));
  const text = blocks.length ? blocks.at(-1) : src.slice(src.search(PLAN_LINE)).split(/^[ \t]*```/m)[0];
  return text.trim().slice(0, LONGEST);
}

export function readPlan(text) {
  const plan = { name: 'My app', about: '', screens: [], saved: [] };
  let at = null, table = null;
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const line = bare(raw); let m;
    if ((m = line.match(/^#+\s*Plan\b\s*[:–-]?\s*(.*)$/i))) { if (m[1]) plan.name = m[1].trim(); at = 'top'; continue; }
    if ((m = line.match(/^#+\s*(?:Screen|Page)\b\s*[:–-]?\s*(.+)$/i))) {
      const name = screenName(m[1]);
      at = plan.screens.find((s) => same(s.name, name)); // the same screen twice is one screen
      if (!at) plan.screens.push(at = { name, items: [] });
      continue;
    }
    if (/^#+\s*Saved\b/i.test(line)) { at = 'saved'; table = null; continue; }
    if (/^#/.test(line)) { at = null; continue; }
    if (!at || !(m = line.match(/^[-*•]\s+(.+)$/))) continue;
    const [, said] = m, colon = said.indexOf(':');
    const before = (colon < 0 ? said : said.slice(0, colon)).trim(), after = colon < 0 ? '' : said.slice(colon + 1).trim();
    if (at === 'top') { if (/^(for|about)$/i.test(before)) plan.about = after; continue; }
    if (at === 'saved') {
      if (table && /^\s+/.test(raw) && raw.search(/\S/) > table.indent) { const row = said.split(',').map((x) => x.trim()); if (row.some(Boolean)) table.rows.push(row); continue; }
      table = plan.saved.find((t) => same(t.name, before)) || null;
      if (!table) plan.saved.push(table = { name: before, columns: [], rows: [] });
      Object.defineProperty(table, 'indent', { value: raw.search(/\S/), configurable: true, enumerable: false });
      for (const c of listed(after)) if (!table.columns.some((x) => same(x, c))) table.columns.push(c);
      continue;
    }
    at.items.push(itemOf(before, after));
  }
  // a list the plan forgot to put under Saved is still something the app keeps
  for (const s of plan.screens) for (const i of s.items) if (i.kind === 'list' && i.name && !tableOf(plan, i.name)) plan.saved.push({ name: i.name, columns: listed(i.note), rows: [] });
  for (const t of plan.saved) if (!t.columns.length) t.columns.push('name');
  // "goes to set list" is the screen called Set list
  for (const s of plan.screens) for (const i of s.items) if (i.go) i.go = plan.screens.find((x) => same(x.name, i.go))?.name ?? i.go;
  return plan;
}

function itemOf(before, after) {
  const m = before.match(/^(List|Button|Tap|Box|Choice|Words)\b\s*(?:of\s+(?=\S))?(.*)$/i);
  const kind = m ? m[1].toLowerCase() : 'words';
  let name = m ? m[2].trim() : before, note = after;
  if (m && !name) { const p = note.match(/^([^(]*)\((.*)\)\s*$/); if (p) { name = p[1].trim(); note = p[2]; } else { name = note; note = ''; } } // "Box: Title", "Choice: Key (C, D)"
  const find = (re) => [...after.matchAll(re)].map((x) => x[1].trim()).filter(Boolean);
  const end = String.raw`([^,;.]+?)(?=\s+and\s+(?:goes|saves|removes)\b|[,;.]|$)`;
  const go = find(new RegExp(String.raw`\b(?:goes|go|opens|back)\s+(?:back\s+)?(?:to\s+)?${end}`, 'gi'))[0];
  const tableNames = (re) => find(re).map((t) => t.replace(/^the\s+/i, ''));
  return { kind, name: name || kind, note, go: go ? screenName(go) : '',
    save: tableNames(new RegExp(String.raw`\bsaves?\s+(?:it\s+)?(?:to|in|into)\s+${end}`, 'gi')),
    remove: tableNames(new RegExp(String.raw`\b(?:removes?|deletes?)\s+(?:it\s+)?from\s+${end}`, 'gi')) };
}

const tableOf = (plan, name) => plan.saved.find((t) => same(t.name, name));
const doing = (i) => (i.kind === 'tap' ? `Tap ${i.name}` : i.name);

// Every way between screens, one for each pair: { from, to, by: ['Back'] }
export function planLinks(plan) {
  const out = [];
  for (const s of plan.screens) for (const i of s.items) {
    if (!i.go || same(i.go, s.name)) continue;
    const l = out.find((x) => same(x.from, s.name) && same(x.to, i.go));
    if (!l) out.push({ from: s.name, to: i.go, by: [doing(i)] }); else if (!l.by.includes(doing(i))) l.by.push(doing(i));
  }
  return out;
}

// What puts things in a table, what shows them and what takes them out, in words
export function planUses(plan, table) {
  const by = (what) => plan.screens.flatMap((s) => s.items.filter((i) => i[what].some((t) => same(t, table.name))).map((i) => `${doing(i)}, on ${s.name}`));
  return { put: by('save'), out: by('remove'), show: plan.screens.filter((s) => s.items.some((i) => i.kind === 'list' && same(i.name, table.name))).map((s) => s.name) };
}

// What's worth sorting out before anything is built
export function planGaps(plan) {
  const out = [], links = planLinks(plan), known = (n) => plan.screens.some((s) => same(s.name, n));
  if (!plan.screens.length) return ['The plan has no screens yet.'];
  for (const t of plan.saved) {
    const u = planUses(plan, t);
    if (!u.put.length) out.push(`There’s no way to add to ${t.name}.`);
    if (!u.show.length) out.push(`${t.name} gets saved, but no screen shows it.`);
  }
  for (const s of plan.screens) for (const i of s.items) for (const t of [...i.save, ...i.remove]) if (!tableOf(plan, t)) out.push(`${doing(i)}, on ${s.name}, uses ${t}, but that isn’t under Saved.`);
  for (const l of links) if (!known(l.to)) out.push(`${l.by[0]}, on ${l.from}, goes to ${l.to}, which isn’t in the plan.`);
  plan.screens.forEach((s, n) => {
    if (n && !links.some((l) => same(l.to, s.name))) out.push(`Nothing goes to ${s.name}, so nobody could open it.`);
    if (plan.screens.length > 1 && !links.some((l) => same(l.from, s.name))) out.push(`There’s no way out of ${s.name}.`);
  });
  return [...new Set(out)];
}
export const gapsForAi = (gaps) => ['I looked at the plan. Please sort these out, and send the whole plan again in one code block. If one of them is meant to be that way, say so.', '', ...gaps.map((g) => `- ${g}`)].join('\n');

// ---- the starter app ----

const TAKEN = new Set([...FUNCTION_NAMES(), 'row', 'item', 'index', 'Pictures', 'Sounds', 'Screen', 'Location', 'Dialog', 'true', 'false', 'and', 'or', 'not'].map((n) => n.toLowerCase()));
const words = (s) => String(s).normalize('NFKD').replace(/[^\w\s-]/g, '').split(/[\s_-]+/).filter(Boolean);
const capital = (w) => w[0].toUpperCase() + w.slice(1);
const quoted = (s) => String(s).replace(/"/g, '\u201d').replace(/[{}\n]/g, '').trim();
// A name nothing else has: SaveButton, then SaveButton2
function namer() {
  const used = new Set(TAKEN);
  return (base) => { let n = /^\d/.test(base) || !base ? 'My' + base : base, k = 2; const first = n; while (used.has(n.toLowerCase())) n = first + k++; used.add(n.toLowerCase()); return n; };
}
const small = (s) => { const w = words(s); return w.length ? w[0][0].toLowerCase() + w[0].slice(1) + w.slice(1).map(capital).join('') : ''; };
const big = (s) => words(s).map(capital).join('');
const isNumber = (v) => /^-?\d+(\.\d+)?$/.test(v);
const TAKES = { number: 'number', date: 'date', time: 'time', long: 'long' };

// The plan as event text App Builder can open: its screens and what's on them, the example rows, and the ways between screens.
// What saves, removes or adds up is left for the next step.
export function starterText(plan, { device = 'phone', theme = 'light' } = {}) {
  const size = DEVICES[device] ? device : 'phone', { w: wide, h: tall } = DEVICES[size], width = Math.min(560, wide - 48), left = Math.round((wide - width) / 2);
  const name = namer(), out = [`# App ${quoted(plan.name).replace(/^#+/, '') || 'My app'}`, '', `- event text: ${EVENT_TEXT_NUMBER}`, `- size: ${size}`, `- theme: ${THEMES[theme] ? theme : 'light'}`];
  const tables = plan.saved.map((t) => {
    const col = namer(), columns = t.columns.map((c, n) => ({ name: col(small(c)), number: t.rows.length > 0 && t.rows.every((r) => isNumber(r[n] ?? '')) }));
    return { plan: t, name: name(small(t.name) || 'items'), columns };
  });
  for (const t of tables) {
    const cells = (list) => `  | ${list.join(' | ')} |`;
    out.push(`- table ${t.name}: ${t.columns.map((c) => c.name + (c.number ? ' (number)' : '')).join(', ')} (remembered)`);
    if (t.plan.rows.length) out.push('', cells(t.columns.map((c) => c.name)), cells(t.columns.map(() => '---')), ...t.plan.rows.map((r) => cells(t.columns.map((_, n) => quoted(r[n] ?? '').replace(/\|/g, '/')))), '');
  }
  const names = namer(), screens = plan.screens.map((s) => ({ plan: s, name: names(quoted(s.name).replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Screen 1') }));
  const goTo = (n) => screens.find((s) => same(s.plan.name, n))?.name;
  for (const s of screens) {
    const lines = [], events = []; let y = 24, last = null;
    const put = (line, h) => { lines.push(`${line}; x: ${left}; y: ${y}; width: ${width}; height: ${h}`); y += h + 12; };
    const goes = (heading, i) => { const to = i.go && !same(i.go, s.plan.name) && goTo(i.go); if (to) events.push(heading, `- Go to ${to}`); };
    put(`- ${name(big(s.plan.name) + 'Heading')}: text "${quoted(s.plan.name)}"`, 28);
    const lists = s.plan.items.filter((i) => i.kind === 'list').map((i) => ({ i, t: tables.find((t) => same(t.plan.name, i.name)), name: name(big(i.name) + 'Cards') }));
    for (const i of s.plan.items) {
      const label = quoted(i.name), n = big(i.name);
      if (i.kind === 'list') {
        last = lists.find((l) => l.i === i);
        const shown = listed(i.note).map((c) => last.t.columns[last.t.plan.columns.findIndex((x) => same(x, c))]?.name).filter(Boolean), cols = shown.length ? shown : last.t.columns.map((c) => c.name);
        put(`- ${last.name}: cards; shows: ${last.t.name}; titleField: "${cols[0]}"${cols[1] ? `; bodyField: "${cols[1]}"` : ''}; layout: "stack"`, lists.length > 1 ? 180 : 260);
        last.cols = cols;
      } else if (i.kind === 'box') {
        const takes = Object.keys(TAKES).find((k) => new RegExp(`\\b${k}\\b`, 'i').test(i.note));
        put(`- ${name(n + 'Input')}: text input; label: "${label}"${takes ? `; takes: "${TAKES[takes]}"` : ''}`, takes === 'long' ? 144 : 66);
      } else if (i.kind === 'choice') {
        const options = listed(quoted(i.note)); if (!options.length) options.push('First choice', 'Second choice');
        put(`- ${name(n + 'Label')}: text "${label}"`, 24); y -= 8;
        put(`- ${name(n + 'Picker')}: dropdown; options: "${options.join(', ')}"; value: "${options[0]}"`, 42);
      } else if (i.kind === 'button') {
        const at = !i.go && lists.find((l) => i.remove.some((t) => same(t, l.t.plan.name))), b = name(n + 'Button'); // one that removes a row goes on each row
        if (at) { // a card with something of its own on it shows only that, so its words go on too
          if (!at.said) lines.push(...at.cols.slice(0, 3).map((c) => `- ${name(big(at.i.name) + capital(c))}: text "{row.${c}}"; in: ${at.name}; height: 24`));
          at.said = true;
          lines.push(`- ${b}: button "${label}"; in: ${at.name}; width: 120; height: 36`);
        } else put(`- ${b}: button "${label}"`, 46);
        goes(`## ${b} clicked`, i);
      } else if (i.kind === 'tap') {
        const at = lists.find((l) => key(l.i.name).startsWith(key(i.name.replace(/^(an?|the|any)\s+/i, '')).slice(0, 4))) || last || lists[0];
        if (at) goes(`## ${at.name}.item clicked`, i);
      } else put(`- ${name(n.slice(0, 30) + 'Text')}: text "${label}"`, 28);
    }
    out.push('', '---', '', `# Screen ${s.name}`, '', ...(y > tall ? [`- height: ${Math.min(3000, y + 12)}`] : []), ...lines, ...(events.length ? ['', ...events] : []));
  }
  return out.join('\n') + '\n';
}

// ---- the check ----

const ADDS = new Set(['tableAdd', 'tableSet', 'tableAddTo', 'importPictures', 'importCsv', 'importData', 'importAnswers', 'pasteAnswer']), REMOVES = new Set(['tableRemove', 'tableClear']);
// Everything a screen's events can do, with the functions they call
function actionsOn(project, screen) {
  const out = [], seen = new Set();
  const walk = (events) => { for (const e of events || []) {
    for (const a of e.actions || []) { out.push(a); if (a.type === 'callFunction' && a.fn && !seen.has(a.fn)) { seen.add(a.fn); walk(findFunction(project, a.fn)?.events); } }
    walk(e.children);
  } };
  walk(sharedEventsFor(project, screen)); walk(screen.events);
  return out;
}

// What in the plan can't be found in the app: { found: ['The Set list screen'], missing: [...] }. It looks for a screen, a way between
// two, what's kept, and whether a screen can add or remove. It can't tell whether any of them does the right thing.
export function checkPlan(plan, project) {
  const found = [], missing = [], say = (ok, words) => (ok ? found : missing).push(words);
  const at = (n) => project.screens.find((s) => same(s.name, n)), map = screenMap(project);
  const does = new Map(project.screens.map((s) => [s.id, actionsOn(project, s)]));
  const menus = project.screens.flatMap((s) => s.objects.filter((o) => o.kind === 'menu').flatMap((o) => o.instances.map((i) => ({ on: s.id, every: !!o.everyScreen, to: menuScreens(project, i).map((x) => x.id) }))));
  const links = (a, b) => map.links.some((l) => l.from === a.id && l.to === b.id) || menus.some((m) => (m.every || m.on === a.id) && m.to.includes(b.id));
  for (const s of plan.screens) say(at(s.name), `The ${s.name} screen`);
  for (const l of planLinks(plan)) {
    const a = at(l.from), b = at(l.to);
    if (a && b) say(links(a, b) || (links(b, a) && does.get(a.id).some((x) => x.type === 'goBack')), `A way from ${l.from} to ${l.to} (${l.by[0]})`);
  }
  const tables = project.variables.filter((v) => v.table), real = (n) => tables.find((t) => same(t.name, n));
  for (const t of plan.saved) {
    const v = real(t.name);
    if (!v) { missing.push(`Somewhere to keep ${t.name} (${t.columns.join(', ')})`); continue; }
    const without = t.columns.filter((c) => !v.table.fields.some((f) => same(f.name, c)));
    say(!without.length, without.length ? `The ${without.join(' and ')} of ${t.name}` : `What it keeps about ${t.name}: ${t.columns.join(', ')}`);
  }
  for (const s of plan.screens) {
    const a = at(s.name); if (!a) continue;
    for (const i of s.items) {
      for (const t of i.save) if (real(t)) say(does.get(a.id).some((x) => ADDS.has(x.type) && x.table === real(t).name), `${doing(i)}, on ${s.name}: saves to ${t}`);
      for (const t of i.remove) if (real(t)) say(does.get(a.id).some((x) => REMOVES.has(x.type) && x.table === real(t).name), `${doing(i)}, on ${s.name}: removes from ${t}`);
    }
  }
  return { found, missing };
}
export const missingForAi = (missing) => ['App Builder checked the app against the plan we agreed, and couldn\'t find these. Please add them, and return the full Event Text:', '', ...missing.map((m) => `- ${m}`), '', 'Keep everything else as it is. If one is already there in another way, tell me how it works.'].join('\n');

// ---- what the AI is asked ----

// `notes`: what the quick questions said about how it will be used (idea-check.js)
export function buildPlanPrompt({ goal = '', device = 'web', notes = [], version = '' } = {}) {
  const dev = DEVICES[device] || DEVICES.web;
  return [
    'Help me plan an app before anyone builds it. Don\'t write the app or any code yet.',
    '',
    '## My idea',
    String(goal).trim() || '(Describe the app you want here)',
    '',
    `It will be made in App Builder${version ? ' ' + version : ''}, at ${dev.label} size.`,
    ...notes,
    '',
    '## What to do',
    '1. If something would change the plan, ask me up to three short questions in one message, and wait for my answers. If nothing would, go straight to the plan.',
    '2. Think about what people do on each screen, then how they move between screens, then what has to be saved for that to work. Use the fewest screens that do the job.',
    '3. Show me the plan, then ask what I\'d change. Use everyday words when you talk to me.',
    '4. Each time I change something, send the whole plan again.',
    '',
    'If this chat can show a flow chart, draw the screens and how they join up as well.',
    '',
    '## How to write the plan',
    'Put it in one code block, laid out exactly like this example:',
    '```text',
    '# Plan Borrowed books',
    '- For: a teacher who lends books and wants to know who has what',
    '## Screen Books',
    '- List books: title, who',
    '- Tap a book: goes to Book',
    '- Button Lend a book: goes to Lend',
    '## Screen Lend',
    '- Box Title',
    '- Choice Who: Priya, Tom, Ana',
    '- Box Days: number',
    '- Button Save: saves to books, goes to Books',
    '- Button Back: goes to Books',
    '## Screen Book',
    '- Words How many days it has been out',
    '- Button Returned: removes from books, goes to Books',
    '- Button Back: goes to Books',
    '## Saved',
    '- books: title, who, days',
    '  - The Lost Kite, Priya, 7',
    '  - Night Train, Tom, 14',
    '```',
    '- Use only these kinds of line on a screen: List, Tap, Button, Box, Choice and Words. A box can be `number`, `date`, `time` or `long`.',
    '- After a button or a tap, say only what it does: `goes to` a screen, `saves to` something, or `removes from` it. Use the same names every time.',
    '- Under each thing that\'s saved, add two made-up examples, with no commas inside a value.',
    '- Give every screen a way in and a way out.',
    '',
    'Don\'t build the app when I say the plan is right. I\'ll make the screens in App Builder, then come back and ask you for the logic.',
  ].join('\n');
}

// The change to ask for once the starter screens are made. The prompt for changing an app (ai-prompt.js) carries it, with the app's text
export const logicGoal = (planText, extra = '') => [
  'Add the logic. This is a starter app: its screens, example rows and moves between screens were made from the plan below, which I\'ve agreed. Make everything in the plan work.',
  '- Keep the names of its screens, tables and columns, and keep every way between screens.',
  '- The plan leaves things out, so add whatever the logic needs, such as a column that says which row belongs to which, a variable, or a message. Say what you added in the overview.',
  '- Make each line of Words show what it says. Put sensible choices in a dropdown that has none. Check boxes before saving.',
  '- You can tidy the layout, but don\'t take anything out.',
  '- If part of the plan can\'t be done, say so in the overview\'s first bullet, and do the closest thing that works.',
  ...(String(extra).trim() ? ['', 'Also:', String(extra).trim()] : []),
  '',
  '## The plan',
  '```text', String(planText).trim(), '```',
].join('\n');

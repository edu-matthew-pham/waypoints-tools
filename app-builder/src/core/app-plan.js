// Plan an app with an AI before it's built (2.65.0, plans/design-first-plan.md). The AI writes a plan as a few plain lines, App
// Builder draws it, makes real starter screens from it, and later checks the finished app against it. Pure, no DOM.
//
//   # Plan Set lists
//   - For: a school band that keeps a list of songs for each rehearsal
//   ## What it does for you
//   - Total minutes: adds up the songs. 4 and 3 is 7
//   ## Screen Rehearsals
//   - List rehearsals: day, place
//   - Tap a rehearsal: goes to Set list
//   ## Saved
//   - rehearsals: day, place
//     - Tue 9 Feb, Music room
//   ## How people use it
//   - Add a song
//     - Tap Tue 9 Feb
//     - Press Add a song
//     - Type Night Owl in Song
//
// readPlan(text) -> { name, about, does: [{ name, how }], screens: [{ name, items: [{ kind, name, note, go, save: [], remove: [] }] }], saved: [{ name, columns, rows }],
//   uses: [{ name, steps: [{ op: 'press' | 'type' | 'choose' | 'see' | '', name, value, on, text }] }] }
// An AI's reply is never exact, so names are matched whatever their capitals and spaces, and a line that isn't one of the kinds is
// shown as words. Nothing here can fail to read: what's odd shows up in the picture and in planGaps.
import { screenMap } from './map.js';
import { formChanges } from './form-row.js';
import { sharedEventsFor } from './shared.js';
import { menuScreens } from './every-screen.js';
import { functionsOf, findFunction } from './functions.js';
import { MISSING, withoutMissing } from './idea-check.js';
import { DEVICES, THEMES } from './project.js';
import { EVENT_TEXT_NUMBER } from './event-text.js';
import { FUNCTION_NAMES } from '../../../event-core/expr.js';

export const PLAN_KINDS = ['list', 'button', 'tap', 'box', 'choice', 'words'];
// A plan calls each part what App Builder calls it (2.82.1). Plans made before that said Box, Choice and Words, and still read the same
const KIND_OF = { 'text input': 'box', dropdown: 'choice', text: 'words' };
const PLAN_LINE = /^[ \t]*#[ \t]+Plan\b/im;
const LONGEST = 20000;
const BLANK = /^(\((empty|blank|none|nothing|not \w+)( yet)?\)|empty|blank|[-–—])$/i; // an example with nothing there yet, however it's written
const key = (s) => String(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const same = (a, b) => key(a) === key(b);
export { key as planKey, same as samePlanName };
const listed = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const bare = (s) => s.replace(/\*\*|__|`/g, '').trim();
const screenName = (s) => bare(s).replace(/^["“]|["”]$/g, '').replace(/^(the|a) (?=.* (screen|page)$)/i, '').replace(/\s+(screen|page)$/i, '').replace(/[.;]+$/, '').trim();

// A reply can have the plan in a code block, with a flow chart in another. An app in it wins: that's the next step
export function planIn(raw) {
  const src = String(raw ?? '').replace(/\r\n?/g, '\n');
  if (!PLAN_LINE.test(src) || /^[ \t]*#[ \t]+App\b/im.test(src)) return null;
  const blocks = [...src.matchAll(/^[ \t]*```[^\n]*\n([\s\S]*?)^[ \t]*```/gm)].map((m) => m[1]).filter((b) => PLAN_LINE.test(b));
  const text = blocks.length ? blocks.at(-1) : withoutMissing(src.slice(src.search(PLAN_LINE))).split(/^[ \t]*```/m)[0];
  return text.trim().slice(0, LONGEST);
}

export function readPlan(text) {
  const plan = { name: 'My app', about: '', does: [], screens: [], saved: [], uses: [] };
  let at = null, table = null, use = null;
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const line = bare(raw).replace(/^(\d+)[.)]\s+/, '- '); let m;
    if ((m = line.match(/^#+\s*Plan\b\s*[:–-]?\s*(.*)$/i))) { if (m[1]) plan.name = m[1].trim(); at = 'top'; continue; }
    if ((m = line.match(/^#+\s*(?:Screen|Page)\b\s*[:–-]?\s*(.+)$/i))) {
      const name = screenName(m[1]);
      at = plan.screens.find((s) => same(s.name, name)); // the same screen twice is one screen
      if (!at) plan.screens.push(at = { name, items: [] });
      continue;
    }
    if (/^#+\s*Saved\b/i.test(line)) { at = 'saved'; table = null; continue; }
    if (/^#+\s*What (it|the app|this app)\b/i.test(line)) { at = 'does'; continue; }
    if (/^#+\s*How\b/i.test(line)) { at = 'uses'; use = null; continue; }
    if (/^#/.test(line)) { at = null; continue; }
    if (!at || !(m = line.match(/^[-*•]\s+(.+)$/))) continue;
    if (at === 'uses') { // a job someone does, then its steps a little further in
      const far = raw.search(/\S/);
      if (use && far > use.indent) { use.steps.push(stepOf(m[1])); continue; }
      plan.uses.push(use = { name: m[1].replace(/[:.]+$/, ''), steps: [] });
      Object.defineProperty(use, 'indent', { value: far, enumerable: false });
      continue;
    }
    const [, said] = m, colon = said.indexOf(':');
    const before = (colon < 0 ? said : said.slice(0, colon)).trim(), after = colon < 0 ? '' : said.slice(colon + 1).trim();
    if (at === 'top') { if (/^(for|about)$/i.test(before)) plan.about = after; continue; }
    if (at === 'does') { plan.does.push({ name: before, how: after }); continue; }
    if (at === 'saved') {
      if (table && /^\s+/.test(raw) && raw.search(/\S/) > table.indent) { const row = said.split(',').map((x) => x.trim().replace(BLANK, '')); if (row.some(Boolean)) table.rows.push(row); continue; }
      table = plan.saved.find((t) => same(t.name, before)) || null;
      if (!table) plan.saved.push(table = { name: before, columns: [], rows: [] });
      Object.defineProperty(table, 'indent', { value: raw.search(/\S/), configurable: true, enumerable: false });
      for (const c of listed(after)) if (!table.columns.some((x) => same(x, c))) table.columns.push(c);
      continue;
    }
    at.items.push(itemOf(before, after));
  }
  // A list that isn't under Saved: worked out from what is, such as "affected menu items", or forgotten when nothing at all is saved, or
  // when a button saves to it. One that's worked out borrows the rows of the table most like it (of), for the picture and the starter
  const given = plan.saved.length > 0, items = plan.screens.flatMap((s) => s.items);
  for (const i of items) if (i.kind === 'list' && i.name && !tableOf(plan, i.name)) {
    if (given && !items.some((x) => [...x.save, ...x.remove].some((t) => same(t, i.name)))) i.of = likeliest(plan.saved, i);
    else plan.saved.push({ name: i.name, columns: listed(i.note), rows: [] });
  }
  // "removes from items and uses" is two things, unless something is called that
  for (const i of items) for (const k of ['save', 'remove']) i[k] = i[k].flatMap((n) => { const parts = n.split(/\s+and\s+/i); return !tableOf(plan, n) && parts.length > 1 && parts.every((x) => tableOf(plan, x)) ? parts : [n]; });
  // "Dropdown Ingredient: from ingredients" offers what's saved there: the column with the choice's name, or its names. With no options at
  // all, it's the table or column it's named after, or the one holding what a step chooses in it
  for (const i of items) if (i.kind === 'choice') {
    const m = i.note.match(/^(?:chosen |picked )?(?:from|one of|any of)\s+(?:the\s+|your\s+|saved\s+)*(.+?)(?:\s+list)?[.]?$/i), column = (t) => t.columns.findIndex((c) => same(c, i.name));
    const picks = plan.uses.flatMap((u) => u.steps).filter((s) => s.op === 'choose' && same(s.name, i.name)), holds = (t) => t.columns.findIndex((_, n) => t.rows.some((r) => picks.some((s) => same(s.value, r[n] || ''))));
    const t = m ? plan.saved.find((x) => same(x.name, m[1])) : i.note ? null : plan.saved.find((x) => within(i.name, x.name)) || plan.saved.find((x) => column(x) >= 0 && column(x) === nameColumn(x)) || plan.saved.find((x) => column(x) >= 0) || plan.saved.find((x) => holds(x) >= 0);
    if (t) { i.from = t.name; i.column = column(t) >= 0 ? column(t) : !m && !within(i.name, t.name) ? holds(t) : nameColumn(t); }
  }
  for (const t of plan.saved) if (!t.columns.length) t.columns.push('name');
  // "goes to set list" is the screen called Set list
  for (const s of plan.screens) for (const i of s.items) if (i.go) i.go = plan.screens.find((x) => same(x.name, i.go))?.name ?? i.go;
  return plan;
}

// "Press Save song", "Tap Tue 9 Feb", "Press Remove on River Road", "Type Night Owl in Song", "Choose G in Key". Anything else is only said
function stepOf(words) {
  const text = words.trim(), clean = text.replace(/["“”]/g, '').replace(/[.;]+$/, ''); let m;
  if ((m = clean.match(/^(?:type|write|enter|put)\s+(.+)\s+in(?:to)?\s+(?:the\s+)?(.+?)(?:\s+box)?$/i))) return { op: 'type', value: m[1], name: m[2], on: '', text };
  if ((m = clean.match(/^(?:choose|pick|select)\s+(.+)\s+(?:in|for|from)\s+(?:the\s+)?(.+)$/i))) return { op: 'choose', value: m[1], name: m[2], on: '', text };
  if ((m = clean.match(/^(?:press|tap|click)\s+(?:on\s+)?(?:the\s+)?(.+?)(?:\s+(?:on|beside|next to|under)\s+(.+))?$/i))) return { op: 'press', name: m[1].replace(/\s+button$/i, ''), value: '', on: m[2] || '', text };
  // an answer to look for, so the sum can be checked. "See it in the list" names nothing
  // "See Making cost of $0.36" is $0.36 in Making cost. "See the new price" is only said: there's no answer in it
  if ((m = clean.match(/^(?:see|check|check for|look for)\s+(?:the\s+)?(\D+?)\s+(?:of|is|as|at|shows?|says?)\s+(\D?\d\S*)$/i))) return { op: 'see', value: m[2], name: m[1], on: '', text };
  if ((m = clean.match(/^(?:see|check for|look for)\s+(?!(?:it|that|this|them|the|your|if)\b)(.+?)(?:\s+(?:in|on|under|beside|next to)\s+(?:the\s+)?(.+))?$/i)) && (/[\d\p{Lu}]/u.test(m[1]) || /["“]/.test(text))) return { op: 'see', value: m[1], name: m[2] || '', on: '', text };
  return { op: '', name: '', value: '', on: '', text };
}

// Someone following a plan's steps on paper: { stuck: what stops them, or '', needs: what has to be saved or removed on the way, as checkPlan says it }
export function walkPlan(plan, use) { const needs = []; return { stuck: plan.screens.length ? walk(plan, use, needs) : '', needs }; }
function walk(plan, use, needs) {
  let on = plan.screens[0]; const typed = [];
  for (const s of use.steps) {
    const here = on.items, no = (why) => `“${use.name}” gets stuck at “${s.text}”: ${why}.`;
    if (s.op === 'type') { if (!here.some((i) => i.kind === 'box' && alike(i.name, s.name))) return no(`there’s no Text input for ${s.name} on ${on.name}`); typed.push(s.value); continue; }
    if (s.op === 'choose') {
      const c = here.find((i) => i.kind === 'choice' && alike(i.name, s.name));
      if (!c) return no(`there’s no Dropdown called ${s.name} on ${on.name}`);
      const options = optionsIn(plan, c);
      if (options.length && ![...options, ...(c.from ? typed : [])].some((o) => same(o, s.value))) return no(`${c.name} has no ${s.value}`);
      typed.push(s.value); continue;
    }
    if (s.op === 'see' && !here.some((i) => ['words', 'list'].includes(i.kind))) return no(`${on.name} has nothing that could show it`);
    if (s.op !== 'press') continue;
    const lists = here.filter((i) => i.kind === 'list'), fits = (l) => Math.max(0, ...(listTable(plan, l)?.rows || []).map((r) => rowFit(r, s.name))), shown = (w) => [...lists.flatMap((l) => listTable(plan, l)?.rows.flat() || []), ...typed].some((v) => alike(v, w));
    let i = here.find((x) => x.kind === 'button' && same(x.name, s.name));
    if (i && s.on && !shown(s.on)) return no(`${s.on} isn’t one of the examples`);
    if (!i && s.on) return no(`there’s no ${s.name} on ${on.name}`);
    if (!i) {
      const taps = here.filter((x) => x.kind === 'tap');
      if (!shown(s.name) || !here.some((x) => x.kind === 'list')) return no(`there’s no ${s.name} on ${on.name}`);
      const [in1] = lists.map((l) => [fits(l), l]).filter(([n]) => n).sort((a, b) => b[0] - a[0]);
      if (!(i = (in1 && tapFor(plan, here, in1[1])) || taps.find((x) => x.go) || taps[0])) return no(`nothing happens when it’s tapped on ${on.name}`);
    }
    needs.push(...keeps(i, on).map((k) => k.words));
    if (i.go) { const to = plan.screens.find((x) => same(x.name, i.go)); if (!to) return ''; on = to; } // a missing screen has its own line
  }
  return '';
}
// "Save song, on Add a song: saves to songs"
const keeps = (i, s) => [...i.save.map((t) => ({ t, adds: true, words: `${doing(i)}, on ${s.name}: saves to ${t}` })), ...i.remove.map((t) => ({ t, adds: false, words: `${doing(i)}, on ${s.name}: removes from ${t}` }))];
const alike = (a, b) => { const x = key(a), y = key(b); return x === y || (x.length > 2 && y.length > 2 && (x.includes(y) || y.includes(x))); };

function itemOf(before, after) {
  const m = before.match(/^(List|Button|Tap|Text input|Dropdown|Text|Box|Choice|Words)\b\s*(?:of\s+(?=\S))?(.*)$/i);
  const said = m ? m[1].toLowerCase() : 'text', kind = KIND_OF[said] || said;
  let name = m ? m[2].trim() : before, note = after;
  if (m && !name) { const p = note.match(/^([^(]*)\((.*)\)\s*$/); if (p) { name = p[1].trim(); note = p[2]; } else { name = note; note = ''; } } // "Box: Title", "Choice: Key (C, D)"
  const find = (re) => [...after.matchAll(re)].map((x) => x[1].trim()).filter(Boolean);
  const end = String.raw`([^,;.]+?)(?=\s+and\s+(?:goes|saves|removes)\b|[,;.]|$)`;
  const go = find(new RegExp(String.raw`\b(?:goes|go|opens|back)\s+(?:back\s+)?(?:to\s+)?${end}`, 'gi'))[0];
  const tableNames = (re) => find(re).map((t) => t.replace(/^the\s+/i, ''));
  return { kind, name: name || said, note, go: go ? screenName(go) : '',
    save: tableNames(new RegExp(String.raw`\bsaves?\s+(?:it\s+)?(?:to|in|into)\s+${end}`, 'gi')),
    remove: tableNames(new RegExp(String.raw`\b(?:removes?|deletes?)\s+(?:it\s+)?from\s+${end}`, 'gi')) };
}

// The words of a name, one or many: "Menu items" and "a menu item" have the same
const stems = (s) => String(s).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w && !/^(an?|the|any|and|of)$/.test(w)).map((w) => (w.length > 3 ? w.replace(/(?<=sh|ch|x|ss)es$|s$/, '') : w));
const within = (a, b) => { const x = stems(a), y = stems(b); return x.length > 0 && x.every((w) => y.includes(w)); };
function likeliest(saved, i) {
  // the most columns the same counts for most (with a tie, the table with each item in it once), then the table's name in the list's, or in its first column ("item, share" is about items)
  const cols = listed(i.note), first = cols[0] || '', once = (t) => { const n = t.columns.findIndex((c) => same(c, first)), all = t.rows.map((r) => key(r[n])); return n >= 0 && new Set(all).size === all.length; }, score = (t) => {
    const n = t.columns.filter((c) => cols.some((x) => same(x, c))).length, named = within(t.name, i.name), about = !!first && stems(first).join() === stems(t.name).join();
    return named || about || n > 1 || (n && t.columns.some((c) => same(c, first))) ? n * 10 + (named ? 8 + stems(t.name).length : 0) + (about && !named ? 12 : 0) + (once(t) ? 0.5 : 0) - t.columns.length / 100 : 0;
  };
  return saved.map((t) => [score(t), t.name]).filter(([n]) => n).sort((a, b) => b[0] - a[0])[0]?.[1] || '';
}
// The table a list shows, or takes its examples from
export const listTable = (plan, i) => tableOf(plan, i.name) || (i.of ? tableOf(plan, i.of) : null);
// What a choice offers: its own options, or the names in a table
const nameColumn = (t) => { const n = t.columns.findIndex((c) => /^(name|title)$/i.test(c)); return n >= 0 ? n : Math.max(0, t.columns.findIndex((c) => !/(^|\s)id$/i.test(c))); };
const optionsIn = (plan, i) => { const t = i.from && tableOf(plan, i.from); return t ? [...new Set(t.rows.map((r) => r[i.column]).filter(Boolean))] : listed(i.note); };
// The list a "Tap a menu item" line is about
const listFor = (tap, lists) => lists.find((l) => within(tap.name, l.name) || within(l.name, tap.name)) || lists.find((l) => key(l.name).startsWith(key(tap.name.replace(/^(an?|the|any)\s+/i, '')).slice(0, 4)));
// What tapping something in a list does: the tap that names the list, or the next one that names none ("Tap an item" after two lists of
// them is for both), or the tap of another list of the same things
function tapFor(plan, items, list) {
  const lists = items.filter((i) => i.kind === 'list'), taps = items.filter((i) => i.kind === 'tap'), open = taps.filter((x) => !listFor(x, lists)), after = (x) => items.indexOf(x) > items.indexOf(list);
  return taps.find((x) => listFor(x, lists) === list) || open.find(after) || taps.find((x) => { const l = listFor(x, lists); return l && listTable(plan, l) && listTable(plan, l) === listTable(plan, list); }) || open.at(-1);
}
// How well a row fits the words someone taps: all of one of its values, or the values in "Mia 2026-12-22"
export const rowFit = (row, words) => (row.some((v) => same(v, words)) ? 1000 : row.map(key).filter((v) => v.length > 2 && key(words).includes(v)).join('').length || (row.some((v) => alike(v, words)) ? 1 : 0));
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
  return { put: by('save'), out: by('remove'), show: plan.screens.filter((s) => s.items.some((i) => (i.kind === 'choice' && same(i.from || '', table.name)) || i.kind === 'list' && (same(i.name, table.name) || same(i.of || '', table.name) || (i.of !== undefined && stems(table.name).some((w) => w.length > 3 && stems(i.name).includes(w)))))).map((s) => s.name) };
}

// What's worth sorting out before anything is built
export function planGaps(plan) {
  const out = [], links = planLinks(plan), known = (n) => plan.screens.some((s) => same(s.name, n));
  if (!plan.screens.length) return ['The plan has no screens yet.'];
  // an app that only keeps lists doesn't do much for anyone (Matthew, 29 Dec 2026)
  if (!plan.does.length) out.push('The plan doesn’t say what the app works out or does for you. If it only keeps a list, a spreadsheet or a notes app might be enough.');
  for (const d of plan.does) if (!plan.screens.some((s) => s.items.some((i) => ['words', 'button', 'list'].includes(i.kind) && alike(i.name, d.name)))) out.push(`No screen shows “${d.name}”.`);
  for (const t of plan.saved) {
    const u = planUses(plan, t);
    if (!u.put.length) out.push(`There’s no way to add to ${t.name}.`);
    if (!u.show.length) out.push(`${t.name} gets saved, but no screen shows it.`);
  }
  for (const s of plan.screens) for (const i of s.items) for (const t of [...i.save, ...i.remove]) if (!tableOf(plan, t)) out.push(`${doing(i)}, on ${s.name}, uses ${t}, but that isn’t under Saved.`);
  for (const l of links) if (!known(l.to)) out.push(`${l.by[0]}, on ${l.from}, goes to ${l.to}, which isn’t in the plan.`);
  if (plan.screens.length > 7) out.push(`The plan has ${plan.screens.length} screens, which is a lot to find your way round. Adding something and changing it can share one screen.`);
  plan.screens.forEach((s, n) => {
    if (n && !links.some((l) => same(l.to, s.name))) out.push(`Nothing goes to ${s.name}, so nobody could open it.`);
    if (plan.screens.length > 1 && !links.some((l) => same(l.from, s.name))) out.push(`There’s no way out of ${s.name}.`);
  });
  for (const u of plan.uses) { const { stuck } = walkPlan(plan, u); if (stuck) out.push(stuck); }
  return [...new Set(out)];
}
export const gapsForAi = (gaps) => ['I looked at the plan. Please sort these out, and send the whole plan again in one code block. If one of them is meant to be that way, say so.', '', ...gaps.map((g) => `- ${g}`)].join('\n');

// ---- the starter app ----

const TAKEN = new Set([...FUNCTION_NAMES(), 'row', 'item', 'index', 'Pictures', 'Sounds', 'Screen', 'Location', 'Dialog', 'true', 'false', 'and', 'or', 'not'].map((n) => n.toLowerCase()));
const words = (s) => String(s).normalize('NFKD').replace(/[^\w\s-]/g, '').split(/[\s_-]+/).filter(Boolean);
const capital = (w) => w[0].toUpperCase() + w.slice(1);
const quoted = (s) => String(s).replace(/"/g, '\u201d').replace(/[{}\n]/g, '').trim();
// A name nothing else has: SaveButton, then SaveButton2
function namer(taken = TAKEN) {
  const used = new Set(taken);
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
    const col = namer([]), columns = t.columns.map((c, n) => ({ name: col(small(c)), number: t.rows.length > 0 && t.rows.every((r) => isNumber(r[n] ?? '')) }));
    return { plan: t, name: name(small(t.name) || 'items'), columns };
  });
  for (const t of tables) {
    const cells = (list) => `  | ${list.join(' | ')} |`;
    out.push(`- table ${t.name}: ${t.columns.map((c) => c.name + (c.number ? ' (number)' : '')).join(', ')} (remembered)`);
    if (t.plan.rows.length) out.push('', cells(t.columns.map((c) => c.name)), cells(t.columns.map(() => '---')), ...t.plan.rows.map((r) => cells(t.columns.map((_, n) => quoted(r[n] ?? '').replace(/\|/g, '/')))), '');
  }
  const names = namer([]), screens = plan.screens.map((s) => ({ plan: s, name: names(quoted(s.name).replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Screen 1') }));
  const goTo = (n) => screens.find((s) => same(s.plan.name, n))?.name;
  for (const s of screens) {
    const lines = [], events = []; let y = 24, last = null;
    const put = (line, h) => { lines.push(`${line}; x: ${left}; y: ${y}; width: ${width}; height: ${h}`); y += h + 12; };
    const goes = (heading, i) => { const to = i.go && !same(i.go, s.plan.name) && goTo(i.go); if (to) events.push(heading, `- Go to ${to}`); };
    put(`- ${name(big(s.plan.name) + 'Heading')}: text "${quoted(s.plan.name)}"`, 28);
    const lists = s.plan.items.filter((i) => i.kind === 'list').filter((i) => listTable(plan, i)).map((i) => ({ i, t: tables.find((t) => t.plan === listTable(plan, i)), name: name(big(i.name) + 'Cards') }));
    for (const i of s.plan.items) {
      const label = quoted(i.name), n = big(i.name);
      if (i.kind === 'list' && lists.some((l) => l.i === i)) {
        last = lists.find((l) => l.i === i);
        const shown = listed(i.note).map((c) => last.t.columns[last.t.plan.columns.findIndex((x) => same(x, c))]?.name).filter(Boolean), cols = shown.length ? shown : last.t.columns.map((c) => c.name);
        put(`- ${last.name}: cards; shows: ${last.t.name}; titleField: "${cols[0]}"${cols[1] ? `; bodyField: "${cols[1]}"` : ''}; layout: "stack"`, lists.length > 1 ? 180 : 260);
        last.cols = cols;
      } else if (i.kind === 'box') {
        const takes = Object.keys(TAKES).find((k) => new RegExp(`\\b${k}\\b`, 'i').test(i.note));
        put(`- ${name(n + 'Input')}: text input; label: "${label}"${takes ? `; takes: "${TAKES[takes]}"` : ''}`, takes === 'long' ? 144 : 66);
      } else if (i.kind === 'choice') {
        const source = i.from && tables.find((t) => same(t.plan.name, i.from));
        const options = listed(quoted(i.note)); if (!options.length) options.push('First choice', 'Second choice');
        put(`- ${name(n + 'Label')}: text "${label}"`, 24); y -= 8;
        const offered = optionsIn(plan, i), whole = source && offered.length === source.plan.rows.length; // a supplier in several rows is offered once
        if (source && !whole && offered.length) options.splice(0, Infinity, ...offered.map(quoted));
        if (whole || (source && !offered.length)) put(`- ${name(n + 'Picker')}: dropdown; shows: ${source.name}; field: "${source.columns[i.column].name}"`, 42);
        else put(`- ${name(n + 'Picker')}: dropdown; options: "${options.join(', ')}"; value: "${options[0]}"`, 42);
      } else if (i.kind === 'button') {
        const at = !i.go && lists.find((l) => i.remove.some((t) => same(t, l.t.plan.name))), b = name(n + 'Button'); // one that removes a row goes on each row
        if (at) { // a card with something of its own on it shows only that, so its words go on too
          if (!at.said) lines.push(...at.cols.slice(0, 3).map((c) => `- ${name(big(at.i.name) + capital(c))}: text "{row.${c}}"; in: ${at.name}; height: 24`));
          at.said = true;
          lines.push(`- ${b}: button "${label}"; in: ${at.name}; width: 120; height: 36`);
        } else put(`- ${b}: button "${label}"`, 46);
        goes(`## ${b} clicked`, i);
      } else if (i.kind === 'tap') {
        for (const l of lists) if (tapFor(plan, s.plan.items, l.i) === i) goes(`## ${l.name}.item clicked`, i);
      } else put(`- ${name(n.slice(0, 30) + 'Text')}: text "${label}"`, 28);
    }
    out.push('', '---', '', `# Screen ${s.name}`, '', ...(y > tall ? [`- height: ${Math.min(3000, y + 12)}`] : []), ...lines, ...(events.length ? ['', ...events] : []));
  }
  return out.join('\n') + '\n';
}

// ---- the check ----

// Before 2.68.0 a starter called a screen Item2, since item is a word in formulas. That's still the plan's Item
const isCalled = (real, planned) => same(real, planned) || (TAKEN.has(key(planned)) && same(real, `${planned}2`));
const ADDS = new Set(['tableAdd', 'tableSet', 'tableAddTo', 'importPictures', 'importCsv', 'importData', 'importAnswers', 'pasteAnswer']), REMOVES = new Set(['tableRemove', 'tableRemoveWhere', 'tableClear']);
// Everything a screen's events can do, with the functions they call
function actionsOn(project, screen) {
  const out = [], seen = new Set();
  const walk = (events) => { for (const e of events || []) {
    for (const a of e.actions || []) { out.push(a); if (a.type === 'callFunction' && a.fn && !seen.has(a.fn)) { seen.add(a.fn); walk(findFunction(project, a.fn)?.events); } }
    walk(e.children);
  } };
  walk(sharedEventsFor(project, screen)); walk(screen.events);
  for (const o of screen.objects || []) out.push(...formChanges(o));
  return out;
}

// What in the plan can't be found in the app: { found: ['The Set list screen'], missing: [...] }. It looks for a screen, a way between
// two, what's kept, and whether a screen can add or remove. It can't tell whether any of them does the right thing.
export function checkPlan(plan, project) {
  const found = [], missing = [], say = (ok, words) => (ok ? found : missing).push(words);
  const at = (n) => project.screens.find((s) => same(s.name, n)) || project.screens.find((s) => isCalled(s.name, n)), map = screenMap(project);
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
    const without = t.columns.filter((c) => !v.table.fields.some((f) => isCalled(f.name, c)));
    say(!without.length, without.length ? `The ${without.join(' and ')} of ${t.name}` : `What it keeps about ${t.name}: ${t.columns.join(', ')}`);
  }
  for (const s of plan.screens) {
    const a = at(s.name); if (!a) continue;
    for (const i of s.items) for (const k of keeps(i, s)) if (real(k.t)) say(does.get(a.id).some((x) => (k.adds ? ADDS : REMOVES).has(x.type) && x.table === real(k.t).name), k.words);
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
    String(goal).trim() || 'I haven\'t said yet. Before you plan anything, ask me what the app is for and who will use it.',
    '',
    `It will be made in App Builder${version ? ' ' + version : ''}, at ${dev.label} size.`,
    ...notes,
    '',
    '## What to do',
    '1. If something would change the plan, ask me up to three short questions in one message, and wait for my answers. If nothing would, go straight to the plan.',
    '2. Start with what the app should do for me that a notes app or a spreadsheet wouldn\'t: work something out, warn me, choose or suggest, put things in the right order, or save me a job. If my idea doesn\'t say, ask me what I\'d like taken off my hands, and suggest two or three things. If all it would do is keep a list, tell me honestly that a spreadsheet might be enough.',
    '3. Then think about what people do on each screen, then how they move between screens, then what has to be saved for that to work. Use the fewest screens that do the job: adding something and changing it can share one screen. Leave out anything I didn\'t ask for, such as a history. You can suggest it afterwards.',
    '4. Before you send the plan, follow every job through it with the examples you saved, and work out each answer again. If one is wrong, fix it in the plan, not in a note underneath.',
    `5. Show me the plan. Under it, outside the code block, write the line \`${MISSING}\` and, in a line or two, anything my idea wants that App Builder can\'t do well and what the plan does instead, or \`nothing\`. Then ask what I\'d change. Use everyday words when you talk to me.`,
    '6. Each time I change something, send the whole plan again, starting with `# Plan`.',
    '',
    'If this chat can show a flow chart, draw the screens and how they join up as well.',
    '',
    '## How to write the plan',
    'Put it in one code block, laid out exactly like this example:',
    '```text',
    '# Plan Tool hire',
    '- For: a hire shop that wants to know who has what, and what they owe',
    '## What it does for you',
    '- Cost of this hire: the price a day times the days. $25 a day for 4 days is $100',
    '- Total to collect: adds up the cost of every hire. $60 and $100 is $160',
    '- Long hire: a warning when a hire is over 7 days. 10 days gets the warning',
    '## Screen Hires',
    '- Text Total to collect',
    '- List hires: tool, who',
    '- Tap a hire: goes to Hire',
    '- Button New hire: goes to Hire',
    '## Screen Hire',
    '- Text input Tool',
    '- Text input Who',
    '- Text input Price a day: number',
    '- Text input Days: number',
    '- Text Cost of this hire',
    '- Text Long hire',
    '- Button Save: saves to hires, goes to Hires',
    '- Button Returned: removes from hires, goes to Hires',
    '- Button Back: goes to Hires',
    '## Saved',
    '- hires: tool, who, price, days',
    '  - Hedge trimmer, Priya, 20, 3',
    '  - Floor sander, Tom, 50, 2',
    '## How people use it',
    '- Hire out a tool',
    '  - Press New hire',
    '  - Type Tile cutter in Tool',
    '  - Type Ana in Who',
    '  - Type 25 in Price a day',
    '  - Type 4 in Days',
    '  - See $100 in Cost of this hire',
    '  - Press Save',
    '  - See $260 in Total to collect',
    '- Get a tool back',
    '  - Tap Floor sander',
    '  - Press Returned',
    '  - See $60 in Total to collect',
    '- Keep a tool for longer',
    '  - Tap Hedge trimmer',
    '  - Type 10 in Days',
    '  - See $200 in Cost of this hire',
    '  - See Over 7 days in Long hire',
    '  - Press Save',
    '  - See $300 in Total to collect',
    '```',
    '- Under What it does for you, write one to four things: a name, how it\'s worked out, and an example with real numbers. Use the same name on a Text or Button line of the screen it\'s on.',
    '- Use only these kinds of line on a screen: List, Tap, Button, Text input, Dropdown and Text. A Text input can be `number`, `date`, `time` or `long`.',
    '- After a button or a tap, say only what it does: `goes to` a screen, `saves to` something, or `removes from` it. Use the same names every time. Save each change where the sums read it, so a new price goes in the list of prices, and give people a way to change or remove what they\'ve saved.',
    '- A Dropdown has its options after the colon, or `from` and something saved: `Dropdown Tool: from tools`. Use exactly the same words for an option everywhere, so not `kg` in one place and `kilograms` in another.',
    '- A List shows something saved. If the app works a list out, such as the hires that are late, give it its own name and leave it out of Saved.',
    '- Under each thing that\'s saved, add two made-up examples, with no commas inside a value. If there\'s nothing there yet, leave it empty.',
    '- Under How people use it, write the one to three jobs people do most. Follow your own screens step by step: `Press` a button, `Tap` one of the examples, `Type` something `in` a Text input, or `Choose` an option `in` a Dropdown, or `See` an answer `in` a Text. Use See for each thing the app works out, one exact answer at a time, because App Builder looks for that answer in the finished app. Set off every warning at least once. If I gave you an example with numbers, make it one of the jobs, with my numbers. Each job starts on the first screen, with the examples under Saved. If a step has nowhere to happen, change the screens.',
    '- Give every screen a way in and a way out.',
    '',
    'Don\'t build the app when I say the plan is right. I\'ll make the screens in App Builder, then come back and ask you for the logic.',
  ].join('\n');
}

// The change to ask for once the starter screens are made. The prompt for changing an app (ai-prompt.js) carries it, with the app's text
// piece: one job from How people use it, so the person can try it before the next (later: what comes after it)
export const logicGoal = (planText, extra = '', { piece = '', later = [] } = {}) => [
  ...(piece ? [
    `Add the logic for one part of the plan: ${piece}. We're building this app together, a part at a time, so I can try each one and understand it. Its screens, example rows and moves between screens came from the plan below, which I've agreed.`,
    `- Do only what this part needs, with any Text on the screens it uses.${later.length ? ` Leave the rest as it is, even where a button does nothing yet. We'll do it next: ${later.join('; ')}.` : ''}`,
    '- If there\'s a choice about how this part should work, ask me first, with up to two short questions, and wait for my answers. Otherwise send the app.',
    '- Keep the overview to this part: what happens, step by step, in everyday words. End it with one thing for me to try.',
  ] : ['Add the logic. This is a starter app: its screens, example rows and moves between screens were made from the plan below, which I\'ve agreed. Make everything in the plan work.']),
  '- Keep the names of its screens, tables and columns, and keep every way between screens.',
  '- The plan leaves things out, so add whatever the logic needs, such as a column that says which row belongs to which, a variable, or a message. Say what you added in the overview.',
  '- What it does for you is the point of the app. Really work out each answer from what\'s saved or typed in, never as fixed words, and keep it up to date when something changes. Check it against its example.',
  '- Make each Text show what it says. Put sensible choices in a Dropdown that has none. Check each Text input before saving.',
  `- Try the steps ${piece ? 'of this part' : 'under How people use it'} in your head, and make every one work. Keep the words on the buttons and boxes they name.`,
  '- You can tidy the layout, but don\'t take anything out.',
  '- If part of the plan can\'t be done, say so in the overview\'s first bullet, and do the closest thing that works.',
  ...(String(extra).trim() ? ['', 'Also:', String(extra).trim()] : []),
  '',
  '## The plan',
  '```text', String(planText).trim(), '```',
].join('\n');

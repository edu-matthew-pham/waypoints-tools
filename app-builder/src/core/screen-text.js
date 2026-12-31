// One screen's objects as text, to read and change beside Design (2.87.0). No DOM; ui/screen-text.js is the editor.
// It's ordinary event text (event-text.js prints it and event-text-read.js reads it), with sizes and places left out unless
// asked for, so what people are meant to change is easy to see. Whatever a line doesn't say, the object keeps.
import { eventText, objectLines } from './event-text.js';
import { readEventText, splitQuoted } from './event-text-read.js';
import { COMPONENTS, dropdownOptions, isPopup, ticksHeight } from './components.js';
import { INPUT_KINDS, inputHeight } from './input-kinds.js';
import { BOX_KINDS } from './form-row.js';
import { columnType, formTable, matchFor } from './form-match.js';
import { isTable, sizeOf } from './project.js';
import { kindChanged, nameProblem, renameObject, renameScreen } from './rename.js';

export const USUAL = 'Option 1, Option 2, Option 3';
const PLACE = /^\s*(x|y|width|height)\s*:/i, GAP = 14;
const OBJECT = /^-\s+([A-Za-z_]\w*)\s*:\s*(.*)$/, COPY = /^\s+-\s*copy\b(.*)$/i;
// each line, and whether it's a Code box's code or Formatted text's words, which nothing here may touch
function walk(lines) {
  let fence = '';
  return lines.map((text, n) => {
    const f = /^\s*(~{3,})/.exec(text)?.[1], inside = !!fence;
    if (f) fence = fence ? (f.length >= fence.length && text.trim() === f ? '' : fence) : f;
    return { n, text, words: inside || !!f };
  });
}

// ---- app to text ----
export function screenText(project, screen, { places = false } = {}) {
  const lines = screen.objects.flatMap((o) => {
    const [first, ...rest] = objectLines(o, screen, project), i = o.instances[0];
    // choices nobody has changed yet aren't usually written, but they're there to be filled in
    return [['dropdown', 'ticklist'].includes(o.kind) && !i.source && i.options === USUAL ? `${first}; options: ${JSON.stringify(USUAL)}` : first, ...rest];
  });
  const shown = places ? lines : walk(lines).map(({ text, words }) => (words || !(OBJECT.test(text) || COPY.test(text)) ? text : splitQuoted(text, ';').filter((p, i) => !i || !PLACE.test(p)).join(';')));
  return [`# Screen ${screen.name}`, ...(places && screen.height ? ['', `- height: ${screen.height}`] : []), ...(shown.length ? ['', ...shown] : [])].join('\n') + '\n';
}

// ---- text to app ----
const top = (screen) => screen.objects.flatMap((o) => o.instances.filter((i) => !i.parent && !i.popup).map((i) => ({ o, i })));
// Reads a screen's text. { errors, notes, apply } : apply() puts it into the app, and is there only when nothing is wrong.
// A line whose object is still there, under another name, is a new name for it, and events follow.
export function readScreenText(project, screen, text, { places = false } = {}) {
  const errors = [], raw = String(text ?? '').replace(/\r\n?/g, '\n').split('\n'), say = (n, message) => errors.push({ line: n + 1, text: raw[n], message });
  let title = null;
  const body = walk(raw).map(({ n, text: t, words }) => {
    if (words) return t;
    const s = t.trim();
    if (/^```/.test(s) || s === '---') return '';
    if (/^#\s/.test(s) || s === '#') {
      const m = /^#\s*screen\s+(.+)$/i.exec(s);
      if (title != null) say(n, 'Only one screen fits here. For a whole app, use New app from text on Events.'); else if (!m) say(n, 'Start with # Screen and its name'); else title = m[1].trim();
      return '';
    }
    if (/^##/.test(s)) { say(n, 'Events go on the Events tab. This is only what’s on the screen.'); return ''; }
    if (s.startsWith('//')) return '';
    if (s && !/^\s*-/.test(t)) { say(n, 'I can’t read this line. Each object is on a line that starts with "- "'); return ''; }
    return t;
  });
  title ??= screen.name;
  if (title !== screen.name && project.screens.some((s) => s.name === title)) say(raw.findIndex((l) => /^#\s*screen/i.test(l.trim())), `There’s already a screen called ${title}`);
  // which of the objects now each line is about
  const heads = walk(body).filter((l) => !l.words).map((l) => ({ ...l, m: OBJECT.exec(l.text) })).filter((l) => l.m && !/^\d+\s*$/.test(l.m[2])).map((l) => ({ n: l.n, name: l.m[1] }));
  const said = new Set(heads.map((x) => x.name)), gone = screen.objects.filter((o) => !said.has(o.name)), fresh = heads.filter((x) => !screen.objects.some((o) => o.name === x.name)), was = new Map(screen.objects.map((o) => [o.name, o]));
  let renamed = null;
  if (gone.length === 1 && fresh.length === 1 && heads.length === screen.objects.length && heads.indexOf(fresh[0]) === screen.objects.indexOf(gone[0])) { renamed = [gone[0].name, fresh[0].name]; was.set(fresh[0].name, gone[0]); }
  if (renamed) { const why = nameProblem(renamed[1], []); if (why) say(fresh[0].n, `${renamed[1]}: ${why}.`); }
  // a part that's still to be filled in isn't a mistake: it's as if it weren't there yet
  for (const { n, text: t, words } of walk(body)) if (!words && OBJECT.test(t)) body[n] = splitQuoted(t, ';').filter((p, i) => !i || !/^\s*(label|savesTo)\s*:\s*(""\s*)?$/i.test(p)).join(';');
  // sizes and places that aren't shown go back on before it's read, unless the line has its own
  const placed = new Set();
  if (!places) {
    let o = null, copy = 0;
    walk(body).forEach(({ n, text: t, words }) => {
      if (words) return;
      const m = OBJECT.exec(t), c = !m && COPY.test(t);
      if (m) { o = was.get(m[1]) || null; copy = 0; } else if (c) copy++; else return;
      const i = o?.instances[copy];
      if (!i) return;
      const parts = splitQuoted(t, ';'), has = (k) => parts.some((p, x) => x && new RegExp(`^\\s*${k}\\s*:`, 'i').test(p));
      const flow = isPopup(o.kind, i) || !splitQuoted(objectLines({ ...o, instances: [i], behaviours: [] }, screen, project)[0], ';').some((p) => /^\s*x\s*:/.test(p));
      const back = [...(flow ? [] : [['x', i.x], ['y', i.y]]), ['width', i.w], ['height', i.h]].filter(([k]) => !has(k));
      if (!has('height')) placed.add(`${m ? m[1] : heads.findLast((x) => x.n < n)?.name}\0${copy}`);
      body[n] = t.replace(/\s*;?\s*$/, '') + back.map(([k, v]) => `; ${k}: ${v}`).join('');
    });
  }
  // the rest of the app is there only for its names. Nothing said about it matters here
  const around = eventText({ ...project, variables: project.variables.map((v) => (v.table ? { ...v, value: [] } : v)), allScreens: { events: [] }, functions: (project.functions || []).map((f) => ({ ...f, events: [] })), tests: undefined, howto: undefined, screens: project.screens.filter((s) => s !== screen).map((s) => ({ id: s.id, name: s.name, objects: [], events: [] })) }).trimEnd().split('\n');
  const from = around.length + 1, read = readEventText([...around, `# Screen ${title}`, ...body].join('\n'));
  const here = (list) => list.filter((e) => e.line > from).map((e) => ({ line: e.line - from, text: raw[e.line - from - 1], message: e.message, ...(e.fix != null && places ? { fix: e.fix } : {}) }));
  errors.push(...here(read.errors)); errors.sort((a, b) => a.line - b.line);
  const out = { errors, notes: here(read.notes).filter((e) => places || !/make the (height|width) \d/.test(e.message)) };
  if (!errors.length) out.apply = () => put(project, screen, read.project.screens.find((s) => s.name === title), { title, renamed, placed, places, pages: read.project.pages || [], screens: read.project.screens });
  return out;
}

function put(project, screen, next, { title, renamed, placed, places, pages, screens }) {
  if (renamed) renameObject(screen, ...renamed, project);
  const was = new Map(screen.objects.map((o) => [o.name, o])), ids = new Map(), added = [];
  for (const o of next.objects) o.instances.forEach((i, n) => { const old = was.get(o.name)?.instances[n]; if (old) { ids.set(i.id, old.id); i.id = old.id; } else added.push({ o, i }); });
  for (const o of next.objects) {
    for (const i of o.instances) if (ids.has(i.parent)) i.parent = ids.get(i.parent);
    if (o.notOn) o.notOn = o.notOn.map((id) => project.screens.find((s) => s.name === screens.find((x) => x.id === id)?.name)?.id).filter(Boolean);
  }
  const grown = [];
  screen.objects = next.objects.map((o) => {
    const old = was.get(o.name);
    if (old && old.kind === o.kind && objectLines(old, screen, project).join('\n') === objectLines(o, next, { ...project, pages: [...pages, ...(project.pages || []).filter((p) => !pages.some((x) => x.name === p.name))] }).join('\n')) return old;
    if (old && old.kind !== o.kind) kindChanged(project, screen, o.name, old.kind, o.kind);
    // a ready-made part that was changed brings its settings along
    for (const i of o.instances) {
      const page = o.kind === 'embed' && pages.find((p) => p.name === i.page && p.component);
      if (!page) continue;
      let name = old?.instances[0]?.page && project.pages?.find((p) => p.name === old.instances[0].page)?.component === page.component ? old.instances[0].page : page.name;
      const own = (project.pages ||= []).find((p) => p.name === name), others = project.screens.some((s) => s.objects.some((x) => x !== old && x !== o && x.instances.some((y) => y.page === name)));
      if (own && !others) Object.assign(own, { version: page.version, settings: page.settings });
      else { for (let k = 2; project.pages.some((p) => p.name === name); k++) name = `${page.name}_${k}`; project.pages.push({ ...page, name }); }
      i.page = name;
    }
    if (old) o.instances.forEach((i, n) => { if (old.instances[n] && placed.has(`${o.name}\0${n}`)) { const h = i.h; refit(old, old.instances[n], o, i); if (i.h > h) grown.push([i, i.y + h]); } });
    return o;
  });
  for (const [i, low] of grown) moveDown(project, screen, i, low);
  if (!places) for (const { i } of added) makeRoom(project, screen, i); else if (next.height) screen.height = next.height; else delete screen.height;
  if (title !== screen.name) renameScreen(project, screen, title);
}
// a box that fitted what it held goes on fitting it: a label or a long answer needs more room
const wants = (o, i) => (o.kind === 'input' ? inputHeight(i) : o.kind === 'dropdown' ? inputHeight({ label: i.label }) : o.kind === 'ticklist' && !i.source ? ticksHeight(i.label, dropdownOptions(i).length) : 0);
function refit(old, was, o, i) {
  const before = wants(old, was), now = wants(o, i);
  if (before && now && before !== now) i.h = Math.max(24, was.h + now - before);
}
// Something new goes under the line above it, and what was there moves down
function makeRoom(project, screen, inst) {
  if (inst.parent || inst.popup) return;
  const all = top(screen), at = all.findIndex((x) => x.i === inst), above = all[at - 1];
  if (above?.o.everyScreen && above.o.kind === 'menu') return;
  if (above) { inst.x = above.i.x; if (['input', 'dropdown', 'text', 'button', 'ticklist'].includes(all[at].o.kind)) inst.w = above.i.w; }
  inst.y = above ? above.i.y + above.i.h + GAP : 24;
  moveDown(project, screen, inst, above ? above.i.y + 1 : 0, above?.i);
}
// What's under something, from a line down, makes way when it's covered
export const makeWay = (project, screen, inst, below) => moveDown(project, screen, inst, below);
function moveDown(project, screen, inst, below, not = null) {
  if (inst.parent || inst.popup) return;
  const all = top(screen), low = inst.y + inst.h, under = all.filter((x) => x.i !== inst && x.i !== not && !x.o.everyScreen && x.i.y >= below && x.i.y + x.i.h > inst.y && x.i.y < low + (not !== null ? GAP : 0) && x.i.x < inst.x + inst.w && inst.x < x.i.x + x.i.w);
  const down = under.length ? low + GAP - Math.min(...under.map((x) => x.i.y)) : 0;
  if (down > 0) { const from = Math.min(...under.map((x) => x.i.y)); for (const x of all) if (x.i !== inst && !x.o.everyScreen && x.i.y >= from) x.i.y += down; }
  const need = Math.max(...top(screen).map((x) => x.i.y + x.i.h)) + 24;
  if (need > sizeOf(project, screen).h) screen.height = Math.min(3000, need);
}

// ---- what people are meant to change ----
// Matthew: "highlighting the text in effect view that should [be] expected [or] configured". Each is a part of a line:
// { key, a, b, v, need }: from a to b, what it says, and whether it still needs filling in
export const SPOTS = { screen: 'Screen name', kind: 'Kind', words: 'Words', label: 'Label', takes: 'What people type', options: 'Options', savesTo: 'Saves to', shows: 'Shows', lists: 'Lists', colour: 'Colour' };
const KINDS = Object.values(COMPONENTS).map((c) => c.label.toLowerCase()).sort((a, b) => b.length - a.length);
const unquoted = (v) => { try { const x = JSON.parse(v); return typeof x === 'string' ? x : v; } catch { return v; } };
export function spots(line) {
  const title = /^(#\s*screen\s+)(.*\S)\s*$/i.exec(line);
  if (title) return [{ key: 'screen', a: title[1].length, b: title[0].trimEnd().length, v: title[2], need: false }];
  const m = OBJECT.exec(line);
  if (!m) return [];
  const pieces = splitQuoted(line, ';'), out = [];
  let at = 0;
  pieces.forEach((p, n) => {
    if (!n) {
      const start = p.length - p.slice(p.indexOf(':') + 1).trimStart().length, lead = p.slice(start), kind = KINDS.find((k) => lead.toLowerCase().startsWith(k) && !/^\w/.test(lead.slice(k.length)));
      if (kind && ['text input', 'dropdown'].includes(kind)) out.push({ key: 'kind', a: start, b: start + kind.length, v: kind });
      const words = kind && /^\s*("(?:[^"\\]|\\.)*")/.exec(lead.slice(kind.length));
      if (words) { const b = start + kind.length + words[0].length; out.push({ key: 'words', a: b - words[1].length, b, v: unquoted(words[1]) }); }
    } else {
      const s = /^(\s*)([\w ]+?)(\s*:\s*)(.*?)\s*$/.exec(p), key = s && Object.keys(SPOTS).find((k) => k.toLowerCase() === s[2].toLowerCase());
      if (key && !['screen', 'kind', 'words'].includes(key)) {
        const a = at + s[1].length + s[2].length + s[3].length, v = ['shows', 'lists', 'marks'].includes(key) ? s[4].split(/\s+where\s/i)[0] : s[4]; // lists: hires where …: only the table is picked here
        out.push({ key, a, b: a + v.length, v: unquoted(v) });
      }
    }
    at += p.length + 1;
  });
  if (out.some((o) => o.key === 'shows' || o.key === 'lists')) { const n = out.findIndex((o) => o.key === 'options'); if (n >= 0) out.splice(n, 1); } // a table's rows are its options
  for (const o of out) o.need = !o.v.trim() || (o.key === 'options' && o.v === USUAL);
  return out;
}

// What fits in one: { title, picks: [{ label, value, on, add? }] }. value goes in its place (null: that part isn't needed);
// add is a column to make first
const COLOURS = [['Blue', '#1f5fd6'], ['Green', '#1b7f4b'], ['Red', '#b3261e'], ['Grey', '#4a5568']];
export function picksFor(project, screen, obj, spot) {
  const title = SPOTS[spot.key], q = JSON.stringify, pick = (label, value, now) => ({ label, value, on: now === spot.v });
  const tables = project.variables.filter(isTable), inst = obj?.instances[0];
  switch (spot.key) {
    case 'takes': return { title, picks: INPUT_KINDS.map((k) => pick(k.label, k.id ? q(k.id) : null, k.id)) };
    case 'kind': return { title, picks: ['text input', 'dropdown'].map((k) => pick(k === 'dropdown' ? 'Dropdown' : 'Text input', k, k)) };
    case 'shows': case 'lists': return { title, picks: (obj?.kind === 'dropdown' || obj?.kind === 'ticklist' ? project.variables.filter((v) => isTable(v) || Array.isArray(v.value)) : tables).map((v) => pick(v.name, v.name, v.name)) };
    case 'colour': return { title, picks: COLOURS.map(([w, c]) => pick(w, q(c), c)) };
    case 'savesTo': {
      const form = inst && formTable(project, screen, inst), match = inst && !inst.savesTo ? matchFor(project, screen, obj, inst) : null;
      const fields = (form ? [form] : tables).flatMap((t) => t.table.fields.filter((f) => !f.computed && !['picture', 'sound'].includes(f.type)).map((f) => `${t.name}.${f.name}`)), taken = new Set(screen.objects.flatMap((o) => o.instances.map((i) => (i === inst ? '' : i.savesTo))));
      const add = match?.add ? [{ label: `Add a ${match.add} column`, value: q(`${match.table}.${match.add}`), add: { table: match.table, column: match.add, type: columnType(obj.kind, inst) }, on: false }] : [];
      if (match?.column) fields.sort((a, b) => (b === `${match.table}.${match.column}`) - (a === `${match.table}.${match.column}`)); // the one that fits comes first
      return { title, picks: [...add, ...fields.filter((c) => !taken.has(c)).map((c) => pick(c, q(c), c)), pick('Don’t save it', q('nothing'), 'nothing')] };
    }
    default: return { title, say: spot.key === 'options' ? 'Type them between the quotes, with commas' : spot.key === 'screen' ? 'Type its name' : 'Type the words between the quotes', picks: [] };
  }
}
// A box's line as the other kind of box: what only the old kind has goes, and a Dropdown gets its choices to fill in
export function lineAs(line, kind) {
  const spot = spots(line).find((s) => s.key === 'kind');
  if (!spot || spot.v === kind) return line;
  const drop = kind === 'dropdown' ? /^\s*(takes|from|to|height)\s*:/i : /^\s*(options|value|shows|field|search|also|height)\s*:/i;
  const [first, ...rest] = splitQuoted(line.slice(0, spot.a) + kind + line.slice(spot.b), ';'), words = first.slice(0, first.indexOf(':') + 1);
  return [`${words} ${kind}`, ...rest.filter((p) => !drop.test(p)), ...(kind === 'dropdown' ? [` options: ${JSON.stringify(USUAL)}`] : [])].join(';');
}
// Settings a box's line could still have
export function addsFor(line, obj) {
  if (!obj || !BOX_KINDS.includes(obj.kind) || !OBJECT.test(line)) return [];
  const has = new Set(spots(line).map((s) => s.key)), out = [];
  if (!has.has('label') && obj.kind !== 'toggle' && obj.kind !== 'slider') out.push({ label: 'Label', text: '; label: ""' });
  if (!has.has('takes') && obj.kind === 'input') out.push({ label: 'What people type', text: '; takes: "number"' });
  if (!has.has('savesTo')) out.push({ label: 'Saves to', text: '; savesTo: ""' });
  if (['input', 'dropdown', 'ticklist', 'toggle'].includes(obj.kind) && !obj.behaviours?.some((b) => b.id === 'mustBeFilledIn')) out.push({ label: 'Must be filled in', text: '\n  - behaviour MustBeFilledIn', under: true });
  return out;
}

// The text again after the app changed some other way. Parts still to be filled in aren't in the app, so they're put back
export function keepBlanks(old, next) {
  const blanks = new Map();
  for (const { text, words } of walk(old.split('\n'))) { const m = !words && OBJECT.exec(text); if (m) blanks.set(m[1], spots(text).filter((s) => s.need && ['label', 'savesTo'].includes(s.key)).map((s) => s.key)); }
  return walk(next.split('\n')).map(({ text, words }) => {
    const m = !words && OBJECT.exec(text), had = (m && blanks.get(m[1])) || [], now = had.length ? spots(text).map((s) => s.key) : [];
    return text + had.filter((k) => !now.includes(k)).map((k) => `; ${k}: ""`).join('');
  }).join('\n');
}
// A line for a new box, and the line it goes after: under the picked box, or the last one, and in the same place
export function newBox(project, screen, picked = null) {
  const boxes = screen.objects.filter((o) => BOX_KINDS.includes(o.kind)), after = boxes.find((o) => o.instances.some((i) => i.id === picked)) || boxes.at(-1) || null;
  let name = 'Input1';
  for (let k = 2; project.screens.some((s) => s.objects.some((o) => o.name === name)); k++) name = `Input${k}`;
  const inside = after ? splitQuoted(objectLines(after, screen, project)[0], ';').filter((p) => /^\s*(in|tab|side)\s*:/.test(p)).join(';') : '';
  return { name, after: after?.name || null, line: `- ${name}: text input; label: ""${project.variables.some(isTable) ? '; savesTo: ""' : ''}${inside && ';' + inside}` };
}
export const objectLine = (text) => OBJECT.exec(text)?.[1] || null;
export const plainLines = (lines) => walk(lines);

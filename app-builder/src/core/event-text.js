// Event text ("events v3"; the short lines are from 13 Dec 2026): a whole app written as Markdown, for reading and (later) writing it.
// Spec: README › Event text. Agreed syntax (all 71 forms): Project doc claude/event-text-concise-syntax.md.
// This file is the printer (app → text); the parser (text → app) is core/event-text-read.js, and every app must round-trip
// through both unchanged (ids aside: they are made again when text is read).
//
//   # App Practice tracker               the app: settings, uploads and variables as "- " lines
//   - event text: 3                     which version of these rules the text follows (none: the older ones, still read)
//   - size: phone                        only what isn't the default (web page size, level 4, camera/mic off)
//   - variable minutes = 0               a variable, list or table ("(remembered)": kept between visits; a table can be "(from a Google Sheet)")
//   - table songs: title, length (number)   a table's fields, then its rows as a Markdown table, indented
//   ---                                  printed between sections; optional when reading (the next # also ends one)
//   - computed total = sum(songs, "length")   a variable that works itself out (event-core/computed.js). In steps: "- computed total"
//     - computed late = length * 2       under a table: a column that does, "late (computed)" in the table's own line
//   # Computed songs.late                one per computed value in steps: "- days = …", ## a condition, ## Else, - Return days
//   # All screens                        a sheet (only when it has events)
//   # Function SaveEntry(text)           one per function (", only the picked ones" when Copy picked is set); while it is
//                                        a plain list of actions (as the editor shows it), its "- " lines come straight after
//   # Code OrderList                     one per code part (Code extension): its code comes next, between ~~~python and ~~~
//   # Screen Home                        one per screen, in order: its objects as "- " lines, then its events
//   - AddButton: button "+10"; x: 24; y: 216; width: 342; height: 48; hidden: yes
//                                        an object: name, kind, text, then its properties as "name: value" (like
//                                        CSS; the place as x, y, width, height), in any order when read
//
//   ## AddButton clicked                    an event: its conditions joined by "and" (a heading is an event)
//   - minutes += 10                      an action, in its short code-shaped form (the catalog entry's `text`)
//   ## Always                            an event with no conditions (the sheet shows "(always)"; a blank event in
//                                        Construct): every tick at the top, each time its parent runs as a sub-event
//   ### minutes >= goal                  a sub-event: one more # per level (headings, not indents, so spacing can't
//                                        break it; App Builder's text view indents and colours it)
//   ### Else                             Else ("Else if minutes == 0": an Else with conditions)
//
// Lines are filled from the catalog's `text` templates (core/catalog.js) by lineText, beside the blocks' English
// labels (itemText, which the lesson checks' sheet text keeps). From code: = += -=, == != <= >=, Object.property,
// [n] from 0, true / false, Name(arg = value), Return; otherwise short words (Show, Play, Go to, Add … to).
// Values (formulas) are written as typed, "text with {values}" included. Pictures and sounds by name are written
// from the app-wide collections: Pictures.heart, Sounds["my song"]. Uploaded pictures, sounds and pages are named;
// the files stay in the app (zip). When text is read, an object without x, y, width and height is placed the way
// Add object places it (core/project.js).
//
// No DOM in here.
import { readyMadeOf, settingWords, writtenPages } from './ready-made-text.js';
import { behaviourText, copyKey, copyValues, hasSides } from './behaviours.js';
import { entryFor } from './catalog.js';
import { allScreensEvents } from './shared.js';
import { functionsOf, showsAsList } from './functions.js';
import { codeBoxLines, codeLines, codesOf } from './code-parts.js';
import { COMPONENTS, insideLayout, isPopup } from './components.js';
import { FROM_ROW } from './cards.js';
import { isOnline } from './online-source.js';
import { isOwn, isShared } from './supabase.js';
import { computedIn, inSteps, typedFields } from '../../../event-core/computed.js';
import { stepLines } from '../../../event-core/computed-text.js';
import { fillTemplate, eventLines as coreEventLines } from '../../../event-core/event-text.js';

// v1 (2.0.0): each line was the block's English label. v2 (2.1.0): the short, code-shaped lines. v3 (2.16.0): the standard
// both builders follow (event-core/LANGUAGE.md), and "- event text: 3" at the top of the app so a later reader can tell
export const EVENT_TEXT_NUMBER = 3;
export const EVENT_TEXT_VERSION = `events v${EVENT_TEXT_NUMBER}`;

const q = (v) => JSON.stringify(String(v ?? ''));
const word = (v) => (/^[\w-]+$/.test(String(v)) ? String(v) : q(v));
const json = (v) => JSON.stringify(v);

// ---- one block as a line ----

const OPS = { '=': '==', '≠': '!=', '≤': '<=', '≥': '>=' }; // the blocks' signs, written as code compares
const SIZE_WORD = { w: 'width', h: 'height', x: 'x', y: 'y' };
const named = (set, v) => (/^[A-Za-z_]\w*$/.test(String(v)) ? `${set}.${v}` : `${set}[${q(v)}]`); // Pictures.heart, Pictures["my dog"]
const pairs = (v) => Object.entries(v || {}).filter(([, x]) => String(x).trim() !== '').map(([k, x]) => `${k} = ${x}`).join(', ');

// One condition or action ("cond" / "act") in its short form, from the catalog entry's text template
// (event-core/event-text.js fills it; this says how App Builder writes each type of param).
export function lineText(kind, item, screens = []) {
  const entry = entryFor(kind, item.type);
  if (!entry) return `(unknown ${item.type})`;
  return (kind === 'cond' && item.not ? 'not ' : '') + fillTemplate(entry, item, (prm, v) => {
    switch (prm.type) {
      case 'screen': return screens.find((s) => s.id === v)?.name ?? v;
      case 'key': return v === 'any' ? 'Any' : String(v); // the key's own name, as JavaScript calls it: Space, ArrowUp, A
      case 'operator': return OPS[v] ?? v;
      case 'filterOp': return v === 'containsAll' ? 'contains all' : v === 'contains' ? 'contains' : (OPS[v] ?? '==');
      case 'onoff': return v === 'off' ? 'false' : 'true';
      case 'enable': return v === 'disable' ? 'false' : 'true';
      case 'showhide': return v === 'hide' ? 'Hide' : 'Show';
      case 'posSize': return SIZE_WORD[v] ?? v;
      case 'sortdir': return v === 'down' ? ': order = "down"' : '';
      case 'picture': return named('Pictures', v);
      case 'sound': return named('Sounds', v);
      case 'fields': case 'args': return pairs(v);
      default: return String(v);
    }
  });
}

// ---- events ----

// One event sheet (a list of events) as lines (event-core/event-text.js: headings, "and"/"or", Else, sub-events).
export const eventLines = (events, screens, depth = 0, out = []) =>
  coreEventLines(events, (kind, item) => lineText(kind, item, screens), (c) => !!entryFor('cond', c.type)?.trigger, depth, out);

// ---- the app section ----

import { messageNames } from "./embed-bridge.js";
import { choicesOf } from "./web-page.js";

export const SETTINGS = [ // project key, text key, how it's written (null: the default, so left out)
  ['device', 'size', (v) => (v && v !== 'web' ? word(v) : null)],
  ['theme', 'theme', (v) => (v && v !== 'light' ? word(v) : null)],
  ['allowCamera', 'camera', (v) => (v ? 'on' : null)],
  ['allowMic', 'mic', (v) => (v ? 'on' : null)],
  ['allowYoutube', 'YouTube', (v) => (v ? 'on' : null)],
  ['allowAnyEmbed', 'any embed', (v) => (v ? 'on' : null)],
  ['phones', 'rearrange on phones', (v) => (v ? 'on' : null)],
  ['undo', 'undo after removing', (v) => (v ? 'on' : null)],
  ['fit', 'fit', (v) => (Number.isInteger(v) ? String(v) : null)],
];
const KNOWN_TOP = new Set(['plan', 'supabase', 'webPage','version', 'name', 'features', 'variables', 'screens', 'allScreens', 'functions', 'codes', 'groups', 'assets', 'sounds', 'pages', 'extensions', 'model', ...SETTINGS.map((s) => s[0])]);

function cell(v) { return (Array.isArray(v) ? JSON.stringify(v) : String(v ?? '')).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, '\\n'); }

const FROM_SHEET = ' (from a Google Sheet)', OWN_ROWS = ' (own rows, from Supabase)', SHARED_ROWS = ' (shared rows, from Supabase)';
function variableLines(v) {
  const rem = v.remember ? ' (remembered)' : '';
  if (v.computed) return [`- computed ${v.name}${inSteps(v.computed) ? '' : ` = ${v.computed.f}`}`]; // in steps: # Computed total, further down
  if (!v.table) return [`- ${Array.isArray(v.value) ? 'list' : 'variable'} ${v.name} = ${json(v.value)}${rem}`];
  const fields = v.table.fields || [];
  const typed = typedFields(fields);
  const head = fields.map((f) => (f.computed ? `${f.name} (computed)` : f.type === 'link' ? `${f.name} (links to ${f.to})` : f.type && f.type !== 'text' ? `${f.name} (${f.type})` : f.name));
  const out = [`- table ${v.name}: ${head.join(', ')}${isShared(v) ? SHARED_ROWS : isOwn(v) ? OWN_ROWS : isOnline(v) ? FROM_SHEET : ''}${rem}`]; // which sheet or project stays out: this text goes to AI chats
  for (const f of fields) if (f.computed && !inSteps(f.computed)) out.push(`  - computed ${f.name} = ${f.computed.f}`);
  if (typed.length && (v.value || []).length) {
    out.push('', `  | ${typed.map((f) => cell(f.name)).join(' | ')} |`, `  |${typed.map(() => '---|').join('')}`);
    for (const row of v.value) out.push(`  | ${typed.map((f) => cell(row[f.name])).join(' | ')} |`);
    out.push('');
  }
  return out;
}

function appLines(project) {
  const out = [`- event text: ${EVENT_TEXT_NUMBER}`];
  const lvl = project.features?.level;
  const featuresOther = Object.keys(project.features || {}).some((k) => k !== 'level');
  if (featuresOther) out.push(`- features: ${json(project.features)}`);
  else if (lvl != null && lvl !== 4) out.push(`- level: ${lvl}`);
  for (const [key, name, write] of SETTINGS) { const w = write(project[key]); if (w != null) out.push(`- ${name}: ${w}`); }
  if (project.webPage) {
    const w=project.webPage;
    out.push("- web page: on");
    for (const [key, label] of [["sends","sends to the page"],["listens","gets from the page"]]) for (const n of messageNames(w[key])) {
      const choices=choicesOf(w,n);
      out.push(`- ${label}: param ${n}${choices.length ? " ("+choices.map((v) => JSON.stringify(v)).join(", ")+")" : ""}`);
    }
  }
  for (const ext of project.extensions || []) out.push(`- extension ${word(ext)}`);
  for (const k of Object.keys(project)) if (!KNOWN_TOP.has(k)) out.push(`- ${k}: ${json(project[k])}`); // anything newer, kept as it is
  for (const a of project.assets || []) out.push(`- uploaded picture ${word(a.name)}`);
  for (const s of project.sounds || []) out.push(`- uploaded sound ${word(s.name)}${s.title ? ` ${q(s.title)}` : ''}`);
  const written = writtenPages(project); // a ready-made part's settings are with its object
  for (const p of project.pages || []) if (!written.has(p.name)) out.push(`- uploaded ${p.kind === 'model' ? '3D file' : 'page'} ${word(p.name)}`);
  if (project.model?.name) out.push(`- uploaded model ${word(project.model.name)}`);
  for (const g of project.groups || []) out.push(`- group ${g.name} = [${(g.members || []).join(', ')}]`);
  for (const v of project.variables || []) out.push(...variableLines(v));
  while (out[out.length - 1] === '') out.pop();
  return out;
}

// ---- objects ----

const KIND_WORD = Object.fromEntries(Object.values(COMPONENTS).map((c) => [c.id, c.label.toLowerCase()]));
const SKIP = new Set(['fromRow', 'id', 'x', 'y', 'w', 'h', 'text', 'visible', 'vars', 'parent', 'tab', 'side', 'fill', 'where']);

// An instance's other properties, written like CSS declarations: "name: value", one rule for all of them, so they
// can come in any order when read (decided 13 Dec 2026, Matthew). Values: numbers as they are, yes / no, names
// (pictures, sounds, objects) as words, other text in quotes. Anything without a friendly name is "key: JSON value".
const yn = (v) => (v ? 'yes' : 'no');
function propWords(kind, key, v, inst = null) {
  switch (key) {
    case 'color': return `${kind === 'drawing' ? 'pen colour' : 'colour'}: ${q(v)}`;
    case 'image': return v === '' ? 'picture: none' : `picture: ${named('Pictures', v)}`; // an empty Image says so (issue log 24), or it would read back as the default star
    case 'sound': return `sound: ${named('Sounds', v)}`;
    case 'source': {
      const k = kind === 'codebox' ? 'checks' : (kind === 'table' || kind === 'repeater') ? 'lists' : kind === 'pdf' ? 'marks' : 'shows';
      return `${k}: ${word(v)}${inst?.where ? ` where ${inst.where}` : ''}`;
    }
    case 'allowOpen': return `allow open: ${yn(v)}`;
    case 'player': return `player: ${yn(v)}`;
    case 'showBox': return `show box: ${yn(v)}`;
    case 'filterMode': return v === 'any' ? 'match: any' : '';
    case 'valign': return v === 'top' || v === 'bottom' ? `valign: ${v}` : '';
    case 'gridStyle': case 'style': return `style: ${word(v)}`; // a Grid's, and a Text's
    case 'on': return `on: ${yn(v)}`;
    case 'shutter': return `take-photo button: ${yn(v)}`;
    case 'look': return `look: ${word(v)}`;
    case 'align': case 'justify': return `${key}: ${word(v)}`;
    case 'wrap': case 'scroll': case 'border': return `${key}: ${yn(v)}`;
    case 'gap': case 'padding': return `${key}: ${json(v)}`;
    case 'takes': case 'label': case 'savesTo': case 'filters': case 'emptyText': return `${key}: ${q(v)}`;
    case 'from': case 'to': return `${key}: ${json(v)}`;
    case 'pen': return `pen size: ${json(v)}`;
    case 'link': case 'page': case 'file': case 'fills': case 'sends': case 'listens': case 'columns': case 'headings': case 'dates': case 'money': case 'summary': case 'edits': case 'also': case 'background': case 'options': case 'screens': case 'tabs': case 'titleField': case 'bodyField': case 'pictureField': case 'colourField': case 'layout': case 'chartType': case 'xField': case 'yField': case 'field': return `${key}: ${q(v)}`;
    default: return `${key}: ${typeof v === 'boolean' ? yn(v) : json(v)}`;
  }
}

function findParent(screen, parentId) {
  if (!screen || !parentId) return null;
  for (const obj of screen.objects || []) {
    const inst = (obj.instances || []).find((i) => i.id === parentId);
    if (inst) return { obj, inst };
  }
  return null;
}

function instanceWords(o, inst, lead, screen, screens = [], own = null) {
  const c = COMPONENTS[o.kind] || { props: {}, extra: {} };
  const parts = [lead];
  if ((inst.text ?? '') !== '') parts[0] += ` ${q(inst.text)}`;
  for (const { key } of copyValues(o)) if (inst[key]) parts.push(`${key}: ${q(inst[key])}`);
  const parentHit = findParent(screen, inst.parent);
  const parentLayout = parentHit ? insideLayout(parentHit.obj.kind, parentHit.inst) : 'free';
  const inFlow = !!parentHit && parentLayout !== 'free';
  // the place as four properties, named as in the Properties panel and Construct, so each can be set on its own
  if (inFlow || isPopup(o.kind, inst)) parts.push(`width: ${inst.w}`, `height: ${inst.h}`);
  else parts.push(`x: ${inst.x}`, `y: ${inst.y}`, `width: ${inst.w}`, `height: ${inst.h}`);
  if (inst.visible === false) parts.push('hidden: yes');
  const defaults = c.extra || {};
  if (o.everyScreen && inst === o.instances[0]) {
    parts.push('every screen: yes');
    if (o.notOn?.length) parts.push(`not on: ${q(o.notOn.map((id) => screens.find((s) => s.id === id)?.name).filter(Boolean).join(', '))}`);
  }
  const designed = o.kind === 'repeater' && screen.objects.some((x) => x.instances.some((i) => i.parent === inst.id));
  for (const [k, v] of Object.entries(inst)) {
    if (SKIP.has(k) || (inst.fromRow && Object.keys(inst.fromRow).some((n) => FROM_ROW[n] === k)) || copyKey(k) || (own && OWN_KEYS.has(k))) continue;
    if (k in defaults && json(defaults[k]) === json(v)) continue;
    if (designed && (k === 'titleField' || k === 'bodyField')) continue; // it shows only what's on it
    const w = propWords(o.kind, k, v, inst);
    if (w) parts.push(w);
  }
  for (const [k, src] of Object.entries(inst.fromRow || {})) parts.push(`${k}: ${src}`); // picture: row.photo
  if (own) parts.push(...own);
  if (parentHit) {
    const nth = parentHit.obj.instances.indexOf(parentHit.inst); // the first is just its name
    parts.push(`in: ${word(parentHit.obj.name)}${nth > 0 ? ` (copy ${nth + 1})` : ''}`);
    if (inst.tab) parts.push(`tab: ${q(inst.tab)}`);
    if (inst.side && hasSides(parentHit.obj)) parts.push(`side: ${inst.side}`);
    if (inst.fill) parts.push('fill: yes');
  }
  // a copy's own value for an object variable ("variable" in front, so it can't clash with a property's name)
  const ivDefault = Object.fromEntries((o.instanceVars || []).map((iv) => [iv.name, iv.value]));
  for (const [k, v] of Object.entries(inst.vars || {})) if (json(ivDefault[k]) !== json(v)) parts.push(`variable ${k}: ${json(v)}`);
  return parts.join('; ');
}

const OWN_KEYS = new Set(['page', 'sends', 'listens']); // a ready-made part's: ready-made-text.js writes these when they're needed
export function objectLines(o, screen, project) {
  const [first, ...copies] = o.instances || [], made = readyMadeOf(project, o);
  if (made) {
    const lines = (inst, lead, before, under) => {
      const { parts, rows } = settingWords(project, screen, o, inst, made);
      return [`${before}- ${instanceWords(o, inst, lead, screen, project.screens, parts)}`, ...rows.map((r) => `${under}- ${r}`)];
    };
    return [
      ...lines(first, `${o.name}: ${made.title}`, '', '  '),
      ...(o.behaviours || []).map((b) => `  - ${behaviourText(b)}`),
      ...(o.instanceVars || []).map((iv) => `  - variable ${iv.name} = ${json(iv.value)}`),
      ...copies.flatMap((inst) => lines(inst, 'copy', '  ', '    ')),
    ];
  }
  // a Code box's code, or Formatted text's words, go on lines of its own, as a code part's does (code-parts.js reads both)
  const code = (o.kind === 'codebox' || o.kind === 'formatted') && first?.text ? codeBoxLines(first.text, o.kind === 'codebox' ? first.language : '') : null;
  const out = [`- ${instanceWords(o, (code ? { ...first, text: '' } : first) || { x: 0, y: 0, w: 0, h: 0 }, `${o.name}: ${KIND_WORD[o.kind] ?? word(o.kind)}`, screen, project.screens)}`, ...(code || [])];
  for (const b of o.behaviours || []) out.push(`  - ${behaviourText(b)}`);
  for (const iv of o.instanceVars || []) out.push(`  - variable ${iv.name} = ${json(iv.value)}`);
  for (const inst of copies) out.push(`  - ${instanceWords(o, inst, 'copy', screen, project.screens)}`);
  return out;
}

// ---- the whole app ----

export function eventText(project) {
  const screens = project.screens || [];
  const out = [`# App ${project.name ?? ''}`.trimEnd()];
  const app = appLines(project);
  if (app.length) out.push('', ...app);
  const gap = () => out.push('', '---', '');
  const section = (lines) => { gap(); out.push(...lines); };
  const shared = allScreensEvents(project);
  if (shared.length) section(sectionLines('All screens', [], shared, screens));
  for (const i of computedIn(project)) if (inSteps(i.computed)) section([`# Computed ${i.label}`, '', ...stepLines(i.computed.steps)]);
  for (const f of functionsOf(project)) section(functionLines(f, screens));
  for (const c of codesOf(project)) section(codeLines(c));
  for (const s of screens) {
    const head = s.height ? [`- height: ${s.height}`] : [];
    section(sectionLines(`Screen ${s.name}`, [...head, ...(s.objects || []).flatMap((o) => objectLines(o, s, project))], s.events, screens));
  }
  return out.join('\n') + '\n';
}

function sectionLines(title, lead, events, screens) {
  const out = [`# ${title}`];
  if (lead.length) out.push('', ...lead);
  const lines = eventLines(events, screens);
  if (lines.length) out.push('', ...lines);
  return out;
}

export function functionLines(f, screens) {
  const title = `Function ${f.name}(${(f.params || []).join(', ')})${f.copyPicked ? ', only the picked ones' : ''}`;
  return showsAsList(f)
    ? sectionLines(title, (f.events?.[0]?.actions || []).map((a) => `- ${lineText('act', a, screens)}`), [], screens)
    : sectionLines(title, [], f.events, screens);
}

// The sheet the Events tab is showing, with its heading: a screen's events (no objects), the All screens sheet,
// or a function (as the whole-app text prints it).
export function sheetEventText(project, { screen, all, fn } = {}) {
  const screens = project.screens || [];
  const lines = fn ? functionLines(fn, screens)
    : all ? sectionLines('All screens', [], allScreensEvents(project), screens)
    : sectionLines(`Screen ${screen.name}`, [], screen.events, screens);
  return lines.join('\n') + '\n';
}

// One screen's sheet (what the Events tab is showing), with its heading: events only.
export function screenEventText(project, screen) {
  const lines = eventLines(screen.events, project.screens || []);
  return [`# Screen ${screen.name}`, ...(lines.length ? ['', ...lines] : [])].join('\n') + '\n';
}

// Ready-made components in event text (event-core/LANGUAGE.md › Ready-made parts):
//   - Line1: number line; x: 24; y: 80; width: 366; height: 240; smallest number: -6; largest number: 4
//     - point "A"; at: -4
// Every setting is written with the words of its Properties panel, which come from the component's `face`
// (component-contract.js), so a new component needs nothing here. A list is a line for each of its rows.
import { READY_MADE, partOf, isReadyMade } from './ready-made.js';
import { checkSettings } from './component-contract.js';
import { messageNames } from './embed-bridge.js';

const json = (v) => JSON.stringify(v);
const words = (s) => s[0].toLowerCase() + s.slice(1); // "In event A" → "in event A"
const value = (v) => (typeof v === 'boolean' ? (v ? 'yes' : 'no') : json(v));
const newest = (id) => READY_MADE.find((c) => c.id === id).face.version;
const names = (list) => list.map((m) => m.name).join(', ');
const pageOf = (project, inst) => (project.pages || []).find((p) => p.name === inst?.page && isReadyMade(p));

// ---- writing ----

// Which component an object is, when all its copies are the same one; otherwise null, and it's written as an Embed
export function readyMadeOf(project, o) {
  if (o.kind !== 'embed' || !o.instances?.length) return null;
  const pages = o.instances.map((i) => pageOf(project, i)), [first] = pages;
  const part = first && partOf(first);
  return part && pages.every((p) => p && p.component === first.component && p.version === first.version && !checkSettings(part.face, p.settings ?? {}).problems.length)
    ? { id: first.component, version: first.version, title: words(part.title), face: part.face } : null;
}
// The pages those objects use, which the app's own lines don't have to name
export function writtenPages(project) {
  const all = new Set(), asEmbed = new Set();
  for (const s of project.screens || []) for (const o of s.objects || []) {
    const made = readyMadeOf(project, o);
    for (const i of o.instances || []) (made ? all : asEmbed).add(i.page);
  }
  return new Set([...all].filter((n) => !asEmbed.has(n)));
}

// An earlier object whose first copy has the same settings page: { name, screen } (Duplicate gives both the same one)
function sharedWith(project, screen, o, inst) {
  for (const s of project.screens) {
    for (const x of s.objects) {
      if (x === o) return null;
      if (x.instances?.[0]?.page === inst.page && readyMadeOf(project, x)) return s === screen ? x.name : `${json(s.name)}.${x.name}`;
    }
  }
  return null;
}

// One copy's settings: { parts: pieces of its own line, rows: the lines under it }. A copy that shares the first one's has none.
export function settingWords(project, screen, o, inst, made) {
  const parts = [], rows = [], first = o.instances[0];
  for (const [key, list] of [['sends', made.face.sends], ['listens', made.face.actions]]) {
    if (messageNames(inst[key]).join() !== messageNames(names(list)).join()) parts.push(`${key}: ${json(inst[key] ?? '')}`);
  }
  if (inst !== first && inst.page === first.page) return { parts, rows };
  if (inst === first) {
    const from = sharedWith(project, screen, o, inst);
    if (from) return { parts: [...parts, `settings from: ${from}`], rows };
    if (made.version !== newest(made.id)) parts.push(`version: ${made.version}`);
  }
  const { settings } = checkSettings(made.face, pageOf(project, inst).settings ?? {});
  for (const s of made.face.settings) {
    if (s.type !== 'list') { parts.push(`${words(s.label)}: ${value(settings[s.name])}`); continue; }
    if (!settings[s.name].length) parts.push(`${words(s.label)}: none`);
    for (const row of settings[s.name]) rows.push(rowWords(s, row));
  }
  return { parts, rows };
}
// every: quiet ones too, to show an AI all there is
function rowWords(s, row, every = false) {
  const [first, ...rest] = s.fields;
  return [`${s.itemLabel} ${value(row[first.name])}`, ...rest.filter((f) => every || !(f.quiet && row[f.name] === f.default)).map((f) => `${words(f.label)}: ${value(row[f.name])}`)].join('; ');
}

// ---- reading ----

// The component an object's line starts with, or null
export const partNamed = (lead) => READY_MADE.find((c) => c.title.toLowerCase() === lead.trim().toLowerCase()) ?? null;
export const PART_WORDS = READY_MADE.map((c) => c.title.toLowerCase());

const called = (s, key) => [s.label, s.name].some((n) => n.toLowerCase() === key);
const plain = (type, text, read) => {
  if (type === 'yesno') return /^(yes|true)$/i.test(text) ? true : /^(no|false)$/i.test(text) ? false : text;
  if (type === 'number') { const n = Number(text); return text !== '' && Number.isFinite(n) ? n : text; }
  return read(text);
};

// Take a component's own settings out of a line's pieces: { given, rest, version, from }. `read` takes the quotes off.
export function takeSettings(face, pieces, read) {
  const given = {}, rest = [];
  let version = null, from = null;
  for (const piece of pieces) {
    const m = piece.trim().match(/^([A-Za-z][\w -]*?)\s*:\s*(.*)$/), key = m?.[1].toLowerCase();
    const s = m && face.settings.find((x) => called(x, key));
    if (s && s.type !== 'list') given[s.name] = plain(s.type, m[2].trim(), read);
    else if (s && /^none$/i.test(m[2].trim())) given[s.name] = [];
    else if (s) return { problem: `Write each ${s.itemLabel} on its own line under this one, such as "  - ${rowWords(s, Object.fromEntries(s.fields.map((f) => [f.name, f.default])))}"` };
    else if (key === 'version') version = read(m[2].trim());
    else if (key === 'settings from') from = m[2].trim();
    else rest.push(piece);
  }
  return { given, rest, version, from };
}

// `point "A"; at: -4` → { name: 'points', row }, or { problem }. null when the line isn't a row of this component.
export function readRow(face, pieces, read) {
  const [lead, ...more] = pieces.map((p) => p.trim());
  const s = face.settings.find((x) => x.type === 'list' && new RegExp(`^${x.itemLabel}(?=$|[\\s"“])`, 'i').test(lead));
  if (!s) return null;
  const row = {}, first = lead.slice(s.itemLabel.length).trim();
  if (first) row[s.fields[0].name] = plain(s.fields[0].type, first, read);
  for (const piece of more.filter(Boolean)) {
    const m = piece.match(/^([A-Za-z][\w -]*?)\s*:\s*(.*)$/), f = m && s.fields.find((x) => called(x, m[1].toLowerCase()));
    if (!f) return { problem: `A${/^[aeiou]/.test(s.itemLabel) ? 'n' : ''} ${s.itemLabel} has ${s.fields.slice(1).map((x) => `"${words(x.label)}: …"`).join(' and ')} after its ${words(s.fields[0].label)}` };
    row[f.name] = plain(f.type, m[2].trim(), read);
  }
  return { name: s.name, row };
}
export const rowKinds = (face) => face.settings.filter((s) => s.type === 'list').map((s) => s.itemLabel);

// Every component object the text had, made into the app's pages. `found`: [{ screen, o, inst, id, version, from, given, lines, l }]
export function makePages(project, found, taken, say) {
  const pages = [], names_ = new Set(taken), byFirst = new Map();
  const nameFor = (base) => { let name = base, n = 2; while (names_.has(name)) name = `${base}_${n++}`; names_.add(name); return name; };
  const add = (f, settings, version) => {
    const { problems } = checkSettings(partOf({ component: f.id, version }).face, settings);
    for (const p of problems) say(f.lines[p.name]?.[p.row] ?? f.l, p.message.replace(/^Row \d+: /, ''));
    const page = { name: nameFor(f.o.name.toLowerCase()), component: f.id, version, settings: checkSettings(partOf({ component: f.id, version }).face, settings).settings };
    pages.push(page);
    f.inst.page = page.name;
    return page;
  };
  for (const f of found.filter((x) => !x.from)) {
    const first = byFirst.get(f.o), version = f.version ?? first?.version ?? newest(f.id);
    if (!partOf({ component: f.id, version })) { say(f.l, `This App Builder doesn’t have version ${version} of it. Leave version out for the newest`); continue; }
    if (first && !Object.keys(f.given).length) f.inst.page = first.name;
    else { const page = add(f, { ...first?.settings, ...f.given }, version); if (!first) byFirst.set(f.o, page); }
  }
  // the ones that share another object's settings
  for (const f of found.filter((x) => x.from)) {
    const m = f.from.match(/^(?:("(?:[^"\\]|\\.)*"|[\w ]+)\.)?(\w+)$/), on = m?.[1] && (m[1][0] === '"' ? JSON.parse(m[1]) : m[1]);
    const source = m && found.find((x) => x.o.name === m[2] && x.id === f.id && !x.from && (on ? x.screen.name === on : x.screen === f.screen));
    if (!source) { say(f.l, `There’s no ${words(READY_MADE.find((c) => c.id === f.id).title)} called ${f.from} to take settings from`); continue; }
    if (source.inst.page) f.inst.page = source.inst.page;
    const page = pages.find((p) => p.name === source.inst.page);
    if (page) byFirst.set(f.o, page);
  }
  for (const f of found) if (!f.inst.page && byFirst.has(f.o)) f.inst.page = byFirst.get(f.o).name;
  return pages;
}

// ---- for an AI ----

// What each one is and how it's written, for the AI prompt
export function partLines() {
  return READY_MADE.flatMap((c) => {
    const { face } = c, one = face.settings.filter((s) => s.type !== 'list'), lists = face.settings.filter((s) => s.type === 'list');
    const KINDS = { yesno: 'yes or no', text: 'text', colour: 'a colour', picture: 'the name of a picture in the app, or "" for its own example', model: 'the name of a 3D file in the app, or ""' };
    const limits = (s) => KINDS[s.type] ?? (s.type === 'choice' ? s.options.join(', ') : 'number');
    const usual = (s) => (s.default === '' || String(s.default).length > 60 ? '' : `, usually ${value(s.default)}`);
    const aside = (s) => (s.type === 'text' && s.help && s.name !== 'title' ? `. ${s.help.replace(/\.$/, '')}` : '');
    return [
      `- ${words(c.title)}: ${c.description} Give it width: ${face.size.width}; height: ${face.size.height}.`,
      ...(one.length ? [`  - settings: ${one.map((s) => `\`${words(s.label)}\` (${limits(s)}${usual(s)}${aside(s)})`).join(', ')}`] : []),
      ...lists.map((s) => `  - ${s.min || 'up to'}${s.min ? ' to' : ''} ${s.max} lines under it, such as \`  - ${rowWords(s, (face.example[s.name] ?? s.default)[0], true)}\`${s.help ? `. ${s.help.replace(/\.$/, '')}` : ''}`),
      `  - sends: ${face.sends.map((m) => `\`${m.name}\` (${m.help.replace(/\.$/, '')})`).join(', ')}`,
      `  - gets: ${face.actions.map((m) => `\`Send to ${face.objectName}: param ${m.name} = ${json(m.example)}\` (${m.does}${m.type === 'true' ? '' : `. ${m.help.replace(/\.$/, '')}`})`).join(', ')}`,
    ];
  });
}

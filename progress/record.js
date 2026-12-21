// My progress: the record. Plain text, entries only ever added, so the same text is the export file and reads
// fine in Notepad or a drive preview. No DOM here, so Node tests can use it too.
//
//   -- 2026-12-21 10:42:05 · k3f9a1 · tutorials › Loops › Repeat a pattern
//   unit: unit:tutorials/code/python-foundations/repeat | Loops
//   aim: node:AC9TDI8P02 | Repeat steps with a loop
//   where: I got the square working
//   next: Try the spiral
//     (a second line of the same field starts with two spaces)
//
// Every block belongs to one unit. Current state (latest light per aim, latest status per item) is worked out by
// reading the blocks in order. Changing something adds a block; nothing is edited in place.

export const HEADER = 'My progress\nYour check-ins, kept in this browser. Export to keep a copy.\n';

const TEXT_FIELDS = ['where', 'next', 'stuck', 'notes'];
export const LIGHTS = ['ready', 'practice', 'stuck'];
export const ITEM_STATUS = { help: ['open', 'sorted'], next: ['todo', 'doing', 'done'] };

// Keys and ids never contain spaces or bars, so a field's parts split cleanly; free text always goes last.
export function cleanKey(k) { return String(k || '').trim().replace(/[\s|]+/g, '-').slice(0, 160); }
function oneLine(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function split(v, n) { // first n-1 parts on ' | ', the rest is the last part
  const out = []; let rest = v;
  for (let i = 0; i < n - 1; i++) { const j = rest.indexOf(' | '); if (j < 0) break; out.push(rest.slice(0, j)); rest = rest.slice(j + 3); }
  out.push(rest); return out;
}

export function newId() { return Math.random().toString(36).slice(2, 8).padEnd(6, '0'); }
export function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

// ---- text <-> blocks

export function parse(text) {
  const blocks = []; let b = null; let last = null;
  for (const raw of String(text || '').replace(/\r\n?/g, '\n').split('\n')) {
    const head = /^-- (\d{4}-\d\d-\d\d \d\d:\d\d(?::\d\d)?) · ([a-z0-9]+) · ?(.*)$/.exec(raw);
    if (head) { b = { date: head[1].length === 16 ? head[1] + ':00' : head[1], id: head[2], source: head[3].trim(), fields: [] }; blocks.push(b); last = null; continue; }
    if (!b) continue; // the header and anything before the first block
    if (raw.startsWith('  ') && last) { last.value += '\n' + raw.slice(2); continue; }
    const m = /^([a-z]+): ?(.*)$/.exec(raw);
    if (m) { last = { name: m[1], value: m[2] }; b.fields.push(last); } else last = null;
  }
  return blocks;
}

export function serialize(blocks) {
  return HEADER + blocks.map((b) => [`\n-- ${b.date} · ${b.id} · ${oneLine(b.source)}`,
    ...b.fields.map((f) => `${f.name}: ${String(f.value).replace(/\r\n?/g, '\n').split('\n').map((l, i) => (i ? '  ' + l : l)).join('\n')}`)].join('\n')).join('\n') + '\n';
}

// Join two records: blocks are matched by id, so importing the same file twice adds nothing.
export function merge(a, b) {
  const seen = new Set(a.map((x) => x.id));
  const all = a.concat(b.filter((x) => !seen.has(x.id) && seen.add(x.id)));
  return all.map((x, i) => [x, i]).sort((p, q) => (p[0].date < q[0].date ? -1 : p[0].date > q[0].date ? 1 : p[1] - q[1])).map((p) => p[0]);
}

// ---- building blocks

// ctx: the context a link or the page carries (unit, lesson, aims). Written into the first block the student saves.
export function contextFields(ctx) {
  const f = [];
  if (!ctx) return f;
  if (ctx.from && ctx.from.url) f.push({ name: 'from', value: `${ctx.from.url} | ${oneLine(ctx.from.name)}` });
  if (ctx.lesson && ctx.lesson.key) f.push({ name: 'lesson', value: `${cleanKey(ctx.lesson.key)} | ${ctx.lesson.url || ''} | ${oneLine(ctx.lesson.title)}` });
  for (const a of ctx.aims || []) {
    const k = cleanKey(a.key);
    f.push({ name: 'aim', value: `${k} | ${oneLine(a.text)}` });
    for (const c of a.ican || []) f.push({ name: 'ican', value: `${k} | ${oneLine(c)}` });
    if (a.check) f.push({ name: 'check', value: `${k} | ${a.check}` });
    if (a.buildup) f.push({ name: 'buildup', value: `${k} | ${a.buildup}` });
  }
  return f;
}

export function block(unit, source, fields, when) {
  return { date: stamp(when), id: newId(), source: oneLine(source), fields: [{ name: 'unit', value: `${cleanKey(unit.key)} | ${oneLine(unit.title)}` }, ...fields] };
}

export const field = {
  text: (name, v) => ({ name, value: String(v).trim() }),
  light: (aim, state, part) => ({ name: 'light', value: `${cleanKey(aim)} | ${state}${part ? ' | ' + oneLine(part) : ''}` }),
  item: (id, kind, text) => ({ name: 'item', value: `${id} | ${kind} | ${oneLine(text)}` }),
  status: (id, s) => ({ name: 'status', value: `${id} | ${s}` }),
  goal: (key, text) => ({ name: 'goal', value: `${cleanKey(key)} | ${oneLine(text)}` }),
  remove: (id) => ({ name: 'remove', value: id }),
  // Did last time's next step happen? Attached to the check-in that set it.
  follow: (checkinId, how) => ({ name: 'follow', value: `${checkinId} | ${how}` }),
};

// One overall light per stop uses the stop's own key, so it sits beside any per-aim lights.
export function stopLight(u) { return u.lights.get(u.key) || null; }

// ---- state

function safeUrl(u) { return /^https?:\/\/[^\s]+$/i.test(String(u || '').trim()) ? String(u).trim() : ''; }

export function state(blocks) {
  const units = new Map();
  const removed = new Set(blocks.flatMap((b) => b.fields.filter((f) => f.name === 'remove').map((f) => f.value.trim())));
  for (const b of blocks) {
    const uf = b.fields.find((f) => f.name === 'unit'); if (!uf) continue;
    const [key, title] = split(uf.value, 2);
    let u = units.get(key);
    if (!u) units.set(key, (u = { key, title, from: null, lessons: [], aims: new Map(), lights: new Map(), items: new Map(), checkins: [], follow: new Map(), first: b.date, last: b.date }));
    u.title = title || u.title; u.last = b.date;
    const ci = { id: b.id, date: b.date, source: b.source };
    for (const f of b.fields) {
      const v = f.value;
      if (TEXT_FIELDS.includes(f.name)) { ci[f.name] = (ci[f.name] ? ci[f.name] + '\n' : '') + v; continue; }
      if (f.name === 'from') { const [url, name] = split(v, 2); if (safeUrl(url)) u.from = { url: safeUrl(url), name }; }
      else if (f.name === 'lesson') { const [k, url, t] = split(v, 3); u.lessons = u.lessons.filter((l) => l.key !== k).concat({ key: k, url: safeUrl(url), title: t }); }
      else if (f.name === 'aim' || f.name === 'goal') {
        const [k, text] = split(v, 2); const a = u.aims.get(k) || { key: k, ican: [], mine: f.name === 'goal' };
        a.text = text; if (!u.aims.has(k)) u.aims.set(k, a); // an aim seen again keeps its place
      }
      else if (f.name === 'ican') { const [k, text] = split(v, 2); const a = u.aims.get(k); if (a && !a.ican.includes(text)) a.ican.push(text); }
      else if (f.name === 'check' || f.name === 'buildup') { const [k, url] = split(v, 2); const a = u.aims.get(k); if (a && safeUrl(url)) a[f.name] = safeUrl(url); }
      else if (f.name === 'light') { const [k, s, part] = split(v, 3); if (LIGHTS.includes(s)) u.lights.set(k, { state: s, part: part && part !== s ? part : '', date: b.date }); }
      else if (f.name === 'item') { const [id, kind, text] = split(v, 3); if (ITEM_STATUS[kind]) u.items.set(id, { id, kind, text, status: ITEM_STATUS[kind][0], date: b.date }); }
      else if (f.name === 'follow') { const [id, how] = split(v, 2); if (how === 'did' || how === 'still') u.follow.set(id, how); }
      else if (f.name === 'status') { const [id, s] = split(v, 2); const it = u.items.get(id); if (it && ITEM_STATUS[it.kind].includes(s)) { it.status = s; it.changed = b.date; } }
    }
    if (TEXT_FIELDS.some((n) => ci[n]) && !removed.has(b.id)) u.checkins.push(ci);
  }
  for (const u of units.values()) {
    u.lastNext = [...u.checkins].reverse().find((c) => c.next) || null;
    const items = [...u.items.values()];
    u.openHelp = items.filter((i) => i.kind === 'help' && i.status === 'open').length;
    u.openNext = items.filter((i) => i.kind === 'next' && i.status !== 'done').length;
  }
  return [...units.values()].sort((a, b) => (a.last < b.last ? 1 : a.last > b.last ? -1 : 0));
}

export function openLine(u) {
  const n = u.openHelp + u.openNext;
  if (!n) return 'Nothing open';
  return `${n} open item${n === 1 ? '' : 's'}${u.openHelp ? ` · ${u.openHelp} help request${u.openHelp === 1 ? '' : 's'} open` : ''}`;
}

// ---- plain text for copying (e.g. into a class OneNote help section)

const LIGHT_WORDS = { ready: 'Ready to move on', practice: 'Need more practice', stuck: 'Stuck, need help' };
export function lightWord(s) { return LIGHT_WORDS[s] || ''; }

export function unitAsText(u, { stuckOnly = false, noNotes = false } = {}) {
  const out = [u.title];
  const aims = [...u.aims.values()].filter((a) => !stuckOnly || (u.lights.get(a.key) || {}).state === 'stuck');
  for (const a of aims) {
    const l = u.lights.get(a.key);
    out.push(`- ${a.text}${a.mine ? ' (my goal)' : ''}${l ? `: ${lightWord(l.state)}${l.part ? ` (${l.part})` : ''}` : ''}`);
  }
  const help = [...u.items.values()].filter((i) => i.kind === 'help' && i.status === 'open');
  if (help.length) { out.push('', 'Help needed:'); help.forEach((i) => out.push(`- ${i.text}`)); }
  if (!stuckOnly) {
    const next = [...u.items.values()].filter((i) => i.kind === 'next' && i.status !== 'done');
    if (next.length) { out.push('', 'Next steps:'); next.forEach((i) => out.push(`- ${i.text}${i.status === 'doing' ? ' (doing)' : ''}`)); }
  }
  const c = u.checkins[u.checkins.length - 1];
  if (c) {
    out.push('', `Last check-in (${c.date.slice(0, 10)}):`);
    for (const [n, label] of [['where', 'What I did'], ['next', 'Next'], ['stuck', 'Stuck on'], ...(stuckOnly || noNotes ? [] : [['notes', 'Notes']])]) if (c[n]) out.push(`${label}: ${c[n].replace(/\n/g, ' ')}`);
  }
  return out.join('\n');
}

// Moments worth marking, found only in the student's own record (nothing is tracked to make them).
export function moments(blocks) {
  const out = []; const wasStuck = new Map(); const seen = new Set();
  const add = (kind, key, title, date) => { if (!seen.has(kind + key)) { seen.add(kind + key); out.push({ kind, title, date }); } };
  const units = new Map();
  for (const b of blocks) {
    const uf = b.fields.find((f) => f.name === 'unit'); if (!uf) continue;
    const [ukey, title] = split(uf.value, 2); units.set(ukey, title || units.get(ukey));
    for (const f of b.fields) {
      if (f.name === 'light') { const [k, s] = split(f.value, 3); const id = ukey + ' ' + k;
        if (s === 'stuck') wasStuck.set(id, true); else if (s === 'ready' && wasStuck.get(id)) add('unstuck', id, units.get(ukey), b.date); }
      if (f.name === 'status' && / \| sorted$/.test(f.value)) add('hand', ukey + ' ' + f.value, units.get(ukey), b.date);
      if (f.name === 'follow' && / \| did$/.test(f.value)) add('back', ukey, units.get(ukey), b.date);
    }
  }
  return out;
}

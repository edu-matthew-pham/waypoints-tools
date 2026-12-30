// "Rearrange on phones" (project.phones): a web page or wide app shown on a phone puts its things one under another, at
// their own size, instead of shrinking the whole screen. Only where things are drawn changes: the design, the events and
// what's remembered stay as they are, so the same app on a laptop looks as it always did. No DOM (ui/stage.js measures).
import { behaviourOf } from './behaviours.js';

export const PHONE_WIDTH = 560; // a space this narrow, or narrower, is a phone's
export const EDGE = 12, GAP = 12;
const SLACK = 4; // a few pixels over each other isn't on top of each other

// ---- does it suit this screen? ----

const MOVERS = { draggable: 'Draggable', movesWithKeys: 'Moves with keys', staysInside: 'Stays inside', snapsToGrid: 'Snaps to grid' };
const PICTURES = new Set(['image', 'drawing', 'photo', 'video', 'map', 'embed']);
const over = (a, b) => a.x + SLACK < b.x + b.w && b.x + SLACK < a.x + a.w && a.y + SLACK < b.y + b.h && b.y + SLACK < a.y + a.h;
const actionsOf = (events) => (events || []).flatMap((e) => [...(e.actions || []), ...actionsOf(e.children)]);

// Why a screen keeps its own arrangement, in words for the maker, or '' when it can be rearranged. Where things are matters
// when they move about, or sit on a picture.
export function keepsItsPlace(project, screen) {
  const objects = [...(screen?.objects || []), ...(project.allScreens?.objects || [])];
  const mover = objects.find((o) => Object.keys(MOVERS).some((id) => behaviourOf(o, id)));
  if (mover) return `${mover.name} has ${MOVERS[Object.keys(MOVERS).find((id) => behaviourOf(mover, id))]}`;
  const here = new Set(objects.map((o) => o.name));
  for (const g of project.groups || []) if ((g.members || g.objects || []).some((n) => here.has(n))) here.add(g.name);
  const lists = [screen?.events, project.allScreens?.events, ...(project.functions || []).map((f) => f.events)];
  const moved = lists.flatMap(actionsOf).find((a) => a.type === 'setSize' && (a.prop === 'x' || a.prop === 'y') && here.has(a.target));
  if (moved) return `events move ${moved.target}`;
  if (/\bPointer\.[xy]\b/.test(JSON.stringify([screen?.events, project.allScreens?.events]))) return 'events use where the pointer is';
  const seen = objects.flatMap((o) => o.instances.filter((i) => !i.parent && i.visible !== false && !i.popup).map((i) => ({ name: o.name, kind: o.kind, x: i.x, y: i.y, w: i.w, h: i.h })));
  for (const p of seen) if (PICTURES.has(p.kind)) {
    const on = seen.find((o) => o !== p && !['shape', 'container'].includes(o.kind) && over(o, p) && o.w * o.h <= p.w * p.h);
    if (on) return `${on.name} sits on ${p.name}`;
  }
  return '';
}
export const rearranges = (project, screen) => project.phones === true && project.device !== 'phone' && !keepsItsPlace(project, screen);

// ---- the order things are read in ----

const within = (a, b) => a.x >= b.x - SLACK && a.y >= b.y - SLACK && a.x + a.w <= b.x + b.w + SLACK && a.y + a.h <= b.y + b.h + SLACK;

// split where a gap runs right across: into bands down the screen, or columns across it
function split(list, at, size) {
  const out = []; let end = -Infinity;
  for (const b of [...list].sort((m, n) => m[at] - n[at])) {
    if (!out.length || b[at] >= end - SLACK) out.push([]);
    out.at(-1).push(b);
    end = Math.max(end, b[at] + b[size]);
  }
  return out;
}

// boxes → lines of boxes, as they'd be read: bands from the top, and in a band each column in turn
export function linesOf(list) {
  if (list.length < 2) return list.length ? [list] : [];
  const bands = split(list, 'y', 'h');
  if (bands.length > 1) return bands.flatMap(linesOf);
  const columns = split(list, 'x', 'w');
  if (columns.length > 1) return columns.every((c) => c.length === 1) ? [columns.flat()] : columns.flatMap(linesOf);
  // something lies over the rest, such as a window an event shows: it goes just before the first thing it covers
  const top = [...list].reverse().find((a) => list.some((b) => b !== a && over(a, b))) || list.at(-1);
  const lines = linesOf(list.filter((b) => b !== top)), before = lines.findIndex((l) => l.some((b) => over(b, top)));
  lines.splice(before < 0 ? lines.length : before, 0, [top]);
  return lines;
}

// ---- how wide each is ----

const KEEPS_WIDTH = new Set(['button', 'toggle', 'image', 'shape', 'qrcode', 'drawing', 'photo', 'scanner', 'microbit', 'phonesensors']);
const SHRINKS = new Set(['input', 'dropdown', 'slider', 'progress']); // can sit beside a button, a bit narrower
const least = (b, room) => Math.min(room, b.w, SHRINKS.has(b.kind) ? 150 : b.kind === 'button' ? Math.max(56, String(b.text ?? '').length * 9 + 34) : b.w);

function widths(row, room) {
  const free = room - GAP * (row.length - 1), w = row.map((b) => least(b, room));
  const spare = () => free - w.reduce((a, b) => a + b, 0);
  // back towards the size they were made, each by its share of what's left
  const short = row.map((b, i) => Math.max(0, Math.min(b.w, free) - w[i])), all = short.reduce((a, b) => a + b, 0), part = all ? Math.min(1, Math.max(0, spare()) / all) : 0;
  short.forEach((s, i) => { w[i] += s * part; });
  const grows = (test) => row.map((b, i) => (test(b) ? i : -1)).filter((i) => i >= 0);
  let who = grows((b) => b.fill);
  if (!who.length) who = grows((b) => !KEEPS_WIDTH.has(b.kind) && b.kind !== 'text' && !b.backdrop);
  if (!who.length) who = grows((b) => b.kind === 'text' || b.backdrop || (b.kind === 'shape' && b.h <= 6));
  if (!who.length && row.length === 1 && row[0].kind === 'button' && w[0] > free * 0.6) who = [0];
  const each = Math.max(0, spare()) / (who.length || 1);
  for (const i of who) w[i] += each;
  return w.map(Math.floor);
}

// Put boxes ({ id, kind, x, y, w, h, text, fill }, in the order they're drawn) into `width`.
//   measure(box, width) → how tall it is at that width     as: 'free' (read from where they are), 'column' or 'row' (in the order given)
//   middle: the middle of the screen it was designed on, so a picture in the middle stays there
// → { places: [{ id, x, y, w, h }], height }
export function arrange(boxes, { width, measure, edge = EDGE, gap = GAP, as = 'free', middle = null }) {
  const room = Math.max(40, width - edge * 2), places = [];
  // a coloured box with things on it stays behind them
  let units = boxes;
  if (as === 'free') {
    const used = new Set();
    units = [];
    boxes.forEach((b, n) => {
      if (used.has(b)) return;
      const on = b.kind === 'shape' || (b.kind === 'container' && !b.holds) ? boxes.slice(n + 1).filter((o) => !used.has(o) && within(o, b)) : [];
      on.forEach((o) => used.add(o));
      units.push(on.length ? { ...b, backdrop: on } : b);
    });
  }
  const lines = as === 'column' ? units.map((b) => [b]) : as === 'row' ? [units] : linesOf(units);
  let y = edge;
  for (const line of lines) {
    // as many side by side as there's room for
    const rows = [[]];
    for (const b of line) {
      const row = rows.at(-1);
      if (row.length && [...row, b].reduce((a, o) => a + least(o, room), GAP * row.length) > room) rows.push([b]); else row.push(b);
    }
    for (const row of rows) {
      if (!row.length) continue;
      const ws = widths(row, room), inside = [];
      const hs = row.map((b, i) => {
        if (!b.backdrop) return Math.ceil(measure(b, ws[i]));
        inside[i] = arrange(b.backdrop, { width: ws[i], measure });
        return inside[i].height;
      });
      const tall = Math.max(...hs);
      let x = edge;
      if (row.length === 1 && middle != null && ws[0] < room && Math.abs(row[0].x + row[0].w / 2 - middle) < middle * 0.1) x += Math.floor((room - ws[0]) / 2);
      row.forEach((b, i) => {
        const at = y + (tall <= 80 ? Math.floor((tall - hs[i]) / 2) : 0);
        places.push({ id: b.id, x, y: at, w: ws[i], h: hs[i] });
        for (const p of inside[i]?.places || []) places.push({ ...p, x: p.x + x, y: p.y + at });
        x += ws[i] + GAP;
      });
      y += tall + gap;
    }
  }
  return { places, height: lines.length ? y - gap + edge : edge * 2 };
}

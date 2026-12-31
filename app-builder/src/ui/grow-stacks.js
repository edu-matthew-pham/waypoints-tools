// Long words in a Container (or Tabs) that stacks its things: a Text that needs more room than it was given gets it, and so
// does Formatted text while there's room. What's under them moves down, and the container gets taller, into the empty space
// below it. When there's none left, what's in the container scrolls. A container whose words fit is left as it was designed.
// Only sums: ui/stage.js measures the words and draws the answer.
import { insideLayout, isPopup } from '../core/components.js';

const SLACK = 4, GAP = 8, FILL = 40, TAB_BAR = 40; // SLACK: a line that's a few pixels tight was always drawn that way. GAP: kept clear below
const num = (v) => Number(v) || 0;
const isBox = (it) => it.kind === 'container' || it.kind === 'tabs';

// How tall something placed freely can get before it meets what's below it, or the end of what it's on (within: its height)
export function roomBelow(box, others, within) {
  const end = box.y + box.h; let to = within - GAP;
  for (const o of others) {
    if (o.x >= box.x + box.w || o.x + o.w <= box.x) continue;
    if (o.y >= end - SLACK) to = Math.min(to, o.y - GAP);
    else if (o.y <= box.y && o.y + o.h >= end) to = Math.min(to, o.y + o.h - GAP); // it's drawn on this, such as a coloured Box
  }
  return Math.max(box.h, to - box.y);
}

// items: what's showing, as the stage has it, [{ id, kind, props }]. words: id -> how tall its words are, for each Text and
// Formatted text in a stack. size: the screen's. freely(parent): true where a box may grow as it likes (a card, which grows with it)
//   -> Map(id -> height), only for what's taller than it was designed
export function growStacks(items, words, size, freely = () => false) {
  const byId = new Map(items.map((i) => [i.id, i])), kids = new Map(), out = new Map();
  for (const it of items) { const p = byId.has(it.props.parent) ? it.props.parent : null; if (!kids.has(p)) kids.set(p, []); kids.get(p).push(it); }
  const under = (box) => kids.get(box.id) || [], layout = (box) => insideLayout(box.kind, box.props);
  const edges = (b) => 2 * num(b.props.padding) + (b.kind === 'container' && b.props.border === false ? 0 : 2) + (b.kind === 'tabs' ? TAB_BAR : 0);
  const scrolls = (b) => !!b.props.scroll || isPopup(b.kind, b.props);
  const stretched = (it) => { const b = byId.get(it.props.parent); return !!b && layout(b) === 'row' && (b.props.align || 'stretch') === 'stretch'; };
  const height = (it) => out.get(it.id) ?? (it.props.fill && layout(byId.get(it.props.parent)) === 'column' ? FILL : stretched(it) ? 0 : num(it.props.h));
  const need = (box) => {
    const things = under(box), gap = num(box.props.gap);
    if (layout(box) === 'column') return edges(box) + things.reduce((n, t) => n + height(t), 0) + gap * Math.max(0, things.length - 1);
    if (!box.props.wrap) return edges(box) + Math.max(0, ...things.map(height));
    // a row that wraps: line by line
    const wide = num(box.props.w) - 2 * num(box.props.padding) - 2; let lines = 0, at = 0, tall = 0;
    for (const t of things) { if (at && at + num(t.props.w) > wide) { lines += tall + gap; at = tall = 0; } at += num(t.props.w) + gap; tall = Math.max(tall, height(t)); }
    return edges(box) + lines + tall;
  };
  // the tallest a box could be
  const most = (box) => {
    if (scrolls(box)) return Infinity;
    const parent = byId.get(box.props.parent), p = box.props;
    if (parent && freely(parent)) return Infinity;
    if (!parent || layout(parent) === 'free') return roomBelow(p, (kids.get(parent?.id ?? null) || []).filter((o) => o !== box && !isPopup(o.kind, o.props)).map((o) => o.props), parent ? num(parent.props.h) - edges(parent) + 2 * num(parent.props.padding) : size.h);
    return layout(parent) === 'row' ? most(parent) - edges(parent) : height(box) + most(parent) - need(parent);
  };
  // from the inside out: a box that has to be taller tells the one it's in
  const settle = (it) => {
    for (let box = byId.get(it.props.parent); box && isBox(box) && layout(box) !== 'free' && !scrolls(box); box = byId.get(box.props.parent)) {
      const parent = byId.get(box.props.parent), loose = !parent || layout(parent) === 'free', want = loose ? Math.min(need(box), most(box)) : need(box);
      if (want > num(box.props.h) + SLACK || (stretched(box) && want > num(parent.props.h) - edges(parent) + SLACK)) out.set(box.id, want); else break;
      if (loose) break;
    }
  };
  const inStack = (it) => { const b = byId.get(it.props.parent); return !!b && isBox(b) && layout(b) !== 'free' && !it.props.fill && words.has(it.id); };
  const has = (it) => { const b = byId.get(it.props.parent); return stretched(it) ? num(b.props.h) - edges(b) : num(it.props.h); };
  const longer = items.filter((it) => inStack(it) && words.get(it.id) > has(it) + SLACK);
  for (const it of longer) if (it.kind === 'text') { out.set(it.id, words.get(it.id)); settle(it); }
  // Formatted text scrolls inside itself, so it only takes the room there is
  for (const it of longer) if (it.kind === 'formatted') {
    const box = byId.get(it.props.parent), room = layout(box) === 'row' ? most(box) - edges(box) : has(it) + most(box) - need(box), tall = Math.min(words.get(it.id), room);
    if (tall > has(it) + SLACK) { out.set(it.id, tall); settle(it); }
  }
  return out;
}

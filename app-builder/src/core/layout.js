// How big a Container or Tabs has to be for what's in it, worked out without a page, so event text and the checker can use it.
// The numbers are the stage's own (ui/stage.js and style.css): a 40-pixel tab bar, and a 1-pixel border each side.
//   giveHeights(screen, size)  a Container or Tabs that holds things and was written with no height gets one (event-text-read.js)
//   tooSmall(project)          -> [{ objectId, message }]  boxes too short or narrow for what's in them, and things past the screen's edge
import { PANEL_BAR, insideLayout, isPopup, tabNames } from './components.js';
import { hasSides, onSide } from './behaviours.js';
import { sizeOf } from './project.js';
import { cardWidth } from './cards.js';

const TAB_BAR = 40, SMALL = 100, CLOSE = 6; // SMALL: a box that scrolls still has to show this much. CLOSE: a few pixels over is fine
const isBox = (o) => o.kind === 'container' || o.kind === 'tabs';
const num = (v, d = 0) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : d);
const layoutOf = (b) => insideLayout(b.kind, b);
const edges = (b) => 2 * num(b.padding, 12) + (b.kind === 'container' && b.border === false ? 0 : 2);
const bar = (b) => (b.kind === 'tabs' ? TAB_BAR : isPopup(b.kind, b) ? PANEL_BAR : 0);

// every object copy on a screen, with its kind and name; inst is the one in the project, to change
const flat = (screen) => (screen.objects || []).flatMap((o) => o.instances.map((inst) => ({ ...inst, ...(isPopup(o.kind, inst) ? { scroll: true } : {}), inst, kind: o.kind, name: o.name, sides: hasSides(o) })));
const inside = (all, box, tab) => { const first = tabNames(box.tabs)[0]; return all.filter((x) => x.parent === box.id && x.visible !== false && (box.sides ? !tab || onSide(x, tab === 'back') : box.kind !== 'tabs' || (x.tab || first) === tab)); };
const tabsOf = (box) => (box.kind === 'tabs' ? tabNames(box.tabs) : box.sides ? ['front', 'back'] : [null]);

// The height (or width) of a box that would show everything in one tab of it. free: things sit where they're put
function needs(all, box, tab, way = 'h') {
  const things = inside(all, box, tab), layout = layoutOf(box), along = layout === 'column' ? 'h' : layout === 'row' ? 'w' : null;
  if (!things.length) return 0;
  const size = (x) => (x.fill && along === way ? (isBox(x) ? SMALL : 40) : num(x[way]));
  const extra = way === 'h' ? bar(box) : 0;
  if (!along) return Math.max(...things.map((x) => num(way === 'h' ? x.y : x.x) + num(x[way]))) + 2 + extra;
  const sum = along === way ? things.reduce((n, x) => n + size(x), 0) + num(box.gap, 10) * (things.length - 1) : Math.max(...things.map(size));
  return Math.ceil(sum + edges(box) + extra);
}
const most = (all, box, way) => Math.max(0, ...tabsOf(box).map((t) => needs(all, box, t, way)));

// What's left for a box beside the other things in the box (or on the screen) it's in
function space(all, box, size) {
  if (isPopup(box.kind, box)) return size.h - 16;
  const parent = all.find((x) => x.id === box.parent);
  if (!parent) return size.h - num(box.y) - 8;
  const room = num(parent.h) - bar(parent) - edges(parent), layout = layoutOf(parent);
  if (layout === 'row') return room;
  if (layout === 'free') return num(parent.h) - bar(parent) - num(box.y) - 2;
  const others = inside(all, parent, parent.sides ? (box.side === 'back' ? 'back' : 'front') : box.tab || tabNames(parent.tabs)[0] || null).filter((x) => x.id !== box.id);
  return room - others.reduce((n, x) => n + (x.fill ? 40 : num(x.h)) + num(parent.gap, 10), 0);
}

// A box with no height was given the default (44 for Tabs: only its bar). Give it what it needs, or the space there is
export function giveHeights(screen, size, missing) {
  if (!missing.size) return;
  const depth = (x, all) => { let n = 0, p = x; while ((p = all.find((y) => y.id === p.parent)) && n < 30) n++; return n; };
  const boxes = flat(screen).filter((x) => isBox(x) && missing.has(x.inst) && flat(screen).some((y) => y.parent === x.id));
  const order = boxes.map((x) => [depth(x, flat(screen)), x]).sort((a, b) => b[0] - a[0]);
  for (const [, x] of order) x.inst.h = most(flat(screen), x, 'h'); // the deepest first, so the ones round them know
  for (const [, x] of order.reverse()) {
    const all = flat(screen), now = all.find((y) => y.id === x.id), want = most(all, now, 'h'), there = Math.floor(space(all, now, size));
    x.inst.h = want <= there || there < 2 * SMALL ? want : there;
    if (x.inst.h < want && layoutOf(now) !== 'free' && !x.inst.popup) x.inst.scroll = true; // it can't all show at once
  }
}

const list = (things) => (things.length === 1 ? things[0].name : things.length === 2 ? `${things[0].name} and ${things[1].name}` : `${things[0].name} and ${things.length - 1} more`);

export function tooSmall(project) {
  const found = [];
  for (const screen of project.screens) {
    const size = sizeOf(project, screen), all = flat(screen), add = (x, message) => found.push({ objectId: `${screen.id}\0${x.name}`, message });
    for (const box of all.filter((x) => isBox(x) && x.visible !== false && !x.fill)) {
      const layout = layoutOf(box);
      for (const way of ['h', 'w']) {
        // across a box, things stretch to fit it unless its align says otherwise; a parent stretches a box's own width the same way
        const parent = all.find((x) => x.id === box.parent), stretched = parent && layoutOf(parent) !== 'free' && (parent.align || 'stretch') === 'stretch' && (layoutOf(parent) === 'column' ? way === 'w' : way === 'h');
        if (stretched || (layout !== 'free' && (layout === 'column') !== (way === 'h') && (box.align || 'stretch') === 'stretch')) continue;
        if (layout === 'row' && box.wrap && way === 'w') continue;
        const tight = tabsOf(box).map((tab) => ({ tab, need: needs(all, box, tab, way) })).filter(({ need }) => need > num(box[way]) + CLOSE).sort((a, b) => b.need - a.need)[0];
        if (!tight) continue;
        const has = num(box[way]), word = way === 'h' ? 'height' : 'width', shows = has - (way === 'h' ? bar(box) : 0) - 2;
        if (box.scroll && (way === 'w' || shows >= SMALL)) continue; // it scrolls, and shows enough to scroll
        // what's cut: past the end of the room
        const things = inside(all, box, tight.tab), room = has - (way === 'h' ? bar(box) : 0) - 2; let at = num(box.padding, 12); const cut = [];
        for (const x of things) { const s = num(x[way]), from = layout === 'free' ? num(way === 'h' ? x.y : x.x) : (layout === 'column') === (way === 'h') ? at : box.align === 'center' ? (room - s) / 2 : box.align === 'end' ? room - num(box.padding, 12) - s : num(box.padding, 12); if (from + s > room + CLOSE || from < -CLOSE) cut.push(x); at += s + num(box.gap, 10); }
        if (!cut.length) continue;
        const there = way === 'h' ? Math.floor(space(all, box, size)) : Infinity, fits = tight.need <= there || there < 2 * SMALL;
        const where = tight.tab ? `, on its ${tight.tab}${box.sides ? '' : ' tab'}` : '';
        add(box, `${box.name} is too ${way === 'h' ? 'short' : 'narrow'} for what's in it${where}: ${list(cut)} ${cut.length > 1 ? 'are' : 'is'} cut off. It's ${has} and needs ${tight.need}, so give it ${word}: ${fits ? tight.need : there}${fits ? '' : ' (the space there is) and scroll: yes'}.`);
      }
    }
    for (const box of all.filter((x) => x.kind === 'repeater')) {
      const room = cardWidth(box), wide = all.filter((x) => x.parent === box.id && num(x.x) + num(x.w) > room + CLOSE);
      if (wide.length) add(box, `Each card in ${box.name} is ${room} wide, so ${list(wide)} ${wide.length > 1 ? 'are' : 'is'} cut off. Make ${wide.length > 1 ? 'them' : 'it'} narrower, or give ${box.name} fewer columns.`);
    }
    for (const x of all.filter((y) => !y.parent && y.visible !== false && !y.popup)) {
      const right = num(x.x) + num(x.w), foot = num(x.y) + num(x.h);
      if (foot > size.h + CLOSE) add(x, `${x.name} goes past the bottom of the screen: it ends at ${foot}, and the screen is ${size.h} tall. ${size.h - num(x.y) - 8 >= 40 ? `Give it height: ${size.h - num(x.y) - 8}, or move it up` : `Move it up to y: ${Math.max(0, size.h - num(x.h) - 8)} or less`}.`);
      if (right > size.w + CLOSE) add(x, `${x.name} goes past the right edge of the screen: it ends at ${right}, and the screen is ${size.w} wide. ${size.w - num(x.x) - 8 >= 40 ? `Give it width: ${size.w - num(x.x) - 8}, or move it left` : `Move it left to x: ${Math.max(0, size.w - num(x.w) - 8)} or less`}.`);
      if (num(x.x) < -CLOSE || num(x.y) < -CLOSE) add(x, `${x.name} starts past the ${num(x.y) < -CLOSE ? 'top' : 'left edge'} of the screen. Its x and y should be 0 or more.`);
    }
  }
  return found;
}

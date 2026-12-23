// Mistakes that show without running an app: found for the AI window by core/try-app.js, before the app is used.
// All are ones ChatGPT made and running it didn't explain (23 Dec 2026).
//   lookOver(project) -> [{ eventId | objectId, message }]
import { tabNames } from './components.js';

const TAB_BAR = 42, USED = { button: 'press', input: 'type in', dropdown: 'use', toggle: 'use', slider: 'use', list: 'use', table: 'see', repeater: 'use', grid: 'use', drawing: 'use' };

export function lookOver(project) { return [...emptyElses(project), ...wrongRow(project), ...cutOff(project)]; }

// "### Else" with nothing under it, then the next step at the same level: that step was meant to be inside the Else, and runs every time
function emptyElses(project) {
  const found = [];
  const look = (events, depth) => {
    const list = (events || []).filter((ev) => ev.comment == null);
    list.forEach((ev, i) => {
      if (ev.else && !ev.conds?.length && !ev.actions?.length && !ev.children?.length && list[i + 1]) {
        const now = '#'.repeat(depth);
        found.push({ eventId: ev.id, message: `This Else is empty, so what comes next runs every time. If the next heading belongs to the Else, give it one more #: ${now}# instead of ${now}. Do the same for its own Else, and for every heading after it that belongs there.` });
      }
      look(ev.children, depth + 1);
    });
  };
  for (const sheet of [project.allScreens || {}, ...project.screens, ...(project.functions || [])]) look(sheet.events, 2);
  return found;
}

// List.clickedIndex on a list that's filtered: it counts the rows showing, so in the table it's some other row
function wrongRow(project) {
  const found = [], filtered = new Set(), sheets = [project.allScreens || {}, ...project.screens, ...(project.functions || [])];
  const each = (events, fn) => { for (const ev of events || []) { if (ev.comment == null) fn(ev); each(ev.children, fn); } };
  for (const s of sheets) each(s.events, (ev) => { for (const a of ev.actions || []) if (a.type === 'filterView') filtered.add(a.target); });
  for (const name of filtered) {
    const from = project.screens.flatMap((s) => s.objects || []).find((o) => o.name === name)?.instances[0]?.source;
    if (!from) continue;
    for (const s of sheets) each(s.events, (ev) => {
      if (!new RegExp(`\\b${name}\\.clickedIndex\\b`).test(JSON.stringify([ev.conds, ev.actions]))) return;
      found.push({ eventId: ev.id, message: `${name} is filtered, so ${name}.clickedIndex counts only the rows showing and can pick the wrong one. For its place in ${from}, use indexOf(${from}, ${name}.clickedItem).` });
    });
  }
  return found;
}

// Something to use that's past the bottom (or side) of a Container or Tabs that doesn't scroll, so nobody can get to it
function cutOff(project) {
  const found = [];
  for (const screen of project.screens) {
    const all = (screen.objects || []).flatMap((o) => o.instances.map((i) => ({ ...i, kind: o.kind, name: o.name, extra: i })));
    const inside = (id) => all.filter((x) => x.parent === id && x.visible !== false);
    // room: how much of the box can be seen, along the way its things are laid out (null: its own size)
    const fit = (box, seen) => {
      const tabs = box.kind === 'tabs', layout = box.layout || (tabs ? 'free' : 'column'), pad = Number(box.padding ?? 12), gap = Number(box.gap ?? 10);
      const names = tabs ? tabNames(box.tabs) : [null];
      const room = { h: Math.min(box.h, seen.h) - (tabs ? TAB_BAR : 0), w: Math.min(box.w, seen.w) };
      const way = layout === 'row' ? 'w' : 'h', flows = layout === 'column' || (layout === 'row' && !box.wrap);
      for (const name of names) {
        const things = inside(box.id).filter((x) => !tabs || (x.tab || names[0]) === name);
        let at = pad; const lost = [];
        for (const x of things) {
          const size = x.fill && flows ? 0 : Number(x[way]) || 0, from = flows ? at : Number(way === 'h' ? x.y : x.x) || 0;
          const left = { h: way === 'h' ? room.h - from : room.h - pad, w: way === 'w' ? room.w - from : room.w - pad };
          const gone = !box.scroll && flows && from + size / 2 > room[way];
          if (gone && USED[x.kind]) lost.push(x);
          if ((x.kind === 'container' || x.kind === 'tabs') && !gone) fit(x, box.scroll ? { h: Infinity, w: Infinity } : left);
          at += size + gap;
        }
        if (!lost.length) continue;
        const more = lost.length > 1 ? `, and ${lost.length - 1} more` : '';
        found.push({ objectId: `${screen.id}\0${lost[0].name}`, message: `${lost[0].name}${more} can't be reached: ${lost.length > 1 ? "they're" : "it's"} past the ${way === 'h' ? 'bottom' : 'side'} of ${box.name}${name ? `'s ${name} tab` : ''}, which doesn't scroll. Add scroll: yes to ${box.name}, or make what's above ${lost.length > 1 ? 'them' : 'it'} smaller.` });
      }
    };
    for (const box of all) if ((box.kind === 'container' || box.kind === 'tabs') && !box.parent && box.visible !== false) fit(box, { h: Infinity, w: Infinity });
  }
  return found;
}

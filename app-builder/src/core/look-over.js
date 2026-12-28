// Mistakes that show without running an app: found for the AI window by core/try-app.js, before the app is used.
// All are ones ChatGPT made and running it didn't explain (23 Dec 2026).
//   lookOver(project) -> [{ eventId | objectId, message }]
import { CONDITIONS } from './catalog.js';
import { tooSmall } from './layout.js';
import { cardProblems } from './cards.js';
import { behaviourOf } from './behaviours.js';
import { isOnline } from './online-source.js';
import { exprScopeFor } from './project.js';

export function lookOver(project) { return [...emptyElses(project), ...wrongRow(project), ...onlyAtHome(project), ...tooSmall(project), ...onCards(project), ...fixedOrder(project)]; }

// Reorders on something that has no order of its own to change
function fixedOrder(project) {
  return project.screens.flatMap((s) => (s.objects || []).filter((o) => behaviourOf(o, 'reorders')).flatMap((o) => {
    const v = project.variables.find((x) => x.name === o.instances[0]?.source);
    const message = !v ? `${o.name} can be reordered, but doesn't show a list or table yet. Add shows: and its name.` : isOnline(v) ? `${o.name} can't be reordered, as the order of ${v.name} comes from where its rows are kept. Sort it by a column instead.` : '';
    return message ? [{ objectId: `${s.id}\0${o.name}`, message }] : [];
  }));
}

// a formula on a card that can't be worked out: a column that isn't there, or an object that isn't on a card
function onCards(project) {
  return project.screens.flatMap((s) => (s.objects || []).some((o) => o.instances.some((i) => i.fromRow || i.parent)) ? cardProblems(project, s, exprScopeFor(project, s)).map(({ o, message }) => ({ objectId: `${s.id}\0${o.name}`, message })) : []);
}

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

// Something on every screen whose event is on its own screen's sheet: on the others, nothing happens
function onlyAtHome(project) {
  const found = [];
  for (const s of project.screens) for (const o of s.objects || []) {
    if (!o.everyScreen || project.screens.length < 2 || o.notOn?.length >= project.screens.length - 1) continue;
    const inside = new Set(o.instances.map((i) => i.id)), all = s.objects.flatMap((x) => x.instances.map((i) => [x.name, i])), names = new Set([o.name]);
    for (let more = true; more;) { more = false; for (const [name, i] of all) if (inside.has(i.parent) && !inside.has(i.id)) { inside.add(i.id); names.add(name); more = true; } }
    for (const ev of s.events || []) {
      const c = ev.comment == null && (ev.conds || []).find((x) => names.has(x.target) && CONDITIONS[x.type]?.trigger);
      if (c) found.push({ eventId: ev.id, message: `${c.target} is on every screen, but this event only runs on ${s.name}. Move it under "# All screens".` });
    }
  }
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

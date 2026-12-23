// Mistakes that show without running an app: found for the AI window by core/try-app.js, before the app is used.
// All are ones ChatGPT made and running it didn't explain (23 Dec 2026).
//   lookOver(project) -> [{ eventId | objectId, message }]
import { tooSmall } from './layout.js';

export function lookOver(project) { return [...emptyElses(project), ...wrongRow(project), ...tooSmall(project)]; }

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

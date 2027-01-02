// Mistakes that show without running an app: found for the AI window by core/try-app.js, before the app is used.
// All are ones ChatGPT made and running it didn't explain (23 Dec 2026), or ones that made no sound at all (29 Dec 2026).
//   lookOver(project) -> [{ eventId | objectId, message, mend? }]
//   mend: [from, to, why] when the line can only have meant one thing: core/mend.js puts it right in pasted text
import { CONDITIONS } from './catalog.js';
import { tooSmall } from './layout.js';
import { cardProblems, onCard } from './cards.js';
import { canLive, formulasIn, wordsSetByEvents } from './live-text.js';
import { check, parse } from '../../../event-core/expr.js';
import { behaviourOf } from './behaviours.js';
import { formProblems } from './form-row.js';
import { neededProblems } from './needed-when.js';
import { printedProblems } from './printed-page.js';
import { filterProblems } from './row-filters.js';
import { matchFor, missedBoxes } from './form-match.js';
import { COLUMN_SETTINGS } from './components.js';
import { editProblems, headingsOf, moneyProblems, summaryOf, summaryProblems } from './table-view.js';
import { isOnline } from './online-source.js';
import { exprScopeFor, tableFields } from './project.js';
import { allEvents } from '../../../event-core/events.js';
import { closest, meant } from '../../../event-core/names.js';

export function lookOver(project) { return [...emptyElses(project), ...wrongRow(project), ...onlyAtHome(project), ...tooSmall(project), ...onCards(project), ...asWritten(project), ...fixedOrder(project), ...onForms(project), ...onFilters(project), ...onNeeded(project), ...onMissed(project), ...onTables(project), ...onPanels(project), ...wrongTap(project), ...wrongColumns(project), ...unasked(project), ...inFunctions(project)]; }

// Reorders on something that has no order of its own to change
function fixedOrder(project) {
  return project.screens.flatMap((s) => (s.objects || []).filter((o) => behaviourOf(o, 'reorders')).flatMap((o) => {
    const v = project.variables.find((x) => x.name === o.instances[0]?.source);
    const message = !v ? `${o.name} can be reordered, but doesn't show a list or table yet. Add shows: and its name.` : isOnline(v) ? `${o.name} can't be reordered, as the order of ${v.name} comes from where its rows are kept. Sort it by a column instead.` : '';
    return message ? [{ objectId: `${s.id}\0${o.name}`, message }] : [];
  }));
}

const onTables = (project) => objectsOf(project).filter(({ o }) => o.kind === 'table').flatMap(({ s, o }) => [...new Set(o.instances.flatMap((i) => [...editProblems(project, o, i), ...summaryProblems(project, o, i), ...moneyProblems(project, o, i)]))].map((message) => ({ objectId: `${s.id}\0${o.name}`, message })));
// A pop-up panel is over the whole screen, so it can't be inside something
const onPanels = (project) => objectsOf(project).filter(({ o }) => o.kind === 'container' && o.instances.some((i) => i.popup && i.parent)).map(({ s, o }) => ({ objectId: `${s.id}\0${o.name}`, message: `${o.name} is a pop-up panel, so it goes straight on the screen. Take out its in:.` }));
// a box in a form that nothing saves: what's typed there would be lost
const onMissed = (project) => missedBoxes(project).map(({ s, o, i, table }) => { const m = matchFor(project, s, o, i); return { objectId: `${s.id}\0${o.name}`, message: `${o.name} isn't saved anywhere, though other boxes in its form save to ${table}, so what people put there is lost. Give it savesTo: "${table}.${m?.table === table ? m.column || m.add : 'column'}"${m?.add ? ` and add that column to ${table}` : ''}, or savesTo: "nothing" if it isn't meant to be saved.` }; });
const onForms = (project) => formProblems(project).map(({ s, o, message }) => ({ objectId: `${s.id}\0${o.name}`, message }));
const onNeeded = (project) => [...neededProblems(project), ...printedProblems(project)].map(({ s, o, message }) => ({ objectId: `${s.id}\0${o.name}`, message }));
const onFilters = (project) => filterProblems(project).map((message) => ({ message }));

// a formula on a card that can't be worked out: a column that isn't there, or an object that isn't on a card
function onCards(project) {
  return project.screens.flatMap((s) => (s.objects || []).some((o) => o.instances.some((i) => i.fromRow || i.parent)) ? cardProblems(project, s, exprScopeFor(project, s)).map(({ o, message }) => ({ objectId: `${s.id}\0${o.name}`, message })) : []);
}

// { } in an object's own words: worked out in a Text (live-text.js), on a card or in an event, so on anything else people would
// see the formula itself. Words an event changes are left alone, as is anything in { } that isn't a formula this app could work out.
function asWritten(project) {
  const set = wordsSetByEvents(project);
  return project.screens.flatMap((s) => {
    const scope = exprScopeFor(project, s);
    return (s.objects || []).flatMap((o) => {
      const card = onCard(s, o), found = [];
      const look = (words, message) => { if (!found.length && formulasIn(words, scope).good.length) found.push({ objectId: `${s.id}\0${o.name}`, message }); };
      for (const i of o.instances) {
        if (o.kind === 'text' && !card && !set.has(o.name) && !canLive(i.text, scope)) look(i.text, `People would see "${i.text}" as it's written, as something in its { } can't be worked out there. Check each name, or set its words in an event: ${o.name}.text = "..."`);
        if (['button', 'shape', 'toggle'].includes(o.kind) && !card && !set.has(o.name)) look(i.text, `People would see "${i.text}" as it's written: { } in an object's own words only works in a Text, or inside Cards. Leave its words empty and set them in an event, such as "Screen starts": ${o.name}.text = "..."`);
        if (['input', 'ticklist'].includes(o.kind)) look(i.label, `People would see "${i.label}" as it's written: a label can't have { } in it. Use plain words.`);
      }
      return found;
    });
  });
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

const sheetsOf = (project) => [project.allScreens || {}, ...project.screens, ...(project.functions || [])];
const objectsOf = (project) => project.screens.flatMap((s) => (s.objects || []).map((o) => ({ s, o })));
// a name that's only a slip in its capitals can mean one thing
const mendName = (name, names, line = (n) => `"${n}"`) => { const near = closest(name, names); return near.toLowerCase() === String(name).toLowerCase() ? { mend: [line(name), line(near), `It\u2019s called ${near}`] } : {}; };

// "Jobs clicked" that uses Jobs.clickedItem: it runs before the row is chosen, so it has the row from last time, or none
function wrongTap(project) {
  const rows = new Map(objectsOf(project).filter(({ o }) => ['list', 'table', 'repeater', 'gallery', 'grid', 'calendar'].includes(o.kind)).map(({ o }) => [o.name, o]));
  return sheetsOf(project).flatMap((s) => (s.events || []).flatMap((ev) => {
    const c = (ev.conds || []).find((x) => x.type === 'onClicked' && rows.has(x.target));
    if (!c || !new RegExp(`\\b${c.target}\\.clicked(Item|Index|Row|Col)\\b`).test(JSON.stringify([ev.conds, ev.actions, ev.children]))) return [];
    return [{ eventId: ev.id, message: `This runs before a row in ${c.target} is chosen, so it gets the wrong one, or none. Write ${c.target}.item clicked.`, mend: [`${c.target} clicked`, `${c.target}.item clicked`, 'Tapping a row is written with .item'] }];
  }));
}

// A list, table or column that isn't there: the words are left blank, or nothing is found, and nothing says why
const SHOWS = ['list', 'table', 'repeater', 'gallery', 'map', 'calendar', 'chart', 'dropdown', 'ticklist'];
const BY_COLUMN = { filter: 3, find: 3, sum: 2, average: 2, min: 2, max: 2, addWorkingDays: 4 };
function wrongColumns(project) {
  const found = [], tables = new Map(project.variables.filter((v) => v.table && !isOnline(v)).map((v) => [v.name, tableFields(v)]));
  const missing = (table, col) => `${table} has no column called "${col}".${meant(col, tables.get(table)) || ` It has: ${tables.get(table).join(', ')}`}`;
  for (const { s, o } of objectsOf(project)) {
    if (!SHOWS.includes(o.kind)) continue;
    const say = (message, more) => { if (!found.some((f) => f.objectId === `${s.id}\0${o.name}` && f.message === message)) found.push({ objectId: `${s.id}\0${o.name}`, message, ...more }); };
    for (const i of o.instances) {
      if (!i.source) continue;
      const names = project.variables.map((v) => v.name);
      if (!names.includes(i.source)) { say(`${o.name} shows "${i.source}", but there's no list or table called that.${meant(i.source, names)}`, mendName(i.source, names, (n) => `shows: ${n}`)); continue; }
      const cols = tables.get(i.source);
      if (!cols) continue;
      for (const col of [...COLUMN_SETTINGS.map((k) => i[k]), ...String(i.columns ?? '').split(','), ...String(i.edits ?? '').split(','), ...String(i.money ?? '').split(','), ...Object.keys(headingsOf(i)), ...Object.keys(summaryOf(i)), ...String(i.also ?? '').split(',')].map((c) => String(c ?? '').trim())) if (col && !cols.includes(col)) say(`${o.name}: ${missing(i.source, col)}`, mendName(col, cols));
    }
  }
  // the same in a formula: filter(jobs, "naem", "Saw"), or Filter JobTable by "naem"
  for (const sheet of sheetsOf(project)) for (const ev of allEvents(sheet.events || [])) {
    const say = (table, col) => { const message = missing(table, col); if (!found.some((f) => f.eventId === ev.id && f.message === message)) found.push({ eventId: ev.id, message, ...mendName(col, tables.get(table)) }); };
    const walk = (n) => {
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (!n || typeof n !== 'object') return;
      if (n.k === 'call' && n.args?.length === BY_COLUMN[n.name] && !(project.functions || []).some((f) => f.name === n.name)) {
        const at = n.name === 'addWorkingDays' ? 2 : 0; // where the table is: its column comes next
        let from = n.args[at]; while (from?.k === 'call' && from.name === 'filter') from = from.args[0];
        const col = n.args[at + 1];
        if (from?.k === 'var' && tables.has(from.name) && !sheet.params?.includes(from.name) && col?.k === 'str' && col.v !== 'any' && !tables.get(from.name).includes(col.v)) say(from.name, col.v);
      }
      Object.values(n).forEach(walk);
    };
    for (const it of [...(ev.conds || []), ...(ev.actions || [])]) {
      if (it.type === 'filterView') {
        const source = objectsOf(project).find(({ o }) => o.name === it.target)?.o.instances[0]?.source, col = /^"([^"{}]*)"$/.exec(String(it.field ?? '').trim())?.[1];
        if (tables.has(source) && col && col !== 'any' && !tables.get(source).includes(col)) say(source, col);
      }
      for (const v of Object.values(it).flatMap((x) => (x && typeof x === 'object' ? Object.values(x) : [x]))) if (typeof v === 'string' && /\b(filter|find|sum|average|min|max|addWorkingDays)\s*\(/.test(v)) { try { walk(parse(v)); } catch { /* the reader says so */ } }
    }
  }
  return found;
}

// Dialog "remove" confirmed, when nothing asks "remove": it never runs. And a Prompt nobody listens to: what's typed goes nowhere
function unasked(project) {
  const asks = [], hears = [], tag = (v) => /^"([^"{}]*)"$/.exec(String(v ?? '').trim())?.[1];
  for (const s of sheetsOf(project)) for (const ev of allEvents(s.events || [])) {
    for (const a of ev.actions || []) if (['askConfirm', 'askInput'].includes(a.type)) asks.push({ ev, tag: tag(a.tag), typed: a.type === 'askInput' });
    for (const c of ev.conds || []) if (c.type === 'onConfirmed') hears.push({ ev, tag: tag(c.tag) });
  }
  if ([...asks, ...hears].some((x) => x.tag === undefined)) return []; // a name that's worked out could be any of them
  const asked = new Set(asks.map((a) => a.tag)), heard = new Set(hears.map((h) => h.tag));
  return [
    ...hears.filter((h) => !asked.has(h.tag)).map((h) => { const left = [...asked].filter((t) => !heard.has(t)); return { eventId: h.ev.id, message: `This never runs, as nothing asks "${h.tag}".${left.length === 1 ? ` There's a question called "${left[0]}" that nothing answers: use the same name for both.` : ` Add Confirm "${h.tag}": message = "Are you sure?", or take this event out.`}` }; }),
    ...asks.filter((a) => a.typed && !heard.has(a.tag)).map((a) => ({ eventId: a.ev.id, message: `Prompt "${a.tag}" asks for something, but nothing uses the answer. Add an event: Dialog "${a.tag}" confirmed. What was typed is Dialog.value.` })),
  ];
}

// "SaveButton clicked" inside a function: running the function doesn't listen for it, so it never runs
const startsWith = (ev) => (ev.comment == null && (ev.conds || []).find((c) => CONDITIONS[c.type]?.trigger)) || null;
function inFunctions(project) {
  return (project.functions || []).flatMap((f) => [...allEvents(f.events || [])].flatMap((ev) => {
    const c = startsWith(ev);
    if (!c || CONDITIONS[c.type].timer === 'after') return []; // the engine says why After can't wait in one
    return [{ eventId: ev.id, message: `This never runs, as it\u2019s inside the function ${f.name}(). Move it, and what\u2019s under it, to ${c.target ? 'the screen it\u2019s on' : 'a screen'}, starting with ##.` }];
  }));
}

// Buttons that do nothing when they're pressed: [{ objectId, object, message }]. Not in lookOver, as an app that's half made has some, and it still works.
// A button does something if an event starts with it (or with its group, or what it's on), or it has a behaviour that works by pressing or dragging it
const BY_PRESSING = ['draggable', 'oneChosen', 'checksForm', 'opensForm', 'savesForm', 'removesRow'];
export function deadButtons(project) {
  const heard = new Set(), lost = new Set(), groups = new Map((project.groups || []).map((g) => [g.name, g.members || []]));
  const hear = (events, into) => { for (const ev of allEvents(events || [])) { const c = startsWith(ev); if (c?.target) for (const name of [c.target, ...(groups.get(c.target) || [])]) into.add(name); } };
  for (const s of [project.allScreens || {}, ...project.screens]) hear(s.events, heard);
  for (const f of project.functions || []) hear(f.events, lost); // already said, by inFunctions
  return project.screens.flatMap((s) => {
    const at = new Map((s.objects || []).flatMap((o) => (o.instances || []).map((i) => [i.id, { o, i }])));
    // pressing something on a card can choose the card, or turn it over
    const onSomething = (i) => { for (let up = at.get(i.parent), n = 0; up && n < 30; up = at.get(up.i.parent), n++) if ((up.o.kind === 'repeater' && (heard.has(up.o.name) || behaviourOf(up.o, 'opensForm'))) || behaviourOf(up.o, 'flips')?.onTap) return true; return false; };
    return (s.objects || []).filter((o) => o.kind === 'button' && o.instances?.length && !heard.has(o.name) && !lost.has(o.name)
      && !BY_PRESSING.some((id) => behaviourOf(o, id)) && !behaviourOf(o, 'flips')?.onTap && !o.instances.every((i) => onSomething(i)))
      .map((o) => ({ objectId: `${s.id}\0${o.name}`, object: o.name, message: `Nothing happens when ${o.name} is pressed. Give it an event, ## ${o.name} clicked, or take it out.` }));
  });
}

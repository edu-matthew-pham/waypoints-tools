// Event text (draft, "events v1"): the event sheets written as Markdown, one way of reading and (later) writing them.
// Proposal: Project doc claude/event-text-proposal.md. This file is the printer (sheet → text) only; the parser
// (text → sheet) comes next, and every app must round-trip through both unchanged.
//
//   # All screens                        a sheet (only when it has events)
//   # Function SaveEntry(text)           one per function (", only the picked ones" when Copy picked is set); while it is
//                                        a plain list of actions (as the editor shows it), its "- " lines come straight after
//   # Screen Home                        one per screen, in order
//   ---                                  printed between sections; optional when reading (the next # also ends one)
//
//   ## SaveButton is clicked             an event: its conditions joined by "and" (no "When": a heading is an event)
//   - Add 15 to variable Minutes          an action, worded exactly as its block
//   ## Always                             an event with no conditions (the sheet shows "(always)"; a blank event in
//                                        Construct): every tick at the top, each time its parent runs as a sub-event
//   ### Variable Minutes ≥ Goal           a sub-event: one more # per level (decided 13 Dec: headings, not indents, so
//                                        spacing can't break it; App Builder's text view indents and colours it)
//   ### Else                              Else ("Else, Variable Minutes = 0": an Else with conditions)
//
// Wording comes from the catalog labels (core/catalog.js), filled in the same way as the sheet text the lesson
// checks use (itemText), so a block and its line always say the same thing. Values are written as typed,
// "text with {values}" included. Objects, variables and their starting values aren't in event text: they stay in
// the app (a later "app text" could add them).
//
// No DOM in here.
import { itemText } from './sheet-text.js';
import { allScreensEvents } from './shared.js';
import { functionsOf, showsAsList } from './functions.js';

export const EVENT_TEXT_VERSION = 'events v1';
const MAX_DEPTH = 5; // ## to ######: Markdown has six heading levels

// One event sheet (a list of events) as lines.
export function eventLines(events, screens, depth = 0, out = []) {
  for (const ev of events || []) {
    const conds = (ev.conds || []).map((c) => itemText('cond', c, screens));
    const words = ev.else ? (conds.length ? `Else, ${conds.join(' and ')}` : 'Else')
      : conds.length ? conds.join(' and ') : 'Always';
    if (depth === 0 && out.length && out[out.length - 1] !== '') out.push('');
    out.push(`${'#'.repeat(2 + Math.min(depth, MAX_DEPTH - 1))} ${words}`);
    for (const a of ev.actions || []) out.push(`- ${itemText('act', a, screens)}`);
    eventLines(ev.children, screens, depth + 1, out);
  }
  return out;
}

// The whole app's event sheets as event text.
export function eventText(project) {
  const screens = project.screens || [];
  const out = [];
  const gap = () => { if (out.length) out.push('', '---', ''); }; // a divider between sections (optional when reading)
  const section = (title, events) => {
    gap();
    out.push(`# ${title}`, '');
    const lines = eventLines(events, screens);
    if (lines.length) out.push(...lines); else out.pop();
  };
  const shared = allScreensEvents(project);
  if (shared.length) section('All screens', shared);
  for (const f of functionsOf(project)) {
    const title = `Function ${f.name}(${(f.params || []).join(', ')})${f.copyPicked ? ', only the picked ones' : ''}`;
    if (showsAsList(f)) { // a plain list of actions, as the editor shows it: no "## Always" heading
      gap();
      out.push(`# ${title}`);
      const acts = f.events?.[0]?.actions || [];
      if (acts.length) out.push('', ...acts.map((a) => `- ${itemText('act', a, screens)}`));
    } else section(title, f.events);
  }
  for (const s of screens) section(`Screen ${s.name}`, s.events);
  return out.join('\n') + '\n';
}

// One screen's sheet (what the Events tab is showing), with its heading.
export function screenEventText(project, screen) {
  const lines = eventLines(screen.events, project.screens || []);
  return [`# Screen ${screen.name}`, ...(lines.length ? ['', ...lines] : [])].join('\n') + '\n';
}

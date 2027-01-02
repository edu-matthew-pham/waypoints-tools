// Gentle 💡 hints on the event sheet (issue log 17 and 22, 20 Dec 2026). Hints are not errors: the app runs either
// way, so they never use the ⚠ warning line and never block anything. Each one only shows where the code is likely
// not what the student meant, so a working app stays quiet.
import { entryFor } from './catalog.js';
import { labelParts } from './sheet-text.js';
import { behaviourOf, leftOut } from './behaviours.js';
import { NOT_PRINTED } from './print-parts.js';
import { COMPONENTS } from './components.js';

// Actions that add up or repeat: run every tick (about 60 times a second), they keep changing something or keep
// popping up. Setting a value (Set text, Set variable) gives the same result each tick, so it is left alone.
export const ADDS_UP = new Set([
  'addTo', 'subtractFrom', 'addToInst', 'listAdd', 'listRemoveAt', 'tableAdd', 'tableAddTo', 'tableRemove',
  'playSound', 'playNote', 'playDrum', 'createCopy', 'createCopyWithContents',
  'showToast', 'askConfirm', 'askInput', 'openLink', 'openEmail', 'openCall', 'openText', 'takePhoto',
]);

// 0 is a top-level event, so 3 is the fourth level: the nesting hint starts there
export const NEST_HINT_DEPTH = 3;
// event text shows 5 levels (## to ######); deeper sub-events print at level 5
export const TEXT_LEVELS = 5;

const words = (kind, item, screens) => labelParts(kind, item, screens).map((p) => p.text).join('').replace(/\s+/g, ' ').trim();

/** The "runs all the time" hint for a top-level event with no conditions, or ''. where: 'screen' | 'all' | 'function'. */
export function alwaysHint(ev, depth, where, screens = []) {
  if (depth !== 0 || where === 'function' || ev.else || ev.comment != null || (ev.conds || []).length) return '';
  const a = (ev.actions || []).find((x) => ADDS_UP.has(x.type) && entryFor('act', x.type));
  if (!a) return '';
  return `This runs all the time, so “${words('act', a, screens)}” happens many times a second. Add a condition, or use Every tick.`;
}

/** The nesting hint, or ''. Shown once per group of sub-events: on the first event (not a comment) of a list at the
 *  fourth level, so a long list of deep sub-events gets one hint, not one each. */
export function nestHint(list, i, depth) {
  if (depth !== NEST_HINT_DEPTH) return '';
  const first = list.findIndex((e) => e.comment == null);
  return i === first ? 'Lots of nesting: could a function or an Else if make this simpler?' : '';
}

/** How many levels deep the deepest event in a list goes (1: no sub-events; 0: no events). */
export function nestLevels(events) {
  let most = 0;
  const walk = (list, d) => { for (const ev of list || []) { if (ev.comment != null) continue; most = Math.max(most, d); walk(ev.children, d + 1); } };
  walk(events, 1);
  return most;
}

/** What a printed Container leaves out, or ''. objects: the screen's own (project.screens[n].objects). */
export function printHint(ev, objects = []) {
  const all = objects.flatMap((o) => (o.instances || []).map((i) => ({ o, i })));
  for (const a of ev.actions || []) {
    if (a.type !== 'printShown') continue;
    const off = leftOut(behaviourOf(objects.find((o) => o.name === a.target), 'printedPage')?.leaveOut);
    const inside = new Set(all.filter(({ o }) => o.name === a.target && o.kind === 'container').map(({ i }) => i.id)), left = new Set();
    if (!inside.size) continue;
    for (let more = true; more;) { more = false; for (const { o, i } of all) if (inside.has(i.parent) && !inside.has(i.id) && !off.includes(o.name)) { inside.add(i.id); more = true; if (NOT_PRINTED.has(o.kind)) left.add(`${o.name} (${COMPONENTS[o.kind].label})`); } }
    if (left.size) return `${[...left].join(', ')} won’t be on the printed page. Words, answers, tables, photos, charts, calendars and maps will be.`;
  }
  return '';
}

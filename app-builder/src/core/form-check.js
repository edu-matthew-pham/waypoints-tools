// Checking a form (28 Dec 2026, Forms step 2): the behaviours MustBeFilledIn and ChecksForm (behaviours.js).
// Rules and words only, no DOM. The runtime asks when the button is pressed, and the stage draws the answer under the box.
import { heldText } from './input-kinds.js';
import { tabNames } from './components.js';
import { behaviourOf } from './behaviours.js';
import { blanksProblem } from './blanks.js';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// a limit in words: 2027-02-13 is 13 February 2027, and 09:30 is 9:30 am
function inWords(takes, v) {
  if (takes === 'date') { const [y, m, d] = v.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; }
  if (takes === 'time') { const [hour, min] = v.split(':'); return `${+hour % 12 || 12}:${min} ${+hour < 12 ? 'am' : 'pm'}`; }
  return String(v);
}
const ASKS = { number: ['Use a number', 'or more', 'or less'], date: ['Choose a date', 'or later', 'or earlier'], time: ['Choose a time', 'or later', 'or earlier'] };
function limitWords({ takes, from, to }) {
  const [ask, more, less] = ASKS[takes], say = (v) => inWords(takes, v);
  if (from !== undefined && to !== undefined) return `${ask} from ${say(from)} to ${say(to)}.`;
  return from !== undefined ? `${ask}: ${say(from)} ${more}.` : `${ask}: ${say(to)} ${less}.`;
}

export const isBlank = (kind, props) => (kind === 'toggle' ? !props.on : kind === 'ticklist' ? !props.chosen?.length : String((kind === 'dropdown' ? props.value : props.text) ?? '').trim() === '');
const FILL_IN = { input: () => 'Fill this in.', dropdown: () => 'Choose one.', ticklist: () => 'Tick at least one.', toggle: (p) => (p.look === 'tick' ? 'Tick this to go on.' : 'Switch this on to go on.') };

// What's wrong with one box, in words for the person using the app, or ''.
// must: its MustBeFilledIn behaviour, if that's switched on. A box that can be left empty is only checked when it isn't.
// blanks: its HasBlanks behaviour, if that's switched on.
export function problemWith(kind, props, must, blanks) {
  if (!FILL_IN[kind]) return '';
  if (isBlank(kind, props)) return must ? must.message || FILL_IN[kind](props) : '';
  if (kind === 'input' && blanks && blanksProblem(props.text)) return blanksProblem(props.text);
  if (kind !== 'input' || !ASKS[props.takes]) return '';
  const { takes, from, to } = props, t = heldText(takes, props.text), v = takes === 'number' ? Number(t) : t;
  return (from !== undefined && v < from) || (to !== undefined && v > to) ? limitWords(props) : '';
}

// The things one ChecksForm button looks at. things: [{ id, name, kind, parent, tab, tabs }], every copy on the screen.
// With a container: what's in it, however deep. A button inside one of several copies checks only that copy, and one on a
// tab only what's on that tab, as the rest is never showing when it's pressed.
export function inForm(all, button, within) {
  const byId = new Map(all.map((t) => [t.id, t]));
  const tabsOf = (t) => { const out = new Map(); for (let at = t, n = 0; at && n < 50; at = byId.get(at.parent), n++) { const p = byId.get(at.parent); if (p?.kind === 'tabs') out.set(p.id, at.tab || tabNames(p.tabs)[0]); } return out; };
  const mine = tabsOf(button), things = all.filter((t) => FILL_IN[t.kind] && [...tabsOf(t)].every(([id, tab]) => !mine.has(id) || mine.get(id) === tab));
  if (!within) return things;
  const boxOf = (t) => { for (let at = byId.get(t.parent), n = 0; at && n < 50; at = byId.get(at.parent), n++) if (at.name === within) return at; return null; };
  const own = boxOf(button);
  return things.filter((t) => { const box = boxOf(t); return !!box && (!own || own === box); });
}

// The ids of the Text inputs and Tick lists whose label says (optional): in a form with something that must be filled in, and not that themselves.
// notNow(t): one that's needed only when something else is so, and it isn't (while the app runs)
export function optionalIds(objects, things, notNow = () => false) {
  const defs = new Map(objects.map((o) => [o.name, o])), must = (t) => ['mustBeFilledIn', 'hasBlanks'].some((id) => behaviourOf(defs.get(t.name), id)), out = new Set();
  for (const b of things) {
    const rule = behaviourOf(defs.get(b.name), 'checksForm');
    if (!rule) continue;
    const form = inForm(things, b, rule.within);
    if (form.some(must)) for (const t of form) if ((t.kind === 'input' || t.kind === 'ticklist') && (!must(t) || notNow(t))) out.add(t.id);
  }
  return out;
}

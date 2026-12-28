// Behaviours: ready-made abilities you attach (27 Dec 2026). Data and page changes only, no DOM. Not page events: those are in
// behaviour*.js files, from when the Events tab was called Behaviour.
//
// A behaviour goes on a class, and the page keeps it: page.behaviours = [{ id: 'onlyOneOpen', class: 'questions' }]. Every part of
// the right kind with that class has it, and so does one that gets the class later. In the site's text it's a line under # Page:
//   - class questions: behaviour OnlyOneOpen
//
//   id, name   the key that's saved, and the word in the text      label   its name on screen
//   near       a new set starts with the parts beside the one picked, not every one on the page
//   hint       one friendly line      suits   the kinds of part it works on      help   what to know when using it
import { CLASS_TOKEN, find, readClasses, walk } from './tree.js';

export const BEHAVIOURS = {
  onlyOneOpen: {
    id: 'onlyOneOpen', name: 'OnlyOneOpen', label: 'Only one open', hint: 'Opening one Show more closes the others.',
    suits: ['details'], start: 'questions',
    help: 'Good for a long list of questions. Leave it off if people need to see two answers at once.',
  },
  oneChosen: {
    id: 'oneChosen', name: 'OneChosen', label: 'One chosen', hint: 'The button people press stays marked, and the others are cleared.',
    suits: ['actionButton'], start: 'choices', near: true,
    help: 'Good for picking a topic or a filter. It only marks the button, with class chosen. Use Events to say what a choice does.',
  },
};
export const CHOSEN_TAKEN = 'Class chosen marks the chosen button, so use another name for the set, such as choices.';
export const CHOSEN = 'chosen'; // the class on the chosen button. A part that has it already starts chosen
export const BEHAVIOUR_LIST = Object.values(BEHAVIOURS);
export const behavioursFor = (type) => BEHAVIOUR_LIST.filter((b) => b.suits.includes(type));
export const behaviourNamed = (word) => BEHAVIOUR_LIST.find((b) => [b.name, b.label.replace(/ /g, '')].some((n) => n.toLowerCase() === String(word).trim().replace(/ /g, '').toLowerCase()));

// The saved ones, tidied: each class has a behaviour once
export function readBehaviours(value) {
  const out = [];
  for (const b of Array.isArray(value) ? value : []) {
    if (Object.hasOwn(BEHAVIOURS, b?.id) && typeof b.class === 'string' && CLASS_TOKEN.test(b.class) && !out.some((o) => o.id === b.id && o.class === b.class)) out.push({ id: b.id, class: b.class });
  }
  return out;
}

const partsFor = (page, id) => [...walk(page)].map((f) => f.node).filter((n) => BEHAVIOURS[id].suits.includes(n.type));
// The one a part has. A part can be in one set only, so with two classes that both have it, the page's first counts
export const behaviourOn = (page, node, id) => (BEHAVIOURS[id].suits.includes(node.type) && (page?.behaviours || []).find((b) => b.id === id && readClasses(node.props.classes).includes(b.class))) || null;
export const membersOf = (page, b) => partsFor(page, b.id).filter((n) => behaviourOn(page, n, b.id)?.class === b.class);

// How Only one open is written in HTML: every <details> in a set has the same name, and only the first can start open
export function onlyOneOpen(page, node) {
  const b = behaviourOn(page, node, 'onlyOneOpen');
  return b && { name: b.class, startsShut: membersOf(page, b).find((n) => n.props.open === 'yes') !== node };
}

// The classes on a page with One chosen that have a button
export const chosenClasses = (page) => (typeof page?.html === 'string' ? [] : page?.behaviours || []).filter((b) => b.id === 'oneChosen' && membersOf(page, b).length).map((b) => b.class);
export const chosenAtStart = (page, b) => membersOf(page, b).filter((n) => readClasses(n.props.classes).includes(CHOSEN));
export function chooseAtStart(page, b, node) {
  for (const n of membersOf(page, b)) setClasses(n, [...readClasses(n.props.classes).filter((c) => c !== CHOSEN), ...(n === node ? [CHOSEN] : [])]);
}

const setClasses = (node, classes) => { if (classes.length) node.props.classes = classes; else delete node.props.classes; };
export function joinSet(node, b) { setClasses(node, [...new Set([...readClasses(node.props.classes), b.class])]); }
export function leaveSet(node, b) { setClasses(node, readClasses(node.props.classes).filter((c) => c !== b.class && !(b.id === 'oneChosen' && c === CHOSEN))); }

// Put a behaviour on a part. If another part it suits shares a class with it, that class gets it. If not, a new class does, on every
// part it suits that isn't in a set yet (with `near`, only the ones beside it).
export function addBehaviour(page, node, id) {
  const all = partsFor(page, id), beside = BEHAVIOURS[id].near && (find(page, node.id)?.parent?.children || page.children);
  const free = all.filter((n) => !behaviourOn(page, n, id) && (!beside || beside.includes(n)));
  const shared = readClasses(node.props.classes).find((c) => c !== CHOSEN && all.some((n) => n !== node && readClasses(n.props.classes).includes(c)));
  const used = new Set([...walk(page)].flatMap((f) => readClasses(f.node.props.classes)).concat((page.behaviours || []).map((b) => b.class)));
  let name = shared || BEHAVIOURS[id].start;
  for (let n = 2; !shared && used.has(name); n++) name = `${BEHAVIOURS[id].start}-${n}`;
  const b = { id, class: name };
  if (!shared) free.forEach((n) => joinSet(n, b));
  page.behaviours = [...(page.behaviours || []), b];
  return b;
}
export function removeBehaviour(page, b) { // the class stays, as rules or events may use it
  if (b.id === 'oneChosen') chooseAtStart(page, b, null);
  page.behaviours = (page.behaviours || []).filter((x) => x !== b);
  if (!page.behaviours.length) delete page.behaviours;
}
// Move a set to another class. Returns what's wrong, or ''
export function changeClass(page, b, name) {
  if (name === b.class) return '';
  if (!CLASS_TOKEN.test(name)) return 'Use one class name, without a dot or spaces.';
  if (b.id === 'oneChosen' && name === CHOSEN) return CHOSEN_TAKEN;
  if (page.behaviours.some((x) => x.id === b.id && x.class === name)) return `.${name} already has ${BEHAVIOURS[b.id].label}.`;
  for (const n of membersOf(page, b)) setClasses(n, [...new Set(readClasses(n.props.classes).map((c) => (c === b.class ? name : c)))]);
  b.class = name;
  return '';
}

export const behaviourLine = (b) => `- class ${b.class}: behaviour ${BEHAVIOURS[b.id].name}`;

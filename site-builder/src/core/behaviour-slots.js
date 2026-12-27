// Page events' saved actions and triggers with the slot names both builders use (event-core/slots.js), and back. Nothing here is
// saved: it's for the check against the shared dictionary, and for writing events as text later.
// A value left out of a saved action means the clicked button's words, or what the app sent, so that's a formula here.
import { isMatch } from './behaviour-messages.js';
import { isFormula } from '../../../event-core/slots.js';

const CLASS = { add: 'addClass', remove: 'removeClass', toggle: 'toggleClass', clear: 'clearClasses' };
const OPERATION = Object.fromEntries(Object.entries(CLASS).map(([op, id]) => [id, op]));
const thing = (t) => (t.kind === 'class' ? { class: t.value } : t.value);
const target = (t) => (typeof t === 'string' ? { kind: 'part', value: t } : { kind: 'class', value: t.class });
const given = (c) => ({ formula: c.type === 'appSends' ? `app.${c.message}` : 'button.text' });

export const triggerSlots = (c) => (c.type === 'appSends' ? { trigger: 'sends', target: c.target, param: c.message }
  : { trigger: 'clicked', target: c.type === 'pressedAny' ? { class: c.target } : c.target });

export function actionSlots(a, trigger) {
  const value = a.value === undefined ? given(trigger) : a.value;
  if (a.type === 'send') return { action: 'send', target: a.target, param: a.message, value };
  if (a.type === 'disclosure') return { action: 'toggle', target: a.target, open: a.startOpen };
  if (a.type === 'classStyle') {
    const look = { ...thing(a.target), property: a.property };
    return a.choices ? { action: 'match', target: look, value: given(trigger), choices: a.choices } : { action: 'setStyle', target: look, value };
  }
  if (isMatch(a)) return { action: 'match', target: { class: a.stateClass }, value: given(trigger), choices: a.choices.map(([v, t]) => [v, thing(t)]) };
  return { action: CLASS[a.operation], ...(a.operation === 'clear' ? {} : { classes: a.stateClass }), target: thing(a.target) };
}

export function actionFromSlots(line) {
  const value = isFormula(line.value) ? {} : { value: line.value };
  if (line.action === 'send') return { type: 'send', target: line.target, message: line.param, ...value };
  if (line.action === 'toggle') return { type: 'disclosure', target: line.target, startOpen: line.open === true };
  if (line.target.property) return { type: 'classStyle', target: target(line.target), property: line.target.property, ...(line.choices ? { choices: line.choices } : value) };
  if (line.action === 'match') return { type: 'changeClass', operation: 'match', stateClass: line.target.class, choices: line.choices.map(([v, t]) => [v, target(t)]) };
  return { type: 'changeClass', operation: OPERATION[line.action], ...(line.classes ? { stateClass: line.classes } : {}), target: target(line.target) };
}

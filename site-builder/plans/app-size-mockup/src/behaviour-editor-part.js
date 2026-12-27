// What the mock-up adds to the Add event window in Behaviour.
import { h } from '../../../src/ui/dom.js';
import { page, state } from '../../../src/state.js';
import { walk } from '../../../src/core/tree.js';
import { partName } from '../../../src/core/behaviour-draft.js';
import { STYLES, appById, plainCss, talkingApps } from './behaviour-part.js';
import { changeable, lookOf } from './look-table.js';

const here = () => talkingApps(state.project, page());
const appName = (id, saved) => appById(state.project, page(), id)?.name || saved || 'Missing app';
const list = (items) => items.map(([value, t]) => `${value} is ${t.kind === 'class' ? 'class ' + t.value : 'one part'}`).join(', ');

export const triggerSays = (row) => { const c = row.conds[0]; return c.type === 'pressedAny' ? `Any button with class ${c.target} pressed` : c.type === 'appSends' ? `${appName(c.target, c.name)} sends param ${c.message}` : ''; };
// In the window, each action is a few words. A screen reader hears the details as well, in the list of events
export const actionSays = (a) => (a.type === 'send' ? (a.target ? `Send to ${appName(a.target, a.name)}` : 'Send to an app') : a.type === 'match' ? `Match class ${a.stateClass || '…'} to the value` : a.type === 'classStyle' ? `Set class ${a.target.value || '…'} ${a.property}` : '');
export const actionFull = (a) => (a.type === 'send' ? `${actionSays(a)}, param ${a.message}, value ${a.value ?? 'the button’s words'}` : a.type === 'match' ? `${actionSays(a)}: ${list(a.choices)}, any other value is nothing` : a.type === 'classStyle' ? `${actionSays(a)}: ${a.choices ? a.choices.map(([v, css]) => `${v} is ${css}`).join(', ') : a.value ?? 'the value'}` : '');
// Each is named by what it does. A part can have several classes, and these change only the one they name
export const OPERATIONS = [['add', 'Add class'], ['remove', 'Remove class'], ['toggle', 'Toggle class'], ['match', 'Match class']];
export const startAction = (type) => {
  if (type === 'send') return { type, target: '', message: '' };
  if (type === 'classStyle') return { type, target: { kind: 'class', value: (page().events || []).flatMap((r) => r.actions).find((a) => a.type === 'match' || a.type === 'changeClass')?.stateClass || '' }, property: 'background', value: 'gold' };
  if (type !== 'match') return null;
  // The same marks are often wanted twice, once from the app and once from the page's own buttons
  const last = (page().events || []).flatMap((r) => r.actions).find((a) => a.type === 'match');
  return last ? structuredClone(last) : { type, stateClass: 'chosen', choices: [] };
};
export function whenOptions() {
  const apps = here(), out = [['button', 'An Action button is pressed'], ['any', 'Any button with a class is pressed'], ...apps.flatMap((a) => a.messages.sends.map((m) => [`app ${a.node.id} ${m}`, `${a.name} sends param ${m}`]))];
  out.sendable = apps.some((a) => a.messages.listens.length);
  return out;
}
// The values an event can have, so nobody has to type them: the app's own choices, or the words on the buttons
export function valuesFor(draft, groups) {
  if (draft.when === 'app') return appById(state.project, page(), draft.app)?.messages.choices[draft.message] || [];
  if (draft.when === 'any') return [...new Set((groups.find(([c]) => c === draft.any)?.[1] || []).map((n) => n.props.text.trim()))];
  const one = [...walk(page())].find((f) => f.node.id === draft.button)?.node.props.text;
  return one ? [one] : [];
}
export function sendFields(a, draft, choose, type, draw) {
  const apps = here().filter((x) => x.messages.listens.length && !(draft.when === 'app' && draft.app === x.node.id));
  const aim = (id) => { a.target = id; a.message = ''; delete a.value; delete a.name; if (id) a.name = appName(id); };
  if (!a.target && apps.length === 1) aim(apps[0].node.id);
  const to = appById(state.project, page(), a.target)?.messages, allowed = to?.choices[a.message] || [], typed = a.value !== undefined && !allowed.includes(a.value);
  return h('div', {}, choose('Target', a.target, [['', 'Choose an app'], ...apps.map((x) => [x.node.id, x.name])], (v) => { aim(v); draw(); }),
    choose('Param', a.message, [['', 'Choose a param'], ...(to?.listens || []).map((m) => [m, m])], (v) => { a.message = v; draw(); }),
    choose('Value', a.value === undefined ? '' : typed ? '#typed' : a.value, [['', draft.when === 'app' ? 'What the app sent' : 'The button’s words'], ...allowed.map((v) => [v, v]), ...(allowed.length ? [] : [['#typed', 'Something else']])], (v) => { if (v === '') delete a.value; else a.value = v === '#typed' ? 'hello' : v; draw(); }),
    typed ? type('Words to send', a.value, (v) => { a.value = v; }) : null,
    allowed.length ? h('p', { class: 'hint' }, `${a.message} can have the values ${allowed.join(', ')}.`) : null);
}
export function matchFields(a, values, groups, parts, choose, type, draw, look) {
  for (const v of values) if (!a.choices.some(([x]) => x === v)) a.choices.push([v, { kind: 'class', value: '' }]);
  const options = [['', 'Nothing'], ...groups.map(([c, ns]) => [`class ${c}`, `class ${c} (${ns.length} parts)`]), ...parts.map(([id, words]) => [`part ${id}`, words])];
  return h('div', {}, type('State class', a.stateClass, (v) => { a.stateClass = v.trim(); }), look,
    h('h4', {}, '2. Set the class on its target'), h('p', { class: 'hint' }, 'It goes on the target that matches the value, and comes off the others. Any other value takes it off them all. Their other classes stay.'),
    a.choices.length ? h('div', { class: 'match-list' }, ...a.choices.map((c) => choose(`Target if the value is ${c[0]}`, c[1].value ? `${c[1].kind} ${c[1].value}` : '', options, (v) => { const [kind, value] = v.split(' '); c[1] = { kind: kind || 'class', value: value || '' }; draw(); })))
      : h('p', { class: 'hint' }, 'Choose what starts the event first. The values it can have show here.'));
}

// The other pattern: not who has the class, but what the class looks like, for everything that has it
export function styleFields(a, draft, values, choose, type, draw, look) {
  const can = changeable(draft, a.target.value), kind = a.choices ? 'each' : a.value === undefined ? 'sent' : 'same';
  if (can.length && !can.includes(a.property)) a.property = can[0];
  const right = (v) => plainCss(v) && CSS.supports(STYLES[a.property], v);
  if (a.choices) for (const v of values) if (!a.choices.some(([x]) => x === v)) a.choices.push([v, 'gold']);
  const css = (label, value, put) => { const f = type(label, value, (v) => { put(v.trim()); f.querySelector('input').setAttribute('aria-invalid', String(!right(v.trim()))); }); return f; };
  return h('div', {}, type('Class', a.target.value, (v) => { a.target.value = v.trim(); }), look,
    h('h4', {}, '2. Change it when the event runs'),
    can.length ? h('div', { class: 'match-list' }, choose('Property', a.property, can.map((p) => [p, p]), (v) => { a.property = v; draw(); }),
      choose('Value', kind, [['same', 'The same every time'], ...(values.length > 1 ? [['each', 'One for each value']] : []), ['sent', draft.when === 'app' ? 'What the app sent' : 'The button’s words']], (v) => { delete a.value; delete a.choices; if (v === 'same') a.value = 'gold'; if (v === 'each') a.choices = []; draw(); }))
      : h('p', { class: 'hint' }, 'Add a property to the table first. An event can change a colour, a size, rounded corners or opacity.'),
    kind === 'same' ? css('Change it to', a.value, (v) => { a.value = v; }) : kind === 'each' ? h('div', { class: 'match-list' }, ...a.choices.map((c) => css(`If the value is ${c[0]}`, c[1], (v) => { c[1] = v; }))) : null,
    h('p', { class: 'hint' }, 'Everything with this class changes. It goes back to the start when the page is loaded again.'));
}

// In the list of events, as App Builder's blocks do it: what happens, then what it happens to. Each has its own row, with its name
const code = (t) => h('code', {}, t);
const card = (rows) => h('span', { class: 'act-card' }, ...rows.flatMap(([k, ...v]) => [h('span', { class: 'act-key' }, k), h('span', { class: ['action', 'target', 'when'].includes(k) ? 'act-main' : '' }, ...v)]));
const partWords = (id, saved) => { const n = [...walk(page())].find((f) => f.node.id === id)?.node; return n ? partName(n) : saved || 'missing part'; };
const targetWords = (t, saved) => (t.kind === 'class' ? ['class ', code(t.value)] : [partWords(t.value, saved)]);
export const showTrigger = (row) => { const c = row.conds[0]; return c.type === 'appSends' ? card([['when', `${appName(c.target, c.name)} sends`], ['param', code(c.message)]]) : c.type === 'pressedAny' ? card([['when', 'Any button is pressed'], ['class', code(c.target)]]) : ''; };
export const showAction = (a) => {
  if (a.type === 'send') return card([['action', 'Send'], ['target', appName(a.target, a.name)], ['param', code(a.message)], ['value', a.value === undefined ? 'the button’s words' : code(a.value)]]);
  if (a.type === 'match') return card([['action', 'Match class ', code(a.stateClass)], ['', 'to the value'], ['look', lookOf(a.stateClass)], ['target', h('span', { class: 'act-choices' }, ...a.choices.flatMap(([v, t]) => [h('span', {}, 'if ', h('b', {}, v)), h('span', {}, ...targetWords(t))]), h('span', { class: 'act-else' }, 'any other value: nothing'))]]);
  if (a.type === 'classStyle') return card([['action', 'Set ', code(a.property)], ['target', ...targetWords(a.target)], ['value', a.choices ? h('span', { class: 'act-choices' }, ...a.choices.flatMap(([v, css]) => [h('span', {}, 'if ', h('b', {}, v)), code(css)])) : a.value === undefined ? 'what the event sent' : code(a.value)]]);
  if (a.type === 'disclosure') return card([['action', 'Show or hide'], ['target', partWords(a.target, a.name)]]);
  return card([['action', `${a.operation[0].toUpperCase()}${a.operation.slice(1)} class `, code(a.stateClass)], ['look', lookOf(a.stateClass)], ['target', ...targetWords(a.target, a.name)]]);
};

// What the mock-up adds to the Add event window in Events.
import { h } from './dom.js';
import { kindWords, targetIcon } from './icons.js';
import { targetField } from './target-picker.js';
import { say } from '../../../event-core/dictionary.js';
import { page, state } from '../state.js';
import { walk } from '../core/tree.js';
import { partName } from '../core/behaviour-draft.js';
import { isMatch, appById, talkingApps, stateClasses, addedClasses } from '../core/behaviour-messages.js';
import { changeable, fitsStyle, startValue } from '../core/class-style.js';
import { cssNow, lookOf } from './look-table.js';
import { isSiteAction, siteActionText } from '../core/site-values.js';
import { siteActionCells, startSiteAction } from './site-values.js';

const here = () => talkingApps(state.project, page());
const appName = (id, saved) => appById(state.project, page(), id)?.name || saved || 'Missing app';
const list = (items) => items.map(([value, t]) => `${value} is ${t.kind === 'class' ? 'class ' + t.value : 'one part'}`).join(', ');

// App Builder's words on screen for the same trigger
export const isClicked = (name) => `${name} is clicked`;
export const triggerSays = (row) => { const c = row.conds[0]; return c.type === 'pressedAny' ? isClicked(`Any button with class ${c.target}`) : c.type === 'appSends' ? say('sends', { target: appName(c.target, c.name), param: c.message }) : ''; };
// In the window, each action is a few words. A screen reader hears the details as well, in the list of events
export const actionSays = (a) => (isSiteAction(a) ? siteActionText(a) : a.type === 'send' ? (a.target ? `Send to ${appName(a.target, a.name)}` : 'Send to an app') : isMatch(a) ? say('match', { target: `class ${a.stateClass || '…'}` })
  : a.type === 'classStyle' ? say('setStyle', { target: `class ${a.target.value || '…'} ${a.property}` }) : '');
const styleSays = (a, row) => (a.choices ? a.choices.map(([v, css]) => `${v} is ${css}`).join(', ') : a.value ?? ownValue(row));
const ownValue = (row) => (row?.conds[0].type === 'appSends' ? 'what the app sent' : 'the button’s words');
export const actionFull = (a, row) => (isSiteAction(a) ? siteActionText(a) : a.type === 'send' ? `${actionSays(a)}, param ${a.message}, value ${a.value ?? ownValue(row)}` : isMatch(a) ? `${actionSays(a)}: ${list(a.choices)}, any other value is nothing` : a.type === 'classStyle' ? `${actionSays(a)}, ${styleSays(a, row)}` : '');
// Each is named by what it does. A part can have several classes, and these change only the one they name
export const OPERATIONS = [['add', 'Add class'], ['remove', 'Remove class'], ['toggle', 'Toggle class'], ['match', 'Match class']];
export const startAction = (type) => {
  if (type === 'siteValue' || type === 'resetSite') return startSiteAction(type);
  if (type === 'send') return { type, target: '', message: '' };
  if (type === 'classStyle') {
    const name = (page().events || []).flatMap((r) => r.actions).flatMap(stateClasses)[0] || '';
    return { type, target: { kind: 'class', value: name }, property: 'background', value: startValue(state.project.customCss, name, 'background') || 'gold' };
  }
  if (type === 'clear') return { type: 'changeClass', operation: 'clear', target: { kind: 'class', value: '' } };
  if (type !== 'match') return null;
  // The same marks are often wanted twice, once from the app and once from the page's own buttons
  const last = (page().events || []).flatMap((r) => r.actions).find(isMatch);
  return last ? structuredClone(last) : { type:'changeClass',operation:'match', stateClass: 'chosen', choices: [] };
};
// The apps an event can send to. An app's own message can't go back to it
export const sendTo = (draft) => here().filter((x) => x.messages.listens.length && !(draft.when === 'app' && x.node.id === draft.app));
// What can start an event: a button, any button with a class, or an app that sends something
export function whenTargets(buttons, groups) {
  return [['Buttons', [{ value: 'new', type: 'actionButton', name: 'Make a new button', kind: '' }, ...buttons.map(([id, words]) => ({ value: 'button ' + id, type: 'actionButton', name: words }))].map((t) => ({ ...t, says: 'is clicked' }))],
    ['Any button with a class', groups.filter(([, ns]) => ns.every((n) => n.type === 'actionButton')).map(([c, ns]) => ({ value: 'any ' + c, type: 'class', name: c, kind: `Class, ${ns.length} ${ns.length === 1 ? 'button' : 'buttons'}`, says: 'any is clicked' }))],
    ['Apps', here().flatMap((a) => a.messages.sends.map((m) => ({ value: `app ${a.node.id} ${m}`, type: 'app', name: a.name, says: `sends param ${m}` })))]];
}
// The values an event can have, so nobody has to type them: the app's own choices, or the words on the buttons
export function valuesFor(draft, groups) {
  if (draft.when === 'app') { const m=appById(state.project,page(),draft.app)?.messages; return m&&Object.hasOwn(m.choices,draft.message)?m.choices[draft.message]:[]; }
  if (draft.when === 'any') return [...new Set((groups.find(([c]) => c === draft.any)?.[1] || []).map((n) => n.props.text.trim()))];
  const one = draft.button === 'new' ? draft.label.trim() : [...walk(page())].find((f) => f.node.id === draft.button)?.node.props.text;
  return one ? [one] : [];
}
export function sendFields(a, draft, choose, type, draw) {
  const to = appById(state.project, page(), a.target)?.messages, allowed = to && Object.hasOwn(to.choices,a.message) ? to.choices[a.message] : [], typed = a.value !== undefined && !allowed.includes(a.value);
  return h('div', {}, choose('Param', a.message, [['', 'Choose a param'], ...(to?.listens || []).map((m) => [m, m])], (v) => { a.message = v; draw(); }),
    choose('Value', a.value === undefined ? '' : typed ? '#typed' : a.value, [['', draft.when === 'app' ? 'What the app sent' : 'The button’s words'], ...allowed.map((v) => [v, v]), ...(allowed.length ? [] : [['#typed', 'Something else']])], (v) => { if (v === '') delete a.value; else a.value = v === '#typed' ? 'hello' : v; draw(); }),
    typed ? type('Words to send', a.value, (v) => { a.value = v; }) : null,
    allowed.length ? h('p', { class: 'hint' }, `${a.message} can have the values ${allowed.join(', ')}.`) : null);
}
// The other pattern: not which parts have the class, but what the class looks like, for everything that has it
export function styleFields(a, draft, values, choose, type, draw, look, hints) {
  const css = cssNow(draft), name = a.target.value.trim(), can = changeable(css, name), kind = a.choices ? 'each' : a.value === undefined ? 'sent' : 'same';
  const start = (p) => startValue(css, name, p) || 'gold';
  if (a.choices) for (const v of values) if (!a.choices.some(([x]) => x === v)) a.choices.push([v, start(a.property)]);
  const value = (label, now, put) => {
    const f = type(label, now, (v) => { put(v.trim()); f.querySelector('input').setAttribute('aria-invalid', String(!fitsStyle(a.property, v.trim()))); });
    return f;
  };
  const property = (p) => { a.property = p; if (a.value !== undefined) a.value = start(p); if (a.choices) a.choices = []; draw(); };
  return h('div', {}, type('Class', a.target.value, (v) => { a.target.value = v.trim(); }), look, hints,
    h('h4', {}, 'What the event changes'),
    choose('Property', a.property, [...can, ...(can.includes(a.property) ? [] : [a.property])].map((p) => [p, p]), property),
    can.includes(a.property) ? null : h('p', { class: 'hint' }, can.length ? `Choose ${can.join(' or ')}, or add ${a.property} to the table.` : 'Add a property to the table first. An event can change a colour, a size, rounded corners or opacity.'),
    choose('Value', kind, [['same', 'The same every time'], ...(values.length > 1 || a.choices ? [['each', 'One for each value']] : []), ['sent', draft.when === 'app' ? 'What the app sent' : 'The button’s words']], (v) => {
      delete a.value; delete a.choices; if (v === 'same') a.value = start(a.property); if (v === 'each') a.choices = []; draw();
    }),
    kind === 'same' ? value('Change it to', a.value, (v) => { a.value = v; }) : kind === 'each' ? h('div', { class: 'match-list' }, ...a.choices.map((c) => value(`If the value is ${c[0]}`, c[1], (v) => { c[1] = v; }))) : null,
    h('p', { class: 'hint' }, 'Everything with this class changes. It goes back to the start when the page is loaded again.'));
}
export function clearFields() {
  const off = addedClasses(page());
  return h('div', {},
    h('p', { class: 'hint' }, off.length ? `Takes off the classes this page’s events add: ${off.join(', ')}. Classes from Design stay.` : 'No event on this page adds a class yet, so there’s nothing to clear.'));
}
export function matchFields(a, values, groups, type, draw, hints, look) {
  for (const v of values) if (!a.choices.some(([x]) => x === v)) a.choices.push([v, { kind: 'class', value: '' }]);
  const options = [['No one', [{ value: '', name: 'Nothing', kind: '' }]], ...groups];
  return h('div', {}, type('Class', a.stateClass, (v) => { a.stateClass = v.trim(); }), look, hints,
    h('h4', {}, 'Who gets the class'),
    h('p', { class: 'hint' }, 'Only the one that matches the value has the class. Any other value takes it off them all. Their other classes stay.'),
    a.choices.length ? h('div', { class: 'match-list' }, ...a.choices.map((c) => targetField(`If the value is ${c[0]}, add it to`, c[1].value ? `${c[1].kind} ${c[1].value}` : '', options, (v) => { const [kind, value] = v.split(' '); c[1] = { kind: kind || 'class', value: value || '' }; draw(); })))
      : h('p', { class: 'hint' }, 'Choose what starts the event first. The values it can have show here.'),
    !values.length ? h('button',{type:'button',onclick:()=>{a.choices.push(['',{kind:'class',value:''}]);draw();}},'+ Value') : null,
    !values.length ? h('div',{},...a.choices.map(c=>type('Value',c[0],v=>{c[0]=v;}))) : null);
}

// In the list of events, as Construct does it: what it's about has a cell of its own, then what happens to it.
// Under that, when there's more to say: a class's look, or what happens for each value
const code = (t) => h('code', {}, t);
const cells = (type, on, words, ...under) => [h('span', { class: 'act-on' }, targetIcon(type), h('span', {}, ...on)), ' ', h('span', { class: 'act-do' }, h('span', { class: 'act-line' }, ...words), ...under.filter(Boolean))];
const small = (...words) => h('span', { class: 'act-more' }, ...words);
const choices = (rows, after) => h('span', { class: 'act-choices' }, ...rows.flatMap(([v, ...t]) => [h('span', {}, 'if ', h('b', {}, v)), h('span', {}, ...t)]), after ? h('span', { class: 'act-else' }, after) : null);
const partWords = (id, saved) => { const n = [...walk(page())].find((f) => f.node.id === id)?.node; return n ? partName(n) : saved || 'missing part'; };
const typeOf = (id) => [...walk(page())].find((f) => f.node.id === id)?.node.type;
const targetType = (t) => (t.kind === 'class' ? 'class' : typeOf(t.value));
const targetWords = (t, saved) => (t.kind === 'class' ? ['class ', code(t.value)] : [partWords(t.value, saved)]);
const bolt = () => h('span', { 'aria-hidden': 'true' }, '⚡ ');
// The kind of thing each is about, for the name a screen reader hears
const about = (type) => (type ? ` (${kindWords(type).toLowerCase()})` : '');
export const triggerAbout = (row) => about({ pressedAny: 'class', appSends: 'app' }[row.conds[0].type] || typeOf(row.conds[0].target));
export const actionAbout = (a) => about(isSiteAction(a) ? 'siteValue' : a.type === 'send' ? 'app' : isMatch(a) ? 'class' : a.type === 'disclosure' ? typeOf(a.target) : targetType(a.target));
export const showTrigger = (row, name) => {
  const c = row.conds[0];
  return c.type === 'appSends' ? cells('app', [appName(c.target, c.name)], [bolt(), 'sends param ', code(c.message)])
    : cells('actionButton', c.type === 'pressedAny' ? ['Any button with class ', code(c.target)] : [name], [bolt(), 'is clicked']);
};
export const showAction = (a, row) => {
  if (isSiteAction(a)) return cells('siteValue', ...siteActionCells(a, code));
  if (a.type === 'send') return cells('app', [appName(a.target, a.name)], ['Send param ', code(a.message), ' value ', a.value === undefined ? ownValue(row) : code(a.value)]);
  if (isMatch(a)) return cells('class', ['class ', code(a.stateClass)], ['Match to the value'], choices(a.choices.map(([v, t]) => [v, ...targetWords(t)]), 'any other value: nothing'), small('Look: ', lookOf(a.stateClass)));
  if (a.type === 'disclosure') return cells(typeOf(a.target), [partWords(a.target, a.name)], ['Show or hide']);
  if (a.type === 'classStyle') return cells(targetType(a.target), targetWords(a.target), ['Set ', code(a.property), ' to ', a.choices ? 'match the value' : a.value === undefined ? ownValue(row) : code(a.value)], a.choices ? choices(a.choices.map(([v, css]) => [v, code(css)])) : null);
  if (a.operation === 'clear') return cells(targetType(a.target), targetWords(a.target, a.name), ['Clear classes'], small('Takes off: ', addedClasses(page()).join(', ') || 'nothing yet'));
  const classes = stateClasses(a);
  return cells(targetType(a.target), targetWords(a.target, a.name), [`${a.operation[0].toUpperCase()}${a.operation.slice(1)} ${classes.length > 1 ? 'classes' : 'class'} `, code(a.stateClass)], small('Look: ', classes.map((c) => (classes.length > 1 ? `${c}: ${lookOf(c)}` : lookOf(c))).join('; ')));
};

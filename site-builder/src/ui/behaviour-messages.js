// What the mock-up adds to the Add event window in Behaviour.
import { h } from './dom.js';
import { page, state } from '../state.js';
import { walk } from '../core/tree.js';
import { partName } from '../core/behaviour-draft.js';
import { isMatch, appById, talkingApps } from '../core/behaviour-messages.js';

const here = () => talkingApps(state.project, page());
const appName = (id, saved) => appById(state.project, page(), id)?.name || saved || 'Missing app';
const list = (items) => items.map(([value, t]) => `${value} is ${t.kind === 'class' ? 'class ' + t.value : 'one part'}`).join(', ');

export const triggerSays = (row) => { const c = row.conds[0]; return c.type === 'pressedAny' ? `Any button with class ${c.target} pressed` : c.type === 'appSends' ? `${appName(c.target, c.name)} sends param ${c.message}` : ''; };
// In the window, each action is a few words. A screen reader hears the details as well, in the list of events
export const actionSays = (a) => (a.type === 'send' ? (a.target ? `Send to ${appName(a.target, a.name)}` : 'Send to an app') : isMatch(a) ? `Match class ${a.stateClass || '…'} to the value` : '');
const ownValue = (row) => (row?.conds[0].type === 'appSends' ? 'what the app sent' : 'the button’s words');
export const actionFull = (a, row) => (a.type === 'send' ? `${actionSays(a)}, param ${a.message}, value ${a.value ?? ownValue(row)}` : isMatch(a) ? `${actionSays(a)}: ${list(a.choices)}, any other value is nothing` : '');
// Each is named by what it does. A part can have several classes, and these change only the one they name
export const OPERATIONS = [['add', 'Add class'], ['remove', 'Remove class'], ['toggle', 'Toggle class'], ['match', 'Match class']];
export const startAction = (type) => {
  if (type === 'send') return { type, target: '', message: '' };
  if (type !== 'match') return null;
  // The same marks are often wanted twice, once from the app and once from the page's own buttons
  const last = (page().events || []).flatMap((r) => r.actions).find(isMatch);
  return last ? structuredClone(last) : { type:'changeClass',operation:'match', stateClass: 'chosen', choices: [] };
};
// The apps an event can send to. An app's own message can't go back to it
export const sendTo = (draft) => here().filter((x) => x.messages.listens.length && !(draft.when === 'app' && x.node.id === draft.app));
export function whenOptions() {
  const apps = here(), out = [['button', 'An Action button is pressed'], ['any', 'Any button with a class is pressed'], ...apps.flatMap((a) => a.messages.sends.map((m) => [`app ${a.node.id} ${m}`, `${a.name} sends param ${m}`]))];
  return out;
}
// The values an event can have, so nobody has to type them: the app's own choices, or the words on the buttons
export function valuesFor(draft, groups) {
  if (draft.when === 'app') { const m=appById(state.project,page(),draft.app)?.messages; return m&&Object.hasOwn(m.choices,draft.message)?m.choices[draft.message]:[]; }
  if (draft.when === 'any') return [...new Set((groups.find(([c]) => c === draft.any)?.[1] || []).map((n) => n.props.text.trim()))];
  const one = draft.button === 'new' ? draft.label.trim() : [...walk(page())].find((f) => f.node.id === draft.button)?.node.props.text;
  return one ? [one] : [];
}
export function sendFields(a, draft, choose, type, draw) {
  const apps = sendTo(draft);
  const aim = (id) => { a.target = id; a.message = ''; delete a.value; delete a.name; if (id) a.name = appName(id); };
  if (!a.target && apps.length === 1) aim(apps[0].node.id);
  const to = appById(state.project, page(), a.target)?.messages, allowed = to && Object.hasOwn(to.choices,a.message) ? to.choices[a.message] : [], typed = a.value !== undefined && !allowed.includes(a.value);
  return h('div', {}, choose('Target', a.target, [['', 'Choose an app'], ...apps.map((x) => [x.node.id, x.name])], (v) => { aim(v); draw(); }),
    choose('Param', a.message, [['', 'Choose a param'], ...(to?.listens || []).map((m) => [m, m])], (v) => { a.message = v; draw(); }),
    choose('Value', a.value === undefined ? '' : typed ? '#typed' : a.value, [['', draft.when === 'app' ? 'What the app sent' : 'The button’s words'], ...allowed.map((v) => [v, v]), ...(allowed.length ? [] : [['#typed', 'Something else']])], (v) => { if (v === '') delete a.value; else a.value = v === '#typed' ? 'hello' : v; draw(); }),
    typed ? type('Words to send', a.value, (v) => { a.value = v; }) : null,
    allowed.length ? h('p', { class: 'hint' }, `${a.message} can have the values ${allowed.join(', ')}.`) : null);
}
export function matchFields(a, values, groups, parts, choose, type, draw, hints) {
  for (const v of values) if (!a.choices.some(([x]) => x === v)) a.choices.push([v, { kind: 'class', value: '' }]);
  const options = [['', 'Nothing'], ...groups.map(([c, ns]) => [`class ${c}`, `class ${c} (${ns.length} parts)`]), ...parts.map(([id, words]) => [`part ${id}`, words])];
  return h('div', {}, type('State class', a.stateClass, (v) => { a.stateClass = v.trim(); }), hints,
    h('p', { class: 'hint' }, 'It goes on the target that matches the value, and comes off the others. Any other value takes it off them all. Their other classes stay.'),
    a.choices.length ? h('div', { class: 'match-list' }, ...a.choices.map((c) => choose(`Target if the value is ${c[0]}`, c[1].value ? `${c[1].kind} ${c[1].value}` : '', options, (v) => { const [kind, value] = v.split(' '); c[1] = { kind: kind || 'class', value: value || '' }; draw(); })))
      : h('p', { class: 'hint' }, 'Choose what starts the event first. The values it can have show here.'),
    !values.length ? h('button',{type:'button',onclick:()=>{a.choices.push(['',{kind:'class',value:''}]);draw();}},'+ Value') : null,
    !values.length ? h('div',{},...a.choices.map(c=>type('Value',c[0],v=>{c[0]=v;}))) : null);
}

// In the list of events, as App Builder's blocks do it: what happens, then what it happens to. Each has its own row, with its name
const code = (t) => h('code', {}, t);
const card = (rows) => h('span', { class: 'act-card' }, ...rows.flatMap(([k, ...v]) => [h('span', { class: 'act-key' }, k), h('span', { class: ['action', 'target', 'when'].includes(k) ? 'act-main' : '' }, ...v)]));
const partWords = (id, saved) => { const n = [...walk(page())].find((f) => f.node.id === id)?.node; return n ? partName(n) : saved || 'missing part'; };
const targetWords = (t, saved) => (t.kind === 'class' ? ['class ', code(t.value)] : [partWords(t.value, saved)]);
export const showTrigger = (row) => { const c = row.conds[0]; return c.type === 'appSends' ? card([['when', `${appName(c.target, c.name)} sends`], ['param', code(c.message)]]) : c.type === 'pressedAny' ? card([['when', 'Any button is pressed'], ['class', code(c.target)]]) : ''; };
export const showAction = (a, row) => {
  if (a.type === 'send') return card([['action', 'Send'], ['target', appName(a.target, a.name)], ['param', code(a.message)], ['value', a.value === undefined ? ownValue(row) : code(a.value)]]);
  if (isMatch(a)) return card([['action', 'Match class ', code(a.stateClass)], ['', 'to the value'], ['target', h('span', { class: 'act-choices' }, ...a.choices.flatMap(([v, t]) => [h('span', {}, 'if ', h('b', {}, v)), h('span', {}, ...targetWords(t))]), h('span', { class: 'act-else' }, 'any other value: nothing'))]]);
  if (a.type === 'disclosure') return card([['action', 'Show or hide'], ['target', partWords(a.target, a.name)]]);
  return card([['action', `${a.operation[0].toUpperCase()}${a.operation.slice(1)} class `, code(a.stateClass)], ['target', ...targetWords(a.target, a.name)]]);
};

// What the mock-up adds to the Add event window in Behaviour.
import { h } from '../../../src/ui/dom.js';
import { page, state } from '../../../src/state.js';
import { readClasses, walk } from '../../../src/core/tree.js';
import { appById, talkingApps } from './behaviour-part.js';

const here = () => talkingApps(state.project, page());
const appName = (id, saved) => appById(state.project, page(), id)?.name || saved || 'Missing app';
const list = (items) => items.map(([value, t]) => `${value} = ${t.kind === 'class' ? '.' + t.value : 'one part'}`).join(', ');

export const triggerSays = (row) => { const c = row.conds[0]; return c.type === 'pressedAny' ? `Any .${c.target} button pressed` : c.type === 'appSends' ? `${appName(c.target, c.name)} sends param ${c.message}` : ''; };
export const actionSays = (a) => (a.type === 'send' ? (a.target ? `Send to ${appName(a.target, a.name)}: param ${a.message}, value ${a.value ?? 'the button’s words'}` : 'Send something to an app')
  : a.type === 'match' ? `Add .${a.stateClass || '…'} to the one that matches the value${a.choices.length ? ': ' + list(a.choices) : ''}` : '');
export const startAction = (type) => {
  if (type === 'send') return { type, target: '', message: '' };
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
  const many = here().length > 1, to = here().filter((x) => !(draft.when === 'app' && draft.app === x.node.id)).flatMap((x) => x.messages.listens.map((m) => [`${x.node.id} ${m}`, `${m}${many ? ` (${x.name})` : ''}`]));
  const allowed = appById(state.project, page(), a.target)?.messages.choices[a.message] || [], typed = a.value !== undefined && !allowed.includes(a.value);
  return h('div', {}, choose(many ? 'Param' : `Param, to send to ${here()[0].name}`, a.target ? `${a.target} ${a.message}` : '', [['', 'Choose a param'], ...to], (v) => { const [target, message] = v.split(' '); a.target = target; a.message = message || ''; a.name = target ? appName(target) : undefined; if (!a.name) delete a.name; draw(); }),
    choose('Value', a.value === undefined ? '' : typed ? '#typed' : a.value, [['', draft.when === 'app' ? 'What the app sent' : 'The button’s words'], ...allowed.map((v) => [v, v]), ...(allowed.length ? [] : [['#typed', 'Something else']])], (v) => { if (v === '') delete a.value; else a.value = v === '#typed' ? 'hello' : v; draw(); }),
    typed ? type('Words to send', a.value, (v) => { a.value = v; }) : null,
    a.target && allowed.length ? h('p', { class: 'hint' }, `${a.message} can have the values ${allowed.join(', ')}.`) : null);
}
export function matchFields(a, values, groups, parts, choose, type, draw) {
  for (const v of values) if (!a.choices.some(([x]) => x === v)) a.choices.push([v, { kind: 'class', value: '' }]);
  const options = [['', 'Nothing'], ...groups.map(([c, ns]) => [`class ${c}`, `.${c} (${ns.length} parts)`]), ...parts.map(([id, words]) => [`part ${id}`, words])];
  return h('div', {}, h('p', { class: 'hint' }, 'Adds a class to the part that goes with the value, and takes it off the others.'),
    type('Class to add', a.stateClass, (v) => { a.stateClass = v.trim(); }),
    a.choices.length ? h('div', { class: 'match-list' }, ...a.choices.map((c) => choose(`When the value is ${c[0]}, mark`, c[1].value ? `${c[1].kind} ${c[1].value}` : '', options, (v) => { const [kind, value] = v.split(' '); c[1] = { kind: kind || 'class', value: value || '' }; draw(); })))
      : h('p', { class: 'hint' }, 'Choose what starts the event first. The values it can have show here.'));
}

// In the list of events, the param and the value stand out from the words round them
const tag = (t) => h('code', { class: 'msg-tag' }, t), word = (t) => h('span', { class: 'msg-word' }, t);
export const showTrigger = (row) => { const c = row.conds[0]; return c.type === 'appSends' ? h('span', {}, `${appName(c.target, c.name)} sends `, word('param '), tag(c.message)) : triggerSays(row); };
export const showAction = (a) => (a.type === 'send' && a.target ? h('span', {}, `Send to ${appName(a.target, a.name)}: `, word('param '), tag(a.message), word(' value '), a.value === undefined ? 'the button’s words' : tag(a.value)) : null);

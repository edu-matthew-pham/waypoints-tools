// What the mock-up adds to App Builder for messages: the setting, and a way to try them in Run.
import { h } from '../../../../app-builder/src/ui/dom.js';
import { S, hooks } from '../../../../app-builder/src/state.js';
import { badNames, messageNames } from '../../../../app-builder/src/core/embed-bridge.js';
import { WEB_PAGE, cleanChoices, messageFacts, readPageMessage } from './web-page.js';

export function webPageSettings() {
  const p = S.project, w = p.webPage, again = (key) => { hooks.commit(); document.querySelector(`[data-ab="${key}"]`)?.focus(); };
  const tick = h('input', { type: 'checkbox', checked: !!w, 'data-ab': 'prop:web-page', onchange: () => { if (w) delete p.webPage; else p.webPage = { sends: '', listens: '', choices: {} }; again('prop:web-page'); } });
  // One row for each message: its param, and the values it can have. There's always an empty row to add another
  const rows = (key, label, eg, help) => {
    const names = messageNames(w[key]), bad = badNames(w[key]);
    const rename = (i, to) => { const next = to.trim(); if (next && names[i]) { (w.choices ||= {})[next] = w.choices[names[i]] || []; if (next !== names[i]) delete w.choices[names[i]]; } names[i] = next; w[key] = names.filter(Boolean).join(', '); hooks.commit(); };
    return h('div', { class: 'wp-names' }, h('strong', {}, label), h('p', { class: 'muted small' }, bad.length ? `Can’t use: ${bad.join(', ')}` : help),
      h('div', { class: 'wp-row wp-head', 'aria-hidden': 'true' }, h('span', {}, 'Param'), h('span', {}, 'Values it can have')),
      ...[...names, ''].map((n, i) => h('div', { class: 'wp-row' },
        h('input', { class: 'ctl wp-param', value: n, placeholder: n || i ? '+ param' : eg, 'aria-label': n ? `${label}: param ${n}` : `${label}: add a param`, 'data-ab': `web-page:${key}:${i}`, onchange: (e) => rename(i, e.target.value) }),
        n ? h('input', { class: 'ctl', value: (w.choices?.[n] || []).join(', '), placeholder: 'anything', 'aria-label': `Values ${n} can have, with commas between`, 'data-ab': 'web-page:choices:' + n, onchange: (e) => { (w.choices ||= {})[n] = cleanChoices(e.target.value); hooks.commit(); } }) : h('span', {}))));
  };
  return h('div', { class: 'fit-box' },
    h('label', { class: 'fit-tick' }, tick, h('span', {}, 'Send messages to the web page it’s in')),
    h('p', { class: 'muted small' }, w ? 'Each message is a param and a value, such as chordChosen and G. The param is only the value’s name. It isn’t a variable.' : 'So a button on the page can control the app, and the page can react to it.'),
    w ? rows('sends', 'Sends to the page', 'chordChosen', 'In Events, use Send to WebPage.') : '',
    w ? rows('listens', 'Gets from the page', 'showChord', `In Events, use WebPage sends. The value is then WebPage.${messageNames(w.listens)[0] || 'showChord'}.`) : '');
}

// Under the app in Run there's no page, so this stands in for it
let bar = null;
export function pageTester(col, runner) {
  bar?.remove(); bar = null; runner.toPage = null;
  const { messages: m } = messageFacts(S.project);
  if (!m || !(m.sends.length + m.listens.length)) return;
  const log = h('p', { class: 'wp-log', role: 'status' }, m.sends.length ? `Nothing sent yet. The app can send param ${m.sends.join(' and param ')}.` : 'This app only gets messages.');
  const say = (words) => { log.textContent = words; };
  runner.toPage = (name, value) => say(readPageMessage({ name, value }, m.sends, m.choices) ? `The app sent param ${name}, value ${value}` : `Not sent: ${value} isn’t a value ${name} can have`);
  const rows = m.listens.map((name) => {
    const list = m.choices[name], send = (value) => { runner.fromPage(name, value); say(`You sent param ${name}, value ${value}, as the page would`); };
    const input = list ? null : h('input', { class: 'ctl small', 'aria-label': 'Value for ' + name });
    return h('div', { class: 'wp-try' }, h('span', {}, 'Send param ', h('code', { class: 'wp-tag' }, name), ' value'), ...(list ? list.map((v) => h('button', { class: 'btn', type: 'button', 'data-ab': `page-send:${name}:${v}`, onclick: () => send(v) }, v)) : [input, h('button', { class: 'btn', type: 'button', onclick: () => send(input.value) }, 'Send')]));
  });
  bar = h('div', { class: 'wp-tester' }, h('strong', {}, 'The web page'), h('span', { class: 'muted small' }, ' There’s no page here, so try its messages yourself.'), ...rows, log);
  col.append(bar);
}

// How the two Embed blocks read when they're about the page: a param and a value, not something that looks like a variable.
// Only what's shown changes. Embeds keep their words, and so does the event text.
export const blockLabel = (entry, item) => (item?.target !== WEB_PAGE ? entry.label
  : item.type === 'sendToEmbed' ? 'Send to {target} param {message} value {value}'
    : item.type === 'onEmbedSends' ? '{target} sends param {message}' : entry.label);

// Not part of messages: the Names in an action's window. An object in a group folds away behind the group's own name,
// if the group has that variable too. The names are all still there, one press away.
export function nameChips(sc, first, chip) {
  const own = (o) => [...(o.kind === 'input' ? ['text'] : []), ...o.vars], groups = sc.objects.filter((o) => o.kind === 'group');
  const folds = (o, v) => o.kind !== 'group' && groups.some((g) => g.members.includes(o.name) && own(g).includes(v));
  const all = sc.objects.flatMap((o) => own(o).map((v) => [`${o.name}.${v}`, folds(o, v), o.kind === 'group' ? `${o.name}.${v}: the one that was clicked or picked` : undefined]));
  const shown = [...first.map((n) => chip(n)), ...all.filter(([, f]) => !f).map(([n, , why]) => chip(n, why))], folded = all.filter(([, f]) => f);
  if (folded.length < 3) return [...shown, ...folded.map(([n]) => chip(n))];
  const more = h('span', { class: 'chips-more', hidden: true }, ...folded.map(([n]) => chip(n)));
  const open = h('button', { class: 'chip', type: 'button', 'data-ab': 'names-more', 'aria-expanded': 'false', onclick: () => { more.hidden = !more.hidden; open.setAttribute('aria-expanded', String(!more.hidden)); open.textContent = more.hidden ? words : 'Show fewer'; } });
  const words = open.textContent = `+ ${folded.length} in these groups`;
  return [...shown, open, more];
}

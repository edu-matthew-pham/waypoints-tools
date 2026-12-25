// What the mock-up adds to App Builder for messages: the setting, and a way to try them in Run.
import { h } from './dom.js';
import { S, hooks } from '../state.js';
import { badNames, messageNames } from '../core/embed-bridge.js';
import { WEB_PAGE, hasWebPageConflict, cleanChoices, choicesOf, messageFacts, readPageMessage } from '../core/web-page.js';

export function webPageSettings() {
  const p = S.project, w = p.webPage, again = (key) => { hooks.commit(); document.querySelector(`[data-ab="${key}"]`)?.focus(); };
  if (hasWebPageConflict(p)) return h('p', {class:'muted small'}, 'Rename the object or group WebPage before turning on messages.');
  const tick = h('input', { type: 'checkbox', checked: !!w, 'data-ab': 'prop:web-page', onchange: () => { if (w) delete p.webPage; else p.webPage = { sends: '', listens: '', choices: {} }; again('prop:web-page'); } });
  // One row for each message: its param, and the values it can have. There's always an empty row to add another
  const rows = (key, label, eg, help) => {
    const names = messageNames(w[key]), bad = badNames(w[key]);
    const rename = (i, to) => { const next = to.trim(); if (next && (badNames(next).length || messageNames(next).length !== 1 || names.includes(next) && names[i] !== next)) { hooks.commit(); return; } if (next && names[i]) { (w.choices ||= {})[next] = choicesOf(w, names[i]); if (next !== names[i]) delete w.choices[names[i]]; } names[i] = next; w[key] = names.filter(Boolean).join(', '); hooks.commit(); };
    return h('div', { class: 'wp-names' }, h('strong', {}, label), h('p', { class: 'muted small' }, bad.length ? `Can’t use: ${bad.join(', ')}` : help),
      h('div', { class: 'wp-row wp-head', 'aria-hidden': 'true' }, h('span', {}, 'Param'), h('span', {}, 'Values it can have')),
      ...[...names, ''].map((n, i) => h('div', { class: 'wp-row' },
        h('input', { class: 'ctl wp-param', value: n, placeholder: n || i ? '+ param' : eg, 'aria-label': n ? `${label}: param ${n}` : `${label}: add a param`, 'data-ab': `web-page:${key}:${i}`, onchange: (e) => rename(i, e.target.value) }),
        n ? h('input', { class: 'ctl', value: choicesOf(w, n).join(', '), placeholder: 'anything', 'aria-label': `Values ${n} can have, with commas between`, 'data-ab': 'web-page:choices:' + n, onchange: (e) => { (w.choices ||= {})[n] = cleanChoices(e.target.value); hooks.commit(); } }) : h('span', {}))));
  };
  return h('div', { class: 'wp-box' },
    h('label', { class: 'wp-tick' }, tick, h('span', {}, 'Send messages to the web page it’s in')),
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
    const list = Object.hasOwn(m.choices,name) ? m.choices[name] : null, send = (value) => { runner.fromPage(name, value); say(`You sent param ${name}, value ${value}, as the page would`); };
    const input = list ? null : h('input', { class: 'ctl small', 'aria-label': 'Value for ' + name });
    return h('div', { class: 'wp-try' }, h('span', {}, 'Send param ', h('code', { class: 'wp-tag' }, name), ' value'), ...(list ? list.map((v) => h('button', { class: 'btn', type: 'button', 'data-ab': `page-send:${name}:${v}`, onclick: () => send(v) }, v)) : [input, h('button', { class: 'btn', type: 'button', onclick: () => send(input.value) }, 'Send')]));
  });
  bar = h('div', { class: 'wp-tester' }, h('strong', {}, 'The web page'), h('span', { class: 'muted small' }, ' There’s no page here, so try its messages yourself.'), ...rows, log);
  col.append(bar);
}

// How the two Embed blocks read when they're about the page: a param and a value, not something that looks like a variable.
// Only what's shown changes. Embeds keep their words, and so does the event text.
export const blockLabel = (entry, item) => (item?.target !== WEB_PAGE || !messageFacts(S.project || {}).messages ? entry.label
  : item.type === 'sendToEmbed' ? 'Send to {target} param {message} value {value}'
    : item.type === 'onEmbedSends' ? '{target} sends param {message}' : entry.label);


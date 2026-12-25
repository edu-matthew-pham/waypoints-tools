// What the mock-up adds to App Builder for messages: the setting, and a way to try them in Run.
import { h } from '../../../../app-builder/src/ui/dom.js';
import { S, hooks } from '../../../../app-builder/src/state.js';
import { badNames, messageNames } from '../../../../app-builder/src/core/embed-bridge.js';
import { cleanChoices, messageFacts, readPageMessage } from './web-page.js';

export function webPageSettings() {
  const p = S.project, w = p.webPage, again = (key) => { hooks.commit(); document.querySelector(`[data-ab="${key}"]`)?.focus(); };
  const tick = h('input', { type: 'checkbox', checked: !!w, 'data-ab': 'prop:web-page', onchange: () => { if (w) delete p.webPage; else p.webPage = { sends: '', listens: '', choices: {} }; again('prop:web-page'); } });
  const box = (key, label, eg, help) => {
    const bad = badNames(w[key]);
    return h('div', { class: 'wp-names' },
      h('label', { class: 'f wide' }, h('span', {}, label), h('input', { class: 'ctl', value: w[key] || '', placeholder: 'e.g. ' + eg, 'data-ab': 'web-page:' + key, onchange: (e) => { w[key] = e.target.value.trim(); hooks.commit(); } })),
      h('p', { class: 'muted small' }, bad.length ? `Can’t use: ${bad.join(', ')}` : help),
      ...messageNames(w[key]).map((n) => h('label', { class: 'f wide wp-choices' }, h('span', {}, `${n} is one of`), h('input', { class: 'ctl', value: (w.choices?.[n] || []).join(', '), placeholder: 'anything', 'data-ab': 'web-page:choices:' + n, onchange: (e) => { (w.choices ||= {})[n] = cleanChoices(e.target.value); hooks.commit(); } }))));
  };
  return h('div', { class: 'fit-box' },
    h('label', { class: 'fit-tick' }, tick, h('span', {}, 'Send messages to the web page it’s in')),
    w ? '' : h('p', { class: 'muted small' }, 'So a button on the page can control the app, and the page can react to it.'),
    w ? box('sends', 'Sends', 'chordChosen', 'What the app tells the page. In Events: Send … to WebPage.') : '',
    w ? box('listens', 'Listens for', 'showChord', 'What the page can tell the app. In Events: WebPage sends ….') : '');
}

// Under the app in Run there's no page, so this stands in for it
let bar = null;
export function pageTester(col, runner) {
  bar?.remove(); bar = null; runner.toPage = null;
  const { messages: m } = messageFacts(S.project);
  if (!m || !(m.sends.length + m.listens.length)) return;
  const log = h('p', { class: 'wp-log', role: 'status' }, m.sends.length ? `Nothing sent yet. The app sends ${m.sends.join(' and ')}.` : 'This app only listens.');
  const say = (words) => { log.textContent = words; };
  runner.toPage = (name, value) => say(readPageMessage({ name, value }, m.sends, m.choices) ? `The app sent ${name} = ${value}` : `Not sent: ${value} isn’t one of the choices for ${name}`);
  const rows = m.listens.map((name) => {
    const list = m.choices[name], send = (value) => { runner.fromPage(name, value); say(`You sent ${name} = ${value}, as the page would`); };
    const input = list ? null : h('input', { class: 'ctl small', 'aria-label': 'Value for ' + name });
    return h('div', { class: 'wp-try' }, h('span', {}, `Send ${name}`), ...(list ? list.map((v) => h('button', { class: 'btn', type: 'button', 'data-ab': `page-send:${name}:${v}`, onclick: () => send(v) }, v)) : [input, h('button', { class: 'btn', type: 'button', onclick: () => send(input.value) }, 'Send')]));
  });
  bar = h('div', { class: 'wp-tester' }, h('strong', {}, 'The web page'), h('span', { class: 'muted small' }, ' There’s no page here, so try its messages yourself.'), ...rows, log);
  col.append(bar);
}

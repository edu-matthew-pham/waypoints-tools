// MOCK-UP ONLY. Setting up a Google Form one small step at a time. The pictures are sketches of Google's pages, not copies of them.
import { h } from '../../src/ui/dom.js';
import { commit, page, say } from '../../src/state.js';
import { find } from '../../src/core/tree.js';
import { READY, fillReady, readAnyForm, readOrdinary } from './google-link.js';

const node = (id) => find(page(), id).node;
const here = (...kids) => h('span', { class: 'gp-here' }, ...kids);
const sketch = (label, ...kids) => h('figure', { class: 'g-pic' }, h('div', { role: 'img', 'aria-label': label }, ...kids), h('figcaption', {}, 'A sketch. Google’s page may look a little different.'));
const bar = (...kids) => h('div', { class: 'gp-bar' }, h('i', { class: 'gp-icon' }), h('span', { class: 'gp-name' }, 'My contact form'), ...kids);
const lines = (...names) => h('div', { class: 'gp-form' }, ...names.map((n) => h('div', {}, n, h('u', {}))));
const PICTURES = {
  copy: () => sketch('A ready-made form, with the Use template button ringed', h('div', { class: 'gp-bar' }, h('i', { class: 'gp-icon' }), h('span', { class: 'gp-name' }, 'Contact form'), here(h('b', { class: 'gp-btn' }, 'Use template'))), lines('Your name', 'Email', 'Message')),
  publish: () => sketch('The top of your Google Form, with the Publish button ringed', bar(here(h('b', { class: 'gp-btn' }, 'Publish'))), lines('Your name', 'Email')),
  link: () => sketch('Google’s link box, with Shorten URL not ticked and the Copy button ringed', bar(here(h('b', { class: 'gp-link' }, '🔗')), h('b', { class: 'gp-btn off' }, 'Published')),
    h('div', { class: 'gp-pop' }, h('strong', {}, 'Copy responder link'), h('code', {}, 'https://docs.google.com/forms/d/e/1FA…'), h('div', {}, h('span', {}, '☐ Shorten URL'), here(h('b', { class: 'gp-btn' }, 'Copy'))))),
  answers: () => sketch('Your Google Form, with the Responses tab ringed and one answer under it', bar(), h('div', { class: 'gp-tabs' }, h('span', {}, 'Questions'), here(h('span', { class: 'on' }, 'Responses')), h('span', {}, 'Settings')), h('div', { class: 'gp-form' }, h('div', {}, h('b', {}, '1 response')), h('div', {}, 'Test from my site'))),
};

export function setupWindow(id, renderProps, matchOwn) {
  const win = h('dialog', { class: 'window g-setup', 'aria-labelledby': 'g-setup-title', onclose: () => win.remove() });
  let at = 0, form = '', typed = '';
  const finish = (google, message) => { commit(() => { const p = node(id).props; p.google = google; if (google.ready) { const e = fillReady(p.fields); p.fields.forEach((f, i) => { if (e[i]) f.entry = e[i]; else delete f.entry; }); } }, { message }); win.close(); renderProps(true); };
  const main = (text, onclick, props = {}) => h('button', { type: 'button', class: 'g-main', 'data-do': 'g-next', onclick, ...props }, text);
  // A box for a link that says straight away if it's the right one
  function linkBox(label, read, onGood) {
    const says = h('p', { id: 'g-says', class: 'g-says-link', role: 'status' });
    const box = h('input', { type: 'text', id: 'g-link', 'data-sb': 'g-link', autocomplete: 'off', value: typed, 'aria-describedby': 'g-says', oninput: () => check() });
    function check() { typed = box.value; let got = ''; says.className = 'g-says-link'; says.textContent = '';
      if (typed.trim()) try { got = read(typed); says.textContent = '✓ That’s the right link.'; says.classList.add('good'); } catch (e) { says.textContent = e.message; says.classList.add('bad'); }
      onGood(got); }
    queueMicrotask(check);
    return h('div', { class: 'g-link-field' }, h('label', { for: 'g-link' }, label), box, says);
  }
  const STEPS = [
    { title: 'Make your own copy', picture: 'copy', words: ['We’ve made a Google Form that’s ready to use. Open it, then press ', h('b', {}, 'Use template'), '. Google makes a copy that belongs to you.'],
      extra: () => [h('button', { type: 'button', 'data-do': 'g-open', onclick: () => say('Mock-up: the ready-made form isn’t made yet. In the real thing, it opens in a new tab.') }, 'Open the ready-made form ↗'),
        h('p', { class: 'hint' }, 'You need a Google account. Is this a school project? Ask your teacher to do this part, so the answers go to them.')], next: 'I’ve got my copy' },
    { title: 'Publish it', picture: 'publish', words: ['On your copy, press ', h('b', {}, 'Publish'), ' at the top, then ', h('b', {}, 'Publish'), ' again in the box that opens.'],
      extra: () => [h('p', { class: 'hint' }, 'If it asks who can answer, choose Anyone with the link.')], next: 'It’s published' },
    { title: 'Bring its link here', picture: 'link', words: ['Press the link button at the top. Leave ', h('b', {}, 'Shorten URL'), ' unticked, then press ', h('b', {}, 'Copy'), '.'],
      extra: (go) => [linkBox('Paste it here', readOrdinary, (got) => { form = got; go.disabled = !got; })], next: 'Next' },
    { title: 'Try it', picture: 'answers', words: ['Send a made-up answer, then look on your Google Form under ', h('b', {}, 'Responses'), '. Is it there?'],
      extra: () => [h('button', { type: 'button', 'data-do': 'g-test', onclick: () => say('Mock-up: in the real thing, this sends a made-up answer and shows Google’s reply in a new tab.') }, 'Send a made-up answer ↗'),
        h('details', { class: 'g-help' }, h('summary', {}, 'It isn’t there'), h('ul', {}, h('li', {}, h('b', {}, 'Did Google ask you to sign in?'), ' In your form, press Published, and let anyone with the link answer. School accounts may not allow this.'), h('li', {}, h('b', {}, 'Did it say the form is closed?'), ' Go back to step 2 and publish it.'), h('li', {}, h('b', {}, 'Something else?'), ' Go back to step 3 and check that the link is from your copy.')))], next: 'Yes, it’s there' },
  ];
  const frame = (title, ...kids) => { win.replaceChildren(h('div', { class: 'window-in' }, h('header', {}, h('h2', { id: 'g-setup-title', tabindex: '-1' }, title), h('button', { type: 'button', onclick: () => win.close() }, 'Close')), ...kids)); win.querySelector('h2').focus(); };
  function start() {
    frame('Get answers from your form',
      h('p', { class: 'g-lead' }, 'The answers go to a Google Form that belongs to you. Which suits you?'),
      h('div', { class: 'g-ways' },
        h('button', { type: 'button', 'data-do': 'g-ready', onclick: () => { at = 0; typed = ''; step(); } }, h('strong', {}, 'Help me make one'), h('span', {}, 'Copy our ready-made form, in 4 small steps. Your page keeps its own boxes.')),
        h('button', { type: 'button', 'data-do': 'g-have', onclick: () => { typed = ''; have(); } }, h('strong', {}, 'I already have a Google Form'), h('span', {}, 'Paste its link. Your page gets a button that opens it.'))),
      h('p', { class: 'hint' }, 'These are real people’s details, so ask only for what you need.'));
  }
  function step() {
    const s = STEPS[at], go = main(s.next, () => { if (at < STEPS.length - 1) { at++; step(); } else finish({ ready: true, form, questions: READY.questions }, 'Your form is connected. Preview still only pretends.'); });
    frame(s.title, h('ol', { class: 'g-dots', 'aria-label': `Step ${at + 1} of ${STEPS.length}` }, ...STEPS.map((x, i) => h('li', { class: i < at ? 'done' : i === at ? 'now' : '' }, i < at ? '✓' : String(i + 1)))),
      h('div', { class: 'g-step' }, PICTURES[s.picture](), h('div', {}, h('p', { class: 'g-lead' }, ...s.words.map((w) => (w.cloneNode ? w.cloneNode(true) : w))), ...s.extra(go))),
      h('footer', { class: 'g-foot' }, h('button', { type: 'button', 'data-do': 'g-back', onclick: () => { if (at) { at--; step(); } else start(); } }, 'Back'), go));
  }
  function have() {
    let link = ''; const go = main('Use a button', () => finish({ page: link }, 'Your form is a button that opens the Google Form.'), { disabled: true });
    frame('Use my Google Form', h('p', { class: 'g-lead' }, 'Visitors press a button on your page, and your Google Form opens. It works with any Google Form.'),
      linkBox('Paste your form’s link', readAnyForm, (got) => { link = got; go.disabled = !got; }),
      h('p', { class: 'hint' }, 'Want to keep your own boxes instead? ', h('button', { type: 'button', class: 'g-text', 'data-do': 'g-match', onclick: () => { win.close(); matchOwn(); } }, 'Match them to your form’s questions'), ' (more to set up).'),
      h('footer', { class: 'g-foot' }, h('button', { type: 'button', onclick: start }, 'Back'), go));
  }
  start(); document.body.append(win); win.showModal(); win.querySelector('h2').focus();
}

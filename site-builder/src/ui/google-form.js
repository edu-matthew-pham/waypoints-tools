// "Where answers go" in a Form part's settings, and the window that connects it to a Google Form (plans/google-form-plan.md).
// What a link means and what's kept are in core/google-form.js. Nothing here talks to Google, except a test answer someone asks for.
import { h } from './dom.js';
import { commit, page, say } from '../state.js';
import { find } from '../core/tree.js';
import { connect, googleAddress, matchFields, readAnyForm, readPrefilled, sendAddress, testAnswers } from '../core/google-form.js';

const KINDS = { text: 'Short answer', email: 'Short answer', long: 'Paragraph', number: 'Short answer', choice: 'Multiple choice' };
const node = (id) => find(page(), id).node;
const bold = (text) => h('b', {}, text);
const outside = (address, text) => h('a', { href: address, target: '_blank', rel: 'noopener' }, text);

// ---------- in the settings ----------
export function googlePart(args) {
  let el = draw(args);
  queueMicrotask(() => el.parentElement?.addEventListener('input', (e) => { // a box was renamed: say its new name here too
    if (el.isConnected && e.target.closest('.form-ed-row') && e.target.type === 'text') { const now = draw(args); el.replaceWith(now); el = now; }
  }));
  return el;
}
function draw({ id, renderProps }) {
  const { fields, google } = node(id).props;
  const pick = h('select', { id: 'answers-go', 'data-sb': 'answers-go', onchange: () => {
    if (pick.value) { pick.value = ''; return start(id, renderProps); } // it's only connected once the window is finished
    commit(() => connect(node(id).props, null), { message: 'Send only pretends now.' }); renderProps(true);
  } }, h('option', { value: '', selected: !google }, 'Nowhere (pretend)'), h('option', { value: 'google', selected: !!google }, 'A Google Form'));
  const box = (...kids) => h('div', { class: 'field google-part' }, h('label', { for: 'answers-go' }, 'Where answers go'), pick, ...kids);
  if (!google) return box(h('p', { class: 'hint' }, 'Send only pretends, here and on your finished website. Nobody gets the answers.'));
  const change = h('button', { type: 'button', 'data-do': 'connect-google', onclick: () => start(id, renderProps) }, 'Change…');
  const open = h('p', { class: 'hint' }, outside(googleAddress(google), 'Open the Google Form'), ' to check it’s yours. The answers are in its Responses. Only people who can edit the form see them.');
  if (google.page) return box(h('p', { class: 'g-note good', role: 'status' }, h('strong', {}, 'Your form is a button now. '), 'It opens the Google Form. The boxes above aren’t shown on the page.'), h('div', { class: 'comp-actions' }, change), open);
  const missing = fields.filter((f) => !f.entry), spare = google.questions.filter((q) => q.asks && !fields.some((f) => f.entry === q.entry));
  return box(
    missing.length ? h('p', { class: 'g-note warn', role: 'status' }, h('strong', {}, `${missing.map((f) => `“${f.label || 'Field'}”`).join(', ')} won’t be sent. `), `The Google Form has no question for ${missing.length === 1 ? 'it' : 'them'}. Add one there, then press Change and paste a new link.`)
      : h('p', { class: 'g-note good', role: 'status' }, h('strong', {}, 'Connected. '), fields.length === 1 ? 'The box has its question.' : `All ${fields.length} boxes have their question.`),
    spare.length ? h('p', { class: 'g-note' }, `The Google Form also asks ${spare.map((q) => `“${q.asks}”`).join(', ')}, which isn’t here. If it’s Required there, Google won’t save anything.`) : '',
    h('div', { class: 'comp-actions' }, fields.some((f) => f.entry) ? h('button', { type: 'button', 'data-do': 'test-google', title: 'Opens Google in a new tab', onclick: () => sendTest(node(id).props) }, 'Send a test answer') : '', change), open);
}
// The same way the finished website sends, so it shows what a visitor would see
function sendTest({ google, fields }) {
  const form = h('form', { method: 'post', action: sendAddress(google.form), target: '_blank', hidden: true }, ...testAnswers(fields).map(([name, value]) => h('input', { type: 'hidden', name, value })));
  form.setAttribute('rel', 'noopener');
  document.body.append(form); form.submit(); form.remove();
  say('Sent a made-up answer. Look for it in your Google Form, under Responses.');
}

// ---------- the windows ----------
function show(title, wide, ...kids) {
  document.querySelector('.google-win')?.close();
  const win = h('dialog', { class: `window google-win${wide ? ' wide' : ''}`, 'aria-labelledby': 'google-title', onclose: () => win.remove() },
    h('div', { class: 'window-in' }, h('header', {}, h('h2', { id: 'google-title' }, title), h('button', { type: 'button', 'data-do': 'google-close', onclick: () => win.close() }, 'Close')), ...kids));
  document.body.append(win); win.showModal();
  return win;
}
const footer = (back, go) => h('footer', { class: 'g-foot' }, h('button', { type: 'button', 'data-do': 'google-back', onclick: back }, 'Back'), go);

function start(id, renderProps) {
  show('Get answers from your form', false,
    h('p', { class: 'g-lead' }, 'The answers go to a Google Form that belongs to you. What should visitors see on your page?'),
    h('div', { class: 'g-ways' },
      h('button', { type: 'button', 'data-do': 'google-button', onclick: () => useButton(id, renderProps) }, h('strong', {}, 'A button that opens it'), h('span', {}, 'Paste your form’s link. This is the quickest, and works with any Google Form.')),
      h('button', { type: 'button', 'data-do': 'google-boxes', onclick: () => keepBoxes(id, renderProps) }, h('strong', {}, 'The boxes on my page'), h('span', {}, 'Visitors fill in the form you designed. There’s more to set up.'))),
    h('p', { class: 'hint' }, 'These are real people’s details, so ask only for what you need. Is this a school project? Ask your teacher to make the Google Form, so the answers go to them.'));
}
function finish(id, renderProps, google, entries, message) {
  commit(() => connect(node(id).props, google, entries), { message });
  document.querySelector('.google-win')?.close(); renderProps(true);
}
// A box for a link, which says straight away if it's the right one
function linkBox(label, read, onRead) {
  const says = h('p', { id: 'google-says', class: 'g-says', role: 'status' });
  const paste = h('input', { type: 'text', id: 'google-link', 'data-sb': 'google-link', autocomplete: 'off', placeholder: 'https://docs.google.com/forms/d/e/…', 'aria-describedby': 'google-says', oninput: () => {
    let got = null; says.className = 'g-says'; says.textContent = '';
    if (paste.value.trim()) try { got = read(paste.value); says.textContent = '✓ That’s the right link.'; says.classList.add('good'); } catch (e) { says.textContent = e.message; says.classList.add('bad'); }
    onRead(got);
  } });
  return h('div', { class: 'g-link' }, h('label', { for: 'google-link' }, label), paste, says);
}
function useButton(id, renderProps) {
  let link = null;
  const go = h('button', { type: 'button', class: 'main-button', 'data-do': 'google-done', disabled: true, onclick: () => finish(id, renderProps, { page: link }, [], 'Your form is a button that opens the Google Form.') }, 'Use a button');
  show('A button that opens your Google Form', false,
    h('ol', { class: 'g-steps' }, h('li', {}, 'In Google Forms, press ', bold('Publish'), ', and let ', bold('Anyone with the link'), ' answer.'), h('li', {}, 'Press the link button at the top of the form, then ', bold('Copy'), '.')),
    linkBox('Paste the link here', readAnyForm, (got) => { link = got; go.disabled = !got; }),
    footer(() => start(id, renderProps), go)).querySelector('#google-link').focus();
}
function keepBoxes(id, renderProps) {
  const fields = structuredClone(node(id).props.fields), found = h('div', { class: 'g-found' });
  let got = null, entries = [];
  const go = h('button', { type: 'button', class: 'main-button', 'data-do': 'google-done', disabled: true, onclick: () => finish(id, renderProps, got, entries, 'Connected. Preview still only pretends.') }, 'Connect');
  function drawFound() {
    go.disabled = !got || !entries.some(Boolean);
    if (!got) return found.replaceChildren();
    const missing = entries.filter((e) => !e).length;
    const choose = (i) => h('select', { 'aria-label': `Google’s question for ${fields[i].label || 'Field'}`, onchange: (e) => { const v = e.target.value; entries = entries.map((x, k) => (k === i ? v : x === v ? '' : x)); drawFound(); found.querySelectorAll('select')[i].focus(); } },
      h('option', { value: '', selected: !entries[i] }, 'No question: don’t send it'), ...got.questions.map((q) => h('option', { value: q.entry, selected: q.entry === entries[i] }, `“${q.asks}”`)));
    found.replaceChildren(h('h3', {}, missing ? `${missing} ${missing === 1 ? 'box doesn’t' : 'boxes don’t'} match` : 'Every box matches'),
      h('table', { class: 'g-match' }, h('thead', {}, h('tr', {}, h('th', {}, 'On your page'), h('th', {}, 'What you typed in the Google Form'))),
        h('tbody', {}, ...fields.map((f, i) => h('tr', { class: entries[i] ? '' : 'none' }, h('td', {}, h('span', { 'aria-hidden': 'true' }, entries[i] ? '✓ ' : '! '), f.label || 'Field'), h('td', {}, choose(i)))))),
      missing ? h('p', { class: 'hint' }, 'Pick the question that goes with it. If the Google Form has no question for it, add one there and copy a new link.') : '');
  }
  const step = (title, ...kids) => h('li', {}, h('strong', {}, title), ...kids);
  const copy = h('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(fields.map((f) => f.label).join('\n')); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select and copy them instead'; } } }, 'Copy the names');
  show('Keep the boxes on your page', true,
    h('div', { class: 'g-cols' },
      h('ol', { class: 'g-steps' },
        step('Make a Google Form with these questions', h('ul', {}, ...fields.map((f) => h('li', {}, bold(f.label || 'Field'), h('small', {}, (KINDS[f.kind] || KINDS.text) + (f.options?.length ? `, with exactly these: ${f.options.join(' / ')}` : ''))))), copy),
        step('Check its settings', h('ul', {}, h('li', {}, 'Published, and ', bold('Anyone with the link'), ' can answer'), h('li', {}, 'Collect email addresses: ', bold('off')), h('li', {}, 'Limit to 1 response: ', bold('off')), h('li', {}, 'View results summary: ', bold('off'), ', or visitors can read the answers'))),
        step('Get the pre-filled link', h('p', {}, 'Three dots → ', bold('Pre-fill form'), '. Type each question’s own name as its answer. If Google wants an email address there, type any made-up one. For a number, type any number, and for choices, pick any of them. Then press ', bold('Get link'), ' and ', bold('Copy link'), '.'))),
      h('div', {}, linkBox('Paste the link here', readPrefilled, (q) => { got = q; entries = q ? matchFields(fields, q.questions) : []; drawFound(); }), found,
        h('p', { class: 'hint' }, 'After they press Send, visitors see Google’s own page. This way of sending works today, but it isn’t an official Google feature, so send a test answer now and then.'))),
    footer(() => start(id, renderProps), go)).querySelector('#google-link').focus();
}

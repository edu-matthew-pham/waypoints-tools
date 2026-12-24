// MOCK-UP ONLY. "Where answers go" in the Form part's settings, and the window that connects a Google Form.
import { h } from '../../src/ui/dom.js';
import { commit, page, say } from '../../src/state.js';
import { find } from '../../src/core/tree.js';
import { matchFields, readPrefilled } from './google-link.js';
import { setupWindow } from './google-setup.js';

const KINDS = { text: 'Short answer', email: 'Short answer', long: 'Paragraph' };
const node = (id) => find(page(), id).node;

// ---------- in the settings ----------
export function googlePart(args) {
  let el = draw(args);
  queueMicrotask(() => el.parentElement?.addEventListener('change', (e) => { // a field was renamed: say its new name here too
    if (el.isConnected && e.target.closest('.form-ed-row') && e.target.type === 'text') { const now = draw(args); el.replaceWith(now); el = now; }
  }));
  return el;
}
function draw({ id, renderProps }) {
  const { fields, google } = node(id).props, on = google !== undefined;
  const setOn = (e) => { commit(() => { const p = node(id).props; if (e.target.value) p.google = p.google ?? null; else delete p.google; }, { message: e.target.value ? 'Now connect your form.' : 'Send only pretends now.' }); renderProps(true); };
  const pick = h('select', { id: 'answers-go', 'data-sb': 'answers-go', onchange: setOn }, h('option', { value: '', selected: !on }, 'Nowhere (pretend)'), h('option', { value: 'google', selected: on }, 'A Google Form'));
  const box = (...kids) => h('div', { class: 'field google-part' }, h('label', { for: 'answers-go' }, 'Where answers go'), pick, ...kids);
  const open = (text, main) => h('button', { type: 'button', class: main ? 'g-main' : '', 'data-do': 'connect-google', onclick: () => setupWindow(id, renderProps, () => connectWindow(id, renderProps)) }, text);
  if (!on) return box(h('p', { class: 'hint' }, 'Send only pretends, here and on your finished website. Nobody gets the answers.'));
  if (!google) return box(h('p', { class: 'g-note warn' }, 'Not connected yet, so Send still only pretends.'), open('Set it up…', true));
  if (google.page) return box(h('p', { class: 'g-note good', role: 'status' }, h('strong', {}, 'Your form is a button now. '), 'It opens your Google Form. The boxes above aren’t shown on the page.'), h('div', { class: 'comp-actions' }, open('Change…')));
  const asks = (f) => google.questions.find((q) => q.entry === f.entry)?.typed;
  const missing = fields.filter((f) => !f.entry), spare = google.ready ? [] : google.questions.filter((q) => !fields.some((f) => f.entry === q.entry));
  return box(
    missing.length ? h('p', { class: 'g-note warn', role: 'status' }, h('strong', {}, `${missing.map((f) => `“${f.label}”`).join(', ')} won’t be sent. `), google.ready ? 'The ready-made form is full.' : `The Google Form has no question for ${missing.length === 1 ? 'it' : 'them'}. Add one there, then paste a new link.`)
      : h('p', { class: 'g-note good', role: 'status' }, h('strong', {}, 'Connected. '), google.ready ? 'All the answers go to your Google Form.' : `${fields.length === 1 ? 'The field has its' : `All ${fields.length} fields have their`} question.`),
    h('ul', { class: 'g-list' }, ...fields.map((f) => h('li', { class: f.entry ? '' : 'none' }, h('span', { 'aria-hidden': 'true' }, f.entry ? '✓' : '!'), f.label, h('small', {}, !f.entry ? 'not sent' : google.ready && asks(f) !== f.label ? `goes in “${asks(f)}”` : '')))),
    spare.length ? h('p', { class: 'g-note' }, `The Google Form also asks ${spare.map((q) => `“${q.typed}”`).join(', ')}, which isn’t here. If it’s Required there, Google won’t save anything.`) : '',
    h('div', { class: 'comp-actions' }, h('button', { type: 'button', 'data-do': 'test-google', onclick: () => say('In the real thing, this opens Google in a new tab with a made-up answer sent. Then you look in your sheet.') }, 'Send a test answer'), open('Change…')),
    h('p', { class: 'hint' }, 'To read the answers, open your Google Form and choose Responses. Only you can see them, unless you share the form.'));
}

// ---------- for people used to setting things up: match your own form's questions ----------
function connectWindow(id, renderProps) {
  const fields = structuredClone(node(id).props.fields); let got = null, entries = [];
  const win = h('dialog', { class: 'window google-win', 'aria-labelledby': 'google-title', onclose: () => win.remove() });
  const says = h('p', { class: 'problem', role: 'alert' }), found = h('div', { class: 'g-found' });
  const paste = h('input', { type: 'text', id: 'google-link', 'data-sb': 'google-link', autocomplete: 'off', placeholder: 'https://docs.google.com/forms/d/e/…', 'aria-describedby': 'google-says', oninput: () => read() });
  says.id = 'google-says';
  const go = h('button', { type: 'button', class: 'g-main', 'data-do': 'google-done', disabled: true, onclick: () => {
    commit(() => { const p = node(id).props; p.google = got; p.fields.forEach((f, i) => { if (entries[i]) f.entry = entries[i]; else delete f.entry; }); }, { message: 'Connected. Preview still only pretends.' });
    win.close(); renderProps(true);
  } }, 'Connect');
  function read() {
    says.textContent = ''; got = null; entries = [];
    if (paste.value.trim()) try { got = readPrefilled(paste.value); entries = matchFields(fields, got.questions).entries; } catch (e) { says.textContent = e.message; }
    draw();
  }
  function draw() {
    go.disabled = !got || !entries.some(Boolean);
    if (!got) return found.replaceChildren();
    const missing = entries.filter((e) => !e).length;
    const choose = (i) => h('select', { 'aria-label': `Google’s question for ${fields[i].label}`, onchange: (e) => { const v = e.target.value; entries = entries.map((x, k) => (k === i ? v : x === v ? '' : x)); draw(); found.querySelectorAll('select')[i].focus(); } },
      h('option', { value: '', selected: !entries[i] }, 'No question: don’t send it'), ...got.questions.map((q) => h('option', { value: q.entry, selected: q.entry === entries[i] }, `“${q.typed}”`)));
    found.replaceChildren(h('h3', {}, missing ? `${missing} ${missing === 1 ? 'field doesn’t' : 'fields don’t'} match` : 'Every field matches'),
      h('table', { class: 'g-match' }, h('thead', {}, h('tr', {}, h('th', {}, 'On your page'), h('th', {}, 'What you typed in the Google Form'))),
        h('tbody', {}, ...fields.map((f, i) => h('tr', { class: entries[i] ? '' : 'none' }, h('td', {}, h('span', { 'aria-hidden': 'true' }, entries[i] ? '✓ ' : '! '), f.label), h('td', {}, choose(i)))))),
      missing ? h('p', { class: 'hint' }, 'Pick the question that goes with it. If the Google Form has no question for it, add one there and copy a new link.') : '');
  }
  const step = (title, ...kids) => h('li', {}, h('strong', {}, title), ...kids);
  const copy = h('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(fields.map((f) => f.label).join('\n')); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select and copy them instead'; } } }, 'Copy the names');
  win.append(h('div', { class: 'window-in' }, h('header', {}, h('h2', { id: 'google-title' }, 'Match your own Google Form'), h('button', { type: 'button', 'data-do': 'google-close', onclick: () => win.close() }, 'Close')),
    h('p', { class: 'hint g-top' }, 'Visitors fill in the form on your page. Their answers go to your Google Form and its private sheet.'),
    h('div', { class: 'g-cols' },
      h('ol', { class: 'g-steps' },
        step('Make a Google Form with these questions', h('ul', {}, ...fields.map((f) => h('li', {}, h('b', {}, f.label), h('small', {}, KINDS[f.kind] || KINDS.text)))), copy),
        step('Check its settings', h('ul', {}, h('li', {}, 'Published, and ', h('b', {}, 'Anyone with the link'), ' can answer'), h('li', {}, 'Collect email addresses: ', h('b', {}, 'off')), h('li', {}, 'Limit to 1 response: ', h('b', {}, 'off')), h('li', {}, 'View results summary: ', h('b', {}, 'off'), ', or visitors can read the answers')),
          h('p', {}, 'Then, under Responses, choose ', h('b', {}, 'Link to Sheets'), '. Don’t share the sheet with anyone who shouldn’t see the answers.')),
        step('Get the pre-filled link', h('p', {}, 'Three dots → ', h('b', {}, 'Pre-fill form'), '. Type each question’s own name as its answer. If Google wants an email address there, type any made-up one. Then press ', h('b', {}, 'Get link'), ' and ', h('b', {}, 'Copy link'), '.'))),
      h('div', { class: 'g-right' }, h('label', { for: 'google-link' }, 'Paste the link here'), paste, says, found,
        h('div', { class: 'g-care' }, h('strong', {}, 'These are real people’s details'), h('ul', {}, h('li', {}, 'Ask only for what you need.'), h('li', {}, 'If students are making this site, a teacher should own the form.'), h('li', {}, 'Visitors see Google’s page after they press Send.'))))),
    h('footer', { class: 'g-foot' }, go)));
  document.body.append(win); win.showModal(); paste.focus();
}

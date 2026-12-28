// A form's answers, sent to the maker's own Google Form. Every id and link here is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { cleanEntry, cleanGoogle, connect, googleLink, matchFields, readAnyForm, readGoogleLink, readPrefilled, testAnswers } from '../src/core/google-form.js';
import { add, newProject, readProject, walk } from '../src/core/tree.js';
import { linesToText, pageHtml, siteCss } from '../src/core/generate.js';
import { siteText } from '../src/core/site-text.js';
import { readSiteText } from '../src/core/site-text-read.js';

const LINK = 'https://docs.google.com/forms/d/e/MADE-UP/viewform?usp=pp_url&entry.1=Your+name&entry.2=me@example.com&entry.3=Comments';
const site = (link) => { const project = newProject(), form = add(project.pages[0], null, 'form'); if (link) { const to = readGoogleLink(link, form.props.fields); connect(form.props, to.google, to.entries); } return { project, form, html: () => linesToText(pageHtml(project.pages[0], project).lines) }; };
const formOf = (project) => [...walk(project.pages[0])].map((f) => f.node).find((n) => n.type === 'form');

test('the pre-filled link gives each box its question: by name, then an email address for an Email box', () => {
  const { form, questions } = readPrefilled(LINK); assert.equal(form, 'MADE-UP');
  assert.deepEqual(matchFields([{ label: 'your name ', kind: 'text' }, { label: 'Email', kind: 'email' }, { label: 'Message', kind: 'long' }], questions), ['entry.1', 'entry.2', '']);
  const twice = [{ entry: 'entry.1', asks: 'Name' }, { entry: 'entry.2', asks: 'Name' }]; assert.deepEqual(matchFields([{ label: 'Name' }, { label: 'Name' }, { label: 'Name' }], twice), ['entry.1', 'entry.2', '']);
});
test('each wrong link says what to do next', () => {
  for (const [link, words] of [['hello', /isn’t a link/], ['https://forms.gle/abc', /short link/], ['https://docs.google.com/forms/d/ABC/prefill', /press Get link/], ['https://docs.google.com/forms/d/ABC/edit', /keep it to yourself/],
    ['https://docs.google.com/forms/d/e/ABC/viewform?usp=header', /no answers in it/], ['https://docs.google.com/spreadsheets/d/ABC/edit', /somewhere else/]]) assert.throws(() => readPrefilled(link), words);
  for (const [link, words] of [['javascript:alert(1)', /isn’t a link/], ['https://docs.google.com/forms/d/ABC/edit', /link button/], ['https://docs.google.com/forms/d/e/ABC', /cut short/], ['https://example.com/', /somewhere else/]]) assert.throws(() => readAnyForm(link), words);
  assert.equal(readAnyForm(' https://forms.gle/abc?x=1 '), 'https://forms.gle/abc'); assert.equal(readAnyForm(LINK), 'https://docs.google.com/forms/d/e/MADE-UP/viewform');
});
test('the finished page: nowhere, the boxes, and a button', () => {
  const validator = new HtmlValidate({ extends: ['html-validate:recommended'] });
  const off = site().html(); assert.match(off, /<form class="site-form" method="dialog" onsubmit="this\.lastElementChild\.hidden = false">/); assert.match(off, /<p role="status" hidden>This form isn’t connected yet, so nothing was sent\.<\/p>\s*<\/form>/);
  const boxes = site(LINK), on = boxes.html();
  assert.match(on, /<form class="site-form" method="post" action="https:\/\/docs\.google\.com\/forms\/d\/e\/MADE-UP\/formResponse">/);
  assert.match(on, /<input type="text" name="entry\.1">/); assert.match(on, /<input type="email" name="entry\.2">/);
  assert.match(on, /isn’t sent -->\s*<label>\s*<span>Message<\/span>\s*<textarea rows="4"><\/textarea>/); assert.doesNotMatch(on, /isn’t connected|onsubmit/);
  const button = site('https://forms.gle/abc'), as = button.html();
  assert.match(as, /<a class="button" href="https:\/\/forms\.gle\/abc">Fill in the form<\/a>/); assert.doesNotMatch(as, /<form|<input/); assert.doesNotMatch(linesToText(siteCss(button.project)), /\.site-form/);
  connect(button.form.props, null); assert.equal(button.html(), off); // back as it was
  for (const html of [on, as]) { const { results } = validator.validateStringSync(html); assert.deepEqual((results[0]?.messages || []).map((m) => m.ruleId).filter((r) => r !== 'long-title'), []); }
});
test('a file keeps it, and can’t send answers anywhere but Google Forms', () => {
  for (const link of [LINK, 'https://forms.gle/abc']) { const { project, form } = site(link); assert.deepEqual(formOf(readProject(JSON.parse(JSON.stringify(project)))).props, form.props); }
  const { project, form } = site(LINK), open = (change) => { const p = structuredClone(project); change(formOf(p).props); return formOf(readProject(p)).props; };
  for (const google of [{ form: 'x/../../evil?"', questions: [] }, { page: 'https://evil.example/' }, { page: 'https://docs.google.com.evil.example/forms/d/e/A/viewform' }, 'x', null]) { const props = open((p) => { p.google = google; }); assert.equal(props.google, undefined); assert.ok(props.fields.every((f) => !f.entry)); }
  assert.deepEqual(cleanEntry({ entry: 'entry.1" onfocus="x' }), {}); assert.equal(cleanGoogle(undefined, []), null);
  assert.ok(form.props.google.questions.length === 3);
  const old = structuredClone(project); old.version = 24; delete formOf(old).props.google; for (const f of formOf(old).props.fields) delete f.entry; assert.equal(formOf(readProject(old)).props.google, undefined);
});
test('in a site’s text: there and back, with a box that isn’t sent staying that way', () => {
  for (const link of [LINK, 'https://forms.gle/abc']) {
    const { project } = site(link), text = siteText(project); assert.match(text, /- Form: [^\n]+\n {2}@answers go to: https:/);
    const back = readSiteText(text); assert.deepEqual(back.errors, []); assert.equal(siteText(back.project), text);
  }
  const { project, form } = site(LINK); form.props.fields[0].entry = 'entry.3'; delete form.props.fields[1].entry; // Your name goes in Comments; Email isn't sent
  const back = formOf(readSiteText(siteText(project)).project).props; assert.deepEqual(back.fields.map((f) => f.entry), ['entry.3', undefined, undefined]);
  assert.match(googleLink(form.props), /entry\.3=Your\+name/);
});
test('text: what goes wrong is said on its line', () => {
  const read = (under) => readSiteText(`# Site A\n# Page Home\n- Form: Send\n${under}\n  - Short text: Name\n`).errors;
  assert.deepEqual(read('  @answers go to: https://forms.gle/abc'), []);
  assert.match(read('  @answers go to: me@example.com')[0].message, /isn’t a link/); assert.equal(read('  @answers go to: https://docs.google.com/forms/d/A/edit')[0].line, 4);
  assert.match(readSiteText('# Site A\n# Page Home\n- Paragraph: Hi\n  @answers go to: https://forms.gle/abc\n').errors[0].message, /inside a Form/);
});
test('a test answer is made up, and only for boxes that are sent', () => {
  assert.deepEqual(testAnswers(site(LINK).form.props.fields), [['entry.1', 'Test from my site'], ['entry.2', 'test@example.com']]);
});

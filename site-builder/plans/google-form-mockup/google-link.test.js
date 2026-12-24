// node --test site-builder/plans/google-form-mockup/google-link.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { READY, cleanEntry, cleanGoogle, fillReady, matchFields, nextEntry, readAnyForm, readOrdinary, readPrefilled } from './google-link.js';

const LINK = 'https://docs.google.com/forms/d/e/MADE-UP/viewform?usp=pp_url&entry.1=Your+name&entry.2=me@example.com&entry.3=Comments&entry.4=Thursday';
test('reads the link and matches by name, then an email address for an Email field', () => {
  const { form, questions } = readPrefilled(LINK); assert.equal(form, 'MADE-UP');
  const m = matchFields([{ label: 'your name ', kind: 'text' }, { label: 'Email', kind: 'email' }, { label: 'Message', kind: 'long' }], questions);
  assert.deepEqual(m.entries, ['entry.1', 'entry.2', '']); assert.deepEqual(m.left.map((q) => q.typed), ['Comments', 'Thursday']);
});
test('two fields with one name take one question each', () => {
  const q = [{ entry: 'entry.1', typed: 'Name' }, { entry: 'entry.2', typed: 'Name' }];
  assert.deepEqual(matchFields([{ label: 'Name' }, { label: 'Name' }, { label: 'Name' }], q).entries, ['entry.1', 'entry.2', '']);
});
test('each wrong link says what to do', () => {
  for (const [link, words] of [['hello', /isn’t a link/], ['https://forms.gle/abc', /short link/], ['https://docs.google.com/forms/d/ABC/prefill', /press Get link/], ['https://docs.google.com/forms/d/ABC/edit', /keep it to yourself/],
    ['https://docs.google.com/forms/d/e/ABC/viewform?usp=header', /no answers in it/], ['https://docs.google.com/spreadsheets/d/ABC/edit', /isn’t a Google Forms link/], ['https://example.com/forms/x', /isn’t a Google Forms link/]]) assert.throws(() => readPrefilled(link), words);
});
test('a saved file can only name a Google Form', () => {
  const good = { form: 'MADE-UP', questions: [{ entry: 'entry.1', typed: 'Name' }] };
  assert.deepEqual(cleanGoogle(good), good); assert.equal(cleanGoogle(null), null); assert.equal(cleanGoogle({ ...good, form: 'x/../../evil?"' }), undefined); assert.equal(cleanGoogle(undefined), undefined);
  assert.deepEqual(cleanEntry({ entry: 'entry.1" onfocus="x' }), {}); assert.deepEqual(cleanEntry({ entry: 'entry.7' }), { entry: 'entry.7' });
});
test('the ready-made form takes any fields: its own three by name, the rest in the spare questions', () => {
  const fields = ['Email', 'Phone', 'Your name', 'Pets'].map((label) => ({ label })), at = (typed) => READY.questions.find((q) => q.typed === typed).entry;
  assert.deepEqual(fillReady(fields), [at('Email'), at('Extra 1'), at('Your name'), at('Extra 2')]);
  const full = Array.from({ length: 9 }, (x, i) => ({ label: 'Q' + i })); assert.deepEqual(fillReady(full).slice(6), [at('Extra 7'), '', '']);
  const google = { ...READY, ready: true }, now = fields.map((f, i) => ({ ...f, entry: fillReady(fields)[i] }));
  assert.deepEqual(nextEntry({ google, fields: now }), { entry: at('Extra 3') }); assert.deepEqual(nextEntry({ google: null, fields: now }), {});
});
test('the ordinary link, and what each wrong one says', () => {
  assert.equal(readOrdinary(' https://docs.google.com/forms/d/e/ABC-1/viewform?usp=header '), 'ABC-1');
  for (const [link, words] of [['x', /isn’t a link/], ['https://forms.gle/abc', /Shorten URL/], ['https://docs.google.com/forms/d/ABC/edit', /link button/], ['https://example.com/', /somewhere else/], ['https://docs.google.com/forms/d/e/ABC', /cut short/], [`https://docs.google.com/forms/d/e/${READY.form}/viewform`, /not your copy/]]) assert.throws(() => readOrdinary(link), words);
  assert.equal(readAnyForm('https://forms.gle/abc'), 'https://forms.gle/abc'); assert.throws(() => readAnyForm('javascript:alert(1)'), /isn’t a link/);
  assert.equal(cleanGoogle({ page: 'https://evil.example/' }), undefined); assert.deepEqual(cleanGoogle({ page: 'https://forms.gle/abc' }), { page: 'https://forms.gle/abc' });
});

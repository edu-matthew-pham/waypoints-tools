// node --test site-builder/plans/google-form-mockup/google-link.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanEntry, cleanGoogle, matchFields, readPrefilled } from './google-link.js';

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

import test from 'node:test';
import assert from 'node:assert/strict';
import { fields, ideaFields, readForm, report, historyOfPresses, cloudLink } from '../../shared/report/model.js';

const sample = 'https://docs.google.com/forms/d/e/test/viewform?' +
  Object.keys(fields).map((key, i) => 'entry.' + i + '=' + key).join('&');

test('only fixed command labels survive, bounded to six per session', () => {
  const log = historyOfPresses();
  for (let i = 0; i < 10000; i++) {
    for (const value of ['secret' + i, 'object:secret', 'constructor', '__proto__', 'toString', 'undo ', 'save:secret',
      { toString: () => 'save' }, ['undo'], null, undefined, i, 'tab:events:secret']) log.press(value);
  }
  assert.deepEqual(log.list(), []);
  for (const id of ['save','undo','redo','preview','tab:events','add-action','tab:run']) log.press(id);
  log.list().push('secret');
  assert.deepEqual(log.list(), ['Undo','Redo','Preview / Edit','Events','Add action','Run / Stop']);
  assert.deepEqual(historyOfPresses().list(), []);
});

test('the form requires a complete trusted mapping, only reviewed fields go out', () => {
  for (const bad of ['', sample.replace('google.com','example.com'), sample.replace('entry.1=', 'entry.2='), sample.replace('goal','other')])
    assert.equal(readForm(bad), null);
  const config = readForm(sample + '&unexpected=secret#private');
  const work = 'https://tools.learningwaypoints.com/site-builder/#open=z.abc';
  const { text, href } = report(config, { goal: 'a&b + 😀', result: '', work, extra: 'secret' });
  assert.equal(text, 'What were you trying to do?\na&b + 😀\n\nLink to your work\n' + work);
  assert.deepEqual([...new URL(href).searchParams], [['usp','pp_url'],['entry.2','a&b + 😀'],['entry.10',work]]);
  const n = 7000 - report(config, { goal: 'x' }).href.length + 1;
  assert.equal(report(config, { goal: 'x'.repeat(n) }).href.length, 7000);
  const long = report(config, { goal: '😀'.repeat(700) });
  assert.equal(long.href, null);
  assert.ok(long.text.endsWith('😀'.repeat(700)));
});

test('only HTTPS file provider links', () => {
  for (const host of ['drive.google.com', '1drv.ms', 'onedrive.live.com', 'example-my.sharepoint.com'])
    assert.ok(cloudLink('https://' + host + '/example'));
  for (const link of ['javascript:alert(1)', 'http://1drv.ms', 'https://drive.google.com.evil.test', 'https://user@1drv.ms'])
    assert.equal(cloudLink(link), false);
});

test('an idea has its own form, and sends only its four answers', () => {
  const link = 'https://docs.google.com/forms/d/e/idea/viewform?' + Object.keys(ideaFields).map((key, i) => 'entry.' + i + '=' + key).join('&');
  assert.equal(readForm(link), null); // never taken for the problem form
  assert.equal(readForm(sample, ideaFields), null);
  assert.equal(readForm('PLACEHOLDER_IDEA_FORM', ideaFields), null);
  const { text, href } = report(readForm(link, ideaFields), { goal: 'a&b', now: '', tool: 'App Builder', version: '1', work: 'secret', recent: 'secret' }, ideaFields);
  assert.equal(text, 'What would you like to be able to make or do?\na&b\n\nTool\nApp Builder\n\nVersion\n1');
  assert.deepEqual([...new URL(href).searchParams], [['usp','pp_url'],['entry.0','a&b'],['entry.2','App Builder'],['entry.3','1']]);
});

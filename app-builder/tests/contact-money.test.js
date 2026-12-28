// Buttons that start an email, a call or a text message, and money and dates written for people (2.56.0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { buildSyntaxReference } from '../src/core/ai-prompt.js';
import { emailLink, callLink, textLink } from '../src/core/contact-links.js';
import { evaluate, parse, check } from '../../event-core/expr.js';

const APP = (lines, extra = '') => `# App Jobs\n\n- event text: 3\n- size: phone\n- variable total = 1739.2\n${extra}\n---\n\n# Screen Home\n\n- NameInput: text input; label: "Name"; x: 16; y: 16; width: 200; height: 66\n- GoButton: button "Go"; x: 16; y: 100; width: 200; height: 46\n- NoteText: text ""; x: 16; y: 160; width: 200; height: 46\n\n## GoButton clicked\n${lines}\n`;
function run(lines, extra) {
  const read = readEventText(APP(lines, extra));
  assert.deepEqual(read.errors, []);
  const opened = [];
  const rt = new Runtime(read.project, { hooks: { openLink: (l) => opened.push(l) } });
  rt.start(); rt.tick();
  rt.userChange(rt.instancesOf('NameInput')[0].id, 'Jo & Co');
  rt.click(rt.instancesOf('GoButton')[0].id); rt.tick();
  return { rt, opened, project: read.project };
}

test('an email opens filled in, with every sign safe in the link', () => {
  const { opened, project } = run('- Open email to "sam@example.com": subject = "Quote for {NameInput.text}", message = "Hi {NameInput.text},\\n\\nTotal {asMoney(total)}?"');
  assert.equal(opened.length, 1);
  const url = new URL(opened[0]);
  assert.equal(url.protocol + url.pathname, 'mailto:sam@example.com');
  assert.equal(url.searchParams.get('subject'), 'Quote for Jo & Co');
  assert.equal(url.searchParams.get('body'), 'Hi Jo & Co,\r\n\r\nTotal $1,739.20?');
  assert.doesNotMatch(opened[0], /\+/); // some email apps show a + as a plus sign, not a space
  const again = readEventText(eventText(project));
  assert.deepEqual(again.errors, []); assert.equal(eventText(again.project), eventText(project));
});

test('a call and a text message take a number as people write it', () => {
  assert.deepEqual(run('- Open call to "(03) 5550 0000"').opened, ['tel:0355500000']);
  assert.deepEqual(run('- Open text to "+61 400 000 000": message = "On my way"').opened, ['sms:+61400000000?body=On%20my%20way']);
  assert.deepEqual(run('- Open text to "0400 000 000"').opened, ['sms:0400000000']);
});

test('several addresses, none yet, and ones that are wrong', () => {
  assert.equal(emailLink('a@b.co, c+d@e.org'), 'mailto:a@b.co,c%2Bd@e.org');
  assert.equal(emailLink('', { message: 'Hi' }), 'mailto:?body=Hi');
  assert.equal(emailLink('a?bcc=x@b.co'), 'mailto:a%3Fbcc%3Dx@b.co'); // an address can't add settings of its own
  assert.throws(() => emailLink('Sam'), /"Sam" isn't an email address/);
  assert.throws(() => callLink(' '), /no phone number/);
  assert.throws(() => callLink('call me'), /isn't a phone number/);
  assert.throws(() => textLink('0400;ext=1'), /isn't a phone number/);
});

test('Open still only opens web pages, and says what to use instead', () => {
  for (const link of ['mailto:a@b.co', 'tel:0400', 'javascript:alert(1)']) assert.deepEqual(run(`- Open "${link}"`).opened, []);
  assert.deepEqual(run('- Open "https://x.org"').opened, ['https://x.org']);
});

const value = (code) => evaluate(parse(code), { now: () => new Date(2027, 0, 5) });
test('money has its cents, its commas and its sign', () => {
  for (const [code, says] of [['asMoney(739.2)', '$739.20'], ['asMoney(1739)', '$1,739.00'], ['asMoney(1234567.891)', '$1,234,567.89'], ['asMoney(0)', '$0.00'], ['asMoney(-5.5)', '-$5.50'],
    ['asMoney(1.005)', '$1.01'], ['asMoney(-0.001)', '$0.00'], ['asMoney(12, "€")', '€12.00'], ['"Total: {asMoney(2 * 3)}"', 'Total: $6.00']]) assert.equal(value(code), says, code);
  assert.throws(() => value('asMoney("ten")'), /Maths needs numbers/);
});

test('a date is written in words, long or short', () => {
  for (const [code, says] of [['asDate(today())', '5 January 2027'], ['asDate("2028-02-29", "short")', '29 Feb'], ['asDate("")', '']]) assert.equal(value(code), says, code);
  for (const code of ['asDate("5/1/2027")', 'asDate("2027-02-29")', 'asDate("2027-13-01")']) assert.throws(() => value(code), /needs a YYYY-MM-DD date/, code);
  assert.throws(() => value('asDate(today(), "tiny")'), /"long" or "short"/);
});

test("an app's own function or variable with a new name is still its own", () => {
  const { rt } = run('- NoteText.text = asMoney(3)', '\n# Function asMoney(x)\n\n- Return "{x} coins"\n');
  assert.equal(rt.instancesOf('NoteText')[0].props.text, '3 coins');
  assert.equal(check('money + 1', { vars: new Set(['money']), objects: new Map() }), null);
});

test('an AI is told how to use them', () => {
  const words = buildSyntaxReference();
  for (const line of ['Open email to', 'Open call to', 'Open text to', 'asMoney(total)', 'asDate(row.due)', 'never say it was sent']) assert.ok(words.includes(line), line);
});

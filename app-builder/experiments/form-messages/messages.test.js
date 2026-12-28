// node --test experiments/form-messages/messages.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readCsv, newMessages, saysAdded } from './messages.js';

const fields = ['timestamp', 'yourName', 'howManyPeople', 'anythingElse', 'done'], HEAD = 'Timestamp,Your name,How many people?,Anything else?,Been before?\n';
const get = (lines, rows = [], rest = '') => newMessages({ csv: HEAD + lines, fields, rows, rest });

test('commas, quotes and new lines in an answer', () => {
  assert.deepEqual(readCsv('a,"b, ""c""\nd"\r\n\r\ne,'), [['a', 'b, "c"\nd'], ['e', '']]);
});
test('only what the app doesn’t have, and what the owner changed is left alone', () => {
  const rows = [{ timestamp: '1', yourName: 'Pri (rang back)', done: 'yes' }];
  assert.deepEqual(get('1,Priya,2,,No\n2,Jo,3,,Yes\n', rows).add, [{ timestamp: '2', yourName: 'Jo', howManyPeople: '3', anythingElse: '', done: '' }]);
});
test('two people in the same second', () => {
  assert.equal(get('1,Priya,2,,\n1,Jo,3,,\n').add.length, 2);
  assert.deepEqual(get('1,Priya,2,,\n1,Jo,3,,\n', [{ timestamp: '1' }]).add.map((r) => r.yourName), ['Jo']);
});
test('a question the app has no column for', () => {
  const got = get('1,Priya,2,Is there parking?,No\n', [], 'anythingElse');
  assert.deepEqual(got.unplaced, ['Been before?']);
  assert.equal(got.add[0].anythingElse, 'Is there parking?\nBeen before? No');
});
test('the same question twice, as when it was deleted from the form and added again', () => {
  const row = (line) => newMessages({ csv: 'Timestamp,Anything else?,Been?,Anything else?\n' + line, fields, rows: [], rest: 'anythingElse' }).add[0].anythingElse;
  assert.equal(row('1,Is there parking?,No,\n'), 'Is there parking?\nBeen? No');
  assert.equal(row('1,,No,Is there parking?\n'), 'Is there parking?\nBeen? No');
});
test('lines with no time, and sheets that aren’t a form’s', () => {
  assert.equal(get(',a note to self,,,\n').add.length, 0);
  assert.match(newMessages({ csv: '', fields, rows: [] }).problem, /empty/);
  assert.match(newMessages({ csv: 'Item,Price\nClay,4', fields, rows: [] }).problem, /Timestamp/);
});
test('says', () => assert.deepEqual([0, 1, 2].map(saysAdded), ['You’re up to date. No new messages.', '1 new message', '2 new messages']));

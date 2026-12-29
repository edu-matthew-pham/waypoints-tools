// Faults found by using the tool (2.69.0): removing rows in a loop, new lines in words, and filters by date
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { Runtime } from '../src/core/runtime.js';
import { screenMap, mapProblems, menuSays } from '../src/core/map.js';
import { resolveEmbedHtmlMap } from '../src/standalone-export.js';

const app = (...lines) => {
  const r = readEventText(['# App T', '- event text: 3', '- list lines = []', '- list names = ["a", "b", "c"]', '- table jobs: name, done, due', '',
    '  | name | done | due |', '  |---|---|---|', '  | a | yes | 2020-01-01 |', '  | b | yes | 2099-01-01 |', '  | c | no | |', '  | d | yes | 2020-02-01 |', '',
    '# Screen Home', '- V: table; shows: jobs', '- Box: text input; takes: "long"', '- Out: text ""', '- Go: button "Go"', '- Clear: button "Clear"', ...lines].join('\n'));
  assert.deepEqual(r.errors, []);
  const rt = new Runtime(r.project); rt.start(); rt.tick();
  const click = (n) => { rt.click(rt.instancesOf(n)[0].id); rt.tick(); assert.deepEqual(rt.errors, []); };
  return { rt, click, names: () => rt.globals.get('jobs').map((r) => r.name), showing: () => rt.viewItems(rt.instancesOf('V')[0]).map((r) => r.name) };
};

test('Remove jobs[index] inside For each takes out the rows it was asked to, however many', () => {
  for (const lines of [['### For each row in jobs where row.done == "yes"', '- Remove jobs[index]'], ['### For each row in jobs', '#### row.done == "yes"', '- Remove jobs[index]']]) {
    const a = app('## Go clicked', ...lines); a.click('Go'); assert.deepEqual(a.names(), ['c'], lines.join(' / '));
  }
  const all = app('## Go clicked', '### For each row in jobs', '- Remove jobs[index]'); all.click('Go'); assert.deepEqual(all.names(), []);
  const list = app('## Go clicked', '### For each item in names where item != "b"', '- Remove names[index]'); list.click('Go'); assert.deepEqual(list.rt.globals.get('names'), ['b']);
});

test('an app that already allowed for the rows moving up goes on working', () => {
  const a = app('- Gone: text "0"', '## Go clicked', '- Gone.text = "0"', '### For each row in jobs where row.done == "yes"', '- Remove jobs[index - int(Gone.text)]', '- Gone.text = "{int(Gone.text) + 1}"');
  a.click('Go'); assert.deepEqual(a.names(), ['c']);
});

test('\\n in quotes is a new line: a pasted list is split into rows', () => {
  const a = app('## Go clicked', '- Out.text = "x\\ny"', '- lines = split(Box.text, "\\n")', '### For each item in lines where item != ""', '- Add row to jobs: name = item, done = "new"');
  a.rt.userChange(a.rt.instancesOf('Box')[0].id, 'one\ntwo\n\nthree'); a.click('Go');
  assert.deepEqual(a.names().slice(4), ['one', 'two', 'three']);
  assert.equal(a.rt.instancesOf('Out')[0].props.text, 'x\ny');
});

test('due today or earlier leaves out rows with no date, and == "" clears it', () => {
  const a = app('## Go clicked', '- Filter V by "due" <= today()', '## Clear clicked', '- Filter V by "due" == ""');
  a.click('Go'); assert.deepEqual(a.showing(), ['a', 'd']);
  a.click('Clear'); assert.deepEqual(a.showing(), ['a', 'b', 'c', 'd']);
});

test('the Map counts a Menu and links in Formatted text', () => {
  const r = readEventText(['# App T', '- event text: 3', '# Screen Home', '- MainMenu: menu; screens: "Home, Help"', '# Screen Help', '- Words: formatted text', '  ~~~', '  See [the shop](Shop).', '  ~~~', '# Screen Shop', '- Back: button "Back"', '## Back clicked', '- Go to Home'].join('\n'));
  assert.deepEqual(r.errors, []);
  const m = screenMap(r.project);
  assert.deepEqual(m.screens.map((s) => [s.name, s.reachable]), [['Home', true], ['Help', true], ['Shop', true]]);
  assert.deepEqual(mapProblems(m), []);
  assert.match(menuSays(m)[0], /^MainMenu goes to Home and Help, from Home\.$/);
});

test('an Embed page kept as base64 comes out with its accents whole', async () => {
  const html = '<p>café ✓</p>', data = 'data:text/html;charset=utf-8;base64,' + Buffer.from(html).toString('base64');
  assert.deepEqual(await resolveEmbedHtmlMap({ pages: [{ name: 'p', data }] }), { p: html });
});

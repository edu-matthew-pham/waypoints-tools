// Boxes too small for what's in them, and things past the screen's edge (src/core/layout.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tooSmall } from '../src/core/layout.js';
import { readEventText } from '../src/core/event-text-read.js';
import { extractEmbedBlocks } from '../src/core/ai-prompt.js';
import { eventText } from '../src/core/event-text.js';
import { TEMPLATES, buildTemplate } from '../src/templates.js';
import * as samples from '../src/samples.js';

const read = (...lines) => { const r = readEventText(['# App T', ...lines].join('\n')); assert.deepEqual(r.errors, []); return r; };
const found = (...lines) => { const r = read(...lines); return tooSmall(r.project).map((p) => [r.lines[p.objectId].line, p.message]); };
const box = (r, name) => r.project.screens[0].objects.find((o) => o.name === name).instances[0];
const four = (where) => ['A', 'B', 'C', 'D'].map((n) => `- ${n}: button "${n}"; width: 100; height: 50; in: ${where}`);

test('no false alarms: every template and sample', () => {
  for (const t of TEMPLATES) assert.deepEqual(tooSmall(buildTemplate(t.id)), [], t.id);
  for (const k of ['musicTracker', 'dailyChores', 'practiceTracker', 'choresChecklist', 'waterTracker']) assert.deepEqual(tooSmall(samples[k]()), [], k);
});

test('Tabs or a Container with no height is as tall as what it holds, or the space there is and scrolls', () => {
  const fits = read('# Screen Home', '- Nav: tabs; x: 0; y: 0; width: 400; tabs: "One, Two"; value: "One"; layout: "column"; gap: 10; padding: 12', ...four('Nav'));
  assert.equal(box(fits, 'Nav').h, 4 * 50 + 3 * 10 + 24 + 2 + 40); assert.equal(box(fits, 'Nav').scroll, false); assert.deepEqual(tooSmall(fits.project), []);
  const full = read('# Screen Home', '- Main: container; x: 0; y: 0; width: 400; height: 300; layout: "column"; gap: 10; padding: 10', '- Head: text "Hi"; height: 40; in: Main', '- Nav: tabs; tabs: "One"; layout: "column"; in: Main', ...four('Nav'));
  assert.equal(box(full, 'Nav').h, 300 - 22 - 40 - 10); assert.equal(box(full, 'Nav').scroll, true); assert.deepEqual(tooSmall(full.project), []);
  const deep = read('# Screen Home', '- Out: container; x: 0; y: 0; layout: "column"; gap: 0; padding: 0', '- In: container; layout: "column"; gap: 0; padding: 0; in: Out', ...four('In'), '- Under: button "Under"');
  assert.equal(box(deep, 'In').h, 202); assert.equal(box(deep, 'Out').h, 204); assert.equal(box(deep, 'Under').y, 220, 'what was placed under it moves down');
  assert.equal(box(read('# Screen Home', '- Bare: tabs; tabs: "One, Two"'), 'Bare').h, 44, 'Tabs that hold nothing are only the bar');
  assert.equal(box(read('# Screen Home', '- Nav: tabs; height: 44; tabs: "One"; layout: "column"', ...four('Nav')), 'Nav').h, 44, 'a height that is written stays');
  const again = readEventText(eventText(fits.project)); assert.equal(box(again, 'Nav').h, box(fits, 'Nav').h, 'written out and read back');
});

test('Tabs open on their first tab when no tab they have is written', () => {
  const nav = (more) => box(read('# Screen Home', `- Nav: tabs; tabs: "Quiz, Manage"${more}`), 'Nav');
  assert.equal(nav('').value, 'Quiz'); assert.equal(nav('; value: "Nope"').value, 'Quiz'); assert.equal(nav('; value: "Manage"').value, 'Manage');
});

test('a box too short is found, with the height it needs, by its own line; scrolling is fine if enough of it shows', () => {
  const main = (more) => [`# Screen Home`, `- Main: container; x: 0; y: 0; width: 400; ${more}layout: "column"; gap: 10; padding: 10`, ...four('Main')];
  assert.deepEqual(found(...main('height: 150; ')), [[3, "Main is too short for what's in it: C and D are cut off. It's 150 and needs 252, so give it height: 252."]]);
  assert.deepEqual(found(...main('height: 150; scroll: yes; ')), []); assert.deepEqual(found(...main('height: 252; ')), []); assert.deepEqual(found(...main('height: 248; ')), [], 'a few pixels');
  assert.match(found(...main('height: 44; scroll: yes; '))[0][1], /It's 44 and needs 252/);
  assert.deepEqual(found('# Screen Home', '- Main: container; x: 0; y: 0; width: 400; height: 60; layout: "column"; gap: 10; padding: 10', '- A: button "A"; height: 38; in: Main', '- B: button "B"; height: 90; hidden: yes; in: Main'), [], 'what starts hidden takes no room');
  const tall = found('# Screen Home', '- Nav: tabs; x: 0; y: 0; width: 400; height: 500; tabs: "One, Two"; value: "One"; layout: "column"; gap: 10; padding: 10', '- A: button "A"; height: 50; in: Nav; tab: "One"', '- Big: list; height: 700; in: Nav; tab: "Two"');
  assert.deepEqual(tall, [[3, "Nav is too short for what's in it, on its Two tab: Big is cut off. It's 500 and needs 762, so give it height: 592 (the space there is) and scroll: yes."]]);
});

test('a row too narrow is found; a wrapped, scrolling or centred one is fine', () => {
  const row = (more, size = 'width: 300; height: 72') => ['# Screen Home', `- Bar: container; x: 0; y: 0; ${size}; layout: "row"; gap: 10; padding: 10${more}`, ...four('Bar')];
  assert.match(found(...row(''))[0][1], /^Bar is too narrow for what's in it: C and D are cut off\. It's 300 and needs 452, so give it width: 452\./);
  assert.deepEqual(found(...row('; wrap: yes')), []); assert.deepEqual(found(...row('; scroll: yes')), []); assert.deepEqual(found(...row('; align: center', 'width: 460; height: 52')), []);
});

test('something past the edge of the screen is found; hidden things aren’t, and a taller page is', () => {
  const at = (place, ...head) => found('# Screen Home', ...head, `- Go: button "Go"; ${place}`);
  assert.match(at('x: 20; y: 580; width: 200; height: 50')[0][1], /^Go goes past the bottom of the screen: it ends at 630, and the screen is 600 tall\. Move it up to y: 542 or less/);
  assert.match(at('x: 700; y: 20; width: 200; height: 50')[0][1], /right edge of the screen: it ends at 900, and the screen is 800 wide\. Give it width: 92/);
  assert.match(at('x: -50; y: 20; width: 200; height: 50')[0][1], /starts past the left edge/);
  assert.deepEqual(at('x: 700; y: 20; width: 200; height: 50; hidden: yes'), []); assert.deepEqual(at('x: 20; y: 580; width: 200; height: 50', '- height: 900'), []);
});

test('ChatGPT’s book swap, whose Tabs had no height: it now has one, and the checker finds nothing wrong', () => {
  const file = fileURLToPath(new URL('./evals/replies/run10-chatgpt-agent/book-swap.md', import.meta.url)), r = readEventText(extractEmbedBlocks(readFileSync(file, 'utf8')).text);
  assert.equal(box(r, 'Pages').h, 506); assert.deepEqual(tooSmall(r.project), []);
  const checker = fileURLToPath(new URL('../checker.mjs', import.meta.url)), run = (input) => { try { return JSON.parse(execFileSync(process.execPath, [checker, '-', '--json'], { encoding: 'utf8', input })); } catch (e) { return JSON.parse(e.stdout); } };
  const good = run(readFileSync(file, 'utf8')); assert.equal(good.ok, true); assert.match(good.tried, /pressed all 3 buttons/);
  const short = run(readFileSync(file, 'utf8').replace('- Pages: tabs;', '- Pages: tabs; height: 44;')); assert.equal(short.ok, false); assert.equal(short.problems[0].line, 28); assert.match(short.problems[0].message, /Pages is too short .*needs 774, so give it height: 506/);
  const broken = run('# App T\n- variable n = 0\n# Screen Home\n- A: text input\n- Go: button "Go"\n## Go clicked\n- n = A.text * 2\n'); assert.equal(broken.ok, false); assert.match(broken.problems[0].message, /^When I pressed Go: Maths needs numbers/);
});

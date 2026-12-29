// Small slips put right when an app is pasted (core/mend.js), and the faults that used to make no sound (core/look-over.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readAndMend, joinWords, saysMended } from '../src/core/mend.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { formatErrorsForAi } from '../src/core/ai-prompt.js';
import { tryApp, saysTried } from '../src/core/try-app.js';
import { TEMPLATES } from '../src/templates.js';
import { gradeReply } from './evals/run.mjs';

const app = (events, objects = '', more = '') => `# App Jobs
- variable n = 0
- variable open = false
- table jobs: name, due, fee (number)

  | name | due | fee |
  |---|---|---|
  | Saw | 2027-01-02 | 45 |
  | Drill | 2027-01-09 | 5 |

# Screen Home
- Go: button "Go"; x: 20; y: 20
- Msg: text ""; x: 20; y: 80
- JobTable: table; x: 20; y: 140; width: 300; height: 200; shows: jobs
${objects}
${events}
${more}`;
const now = (events, ...rest) => { const r = readAndMend(app(events, ...rest)); assert.deepEqual(r.errors.map((e) => e.message), []); return r; };
const changes = (r) => r.mended.map((m) => m.now.trim());

test('an app that reads and works is not touched, and gives just what the strict reader gives', () => {
  const texts = [app('## Go clicked\n- n += 1\n- Msg.text = "a + b, \'quoted\' && {n + 1}"'), ...TEMPLATES.filter((t) => t.text).map((t) => t.text)];
  assert.ok(texts.length > 20);
  for (const text of texts) {
    const r = readAndMend(text);
    assert.deepEqual(r.mended, [], text.slice(0, 40)); assert.equal(r.text, text.replace(/\r\n?/g, '\n'));
    assert.equal(eventText(r.project), eventText(readEventText(text).project));
  }
});

test('each slip an AI has made is put right, and says what it was', () => {
  const each = [
    ['## Go clicked\n### n > 3\n- n = 0\n- ### Else\n- n += 1', ['### Else']],
    ['## Go clicked\n- If n > 3 then:\n- n = 0\n- Else\n- n += 1', ['### n > 3', '### Else']],
    ['## Go clicked\n#### n > 3\n- n = 0\n#### Else\n- n += 1', ['### n > 3']],
    ['## n > 3\n- n = 0\n\n### Else\n- n += 1', ['## Else']],
    ["## Go clicked\n- Msg.text = if(open, 'Yes', 'No')", ['- Msg.text = if(open, "Yes", "No")']],
    ['## Go clicked\n- Confirm bin: message = "Sure?"\n\n## Dialog bin confirmed\n- n = 0', ['- Confirm "bin": message = "Sure?"', '## Dialog "bin" confirmed']],
    ['## Go clicked\n- Msg.text = "Total: " + n', ['- Msg.text = "Total: " & n']],
    ['## JobTable clicked\n- Msg.text = JobTable.clickedItem.name', ['## JobTable.item clicked']],
    ['## Go clicked\n- Filter JobTable by "Name" contains "S"', ['- Filter JobTable by "name" contains "S"']],
    ['## Counts the presses for the day.\n## Go clicked\n- n += 1', ['// Counts the presses for the day.']],
    ['## Go clicked:\n* n++', ['## Go clicked', '- n += 1']],
    ['## Go clicked && n === 0\n- n = 1', ['## Go clicked and n == 0']],
    ['## Go clicked\n- show msg\n- JobTable.shows = jobs', ['- show Msg', '']],
  ];
  for (const [events, want] of each) { const r = now(events); assert.deepEqual(changes(r), want, events); for (const m of r.mended) assert.ok(m.was !== m.now && m.message); }
  assert.deepEqual(changes(now('## Go clicked\n- n = Late(days = n, fee = 2)', '', '# Function Late(fee, days)\n- Return fee * days')), ['- n = Late(2, n)'], 'by name, not by place');
  assert.deepEqual(changes(now('', "- Note: text 'Hello'; x: 20; y: 400")), ['- Note: text "Hello"; x: 20; y: 400']);
});

test('a loop written as an action keeps what is set in under it, and what comes after still runs', () => {
  const r = now('## Go clicked\n- For each row in jobs\n  - n += row.fee\n- Msg.text = "{n}"');
  assert.match(r.text, /### For each row in jobs\n {2}- n \+= row\.fee\n### Always\n- Msg\.text = "\{n\}"/);
  assert.equal(r.mended[0].more, 1);
});

test('when it could mean two things, it asks: nothing changes until it is chosen', () => {
  const flat = readAndMend(app('## Go clicked\n- If n > 3\n- n = 0\n- Msg.text = "Full"'));
  assert.deepEqual(flat.mended, []); assert.equal(flat.errors.length, 1);
  assert.equal(flat.errors[0].maybe.now, '### n > 3'); assert.match(flat.errors[0].maybe.message, /every action down to the next heading/);
  assert.deepEqual(readAndMend(flat.errors[0].maybe.text).errors, []);
  const spelt = readAndMend(app('## Go clicked\n- Show Mgs'));
  assert.deepEqual(spelt.mended, []); assert.equal(spelt.errors[0].maybe.now, '- Show Msg'); assert.match(spelt.errors[0].maybe.message, /Did you mean Msg\?/);
  assert.equal(readAndMend(app('## Go clicked\n### Else\n- n = 1')).mended.length, 0, 'an Else with nothing to be the other half of');
  assert.equal(readAndMend(app('## Go clicked\n- CountUp()')).errors[0].maybe, undefined);
});

test('words people will read are never changed', () => {
  const r = now('## Go clicked\n- Msg.text = "N: {N} && it\'s \'ok\' === N"');
  assert.deepEqual(changes(r), ['- Msg.text = "N: {n} && it\'s \'ok\' === N"']);
});

test('+ only becomes & where there are words beside it', () => {
  for (const [was, want] of [['"a: " + n + " b"', '"a: " & n & " b"'], ['n + 1 + " left"', 'n + 1 & " left"'], ['"x" + (a + b)', '"x" & (a + b)'], ['"a + b {n + 1}"', '"a + b {n + 1}"'], ['n + 1', 'n + 1'], ['"3" + n', '"3" + n']]) assert.equal(joinWords(`- T.text = ${was}`), `- T.text = ${want}`);
  assert.equal(joinWords('- n += 1'), '- n += 1');
});

test('the saved apps these slips stopped now open', () => {
  const at = (f) => gradeReply(fs.readFileSync(new URL(`evals/${f}`, import.meta.url), 'utf8')), strict = (f) => gradeReply(fs.readFileSync(new URL(`evals/${f}`, import.meta.url), 'utf8'), { strict: true });
  for (const f of ['plans/replies/sonnet-2.67.0/cafe-vague.app.md', 'plans/replies/sonnet-2.67.0/staff-hours.app.md']) { assert.ok(strict(f).errors.length, f); assert.ok(at(f).ok, f); assert.equal(at(f).mended.length, 1); }
  assert.deepEqual(at('replies/run5-chatgpt/sponsorship.md').errors, []);
  assert.deepEqual(at('plans/replies/haiku-2.67.0/cafe-vague.app.md').mended.map((m) => m.now), ['## ShareCheckTable.item clicked']);
});

test('the AI is told what was put right, and to keep it', () => {
  const r = readAndMend(app("## Go clicked\n- Msg.text = 'Hi'\n- CountUp()"));
  assert.match(formatErrorsForAi(r.errors, r.notes, r.mended), /CountUp[\s\S]*already put these lines right[\s\S]*`- Msg\.text = 'Hi'` → `- Msg\.text = "Hi"`/);
  assert.equal(saysMended([1]).startsWith('I put right 1 small slip.'), true);
});

test('faults that made no sound are pointed out', () => {
  const says = (events, objects, more) => tryApp(readEventText(app(events, objects, more)).project).problems.map((p) => p.message).join('\n');
  const go = '## Go clicked\n- n += 1\n';
  assert.equal(says(go), '');
  assert.match(says(go, '- Cards: cards; x: 20; y: 360; shows: jobs; titleField: "nme"'), /Cards: jobs has no column called "nme"\. Did you mean name\?/);
  assert.match(says(go, '- Names: dropdown; x: 20; y: 360; shows: jbs'), /Names shows "jbs", but there's no list or table called that\. Did you mean jobs\?/);
  assert.match(says(`${go}- Msg.text = "{count(filter(jobs, "when", today()))}"`), /jobs has no column called "when"\. It has: name, due, fee/);
  assert.match(says(`${go}- Filter JobTable by "when" == today()`), /no column called "when"/);
  assert.match(says(`${go}\n## JobTable clicked\n- Msg.text = JobTable.clickedItem.name`), /JobTable\.item clicked/);
  assert.match(says(`${go}- Confirm "bin": message = "Sure?"\n\n## Dialog "delete" confirmed\n- n = 0`), /never runs, as nothing asks "delete"\. There's a question called "bin"/);
  assert.match(says(`${go}- Prompt "who": message = "Who?"`), /nothing uses the answer/);
  assert.equal(says(`${go}- Msg.text = "{count(filter(jobs, "any", "Saw"))}"\n- Confirm "bin": message = "Sure?"\n\n## JobTable clicked\n- n = 0`), '');
  assert.match(saysTried(tryApp(readEventText(app(go, '', '# Function AddUp()\n- n = 5')).project)), /Nothing uses AddUp\(\), in case it should\./);
});

test('a very broken reply is given up on, not left to hold the window up', () => {
  let t = 0; const text = app(`## Go clicked\n${'- Show Mgs\n'.repeat(400)}`);
  const r = readAndMend(text, { now: () => (t += 100) });
  assert.equal(r.text, text); assert.equal(r.errors.length, 400);
});

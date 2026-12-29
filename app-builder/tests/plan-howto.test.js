// How people use an app, from its plan (edu/plan-howto.js): read, followed on paper, and played on the starter screens and in the finished app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planIn, readPlan, planGaps, starterText, buildPlanPrompt } from '../src/core/app-plan.js';
import { planHowto, stopWords } from '../src/edu/plan-howto.js';
import { checkHowto, writtenSteps, parseHowto } from '../src/edu/howto.js';
import { readEventText } from '../src/core/event-text-read.js';

const reply = (f) => readFileSync(new URL('../plans/design-first-mockup/' + f, import.meta.url), 'utf8');
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return r.project; };
export const BAND = `# Plan Set lists
## Screen Rehearsals
- List rehearsals: day, place
- Tap a rehearsal: goes to Set list
- Button New rehearsal: goes to New rehearsal
## Screen New rehearsal
- Box Day: date
- Box Place
- Button Save rehearsal: saves to rehearsals, goes to Rehearsals
## Screen Set list
- List songs: title, key, minutes
- Button Remove: removes from songs
- Button Add a song: goes to Add a song
- Button Back: goes to Rehearsals
## Screen Add a song
- Box Song
- Choice Key: C, D, G
- Box Minutes: number
- Button Save song: saves to songs, goes to Set list
## Saved
- rehearsals: day, place
  - Tue 9 Feb, Music room
  - Tue 16 Feb, School hall
- songs: title, key, minutes
  - River Road, G, 4
  - Paper Boats, D, 3
`;
const USES = `## How people use it
- Add a song
  - Tap Tue 9 Feb
  - Press Add a song
  - Type Night Owl in Song
  - Choose G in Key
  - Type 5 in Minutes
  - Press Save song
- Take a song out
  - Tap Tue 9 Feb
  - Press Remove on Paper Boats
- Plan a rehearsal
  - Press New rehearsal
  - Type Tue 23 Feb in Day
  - Press Save rehearsal
  - Tap Tue 23 Feb
`;

test('the steps are read, numbered or not, and a plan without them is still whole', () => {
  const p = readPlan(BAND + USES);
  assert.deepEqual(p.uses.map((u) => [u.name, u.steps.length]), [['Add a song', 6], ['Take a song out', 2], ['Plan a rehearsal', 4]]);
  assert.deepEqual(p.uses[0].steps[2], { op: 'type', value: 'Night Owl', name: 'Song', on: '', text: 'Type Night Owl in Song' });
  assert.deepEqual([p.uses[1].steps[1].name, p.uses[1].steps[1].on], ['Remove', 'Paper Boats']);
  assert.deepEqual(planGaps(p), []); assert.deepEqual(readPlan(BAND).uses, []); assert.deepEqual(planGaps(readPlan(BAND)), []);
  const strayed = readPlan('# Plan X\n## Screen A\n- Box Song\n- Button Save: goes to A\n### How it\'s used\n1. **Add a song:**\n   1. Enter "Night Owl" into the Song box.\n   2. Click the Save button\n   3. See it in the list\n');
  assert.deepEqual(strayed.uses[0].steps.map((s) => [s.op, s.name, s.value]), [['type', 'Song', 'Night Owl'], ['press', 'Save', ''], ['', '', '']]);
});

test('a step with nowhere to happen is a gap in the plan', () => {
  const stuck = (steps) => planGaps(readPlan(`${BAND}## How people use it\n- Try it\n${steps.map((s) => '  - ' + s).join('\n')}\n`))[0];
  assert.match(stuck(['Press Print']), /“Try it” gets stuck at “Press Print”: there’s no Print on Rehearsals/);
  assert.match(stuck(['Press Add a song']), /no Add a song on Rehearsals/); // it's on another screen
  assert.match(stuck(['Tap Wed 10 Feb']), /no Wed 10 Feb on Rehearsals/);
  assert.match(stuck(['Tap Tue 9 Feb', 'Tap River Road']), /nothing happens when it’s tapped on Set list/);
  assert.match(stuck(['Tap Tue 9 Feb', 'Press Add a song', 'Type Sam in Singer']), /no box for Singer on Add a song/);
  assert.match(stuck(['Tap Tue 9 Feb', 'Press Add a song', 'Choose F in Key']), /Key has no F/);
});

test('it plays on the starter screens as far as it can, and all the way in the finished app', () => {
  const p = readPlan(BAND + USES), starter = app(starterText(p)), first = planHowto(p, starter);
  assert.deepEqual(first.works, ['Add a song', 'Take a song out']); // moving about works. Nothing is saved yet
  assert.match(stopWords(first.stops[0]), /“Plan a rehearsal” stops at “Tap Tue 23 Feb”: there’s no Tue 23 Feb on Rehearsals/);
  assert.match(first.script, /- Type "2027-02-23" in DayInput/); assert.match(first.script, /- Click RemoveButton copy 1/);
  assert.deepEqual(checkHowto(starter, first.script).problems, []);

  assert.deepEqual(writtenSteps(starter, parseHowto(first.script).videos[0]), ['Tap Tue 9 Feb.', 'Press Add a song.', 'Type Night Owl in Song.', 'Choose G in Key.', 'Type 5 in Minutes.', 'Press Save song.']);

  const whole = app(reply('second-reply.md')), then = planHowto(p, whole);
  assert.equal(then.works.length, 3); assert.deepEqual(then.stops, []);
  assert.match(then.script, /- Type "Night Owl" in TitleInput/); // found by its label, whatever it's called
  assert.deepEqual(checkHowto(whole, then.script).problems, []);
  assert.deepEqual(planHowto(p, app(reply('first-reply.md'))).stops.map((s) => s.step), ['Choose G in Key', 'Press Remove on Paper Boats']);
  assert.equal(planHowto(readPlan(BAND), whole).script, '');
});

test('a date kept the way a date box keeps it is still found by its words', () => {
  const dated = app(reply('second-reply.md').replace('label: "Day"', 'label: "Day"; takes: "date"'));
  assert.deepEqual(planHowto(readPlan(BAND + USES), dated).stops, []);
});

test('the example in the planning prompt follows its own steps', () => {
  const p = readPlan(planIn(buildPlanPrompt({ goal: 'x' })));
  assert.equal(p.uses.length, 2); assert.deepEqual(planGaps(p), []);
  assert.deepEqual(planHowto(p, app(starterText(p))).stops, []);
});

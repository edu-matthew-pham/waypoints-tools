// How people use an app, from its plan (edu/plan-howto.js): read, followed on paper, and played on the starter screens and in the finished app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planIn, readPlan, planGaps, starterText, buildPlanPrompt, logicGoal } from '../src/core/app-plan.js';
import { planHowto, stopWords, planJobs, checkPiece } from '../src/edu/plan-howto.js';
import { checkHowto, writtenSteps, parseHowto } from '../src/edu/howto.js';
import { readEventText } from '../src/core/event-text-read.js';

const reply = (f) => readFileSync(new URL('../plans/design-first-mockup/' + f, import.meta.url), 'utf8');
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return r.project; };
export const BAND = `# Plan Set lists
## What it does for you
- Total minutes: adds up the songs. 4 and 3 is 7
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
- Words Total minutes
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
  assert.match(stuck(['Tap Tue 9 Feb', 'Press Add a song', 'Type Sam in Singer']), /no Text input for Singer on Add a song/);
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
  assert.equal(p.uses.length, 3); assert.deepEqual(planGaps(p), []);
});

test('the logic can come one job at a time: what is done, what is next, and what a new part broke', () => {
  const p = readPlan(BAND + USES), starter = app(starterText(p)), first = planJobs(p, starter);
  assert.deepEqual(first.jobs.map((j) => j.done), [false, false, false]); assert.equal(first.next, 'Add a song'); assert.deepEqual(first.rest, []);
  assert.deepEqual(first.jobs[0].left, ['Save song, on Add a song: saves to songs']);

  const text = starterText(p), saves = (t) => t.replace('## SaveSongButton clicked\n', '## SaveSongButton clicked\n- Add row to songs: title = SongInput.text, key = KeyPicker.value, minutes = MinutesInput.value\n');
  const one = app(saves(text)); assert.notEqual(saves(text), text);
  assert.deepEqual(planJobs(p, one).jobs.map((j) => j.done), [true, false, false]); assert.equal(planJobs(p, one).next, 'Take a song out');
  assert.deepEqual(checkPiece(p, one, starter, 'Add a song'), { missing: [], later: ['Take a song out', 'Plan a rehearsal'] }); // what's to come isn't a fault
  assert.deepEqual(checkPiece(p, starter, starter, 'Add a song').missing, ['Save song, on Add a song: saves to songs']);
  const broke = checkPiece(p, app(text.replace('button "Remove"', 'button "Bin"')), one, 'Take a song out').missing;
  assert.ok(broke.includes('Save song, on Add a song: saves to songs')); assert.ok(broke.some((m) => /“Take a song out” stops at/.test(m)));
  const whole = app(reply('second-reply.md')); assert.equal(planJobs(p, whole).next, '');
  assert.equal(planJobs(readPlan(BAND), starter).next, ''); assert.equal(planJobs(readPlan(BAND), starter).rest.length, 3);

  const said = logicGoal(BAND, '', { piece: 'Add a song', later: ['Take a song out'] });
  assert.match(said, /one part of the plan: Add a song\./); assert.match(said, /next: Take a song out\./); assert.match(said, /ask me first/); assert.doesNotMatch(said, /Make everything in the plan work/);
  assert.match(logicGoal(BAND), /Make everything in the plan work/);
});

// The starter app with its hires added up by this sum
const hires = (starter, sum) => app(starter.replace('- size:', '- variable total = 0\n- size:')
  .replace('## HiresCards.item clicked', `## Screen starts\n- total = 0\n### For each row in hires\n- total = ${sum}\n- TotalToCollectText.text = "{asMoney(total)} to collect"\n## HiresCards.item clicked`)
  .replace('## SaveButton clicked\n', '## DaysInput.text changed\n- CostOfThisHireText.text = "Cost: {asMoney(PriceADayInput.value * DaysInput.value)}"\n## SaveButton clicked\n- Add row to hires: tool = ToolInput.text, who = WhoInput.text, price = PriceADayInput.value, days = DaysInput.value\n'));

test('what the app does for you comes first: a plan that only keeps a list says so, and every answer has a screen', () => {
  assert.match(planGaps(readPlan(BAND.replace(/## What[\s\S]*?(?=## Screen)/, ''))).join(), /spreadsheet or a notes app might be enough/);
  assert.match(planGaps(readPlan(BAND.replace('- Words Total minutes\n', ''))).join(), /No screen shows “Total minutes”/);
  assert.deepEqual(readPlan(BAND).does, [{ name: 'Total minutes', how: 'adds up the songs. 4 and 3 is 7' }]);
});

test('an answer in the plan is looked for in the app, so a wrong sum shows', () => {
  const p = readPlan(planIn(buildPlanPrompt({ goal: 'x' }))), starter = starterText(p), first = planHowto(p, app(starter));
  assert.deepEqual(first.works, []); assert.match(first.script, /Say: Press Save\./); // a missing answer doesn't end the walk
  assert.match(stopWords(first.stops[0]), /The plan says “See \$100 in Cost of this hire”, but it isn’t on Hire yet/);
  const right = planHowto(p, hires(starter, 'total + row.price * row.days'));
  assert.deepEqual(right.stops.map((s) => s.name), ['Get a tool back', ...Array(3).fill('Keep a tool for longer')]); // neither is there yet
  assert.deepEqual(right.works, ['Hire out a tool']); assert.match(right.script, /- Point to TotalToCollectText/);
  const wrong = planHowto(p, hires(starter, 'total + row.price'));
  assert.match(stopWords(wrong.stops[0]), /“See \$260 in Total to collect”, but it says “\$95/);
  assert.ok(planJobs(p, hires(starter, 'total + row.price')).jobs.every((j) => !j.done));
});

test('the example in the planning prompt can be made, and every answer in it is right', () => {
  const p = readPlan(planIn(buildPlanPrompt({ goal: 'x' }))), starter = starterText(p);
  const whole = app(starter.replace('- size:', '- variable total = 0\n- variable at = -1\n- size:')
    .replace('## HiresCards.item clicked\n', '## Screen starts\n- at = -1\n- total = 0\n### For each row in hires\n- total = total + row.price * row.days\n- TotalToCollectText.text = "{asMoney(total)}"\n## HiresCards.item clicked\n- at = HiresCards.clickedIndex\n')
    .replace('## SaveButton clicked\n', `## Screen starts
### at >= 0
- ToolInput.text = hires[at].tool
- WhoInput.text = hires[at].who
- PriceADayInput.text = hires[at].price
- DaysInput.text = hires[at].days
## DaysInput.text changed
- CostOfThisHireText.text = "{asMoney(PriceADayInput.value * DaysInput.value)}"
- LongHireText.text = ""
### DaysInput.value > 7
- LongHireText.text = "Over 7 days"
## SaveButton clicked
### at >= 0
- Remove hires[at]
### Always
- Add row to hires: tool = ToolInput.text, who = WhoInput.text, price = PriceADayInput.value, days = DaysInput.value
`).replace('## ReturnedButton clicked\n', '## ReturnedButton clicked\n- Remove hires[at]\n'));
  assert.deepEqual(planHowto(p, whole).stops.map(stopWords), []); assert.ok(planJobs(p, whole).jobs.every((j) => j.done));
});

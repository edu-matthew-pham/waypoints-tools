// Plan it first (core/app-plan.js): reading a plan, what's missing in it, its starter app, and checking an app against it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planIn, readPlan, planGaps, planLinks, planUses, starterText, checkPlan, buildPlanPrompt, logicGoal, gapsForAi, missingForAi } from '../src/core/app-plan.js';
import { readEventText } from '../src/core/event-text-read.js';
import { tryApp, problemsIn } from '../src/core/try-app.js';
import { buildCreatePrompt } from '../src/core/ai-prompt.js';
import { eventText } from '../src/core/event-text.js';
import { checkProject } from '../src/core/project.js';
import { encodeApp, decodeApp } from '../src/core/share-link.js';
import { planNotes, IDEA_QUESTIONS } from '../src/core/idea-check.js';
import { OBJECT_KINDS } from '../src/core/catalog.js';

export const BAND = `# Plan Set lists
- For: a school band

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
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return r; };
const reply = (f) => readFileSync(new URL('../plans/design-first-mockup/' + f, import.meta.url), 'utf8');

test('a plan is found in an AI\'s whole reply, and an app in the reply wins', () => {
  assert.equal(planIn('Here it is!\n\n```mermaid\nflowchart LR\n```\n\n```text\n' + BAND + '```\nWhat would you change?'), BAND.trim());
  assert.equal(planIn('Sure.\n' + BAND), BAND.trim()); // no code block
  assert.equal(planIn('```\n# Plan Old\n```\n```\n# Plan New\n```'), '# Plan New'); // the newest
  for (const other of ['', 'Two quick questions first.', '# App My app\n\n# Screen Home\n', BAND + '\n# App Set lists\n']) assert.equal(planIn(other), null);
});

test('a plan is read: screens, what each line does, and what is saved with its examples', () => {
  const p = readPlan(BAND);
  assert.equal(p.name, 'Set lists'); assert.equal(p.about, 'a school band');
  assert.deepEqual(p.screens.map((s) => s.name), ['Rehearsals', 'New rehearsal', 'Set list', 'Add a song']);
  assert.deepEqual(p.screens[3].items.at(-1), { kind: 'button', name: 'Save song', note: 'saves to songs, goes to Set list', go: 'Set list', save: ['songs'], remove: [] });
  assert.deepEqual(p.saved[1], { name: 'songs', columns: ['title', 'key', 'minutes'], rows: [['River Road', 'G', '4'], ['Paper Boats', 'D', '3']] });
  assert.equal(planLinks(p).length, 6);
  assert.deepEqual(planUses(p, p.saved[1]), { put: ['Save song, on Add a song'], out: ['Remove, on Set list'], show: ['Set list'] });
  assert.deepEqual(planGaps(p), []);
});

test('the ways an AI strays from the layout still read', () => {
  const p = readPlan('# Plan: **Books**\n## Screen: Book list\n* **List** of books: title, who\n* Tap a book: opens the Book screen.\n* Button "Lend": goes to the lend page\n* Search as you type\n## Screen Book\n- Box: Title\n- Choice: Who (Priya, Tom)\n- Button Returned: removes it from the books and goes back to Book List\n## Page Lend\n- Button Save: saves it to books and goes to book list\n');
  assert.equal(p.name, 'Books');
  assert.deepEqual(p.screens.map((s) => s.name), ['Book list', 'Book', 'Lend']);
  assert.deepEqual(p.screens[0].items.map((i) => [i.kind, i.go]), [['list', ''], ['tap', 'Book'], ['button', 'Lend'], ['words', '']]);
  assert.deepEqual(p.screens[1].items.map((i) => [i.kind, i.name, i.note]).slice(0, 2), [['box', 'Title', ''], ['choice', 'Who', 'Priya, Tom']]);
  assert.deepEqual([p.screens[1].items[2].remove, p.screens[1].items[2].go], [['books'], 'Book list']);
  assert.deepEqual([p.screens[2].items[0].save, p.screens[2].items[0].go], [['books'], 'Book list']);
  assert.deepEqual(p.saved, [{ name: 'books', columns: ['title', 'who'], rows: [] }]); // from the list, as the plan forgot Saved
});

test('gaps: nothing adds, nothing shows, a screen that is missing, cut off or a dead end', () => {
  const g = planGaps(readPlan('# Plan X\n## Screen A\n- List books: title\n- Button Go: goes to Nowhere\n- Button Save: saves to loans\n## Screen B\n- Words Hi\n## Saved\n- books: title\n- people: name\n'));
  for (const said of [/no way to add to books/, /people gets saved, but no screen/, /goes to Nowhere, which isn’t in the plan/, /uses loans, but that isn’t under Saved/, /Nothing goes to B/, /no way out of B/]) assert.ok(g.some((x) => said.test(x)), String(said));
  assert.match(gapsForAi(g), /- Nothing goes to B/);
  assert.deepEqual(planGaps(readPlan('# Plan Empty')), ['The plan has no screens yet.']);
});

test('the starter app reads with no errors or notes, has every way between screens, and nothing breaks in it', () => {
  for (const device of ['phone', 'web', 'wide']) {
    const p = readPlan(BAND), r = app(starterText(p, { device, theme: 'dark' }));
    assert.deepEqual(r.notes, []); assert.equal(r.project.device, device); assert.equal(r.project.theme, 'dark');
    assert.deepEqual(problemsIn(tryApp(r.project), r), []);
    assert.deepEqual(checkPlan(p, r.project).missing, ['Save rehearsal, on New rehearsal: saves to rehearsals', 'Remove, on Set list: removes from songs', 'Save song, on Add a song: saves to songs']);
    assert.equal(r.project.variables.find((v) => v.name === 'songs').table.fields[2].type, 'number');
    const list = r.project.screens[2].objects, cards = list.find((o) => o.kind === 'repeater').instances[0].id;
    assert.equal(list.find((o) => o.name === 'RemoveButton').instances[0].parent, cards); // one on every row, and the row's words with it
    assert.ok(list.some((o) => o.kind === 'text' && o.instances[0].parent === cards && o.instances[0].text === '{row.title}'));
  }
});

test('awkward names and words still make an app that reads', () => {
  const p = readPlan(`# Plan Sam's "best" {app}
## Screen Row
- List count: item, index, 2nd place, true
- Tap it: goes to Écran / 2
- Button Save: goes to Écran / 2
- Button Save: goes to Row
- Box "What's {this}?"
- Choice Size: 10" pizza, 12" pizza
- Words
${Array.from({ length: 30 }, (_, n) => `- Box Question ${n}: long`).join('\n')}
## Screen Écran / 2
- List book list: Name, name
- Button Remove: removes from book list
- Button: Save, goes to Row
## Saved
- count: item, index, 2nd place, true
  - a | b, "c", {d}, 4
  - only one
- book list: Name, name
- 123: 456
`);
  const r = app(starterText(p));
  assert.equal(r.project.screens.length, 2);
  const names = r.project.screens.flatMap((s) => s.objects.map((o) => o.name)); assert.equal(new Set(names).size, names.length);
  app(starterText(readPlan('# Plan')).replace(/$/, '\n# Screen One\n'));
});

test('an app is checked against its plan: App Builder\'s own check passes both of these, and one has left things out', () => {
  const p = readPlan(BAND), first = app(reply('first-reply.md')), second = app(reply('second-reply.md'));
  assert.deepEqual(problemsIn(tryApp(first.project), first), []);
  assert.deepEqual(checkPlan(p, first.project).missing, ['The key of songs', 'Remove, on Set list: removes from songs']);
  assert.deepEqual(checkPlan(p, second.project).missing, []);
  assert.match(missingForAi(['The key of songs']), /couldn't find these[\s\S]*- The key of songs/);
});

test('a menu, Go back and a function that saves all count', () => {
  const p = readPlan('# Plan X\n## Screen One\n- List books: title\n- Button Add: goes to Two\n## Screen Two\n- Box Title\n- Button Save: saves to books, goes to One\n## Saved\n- books: title\n');
  const text = (nav, back) => `# App X\n\n- event text: 3\n- size: phone\n- table books: title\n\n# Screen One\n\n- BookCards: cards; shows: books; titleField: "title"\n- AddButton: button "Add"\n${nav}\n# Screen Two\n\n- TitleInput: text input; label: "Title"\n- SaveButton: button "Save"\n\n## SaveButton clicked\n- Keep()\n${back}\n# Function Keep()\n\n- Add row to books: title = TitleInput.text\n`;
  assert.deepEqual(checkPlan(p, app(text('- MainMenu: menu; every screen: yes\n', '')).project).missing, []);
  assert.deepEqual(checkPlan(p, app(text('\n## AddButton clicked\n- Go to Two\n', '- Go back\n')).project).missing, []);
  assert.deepEqual(checkPlan(p, app(text('\n## AddButton clicked\n- Go to Two\n', '')).project).missing, ['A way from Two to One (Save)']);
});

test('the planning prompt is short, asks for no app, and its own example is a plan with no gaps', () => {
  const said = buildPlanPrompt({ goal: 'A band app', device: 'phone', notes: planNotes({ who: 'people', closed: 'yes' }) });
  assert.match(said, /A band app/); assert.match(said, /Don't write the app/); assert.match(said, /when you show me the plan that sharing/);
  assert.ok(said.length < 7000, String(said.length));
  const p = readPlan(planIn(said));
  assert.equal(p.screens.length, 2); assert.deepEqual(planGaps(p), []); app(starterText(p));
  for (const q of IDEA_QUESTIONS) for (const a of q.answers) assert.doesNotMatch(planNotes({ [q.id]: a.id }).join('\n'), /overview/);
});

test('the plan stays with the saved app, and out of links and event text; the logic prompt has both', async () => {
  const { project } = app(starterText(readPlan(BAND))); project.plan = BAND;
  assert.equal(checkProject(structuredClone(project)).plan, BAND);
  for (const bad of ['', 3, 'x'.repeat(20001)]) assert.equal('plan' in checkProject({ ...structuredClone(project), plan: bad }), false);
  assert.equal('plan' in await decodeApp(await encodeApp(project)), false);
  assert.doesNotMatch(eventText(project), /plan/i);
  const said = buildCreatePrompt({ goal: logicGoal(BAND, 'Longest song first'), currentProject: project });
  for (const part of [/Add the logic\./, /# Plan Set lists/, /Longest song first/, /- SaveSongButton: button "Save song"/]) assert.match(said, part);
});

test('a plan calls parts what App Builder calls them, and one from before 2.82.1 reads the same', () => {
  const plan = (box, choice, words) => readPlan(`# Plan Tool hire\n## Screen Hire\n- ${box} Price a day: number\n- **${box}**: Who\n- ${choice} Tool: from tools\n- ${words} Cost of this hire\n- Button Save: saves to hires\n## Saved\n- tools: name\n  - Sander\n- hires: tool, who\n## How people use it\n- Hire it out\n  - Type 25 in Price a day\n  - Choose Sander in Tool\n`);
  const now = plan(OBJECT_KINDS.input.label, OBJECT_KINDS.dropdown.label, OBJECT_KINDS.text.label);
  assert.deepEqual(now, plan('Box', 'Choice', 'Words'));
  assert.deepEqual(now.screens[0].items.map((i) => [i.kind, i.name]), [['box', 'Price a day'], ['box', 'Who'], ['choice', 'Tool'], ['words', 'Cost of this hire'], ['button', 'Save']]);
  assert.doesNotMatch(buildPlanPrompt({ goal: 'a hire shop' }), /\b(Box|Choice|Words)\b/);
});

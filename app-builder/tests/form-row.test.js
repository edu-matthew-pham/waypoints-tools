// One row of a table on a form: OpensForm, SavesForm and RemovesRow, with savesTo on each box.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { eventsFor } from '../src/core/behaviour-events.js';
import { lookOver } from '../src/core/look-over.js';
import { duplicateInstance } from '../src/core/project.js';
import { Runtime } from '../src/core/runtime.js';
import { formChanges, formProblems } from '../src/core/form-row.js';
import { screenMap } from '../src/core/map.js';
import { tryApp } from '../src/core/try-app.js';
import { renameField, renameScreen, renameVariable } from '../src/core/rename.js';

const file = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

function app(text, { hooks = {}, store } = {}) {
  const { project, errors } = readEventText(text);
  assert.deepEqual(errors, []);
  const toasts = [];
  const rt = new Runtime(project, { random: () => 0, clock: () => new Date('2027-05-08T10:00:00'), store, hooks: { ...hooks, toast: (m) => toasts.push(m) } });
  rt.start(); rt.tick();
  const one = (name) => rt.instancesOf(name)[0];
  return { rt, project, one, toasts, click: (n) => { rt.click(one(n).id); rt.tick(); }, type: (n, v) => { rt.typeInto(one(n).id, v); rt.tick(); },
    tap: (n, i) => { rt.itemClick(one(n).id, i); rt.tick(); }, text: (n) => one(n)?.props.text, rows: (t) => rt.tableOf(t).map((r) => ({ ...r })), screen: () => rt.screen.name };
}

test('the tool hire app does the same job with a form helper', () => {
  const a = app(file('./fixtures/tool-hire-computed.events.md')), b = app(file('./fixtures/forms/tool-hire-form.md'));
  const seen = (x) => ({ screen: x.screen(), words: ['LateTodayText', 'TotalLateFeesText', 'DaysLateText', 'LateFeeText', 'ToolInput', 'WhoInput', 'DueBackInput', 'ReturnedOnInput'].map((n) => x.text(n)),
    remove: x.one('RemoveButton')?.props.visible, lists: ['LateHiresCards', 'ReturnedLateCards', 'OtherHiresCards'].map((n) => x.one(n) && x.rt.viewItems(x.one(n)).map((r) => r.tool)),
    rows: x.rows('hires').map(({ id, ...r }) => r), errors: x.rt.errors });
  const both = (what, fn) => { fn(a); fn(b); assert.deepEqual(seen(b), seen(a), what); return seen(b); };
  both('start', (x) => x.type('CountUpToInput', '2027-05-08'));
  both('open a late one', (x) => x.tap('LateHiresCards', 0));
  assert.equal(b.text('ToolInput'), 'Hedge trimmer');
  both('changed', (x) => x.type('ReturnedOnInput', '2027-05-06'));
  both('saved', (x) => x.click('SaveButton'));
  assert.equal(b.rows('hires')[0].status, 'returnedLate');
  assert.equal(both('new', (x) => x.click('NewHireButton')).remove, false);
  both('nothing filled in', (x) => x.click('SaveButton'));
  for (const [n, v] of [['ToolInput', 'Ladder'], ['WhoInput', 'Ana'], ['DueBackInput', '2027-05-01']]) both(n, (x) => x.type(n, v));
  assert.equal(both('new one saved', (x) => x.click('SaveButton')).rows.length, 3);
  both('open, and back without saving', (x) => { x.tap('OtherHiresCards', 0); x.type('WhoInput', 'Nobody'); x.click('BackButton'); });
  both('open the second in a filtered list', (x) => x.tap('LateHiresCards', 0));
  assert.equal(both('removed', (x) => x.click('RemoveButton')).rows.length, 2);
});

const pairOf = (name) => [app(file(`./fixtures/forms/${name}.md`)), app(file(`./fixtures/forms/${name}-form.md`))];
const same = (a, b, seen) => (what, fn) => { fn(a); fn(b); assert.deepEqual(seen(b), seen(a), what); return seen(b); };

test('the café does the same job: its own checks before saving, and what follows a new name', () => {
  const [a, b] = pairOf('cafe');
  const boxes = ['ItemInput', 'SellPriceInput', 'HowManyInput', 'IngredientNameInput', 'PriceEachInput', 'SupplierInput', 'InStockInput', 'CostToMakeText', 'ShareOfPriceText', 'Over30Text', 'PriceToChargeText', 'UsedInText'];
  const both = same(a, b, (x) => ({ screen: x.screen(), boxes: boxes.map((n) => x.text(n)), tables: ['items', 'recipes', 'ingredients', 'sales', 'earners'].map((t) => x.rows(t)),
    shown: x.one('ItemIngredientsCards') && x.rt.viewItems(x.one('ItemIngredientsCards')).map((r) => r.ingredient), errors: x.rt.errors, toasts: [...x.toasts] }));
  const pick = (n, v) => (x) => x.type(n, v);
  both('start', () => {});
  both('open one', (x) => x.tap('MenuCostsCards', 0));
  both('price typed', (x) => x.type('SellPriceInput', '20'));
  both('a name that is taken', (x) => { x.type('ItemInput', 'eggs on TOAST'); x.click('SaveItemButton'); });
  assert.deepEqual([b.toasts.at(-1), b.screen()], ['There is already an item with that name.', 'Item']);
  both('a new name', (x) => { x.type('ItemInput', 'Smashed avo'); x.click('SaveItemButton'); });
  assert.deepEqual(b.rows('recipes').filter((r) => r.item === 'Smashed avo').length, 3);
  both('a new item', (x) => x.click('NewItemButton'));
  both('empty', (x) => x.click('SaveItemButton'));
  both('no ingredient amount', (x) => { x.type('ItemInput', 'Egg cup'); x.type('SellPriceInput', '5'); x.click('PutInItemButton'); });
  both('an ingredient in', (x) => { pick('IngredientPicker', 'Egg')(x); x.type('HowManyInput', '1'); x.click('PutInItemButton'); });
  both('and another, with a new name', (x) => { x.type('ItemInput', 'Egg and soldiers'); pick('IngredientPicker', 'Bread slice')(x); x.type('HowManyInput', '2'); x.click('PutInItemButton'); });
  assert.deepEqual(b.rows('items').map((r) => r.item).sort(), ['Egg and soldiers', 'Eggs on toast', 'Smashed avo']);
  both('taken out', (x) => { x.rt.click(x.rt.instancesOf('TakeOutButton').at(-1).id); x.rt.tick(); });
  both('saved', (x) => x.click('SaveItemButton'));
  both('deleted', (x) => { x.tap('MenuCostsCards', 0); x.click('DeleteItemButton'); });
  both('ingredients', (x) => x.click('IngredientsButton'));
  both('open an ingredient', (x) => x.tap('IngredientsCards', 1));
  both('renamed', (x) => { x.type('IngredientNameInput', 'Sourdough'); x.type('InStockInput', '7'); x.click('SaveIngredientButton'); });
  both('a new one', (x) => x.click('NewIngredientButton'));
  assert.equal(b.text('InStockInput'), '20');
  both('saved', (x) => { x.type('IngredientNameInput', 'Butter'); x.type('PriceEachInput', '0.2'); x.click('SaveIngredientButton'); });
  both('removed', (x) => { x.tap('IngredientsCards', 3); x.click('RemoveIngredientButton'); });
});

test('the bakery does the same job: a form on the same screen, that only fixes', () => {
  const [a, b] = pairOf('bakery');
  const both = same(a, b, (x) => ({ boxes: ['FixText', 'FixStart', 'FixFinish'].map((n) => x.text(n)), shifts: x.rows('shifts'), week: x.rows('week'), errors: x.rt.errors, toasts: x.toasts.map((t) => t.replace('Tap a shift first', 'Choose one first.')) }));
  both('two shifts', (x) => { x.rt.tableChange('shifts', (rows) => rows.push({ date: '2027-05-07', name: 'Ava', start: '09:00', finish: '17:00', hours: 7.5 }, { date: '2020-01-01', name: 'Ben', start: '08:00', finish: '12:00', hours: 4 })); x.rt.goTo(x.project.screens.find((s) => s.name === 'Owner').id); x.rt.tick(); });
  both('nothing chosen', (x) => x.click('SaveFixButton'));
  both('one tapped', (x) => x.tap('ShiftTable', 0));
  assert.deepEqual(['FixStart', 'FixFinish'].map((n) => b.text(n)), ['09:00', '17:00']);
  both('fixed', (x) => { x.type('FixFinish', '16:00'); x.click('SaveFixButton'); });
  assert.equal(b.rows('shifts')[0].hours, 6.5);
  both('the other', (x) => x.tap('ShiftTable', 1));
  both('fixed too', (x) => { x.type('FixStart', '08:30'); x.click('SaveFixButton'); });
});

const JOBS = `# App Jobs

- event text: 3
- variable note = ""
- table jobs: title, hours (number), tags (list), done, place, size (number), code (number) (remembered)

  | title | hours | tags | done | place | size | code |
  |---|---|---|---|---|---|---|
  | Paint | 3 | ["Inside","Ladder"] | yes | Shed | 4 | 7 |
  | Dig | 5 | [] | no | Yard | 9 | 8 |
  | Sweep | 1 | ["Inside"] | no | Shed | 2 | 9 |

# Screen List

- JobCards: cards; x: 24; y: 24; width: 340; height: 300; shows: jobs
  - behaviour OpensForm; screen: Job
- EditButton: button "Edit"; in: JobCards
  - behaviour OpensForm; screen: Job
- NewButton: button "New"; x: 24; y: 340; width: 200; height: 46
  - behaviour OpensForm; screen: Job
- LookButton: button "Look"; x: 24; y: 400; width: 200; height: 46

## LookButton clicked
- Go to Job

# Screen Job

- TitleInput: text input; x: 24; y: 24; width: 340; height: 66; label: "Title"; savesTo: "jobs.title"
- HoursInput: text input; x: 24; y: 100; width: 340; height: 66; label: "Hours"; takes: "number"; savesTo: "jobs.hours"
- TagTicks: tick list; x: 24; y: 180; label: "Tags"; options: "Inside, Ladder, Two people"; savesTo: "jobs.tags"
- DoneToggle: toggle "Done"; x: 24; y: 360; width: 200; height: 40; savesTo: "jobs.done"
- PlacePicker: dropdown; x: 24; y: 410; width: 200; height: 42; options: "Yard, Shed"; savesTo: "jobs.place"
- SizeSlider: slider; x: 24; y: 460; width: 200; height: 40; min: 0; max: 10; value: 5; savesTo: "jobs.size"
- SaveButton: button "Save"; x: 24; y: 510; width: 200; height: 46
  - behaviour SavesForm; table: jobs; then: List
- RemoveButton: button "Remove"; x: 24; y: 560; width: 200; height: 46
  - behaviour RemovesRow; table: jobs; then: List
- MoreButton: button "More"; x: 24; y: 610; width: 200; height: 46
- BackButton: button "Back"; x: 24; y: 660; width: 200; height: 46

## MoreButton clicked
- Go to More

## BackButton clicked
- Go back

# Screen More

- MoreBack: button "Back"

## MoreBack clicked
- Go back
`;
const holds = (x) => ({ title: x.text('TitleInput'), hours: x.text('HoursInput'), tags: x.one('TagTicks').props.chosen, done: x.one('DoneToggle').props.on, place: x.rt.choiceOf(x.one('PlacePicker')), size: x.one('SizeSlider').props.value });
const EMPTY = { title: '', hours: '', tags: [], done: false, place: 'Yard', size: 5 };

test('every kind of box is filled in and saved, and columns with no box are left alone', () => {
  const x = app(JOBS);
  x.tap('JobCards', 0);
  assert.deepEqual(holds(x), { title: 'Paint', hours: '3', tags: ['Inside', 'Ladder'], done: true, place: 'Shed', size: 4 });
  assert.equal(x.one('RemoveButton').props.visible, true);
  const before = x.rows('jobs');
  x.click('SaveButton');
  assert.deepEqual(x.rows('jobs').map((r) => ({ ...r, done: null })), before.map((r) => ({ ...r, done: null })), 'saved with nothing changed');
  x.click('NewButton');
  assert.deepEqual(holds(x), EMPTY);
  assert.equal(x.one('RemoveButton').props.visible, false);
  x.type('TitleInput', 'Mow'); x.click('SaveButton');
  assert.deepEqual(Object.fromEntries(Object.entries(x.rows('jobs')[3]).filter(([k]) => k !== 'done')), { title: 'Mow', hours: null, tags: [], place: 'Yard', size: 5, code: 0 });
  assert.deepEqual(x.rt.errors, []);
});

test('only what opened a row fills the form: any other way in is a new one', () => {
  const x = app(JOBS);
  x.tap('JobCards', 1); x.click('BackButton');
  x.click('LookButton');
  assert.deepEqual(holds(x), EMPTY);
  x.click('BackButton');
  const second = x.rt.instancesOf('EditButton')[1];
  x.rt.click(second.id); x.rt.tick();
  assert.equal(x.text('TitleInput'), 'Dig', 'a button on a card opens that card, once');
  x.click('MoreButton'); x.click('MoreBack');
  assert.equal(x.text('TitleInput'), 'Dig', 'going back to the form has the same row open');
  x.type('TitleInput', 'Dig deep'); x.click('SaveButton');
  assert.deepEqual(x.rows('jobs').map((r) => r.title), ['Paint', 'Dig deep', 'Sweep']);
});

test('the open row is followed when the table is sorted or changed, and never confused with another', () => {
  const x = app(JOBS), titles = () => x.rows('jobs').map((r) => r.title);
  x.tap('JobCards', 0);
  x.rt.sortTable('jobs', 'hours', 'up');
  x.rt.tableChange('jobs', (rows) => { rows[2] = { ...rows[2], code: 70 }; });
  x.type('TitleInput', 'Paint it'); x.click('SaveButton');
  assert.deepEqual(titles(), ['Sweep', 'Paint it', 'Dig']);
  x.tap('JobCards', 1);
  x.rt.tableChange('jobs', (rows) => rows.splice(1, 1));
  x.click('SaveButton');
  assert.deepEqual(titles(), ['Sweep', 'Dig'], 'one removed since is not put back, or saved over another');
  assert.match(x.toasts.at(-1), /isn’t there any more/);
  x.click('RemoveButton');
  assert.deepEqual([titles(), x.screen()], [['Sweep', 'Dig'], 'List']);
});

const HERE = JOBS.replace('SavesForm; table: jobs; then: List', 'SavesForm; table: jobs; then: new').replace('- MoreButton: button "More"', '- AgainCards: cards; x: 400; y: 24; width: 340; height: 300; shows: jobs\n  - behaviour OpensForm; screen: here\n- ClearButton: button "Clear"; x: 400; y: 340; width: 200; height: 46\n  - behaviour OpensForm; screen: here\n- MoreButton: button "More"')
  .replace('## MoreButton clicked', `## Screen starts
- TitleInput.text = "Untitled"

## AgainCards.item clicked
- note = TitleInput.text

## SaveButton clicked
### TitleInput.text == ""
- Toast "Give it a title."
- Go to More

## SaveButton.SavesForm saved
- note = "{SaveButton.SavesForm.isNew} {SaveButton.SavesForm.place} {jobs[SaveButton.SavesForm.place].title}"

## MoreButton clicked`);

test('a form beside its list: a tap fills it in, a button empties it, and it is ready for the next', () => {
  const x = app(HERE);
  x.click('LookButton');
  assert.equal(x.text('TitleInput'), 'Untitled');
  x.tap('AgainCards', 2);
  assert.deepEqual([holds(x).title, x.rt.getVar('note'), x.one('RemoveButton').props.visible], ['Sweep', 'Sweep', true]);
  x.click('ClearButton');
  assert.deepEqual([holds(x), x.one('RemoveButton').props.visible], [{ ...EMPTY, title: 'Untitled' }, false]);
  x.type('TitleInput', 'Mow'); x.click('SaveButton');
  assert.deepEqual([x.rt.getVar('note'), holds(x).title, x.rows('jobs').length], ['true 3 Mow', 'Untitled', 4]);
  x.tap('AgainCards', 0); x.type('TitleInput', 'Painted'); x.click('SaveButton');
  assert.deepEqual([x.rt.getVar('note'), holds(x).title, x.rows('jobs').length], ['false 0 Painted', 'Untitled', 4]);
});

test('switched off, it does nothing; and it says what is wrong with a form', () => {
  const x = app(JOBS.replace('## MoreButton clicked', '## Screen starts\n- SaveButton.SavesForm.enabled = false\n\n## MoreButton clicked'));
  x.click('NewButton'); x.type('TitleInput', 'Mow'); x.click('SaveButton');
  assert.deepEqual([x.rows('jobs').length, x.screen()], [3, 'Job']);
  const wrong = (from, to) => { const r = readEventText(JOBS.replace(from, to)); return [...r.errors, ...formProblems(r.project)].map((e) => e.message); };
  assert.match(wrong('savesTo: "jobs.title"', 'savesTo: "job.title"')[0], /no table called "job" for savesTo. Did you mean jobs/);
  assert.match(wrong('savesTo: "jobs.title"', 'savesTo: "jobs.titel"')[0], /no column called "titel". Did you mean title/);
  assert.match(wrong('savesTo: "jobs.title"', 'savesTo: "title"')[0], /a table and one of its columns/);
  assert.match(wrong('SavesForm; table: jobs', 'SavesForm; table: jbos')[0], /no table called "jbos"/);
  assert.match(wrong('SavesForm; table: jobs; then: List', 'SavesForm; table: jobs; then: Lists')[0], /no screen called "Lists"/);
  assert.match(wrong('SavesForm; table: jobs; then: List', 'SavesForm; table: none; then: List')[0], /no table yet/);
  assert.match(wrong('OpensForm; screen: Job', 'OpensForm; screen: More')[0], /no box there saves/);
  assert.match(wrong('savesTo: "jobs.hours"', 'savesTo: "jobs.title"')[0], /both save to jobs.title/);
  assert.match(wrong('- LookButton: button "Look"; ', '- LookButton: button "Look"; savesTo: "jobs.title"; ')[0], /savesTo is for a/);
});

test('event text comes back the same, and renaming keeps the form joined up', () => {
  const { project } = readEventText(HERE), text = eventText(project), again = readEventText(text);
  assert.deepEqual(again.errors, []);
  assert.equal(eventText(again.project), text);
  assert.match(text, /savesTo: "jobs.title"/);
  assert.match(text, /- behaviour SavesForm; table: jobs; then: new; adds: yes/);
  renameVariable(project, 'jobs', 'tasks'); renameField(project, 'tasks', 'title', 'name'); renameScreen(project, project.screens[1], 'The job');
  const now = eventText(project);
  assert.match(now, /savesTo: "tasks.name"/);
  assert.match(now, /behaviour OpensForm; screen: The job/);
  assert.match(now, /behaviour SavesForm; table: tasks/);
  assert.deepEqual(readEventText(now).errors, []);
  assert.deepEqual(formProblems(project), []);
});

// every form behaviour taken off, and the events App Builder shows for it put in
function opened(text) {
  const { project: p } = readEventText(text), adds = p.screens.map(() => []), remembers = new Map();
  for (const [i, s] of p.screens.entries()) for (const o of s.objects) for (const b of (o.behaviours || []).filter((x) => ['opensForm', 'savesForm', 'removesRow'].includes(x.id))) {
    const made = eventsFor(p, s, o, b);
    assert.ok(made, `${o.name} ${b.id}`);
    for (const [name, value] of made.appVars) remembers.set(name, value);
    adds[i].push(made.text);
  }
  for (const s of p.screens) for (const o of s.objects) { o.behaviours = (o.behaviours || []).filter((x) => !['opensForm', 'savesForm', 'removesRow'].includes(x.id)); for (const n of o.instances) delete n.savesTo; }
  for (const [name, value] of remembers) p.variables.push({ name, value });
  const sections = eventText(p).split(/^(?=# Screen )/m);
  return sections.map((t, i) => (i ? `${t.replace(/\n---\s*$/, '')}\n\n${adds[i - 1].join('\n\n')}\n\n` : t)).join('');
}

test('Show the events: they do the same job', () => {
  const seen = (x) => ({ screen: x.screen(), form: x.one('TitleInput') && holds(x), remove: x.one('RemoveButton')?.props.visible, rows: x.rows('jobs').map((r) => ({ ...r, done: String(r.done || 'false').replace('yes', 'true').replace('no', 'false') })), errors: x.rt.errors });
  const text = JOBS.replace('| yes |', '| true |'), a = app(text), b = app(opened(text)), both = same(a, b, seen);
  both('open', (x) => x.tap('JobCards', 0));
  both('changed and saved', (x) => { x.type('TitleInput', 'Painted'); x.type('PlacePicker', 'Yard'); x.click('SaveButton'); });
  both('a card’s button', (x) => { x.rt.click(x.rt.instancesOf('EditButton')[1].id); x.rt.tick(); });
  both('removed', (x) => x.click('RemoveButton'));
  both('new', (x) => x.click('NewButton'));
  both('new saved', (x) => { x.type('TitleInput', 'Mow'); x.type('HoursInput', '2'); x.click('SaveButton'); });
  const hire = file('./fixtures/forms/tool-hire-form.md'), c = app(hire), d = app(opened(hire)), again = same(c, d, (x) => ({ rows: x.rows('hires'), screen: x.screen(), tool: x.text('ToolInput'), errors: x.rt.errors }));
  again('new, not passed', (x) => { x.type('CountUpToInput', '2027-05-08'); x.click('NewHireButton'); x.click('SaveButton'); });
  again('passed', (x) => { x.type('ToolInput', 'Saw'); x.type('WhoInput', 'Ana'); x.type('DueBackInput', '2027-05-01'); x.click('SaveButton'); });
  const fix = file('./fixtures/forms/bakery-form.md').replace(/## ShiftTable\.item clicked\n.*\n/, '').replace(/## SaveFixButton\.SavesForm saved\n(- .*\n)+/, '');
  assert.match(opened(fix), /shiftsOpen = indexOf\(shifts, ShiftTable.clickedItem\)\n### shiftsOpen >= 0\n- FixStart.text = shifts\[shiftsOpen\].start/);
  assert.deepEqual(readEventText(opened(fix)).errors, []);
});

test('a copy of a box saves nowhere, and what is wrong shows beside the app', () => {
  const { project } = readEventText(JOBS), form = project.screens[1], title = form.objects[0];
  assert.equal(duplicateInstance(title, title.instances[0], undefined, form).savesTo, undefined);
  assert.deepEqual(formProblems(project), []);
  title.instances[1].savesTo = 'jobs.title';
  assert.match(lookOver(project).map((x) => x.message).join(), /Two copies of TitleInput save to jobs.title/);
});

test('the form in LANGUAGE.md works, and a new row can be given its id', () => {
  const doc = file('../../event-core/LANGUAGE.md'), at = doc.indexOf('**One row of a table on a form'), form = doc.slice(doc.indexOf('```text\n', at) + 8, doc.indexOf('\n```\n', at));
  const x = app(`# App Hires\n\n- table hires: id (number), tool\n- computed nextId = if(count(hires) == 0, 1, max(hires, "id") + 1)\n\n${form.replace('- Toast "Saved"', '- Toast "Saved"\n### SaveButton.SavesForm.isNew == true\n- hires[SaveButton.SavesForm.place].id = nextId')}\n`);
  for (const tool of ['Saw', 'Saw', 'Drill']) { if (x.screen() === 'Hires') x.click('NewButton'); x.type('ToolInput', tool); x.click('SaveButton'); }
  assert.deepEqual([x.rows('hires'), x.toasts], [[{ id: 1, tool: 'Saw' }, { id: 2, tool: 'Drill' }], ['Saved', 'That tool is on the list already.', 'Saved']]);
  x.tap('HireCards', 0); x.type('ToolInput', 'Drill bit'); x.click('SaveButton');
  assert.deepEqual(x.rows('hires')[0], { id: 1, tool: 'Drill bit' });
});

test('the Map, trying the app and checking it against its plan all know what the behaviours do', () => {
  const read = (path) => readEventText(file(path)).project, form = read('./fixtures/forms/tool-hire-form.md'), events = read('./fixtures/tool-hire-computed.events.md');
  const ways = (p) => { const m = screenMap(p); return [m.screens.map((s) => [s.name, s.reachable, s.deadEnd]), m.links.map((l) => l.labels.map((x) => x.split(',')[0]).sort())]; };
  assert.deepEqual(ways(form), ways(events));
  assert.deepEqual(tryApp(form).quiet, []);
  assert.deepEqual(formChanges(form.screens[1].objects.find((o) => o.name === 'SaveButton')), [{ type: 'tableAdd', table: 'hires' }, { type: 'tableSet', table: 'hires' }]);
});

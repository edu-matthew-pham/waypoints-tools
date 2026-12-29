// Two plans real AI chats wrote for one request, a café working out what to charge (29 Dec 2026, tests/plans), and what App Builder misread in them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planIn, readPlan, planGaps, starterText, checkPlan, listTable } from '../src/core/app-plan.js';
import { planHowto, planJobs } from '../src/edu/plan-howto.js';
import { readEventText } from '../src/core/event-text-read.js';
import { tryApp, problemsIn } from '../src/core/try-app.js';

const plan = (f) => readPlan(planIn(readFileSync(new URL(`./plans/${f}.md`, import.meta.url), 'utf8')));
const starter = (p) => { const r = readEventText(starterText(p)); assert.deepEqual(r.errors, []); assert.deepEqual(problemsIn(tryApp(r.project), r), []); return r.project; };
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return r.project; };

test('a good plan has nothing to put right, and makes screens that work', () => {
  const p = plan('cafe-sol'); assert.deepEqual(planGaps(p), []);
  const project = starter(p), missing = checkPlan(p, project).missing.join('\n');
  assert.doesNotMatch(missing, /Somewhere to keep/);
  assert.equal(planHowto(p, project).stops.some((s) => /to (tap|press|choose)/.test(s.why)), false);
});

test('a plan with too many screens and two words for one unit is told so, and nothing else', () => {
  const p = plan('cafe-instant'), gaps = planGaps(p);
  assert.match(gaps[0], /10 screens/); assert.equal(gaps.length, 4);
  for (const g of gaps.slice(1)) assert.match(g, /has no (kg|ml)\./);
  starter(p);
});

const SHOP = `# Plan Shop
## What it does for you
- Late orders: finds orders past their day. Kettle is late
- Total: adds up the prices. $1.50 and $2 is $3.50
## Screen Home
- List things: name, price
- List Late orders: thing, day
- Tap a thing: goes to Thing
- Tap an order: goes to Order
- Button Order: goes to Order
## Screen Thing
- Box Name
- Box Price: number
- Button Save: saves to things, goes to Home
## Screen Order
- Choice Thing: from things
- Box Day: date
- Words Total
- Button Save: saves to orders, goes to Home
## Saved
- things: id, name, price
  - T1, Lamp, 1.5
  - T2, Mug, 2
- orders: id, thing, day
  - O1, Kettle, Mon 4 Jan
  - O2, Lamp, Tue 5 Jan
## How people use it
- Order a mug
  - Press Order
  - Choose Mug in Thing
  - See Total of $3.50
  - Press Save
- Look at a late one
  - Tap Kettle
  - Choose Lamp in Thing
  - See the new day
`;

test('a choice offers what’s saved, and a list that’s worked out borrows rows without being saved', () => {
  const p = readPlan(SHOP), [home, , order] = p.screens;
  assert.deepEqual(p.saved.map((t) => t.name), ['things', 'orders']);
  assert.equal(listTable(p, home.items[1]).name, 'orders'); assert.equal(order.items[0].from, 'things');
  assert.deepEqual(planGaps(p), []);
  assert.match(starterText(p), /dropdown; shows: things; field: "name"/);
  assert.deepEqual(planGaps(readPlan(SHOP.replace('Choose Mug', 'Choose Fridge'))), ['“Order a mug” gets stuck at “Choose Fridge in Thing”: Thing has no Fridge.']);
});

test('a tap goes with the list it’s in, and an answer is told from a remark', () => {
  const p = readPlan(SHOP), see = p.uses.flatMap((u) => u.steps).filter((s) => /^See/.test(s.text));
  assert.deepEqual([see[0].op, see[0].value, see[0].name], ['see', '$3.50', 'Total']); assert.ok(!see[1].op);
  const { works, stops } = planHowto(p, starter(p));
  assert.deepEqual(works, ['Look at a late one']); assert.deepEqual(stops.map((s) => s.step), ['See Total of $3.50']);
});

test('answers with money, long decimals and two parts are found in the finished app', () => {
  const text = (words) => `# App X\n\n- event text: 3\n- size: phone\n- table costs: name, cost (number)\n\n  | name | cost |\n  | --- | --- |\n  | Espresso | 0.7200000001 |\n\n# Screen One\n\n- CostText: text "${words}"\n- CostCards: cards; shows: costs; titleField: "name"; bodyField: "cost"\n`;
  const p = readPlan('# Plan X\n## Screen One\n- Words Cost\n- List costs: name, cost\n## Saved\n- costs: name, cost\n  - Espresso, 0.72\n## How people use it\n- Look\n  - See $0.72 in Cost\n  - See 40% and Too dear in Cost\n  - See Espresso and $0.72 in costs\n');
  assert.deepEqual(planHowto(p, app(text('Cost: 40%. Too dear'))).stops, []);
  assert.equal(planHowto(p, app(text('Cost: 40%'))).stops.length, 1);
});

test('a job that isn’t finished is one line in what’s left, by name', () => {
  const p = plan('cafe-sol'), { jobs } = planJobs(p, starter(p));
  assert.equal(jobs.length, 3); assert.ok(jobs.every((j) => !j.done && j.name));
});

// What 32 trial plans and six finished apps showed (29 Dec 2026)
const WASH = `# Plan Wash
## What it does for you
- Share check: says how much of the price each item costs. 1 of 4 is 25%
## Screen Today
- List Share check: item, share
- List Running low: item, left
- Tap an item: goes to Item
- Button Order: goes to Order
## Screen Item
- Box Item
- Box Time: time
- List lines: item, part, amount
- Tap a line: removes from recipe
- Button Save: saves to stock, goes to Today
- Button Delete: removes from stock and recipe, goes to Today
- Button Add: saves to recipe
## Screen Order
- Choice Supplier: from stock
- Choice Who
- Button Back: goes to Today
## Saved
- recipe: item, part, amount
  - Soap, Oil, 2
  - Soap, Salt, 1
- stock: item, time, supplier
  - Soap, (empty), Glow Co
  - Mug, 09:00, Glow Co
- staff: name
  - Mia
## How people use it
- Open one
  - Tap Mug
  - Type 10:00 in Time
- Order
  - Press Order
  - Choose Glow Co in Supplier
  - Choose Mia in Who
`;

test('Item and Time keep their names, and a starter from before 2.68.0 still counts', () => {
  const p = readPlan(WASH), text = starterText(p), project = starter(p);
  assert.deepEqual(project.screens.map((s) => s.name), ['Today', 'Item', 'Order']); assert.match(text, /- table stock: item, time, supplier/);
  const old = app(text.replace('# Screen Item\n', '# Screen Item2\n').replace(/Go to Item\n/g, 'Go to Item2\n').replace('stock: item, time', 'stock: item2, time2').replace('| item | time | supplier', '| item2 | time2 | supplier'));
  for (const x of [project, old]) assert.deepEqual(checkPlan(p, x).missing.filter((m) => !/saves to|removes from/.test(m)), []);
  assert.equal(checkPlan(p, app(text.replace('# Screen Order\n', '# Screen Order2\n').replace('Go to Order\n', 'Go to Order2\n'))).missing[0], 'The Order screen');
});

test('a blank example is blank, and a formula can use a column called item', () => {
  const p = readPlan(WASH); assert.deepEqual(p.saved[1].rows[0], ['Soap', '', 'Glow Co']);
  const r = readEventText(starterText(p).replace('## OrderButton clicked\n', '## OrderButton clicked\n### For each row in stock\n- TodayHeading.text = "{row.item} {row.time}"\n### Always\n'));
  assert.deepEqual(r.errors, []);
});

test('lists and choices find what they show, and one tap line is for both lists before it', () => {
  const p = readPlan(WASH), [today, item, order] = p.screens, text = starterText(p);
  assert.deepEqual(today.items.filter((i) => i.kind === 'list').map((i) => listTable(p, i).name), ['stock', 'stock']);
  assert.equal(listTable(p, item.items[2]).name, 'recipe'); assert.deepEqual(item.items.find((i) => i.name === 'Delete').remove, ['stock', 'recipe']);
  assert.match(text, /## ShareCheckCards\.item clicked\n- Go to Item\n## RunningLowCards\.item clicked\n- Go to Item\n/);
  assert.match(text, /dropdown; options: "Glow Co"/); assert.deepEqual([order.items[1].from, order.items[1].column], ['staff', 0]);
  assert.deepEqual(planGaps(p).filter((g) => !/staff/.test(g)), []); assert.deepEqual(planHowto(p, starter(p)).stops, []);
});

test('a tap finds the row that fits best, and tomorrow is a date', () => {
  const p = readPlan('# Plan X\n## Screen Pay\n- List staff: name, rate\n- Tap a person: goes to Person\n- List shifts: name, date\n- Tap a shift: goes to Shift\n## Screen Person\n- Words Name\n- Button Back: goes to Pay\n## Screen Shift\n- Box Finish: date\n- Button Back: goes to Pay\n## Saved\n- staff: name, rate\n  - Mia, 28\n- shifts: name, date\n  - Ben, 2026-12-21\n  - Mia, 2026-12-22\n## How people use it\n- Fix a time\n  - Tap Mia 2026-12-22\n  - Type tomorrow in Finish\n');
  assert.deepEqual(planGaps(p).filter((g) => /stuck/.test(g)), []); const { script, stops } = planHowto(p, starter(p));
  assert.deepEqual(stops, []); assert.match(script, /Click ShiftsCards row 1/);
});

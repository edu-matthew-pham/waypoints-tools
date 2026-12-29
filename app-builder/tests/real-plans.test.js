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

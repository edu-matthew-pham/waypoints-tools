// Unit tests for declarative filters on Cards and Tables (plans/filters-plan.md):
// lists: (and backwards-compatible shows:), maker where filters, control filters:, search on Cards,
// look: buttons on Tick list, Clear all, rename safety, and error reporting.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';
import { renameObject } from '../src/core/rename.js';
import { addFilterControl, removeFilterControls, rulesToWhere, whereToRules } from '../src/core/row-filters.js';

const APP = `# App Tool Hire

- event text: 3
- table hires: tool, type, customer, dueBack, status, daysLate (number)

  | tool | type | customer | dueBack | status | daysLate |
  |---|---|---|---|---|---|
  | Extension ladder | Ladders | Priya | 2026-12-28 | Out | 3 |
  | Floor sander | Power tools | Tom | 2027-01-02 | Out | 0 |
  | Hedge trimmer | Garden | Sam | 2026-12-30 | Out | 1 |
  | Step ladder | Ladders | Mei | 2027-01-04 | Out | 0 |
  | Circular saw | Power tools | Mei | 2026-12-20 | Returned | 0 |

---

# Screen Hires

- TypeButtons: tick list; x: 16; y: 16; width: 340; height: 60; label: "Type"; look: buttons; filters: "HiresCards.type"
- CustomerPicker: dropdown; x: 16; y: 84; width: 220; height: 66; label: "Customer"; filters: "HiresCards.customer"
- DueFrom: text input; x: 16; y: 158; width: 160; height: 66; label: "Due from"; takes: "date"; filters: "HiresCards.dueBack >="
- DueTo: text input; x: 186; y: 158; width: 160; height: 66; label: "Due to"; takes: "date"; filters: "HiresCards.dueBack <="
- HiresCards: cards; x: 16; y: 234; width: 340; height: 320; lists: hires where row.status != "Returned"; search: yes
`;

test('lists: with where, filters:, look: buttons, and search: yes on Cards round-trip cleanly', () => {
  const res = readEventText(APP);
  assert.deepEqual(res.errors, []);
  assert.deepEqual(res.notes, []);

  const printed = eventText(res.project);
  assert.match(printed, /HiresCards: cards;.*lists: hires where row\.status != "Returned"/);
  assert.match(printed, /HiresCards: cards;.*search: yes/);
  assert.match(printed, /TypeButtons: tick list;.*look: buttons/);
  assert.match(printed, /TypeButtons: tick list;.*filters: "HiresCards\.type"/);
  assert.match(printed, /DueFrom: text input;.*filters: "HiresCards\.dueBack >="/);

  // Older shows: still reads identically (with or without where)
  const legacy = readEventText(APP.replace('lists: hires where', 'shows: hires where'));
  assert.deepEqual(legacy.errors, []);
  const cards = legacy.project.screens[0].objects.find((o) => o.name === 'HiresCards').instances[0];
  assert.equal(cards.source, 'hires');
  assert.equal(cards.where, 'row.status != "Returned"');
});

test('runtime applies maker where, auto-populates choices, combines OR within a control and AND across controls + search, and clears all', () => {
  const { project, errors } = readEventText(APP);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project);
  rt.start();

  const cards = rt.instancesOf('HiresCards')[0];
  const typeBtns = rt.instancesOf('TypeButtons')[0];
  const custPick = rt.instancesOf('CustomerPicker')[0];
  const dueFrom = rt.instancesOf('DueFrom')[0];
  const dueTo = rt.instancesOf('DueTo')[0];

  // Maker where excludes Returned (Circular saw), leaving 4 of 5 rows
  assert.equal(rt.viewItems(cards).length, 4);
  assert.equal(rt.listExtras(cards).total, 4);
  assert.equal(rt.listExtras(cards).hasFilters, true);
  assert.equal(rt.listExtras(cards).filtering, false);

  // Choices come only from rows passing `where`
  assert.deepEqual(rt.optionsOf(typeBtns), ['Garden', 'Ladders', 'Power tools']);
  assert.deepEqual(rt.optionsOf(custPick), ['Mei', 'Priya', 'Sam', 'Tom']);

  // OR inside one Tick list: Ladders OR Garden -> 3 rows
  rt.userChange(typeBtns.id, { option: 'Ladders', on: true });
  assert.equal(rt.viewItems(cards).length, 2);
  rt.userChange(typeBtns.id, { option: 'Garden', on: true });
  assert.equal(rt.viewItems(cards).length, 3);
  assert.equal(rt.listExtras(cards).filtering, true);
  assert.equal(rt.listExtras(cards).total, 4); // denominator stays at maker's `where` count

  // AND with Dropdown (Priya) -> 1 row (Extension ladder)
  rt.userChange(custPick.id, 'Priya');
  assert.deepEqual(rt.viewItems(cards).map((r) => r.tool), ['Extension ladder']);

  // Clear all resets dropdown, tick list, range inputs, and search
  rt.userChange(cards.id, { clearFilters: true });
  assert.equal(rt.viewItems(cards).length, 4);
  assert.equal(rt.listExtras(cards).filtering, false);
  assert.deepEqual(typeBtns.props.chosen, []);
  assert.equal(custPick.props.value, '');

  // Date range inputs (>= and <=) + search on Cards combine with AND
  rt.userChange(dueFrom.id, '2026-12-29');
  rt.userChange(dueTo.id, '2027-01-03');
  assert.deepEqual(rt.viewItems(cards).map((r) => r.tool), ['Floor sander', 'Hedge trimmer']);

  rt.userChange(cards.id, { find: 'sander' });
  assert.deepEqual(rt.viewItems(cards).map((r) => r.tool), ['Floor sander']);
  assert.equal(rt.listExtras(cards).total, 4);
});

test('whereToRules and rulesToWhere round-trip simple conditions and return null for custom formulas', () => {
  const parsed = whereToRules('row.status != "Returned" and row.daysLate > 0');
  assert.deepEqual(parsed, {
    join: 'and',
    rules: [
      { column: 'status', op: '!=', value: 'Returned' },
      { column: 'daysLate', op: '>', value: '0' },
    ],
  });
  assert.equal(rulesToWhere(parsed.rules, parsed.join, { status: 'text', daysLate: 'number' }), 'row.status != "Returned" and row.daysLate > 0');

  const contains = whereToRules('contains(row.tool, "ladder") or row.dueBack == ""');
  assert.deepEqual(contains, {
    join: 'or',
    rules: [
      { column: 'tool', op: 'contains', value: 'ladder' },
      { column: 'dueBack', op: 'empty', value: '' },
    ],
  });

  // Mixed and/or is too custom -> null so Design shows formula box instead of losing it
  assert.equal(whereToRules('row.a == "1" and row.b == "2" or row.c == "3"'), null);
});

test('renaming Cards updates filters: on its controls, and add/removeFilterControls works cleanly', () => {
  const { project } = readEventText(APP);
  const sc = project.screens[0];
  renameObject(sc, 'HiresCards', 'ActiveHires', project);
  const typeBtns = sc.objects.find((o) => o.name === 'TypeButtons').instances[0];
  assert.equal(typeBtns.filters, 'ActiveHires.type');

  const targetObj = sc.objects.find((o) => o.name === 'ActiveHires');
  removeFilterControls(sc, 'ActiveHires', 'type');
  assert.equal(sc.objects.some((o) => o.name === 'TypeButtons'), false);

  addFilterControl(project, sc, targetObj, targetObj.instances[0], 'type', 'text', 'buttons', 'Type');
  const added = sc.objects.find((o) => o.instances[0]?.filters === 'ActiveHires.type');
  assert.ok(added);
  assert.equal(added.kind, 'ticklist');
  assert.equal(added.instances[0].look, 'buttons');
});

test('invalid where and filters: specs report clear errors', () => {
  const badWhere = readEventText(APP.replace('row.status != "Returned"', 'row.status =='));
  assert.ok(badWhere.errors.some((e) => /where filter/i.test(e.message)));

  const badTarget = readEventText(APP.replace('HiresCards.type', 'MissingCards.type'));
  assert.ok(badTarget.errors.some((e) => /No Cards or Table called "MissingCards"/i.test(e.message)));

  const badCol = readEventText(APP.replace('HiresCards.type', 'HiresCards.nonexistent'));
  assert.ok(badCol.errors.some((e) => /no column called "nonexistent"/i.test(e.message)));
});

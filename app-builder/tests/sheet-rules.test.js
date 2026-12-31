// Unit tests for Stage 2: Rules section model, cross-links, removeRule, and "How it works" plain-English translator.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventCrossLinks, howItWorks, removeRule, rulesFor, sayBehaviour, sayEventLine, sayFormula } from '../src/core/sheet-rules.js';

const APP = `# App Tool Hire

- event text: 3
- variable feePerDay = 15
- table hires: tool, status, daysLate (number), lateFee (number, computed)
  - computed lateFee = daysLate * feePerDay

  | tool | status | daysLate |
  |---|---|---|
  | Extension ladder | Out | 3 |
  | Circular saw | Returned | 0 |

- computed totalFees = sum(hires, "lateFee")

---

# Screen Hires

- TotalText: text "Total fees: {asMoney(totalFees)}"; x: 16; y: 16; width: 320; height: 32
- StatusButtons: tick list; x: 16; y: 56; width: 320; height: 60; label: "Status"; look: buttons; filters: "HiresCards.status"
- HiresCards: cards; x: 16; y: 124; width: 340; height: 260; lists: hires where row.status != "Returned"; search: yes
  - behaviour OpensForm; screen: Hire
- ToolBox: text input; x: 16; y: 400; width: 220; height: 66; label: "Tool"; savesTo: "hires.tool"
  - behaviour MustBeFilledIn; message: "Name the tool"
- SaveButton: button "Save"; x: 16; y: 480; width: 140; height: 44
  - behaviour SavesForm; table: hires; then: Hires; adds: yes

// Tell people when they save.
## SaveButton clicked
- Toast "Saved!"

---

# Screen Hire

- BackBtn: button "Back"; x: 16; y: 16; width: 100; height: 44

## BackBtn clicked
- Go to Hires
`;

test('rulesFor collects computed values, where filters, filter controls, live texts, MustBeFilledIn, and behaviours', () => {
  const { project, errors } = readEventText(APP);
  assert.deepEqual(errors, []);

  const rules = rulesFor(project, project.screens[0]);
  const kinds = rules.map((r) => `${r.group}:${r.kind}`);
  assert.ok(kinds.includes('Computed values:comp-var'));
  assert.ok(kinds.includes('Computed values:comp-col'));
  assert.ok(kinds.includes('On the screen:where'));
  assert.ok(kinds.includes('On the screen:filter-ctrl'));
  assert.ok(kinds.includes('On the screen:live-text'));
  assert.ok(kinds.includes('Must be true:behaviour'));
  assert.ok(kinds.includes('Behaviours:behaviour'));

  const whereRule = rules.find((r) => r.kind === 'where');
  assert.match(whereRule.sentence, /HiresCards lists rows from the table hires where the column status is not “Returned”/);
  assert.match(whereRule.eventsText, /Filter HiresCards by "status"/);

  const liveRule = rules.find((r) => r.kind === 'live-text');
  assert.match(liveRule.sentence, /TotalText displays “Total fees: \[the variable total fees as money\]”/);
});

test('eventCrossLinks connects objects that have both a rule and a custom event', () => {
  const { project } = readEventText(APP);
  const sc = project.screens[0];
  const rules = rulesFor(project, sc);
  const links = eventCrossLinks(rules, sc.events, sc.objects.map((o) => o.name));

  assert.equal(links.eventsForObject.get('SaveButton')?.length, 1);
  assert.equal(links.eventsForObject.has('ToolBox'), false);
  const evId = links.eventsForObject.get('SaveButton')[0];
  assert.ok(links.rulesForEvent.get(evId)?.some((x) => x.objName === 'SaveButton'));
});

test('howItWorks builds deterministic plain-English summary and markdown for AI chat', () => {
  const { project } = readEventText(APP);
  const doc = howItWorks(project);
  assert.ok(doc.rules.length >= 6);
  assert.equal(doc.sections.length, 2);
  assert.match(doc.markdown, /# How Tool Hire works/);
  assert.match(doc.markdown, /## Rules/);
  assert.match(doc.markdown, /## Events/);
  assert.match(doc.markdown, /When SaveButton is tapped/);
  assert.match(doc.markdown, /Go to the screen Hires/);
});

test('sayFormula, sayBehaviour, and sayEventLine translate common patterns cleanly', () => {
  const { project } = readEventText(APP);
  assert.equal(sayFormula('daysLate * feePerDay', project), 'the column days late times the variable fee per day');
  assert.equal(sayFormula('row.status != "Returned"', project, true), 'the column status is not “Returned”');
  assert.match(sayBehaviour({ id: 'mustBeFilledIn', message: 'Required' }, 'ToolBox'), /ToolBox must be filled in\. If not, it says “Required”/);
  assert.equal(sayEventLine('## SaveButton clicked', project), 'When SaveButton is tapped');
  assert.equal(sayEventLine('- Go to Hire', project), 'Go to the screen Hire');
});

test('removeRule edits the live project directly for where, filter-ctrl, and behaviour rules', () => {
  const { project } = readEventText(APP);
  const sc = project.screens[0];
  const rules = rulesFor(project, sc);

  assert.equal(removeRule(project, rules.find((r) => r.kind === 'where')), true);
  assert.equal(sc.objects.find((o) => o.name === 'HiresCards').instances[0].where, undefined);

  assert.equal(removeRule(project, rules.find((r) => r.kind === 'filter-ctrl')), true);
  assert.equal(sc.objects.find((o) => o.name === 'StatusButtons').instances[0].filters, undefined);

  assert.equal(removeRule(project, rules.find((r) => r.behaviour?.id === 'mustBeFilledIn')), true);
  assert.equal(sc.objects.find((o) => o.name === 'ToolBox').behaviours.length, 0);
});

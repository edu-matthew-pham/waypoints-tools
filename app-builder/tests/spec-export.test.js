// Unit tests for src/core/spec-export.js (ROADMAP §17)
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAppSpec, buildHandoffPrompt, buildMermaidFlow, HANDOFF_STACKS } from '../src/core/spec-export.js';
import { readEventText } from '../src/core/event-text-read.js';
import { screenMap } from '../src/core/map.js';

const SAMPLE_MD = `# App Expense Tracker

- size: phone
- theme: dark
- extension charts
- variable budget = 100 (remembered)
- table Expenses: item, amount (number) (remembered)

  | item | amount |
  |---|---|
  | Coffee | 5 |

---

# Screen Home

- GoStats: button "Stats"; x: 20; y: 20; width: 140; height: 44

## GoStats clicked
- Go to Stats

---

# Screen Stats

- BackBtn: button "Back"; x: 20; y: 20; width: 140; height: 44

## BackBtn clicked
- Go to Home
`;

test('buildMermaidFlow renders valid flowchart LR with transitions', () => {
  const { project, errors } = readEventText(SAMPLE_MD);
  assert.equal(errors.length, 0);
  const flow = buildMermaidFlow(screenMap(project));
  assert.match(flow, /^flowchart LR/m);
  assert.match(flow, /S1\["Home \(Start\)"\]/);
  assert.match(flow, /S2\["Stats"\]/);
  assert.match(flow, /S1 -->\|".*"\| S2/);
  assert.match(flow, /S2 -->\|".*"\| S1/);
});

test('buildAppSpec includes overview, Mermaid flow, data model, Event Text and Embed HTML', () => {
  const { project, errors } = readEventText(SAMPLE_MD);
  assert.equal(errors.length, 0);
  project.pages = [{ name: 'Sim', data: 'media:abc' }];
  const spec = buildAppSpec(project, { embedHtml: { Sim: '<div>Hello Sim</div>' } });

  assert.match(spec, /# Expense Tracker — App Spec/);
  assert.match(spec, /Phone \(390 × 700 px\)/);
  assert.match(spec, /Charts \(`charts`\)/);
  assert.match(spec, /```mermaid/);
  assert.match(spec, /\*\*Table `Expenses`\*\*/);
  assert.match(spec, /\*\*Variable `budget`\*\*/);
  assert.match(spec, /# App Expense Tracker/);
  assert.match(spec, /### Embed page: `Sim`/);
  assert.match(spec, /<div>Hello Sim<\/div>/);
});

test('buildHandoffPrompt wraps spec for each target stack and returns plain spec for brief', () => {
  const { project } = readEventText(SAMPLE_MD);
  for (const s of HANDOFF_STACKS) {
    const out = buildHandoffPrompt(project, { stack: s.id });
    assert.match(out, /# Expense Tracker — App Spec/);
    if (s.id === 'brief') assert.doesNotMatch(out, /^Implement the following prototyped app/);
    else assert.match(out, new RegExp(`Implement the following prototyped app in \\*\\*${s.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\*\\*`));
  }
});

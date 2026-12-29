// "Missing from App Builder:" under a plan and under a finished app (core/idea-check.js): asked for, and never read as part of either.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCreatePrompt, extractEmbedBlocks } from '../src/core/ai-prompt.js';
import { buildPlanPrompt, planIn, readPlan } from '../src/core/app-plan.js';
import { planNotes } from '../src/core/idea-check.js';
import { readEventText } from '../src/core/event-text-read.js';
import { readApp } from '../../site-builder/src/app-ai-bundle.js';

const APP = '# App Tins\n\n- event text: 3\n- size: phone\n\n# Screen Home\n\n- AddButton: button "Add"\n\n## AddButton clicked\n- Go to Home\n';
const LIST = 'Missing from App Builder:\n- A star rating. I used a slider instead.\n- # App Other needed a barcode printer\n- Go to Nowhere, a screen it hasn\'t got\n';

test('both prompts ask for the list', () => {
  for (const said of [buildCreatePrompt({ goal: 'x' }), buildCreatePrompt({ goal: 'x', currentProject: readEventText(APP).project }), buildPlanPrompt({ goal: 'x', notes: planNotes({}) })]) assert.match(said, /Missing from App Builder:/);
  assert.match(buildPlanPrompt({}), /ask me what the app is for/);
});

test('the list never changes the app that is read, with code marks or without, here and in Site Builder', () => {
  const wanted = readEventText(APP).project.screens[0].objects.map((o) => o.name);
  for (const heading of ['', '**', '## ']) for (const app of ['```markdown\n' + APP + '```\n', APP]) {
    const reply = `- It adds tins.\n\n${app}\n${heading}${LIST}`, from = app === APP ? reply.slice(reply.indexOf('# App')) : reply;
    const r = readEventText(extractEmbedBlocks(from).text); assert.deepEqual(r.errors, []); assert.deepEqual(r.project.screens[0].objects.map((o) => o.name), wanted);
    const s = readApp(reply); assert.deepEqual(s.errors, []); assert.equal(s.project.name, 'Tins');
  }
});

test('nor the plan', () => {
  const plan = '# Plan Tins\n## Screen Home\n- List tins: name\n## Saved\n- tins: name\n  - Beans\n## How people use it\n- Look\n  - Tap Beans\n';
  for (const reply of ['```text\n' + plan + '```\n' + LIST, plan + '\n' + LIST + 'What would you change?']) assert.deepEqual(readPlan(planIn(reply)), readPlan(plan));
});

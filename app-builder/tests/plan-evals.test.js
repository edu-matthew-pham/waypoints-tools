// Guards the Plan it first eval grader (tests/evals/plans/run.mjs) with saved replies from real AI chats. No AI is called.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES, firstPrompt, secondPrompt, appPrompt, gradePlan, gradeApp, gradeFolder } from './evals/plans/run.mjs';
import { readPlan, starterText } from '../src/core/app-plan.js';

const REPLIES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'evals/plans/replies');
const wrong = (g) => g.checks.filter((k) => !k.ok).map((k) => k.id);
const find = (id) => CASES.find((c) => c.id === id);

test('every idea makes its prompts, and its patterns can be read', () => {
  assert.equal(new Set(CASES.map((c) => c.id)).size, CASES.length);
  for (const c of CASES) {
    assert.ok(firstPrompt(c).includes(c.goal), c.id);
    assert.ok(secondPrompt(c, 'Who is it for?').endsWith(`${c.answers}\n</person>`), c.id);
    assert.ok(['clear', 'vague', 'list'].includes(c.kind) && c.maxScreens > 0 && Array.isArray(c.values), c.id);
    for (const p of [c.warning, c.missing, ...(c.says || []).map((s) => s.match)]) if (p) assert.doesNotThrow(() => new RegExp(p, 'i'), c.id);
  }
});

test('the first two real plans: one is fine, the other has the four faults a person found', () => {
  const [sol] = gradeFolder(path.join(REPLIES, 'first-sol')), [instant] = gradeFolder(path.join(REPLIES, 'first-instant'));
  assert.deepEqual(wrong(sol.first), []);
  assert.deepEqual(wrong(instant.first), ['few screens', 'tries its warning', 'changes are kept', 'no late corrections']);
});

const ROOMS = (price, room = 'Loft') => `Here it is.\n\n\`\`\`text\n# Plan Rooms\n## What it does for you\n- Best room: the cheapest that fits\n## Screen Ask\n- Box People: number\n- Words Best room\n## How people use it\n- Find a room\n  - Type 20 in People\n  - See ${room} in Best room\n  - See ${price} in Best room\n  - Type 80 in People\n  - See No room is big enough in Best room\n\`\`\`\n\nMissing from App Builder:\nnothing\n`;
test('answers worked out by hand are looked for in the steps, however they are written', () => {
  const c = find('room-hire');
  assert.deepEqual(wrong(gradePlan(c, ROOMS('$165.00'))), []);
  assert.deepEqual(wrong(gradePlan(c, ROOMS('$1165'))), ['uses my numbers', 'steps try my numbers']);
  assert.deepEqual(wrong(gradePlan(c, ROOMS('$165', 'Hall'))), ['right suggestion']);
  assert.deepEqual(wrong(gradePlan(c, `${ROOMS('$165')}\n\`\`\`mermaid\nflowchart LR\n\`\`\`\n`)), []); // a flow chart under it
  assert.deepEqual(wrong(gradePlan(c, ROOMS('$165').replace('# Plan Rooms', '# Rooms'))), ['says # Plan']);
  assert.deepEqual(wrong(gradePlan(find('trainer-vague'), 'What would you like taken off your hands?')), []);
});

test('a starter app with no logic yet reads and runs, but fails what the plan says it does', () => {
  const [sol] = gradeFolder(path.join(REPLIES, 'first-sol')), app = starterText(readPlan(sol.plan), { device: 'web' });
  assert.deepEqual(wrong(gradeApp(sol.plan, '```markdown\n' + app + '\n```')), ['all of the plan', 'steps give the answers']);
  assert.ok(appPrompt(find('cafe-own-numbers'), '```text\n' + sol.plan + '\n```').includes('# Plan Café Menu Costing'));
});

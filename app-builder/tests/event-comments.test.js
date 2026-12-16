import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSheet } from '../src/core/catalog.js';
import { eventText, sheetEventText } from '../src/core/event-text.js';
import { readEventText, readSheetEventText } from '../src/core/event-text-read.js';
import { Runtime } from '../src/core/runtime.js';
import { buildAppSpec } from '../src/core/spec-export.js';
import { sheetText } from '../src/core/sheet-text.js';

const source = `# App Counter
- variable Score = 0
- variable Result = 0

# All screens
// Initialise the score once.
## Screen starts
- Score = 1

# Function Award()
// Keep the score update in one place.
- Score += 2

# Screen Home
- AddBtn: button "Add"
// Use the shared scoring rule from the button.
## AddBtn clicked
- Award()

// Show the right status for the current score.
## Score >= 3
- Result = 1
// Use the fallback before anything is added.
## Else
- Result = 0
`;

test('standalone comments survive project and individual sheet Event Text round trips', () => {
  const { project, errors } = readEventText(source);
  assert.deepEqual(errors, []);
  const printed = eventText(project);
  const restored = readEventText(printed);
  assert.deepEqual(restored.errors, []);
  assert.equal(eventText(restored.project), printed);
  const targets = [
    [{ all: true }, project.allScreens.events],
    [{ fn: project.functions[0] }, project.functions[0].events],
    [{ screen: project.screens[0] }, project.screens[0].events],
  ];
  for (const [target, original] of targets) {
    const sheet = readSheetEventText(project, target, sheetEventText(project, target));
    assert.deepEqual(sheet.errors, []);
    assert.deepEqual(sheet.events.map((row) => row.comment), original.map((row) => row.comment));
  }
  assert.match(buildAppSpec(project), /^#### Keep the score update in one place\.$/m);
  assert.equal(sheetText(project), sheetText(readEventText(source.replace(/^\/\/.*\n/gm, '')).project));
});

test('comments do not run or break Else chains', () => {
  const { project } = readEventText(source);
  const screen = project.screens[0];
  assert.deepEqual(validateSheet(screen.events), []);
  const fired = [];
  const runtime = new Runtime(project, { onEventRan: (id) => fired.push(id) });
  runtime.start();
  runtime.tick();
  assert.equal(runtime.getVar('Result'), 0);
  runtime.click(runtime.instancesOf('AddBtn')[0].id);
  runtime.tick();
  assert.equal(runtime.getVar('Score'), 3);
  assert.equal(runtime.getVar('Result'), 1);
  assert.deepEqual(runtime.errors, []);
  for (const row of [...project.allScreens.events, ...project.functions[0].events, ...screen.events]) {
    if (row.comment) assert.ok(!fired.includes(row.id));
  }
});

test('a comment cannot satisfy the requirement for an event above Else or cause ticking', () => {
  const commentary = '# Screen Home\n// Leave this for later.\n';
  const { project } = readEventText(commentary);
  const runtime = new Runtime(project);
  runtime.start();
  assert.equal(runtime.needsTick, false);
  assert.match(readEventText(commentary + '## Else').errors[0].message, /Else needs an event above/);
});

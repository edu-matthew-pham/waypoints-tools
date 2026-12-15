import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, addObject, checkProject } from '../src/core/project.js';
import { sheetEventText } from '../src/core/event-text.js';
import { readSheetEventText } from '../src/core/event-text-read.js';

test('readSheetEventText parses a single screen sheet and reports errors cleanly', () => {
  const p = checkProject(newProject('EditTest'));
  p.variables.push({ name: 'Score', value: 0 });
  const s = p.screens[0];
  const btn = addObject(s, 'button').obj; btn.name = 'AddBtn';
  const msg = addObject(s, 'text').obj; msg.name = 'Msg';

  const txt = '# Screen Home\n\n## AddBtn clicked\n- Score += 5\n- Msg.text = "Score: {Score}"\n';
  const r = readSheetEventText(p, { screen: s }, txt);
  assert.deepEqual(r.errors, []);
  assert.equal(r.events.length, 1);
  assert.equal(r.events[0].actions.length, 2);

  s.events = r.events;
  assert.equal(sheetEventText(p, { screen: s }), txt);

  // typo produces a line-numbered error with "Did you mean"
  const bad = readSheetEventText(p, { screen: s }, '# Screen Home\n\n## AddBtn clicked\n- Scroe += 1\n');
  assert.equal(bad.errors.length, 1);
  assert.equal(bad.errors[0].line, 4);
  assert.match(bad.errors[0].message, /Did you mean Score/);
});

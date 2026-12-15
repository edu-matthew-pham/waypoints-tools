import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, addObject, newEvent, checkProject } from '../src/core/project.js';
import { dropdownOptions } from '../src/core/components.js';
import { Runtime } from '../src/core/runtime.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { LEVELS } from '../src/edu/features.js';

test('Dropdown: user choice fires onChosen, setChoice updates value, and works from Level 2', () => {
  assert.ok(LEVELS[2].kinds.includes('dropdown'));
  assert.ok(LEVELS[2].cond.includes('onChosen'));
  assert.ok(LEVELS[2].act.includes('setChoice'));

  const p = checkProject(newProject('Moods'));
  p.theme = 'dark';
  const s = p.screens[0];
  const dd = addObject(s, 'dropdown').obj;
  dd.name = 'Mood';
  dd.instances[0].options = 'Calm, Happy, Excited';
  dd.instances[0].value = 'Calm';
  const msg = addObject(s, 'text').obj;
  msg.name = 'Msg';
  const btn = addObject(s, 'button').obj;
  btn.name = 'Reset';

  s.events.push(
    newEvent({ conds: [{ type: 'onChosen', target: 'Mood' }], actions: [{ type: 'setText', target: 'Msg', value: '"Feeling {Mood.value}"' }] }),
    newEvent({ conds: [{ type: 'onClicked', target: 'Reset' }], actions: [{ type: 'setChoice', target: 'Mood', value: '"Calm"' }] }),
  );

  const rt = new Runtime(p, {});
  rt.start();
  const ddInst = rt.instancesOf('Mood')[0];
  const msgInst = rt.instancesOf('Msg')[0];
  const btnInst = rt.instancesOf('Reset')[0];

  assert.equal(ddInst.props.value, 'Calm');
  rt.userChange(ddInst.id, 'Happy');
  assert.equal(ddInst.props.value, 'Happy');
  assert.equal(msgInst.props.text, 'Feeling Happy');

  rt.click(btnInst.id);
  assert.equal(ddInst.props.value, 'Calm');
  assert.deepEqual(rt.errors, []);
});

test('dropdownOptions supports comma-separated options and a bound List', () => {
  assert.deepEqual(dropdownOptions({ options: ' A , B , , C ' }), ['A', 'B', 'C']);
  assert.deepEqual(dropdownOptions({ options: 'X', source: 'Choices' }, ['One', 'Two']), ['One', 'Two']);
});

test('Dropdown and project theme round-trip through event text', () => {
  const p = checkProject(newProject('Themed'));
  p.theme = 'warm';
  const s = p.screens[0];
  const dd = addObject(s, 'dropdown').obj;
  dd.name = 'Scale';
  dd.instances[0].options = 'Major, Minor, Pentatonic';
  dd.instances[0].value = 'Major';
  s.events.push(
    newEvent({ conds: [{ type: 'onChosen', target: 'Scale' }], actions: [{ type: 'setChoice', target: 'Scale', value: '"Minor"' }] }),
  );

  const txt = eventText(p);
  assert.match(txt, /^- theme: warm$/m);
  assert.match(txt, /Scale: dropdown/);
  assert.match(txt, /## Scale changed/);
  assert.match(txt, /- Scale\.value = "Minor"/);

  const back = readEventText(txt);
  assert.deepEqual(back.errors, []);
  assert.equal(back.project.theme, 'warm');
  assert.equal(eventText(back.project), txt);
});

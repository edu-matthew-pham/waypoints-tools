import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';
import { renameObject, renameGroup } from '../src/core/rename.js';

const APP_TEXT = `# App Group test
- group DrumButtons = [Kick, Snare]
- group Controls = [LoopOn, Tempo]
- variable lastHit = ""

# Screen Main
- Kick: button "Kick"; x: 10; y: 10
- Snare: button "Snare"; x: 10; y: 70
- LoopOn: toggle "Loop"; x: 10; y: 140
- Tempo: slider; x: 10; y: 200
- Status: text ""; x: 10; y: 260
- HideControls: button "Hide"; x: 10; y: 310
- PaintAll: button "Paint"; x: 10; y: 360
- DestroyOne: button "Kill"; x: 10; y: 410

## DrumButtons clicked
- lastHit = DrumButtons.text
- Status.text = DrumButtons.text
- DrumButtons.colour = "#ef4444"

## HideControls clicked
- Hide Controls

## PaintAll clicked
- DrumButtons.colour = "#3b82f6"
`;

test('Object Groups: Event Text parses and round-trips cleanly', () => {
  const r = readEventText(APP_TEXT);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.project.groups, [
    { name: 'DrumButtons', members: ['Kick', 'Snare'] },
    { name: 'Controls', members: ['LoopOn', 'Tempo'] },
  ]);
  const printed = eventText(r.project);
  assert.match(printed, /- group DrumButtons = \[Kick, Snare\]/);
  assert.match(printed, /## DrumButtons clicked/);
  const r2 = readEventText(printed);
  assert.deepEqual(r2.errors, []);
  assert.deepEqual(r2.project.groups, r.project.groups);
});

test('Object Groups: shared trigger picks only the clicked member, actions apply to whole group', () => {
  const { project, errors } = readEventText(APP_TEXT);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project);
  rt.start();

  const kick = rt.instancesOf('Kick')[0];
  const snare = rt.instancesOf('Snare')[0];
  const status = rt.instancesOf('Status')[0];
  const loopOn = rt.instancesOf('LoopOn')[0];
  const tempo = rt.instancesOf('Tempo')[0];

  // Clicking Snare triggers `DrumButtons clicked`, picks ONLY Snare
  rt.click(snare.id);
  assert.equal(rt.getVar('lastHit'), 'Snare');
  assert.equal(status.props.text, 'Snare');
  assert.equal(snare.props.color, '#ef4444');
  assert.notEqual(kick.props.color, '#ef4444');

  // Clicking PaintAll styles BOTH Kick and Snare via the group
  rt.click(rt.instancesOf('PaintAll')[0].id);
  assert.equal(kick.props.color, '#3b82f6');
  assert.equal(snare.props.color, '#3b82f6');

  // Clicking HideControls hides BOTH LoopOn (toggle) and Tempo (slider)
  assert.equal(loopOn.props.visible, true);
  assert.equal(tempo.props.visible, true);
  rt.click(rt.instancesOf('HideControls')[0].id);
  assert.equal(loopOn.props.visible, false);
  assert.equal(tempo.props.visible, false);
});

test('Object Groups: Destroy on a group removes picked member in trigger or all members outside', () => {
  const src = `# App Destroy group
- group Enemies = [BotA, BotB]

# Screen Main
- BotA: button "A"
- BotB: button "B"
- Nuke: button "Nuke"

## Enemies clicked
- Destroy Enemies

## Nuke clicked
- Destroy Enemies
`;
  const { project, errors } = readEventText(src);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project);
  rt.start();
  assert.equal(rt.instancesOf('BotA').length, 1);
  assert.equal(rt.instancesOf('BotB').length, 1);

  // Clicking BotA destroys only BotA
  rt.click(rt.instancesOf('BotA')[0].id);
  assert.equal(rt.instancesOf('BotA').length, 0);
  assert.equal(rt.instancesOf('BotB').length, 1);

  // Clicking Nuke destroys remaining members
  rt.click(rt.instancesOf('Nuke')[0].id);
  assert.equal(rt.instancesOf('BotB').length, 0);
});

test('Object Groups: renameObject and renameGroup keep groups and events in sync', () => {
  const { project } = readEventText(APP_TEXT);
  renameObject(project.screens[0], 'Kick', 'BassDrum', project);
  assert.deepEqual(project.groups[0].members, ['BassDrum', 'Snare']);

  renameGroup(project, 'DrumButtons', 'Pads');
  assert.equal(project.groups[0].name, 'Pads');
  const printed = eventText(project);
  assert.match(printed, /- group Pads = \[BassDrum, Snare\]/);
  assert.match(printed, /## Pads clicked/);
  assert.match(printed, /Status\.text = Pads\.text/);
});

test('Object Groups: kind-specific actions reject mixed groups whose members do not all match', () => {
  const bad = `# App Bad group
- group Mixed = [Btn, Sld]

# Screen Main
- Btn: button "Go"
- Sld: slider

## Btn clicked
- Clear Mixed
`;
  const r = readEventText(bad);
  assert.ok(r.errors.length > 0);
});

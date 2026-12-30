// A pop-up panel: a Container that opens over the screen, on its own and with a form in it (2.81.0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { checkProject } from '../src/core/project.js';
import { lookOver } from '../src/core/look-over.js';
import { renameObject } from '../src/core/rename.js';
import { eventsFor } from '../src/core/behaviour-events.js';
import { Runtime } from '../src/core/runtime.js';

const TEXT = `# App Hires
- size: phone
- table hires: tool, person

  | tool | person |
  |---|---|
  | Saw | Mary |
  | Drill | Sam |

# Screen Home

- HireTable: table; x: 16; y: 20; width: 350; height: 300; shows: hires
  - behaviour OpensForm; screen: HirePanel
- NewButton: button "New hire"; x: 16; y: 340; width: 160; height: 44
  - behaviour OpensForm; screen: HirePanel
- HelpButton: button "Help"; x: 200; y: 340; width: 160; height: 44
- OtherBox: text input; x: 16; y: 400; width: 350; height: 42
  - behaviour MustBeFilledIn
- HirePanel: container "Hire"; width: 340; popup: yes
- ToolBox: text input; height: 42; in: HirePanel; savesTo: "hires.tool"
  - behaviour MustBeFilledIn
- PersonBox: text input; height: 42; in: HirePanel; savesTo: "hires.person"
- SaveButton: button "Save"; height: 44; in: HirePanel
  - behaviour ChecksForm
  - behaviour SavesForm; table: hires
- RemoveButton: button "Remove"; height: 44; in: HirePanel
  - behaviour RemovesRow; table: hires
- HelpPanel: container "Help"; width: 300; height: 200; popup: yes
- HelpText: text "Tap a hire to change it."; height: 60; in: HelpPanel

## HelpButton clicked
- Show HelpPanel
`;
const read = (text = TEXT) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const start = (p = read()) => {
  const rt = new Runtime(p, {}); rt.start();
  const one = (n) => rt.instancesOf(n)[0], open = () => ['HirePanel', 'HelpPanel'].filter((n) => one(n).props.visible);
  return { rt, one, open, click: (n) => rt.click(one(n).id), type: (n, w) => rt.userChange(one(n).id, w), row: (i) => rt.itemClick(one('HireTable').id, i), rows: () => rt.globals.get('hires').map((r) => `${r.tool} ${r.person}`) };
};

test('it reads and writes again, with no place of its own, and takes no room on the screen', () => {
  const p = read(), panel = p.screens[0].objects.find((o) => o.name === 'HirePanel').instances[0];
  assert.equal(panel.popup, true); assert.equal(panel.text, 'Hire');
  assert.equal(panel.h, 44 + 26 + 42 + 42 + 44 + 44 + 30, 'as tall as its bar and what’s in it');
  const text = eventText(p);
  assert.match(text, /HirePanel: container "Hire"; width: 340; height: 272; popup: yes/);
  assert.equal(eventText(read(text)), text);
  assert.deepEqual(lookOver(p), []);
  assert.doesNotMatch(eventText(read(TEXT.replaceAll('; popup: yes', '').replaceAll('; screen: HirePanel', ''))), /popup/);
});
test('it starts closed, and Show opens it', () => {
  const a = start(); assert.deepEqual(a.open(), []);
  a.click('HelpButton'); assert.deepEqual(a.open(), ['HelpPanel']);
  a.rt.closePanel(a.one('HelpPanel').id); assert.deepEqual(a.open(), []);
});
test('a row opens in it, Save changes that row and closes it, and what’s behind isn’t part of the form', () => {
  const a = start();
  a.row(1); assert.deepEqual(a.open(), ['HirePanel']); assert.equal(a.one('ToolBox').props.text, 'Drill'); assert.equal(a.one('RemoveButton').props.visible, true);
  a.type('PersonBox', 'Ali'); a.click('SaveButton');
  assert.deepEqual(a.rows(), ['Saw Mary', 'Drill Ali']); assert.deepEqual(a.open(), []); assert.ok(!a.one('OtherBox').problem);
});
test('New is always empty, even after one was closed half done', () => {
  const a = start();
  a.row(0); a.type('ToolBox', 'zzz'); a.rt.closePanel(a.one('HirePanel').id);
  a.click('NewButton'); assert.deepEqual([a.open()[0], a.one('ToolBox').props.text, a.one('RemoveButton').props.visible], ['HirePanel', '', false]);
  a.click('SaveButton'); assert.deepEqual(a.open(), ['HirePanel'], 'a form that isn’t right stays open'); assert.ok(a.one('ToolBox').problem);
  a.type('ToolBox', 'Ladder'); a.click('SaveButton'); assert.deepEqual(a.rows(), ['Saw Mary', 'Drill Sam', 'Ladder ']); assert.deepEqual(a.open(), []);
  a.row(0); a.click('RemoveButton'); assert.deepEqual(a.rows(), ['Drill Sam', 'Ladder ']); assert.deepEqual(a.open(), []);
});
test('here finds the panel its boxes are in, and new keeps it open', () => {
  const a = start(read(TEXT.replaceAll('; screen: HirePanel', '; screen: here').replace('SavesForm; table: hires', 'SavesForm; table: hires; then: new')));
  a.row(1); assert.deepEqual(a.open(), ['HirePanel']); a.rt.closePanel(a.one('HirePanel').id);
  a.click('NewButton'); a.type('ToolBox', 'Rake'); a.click('SaveButton');
  assert.deepEqual([a.rows().length, a.open()[0], a.one('ToolBox').props.text], [3, 'HirePanel', '']);
});
test('renaming, Show the events, and what’s pointed out', () => {
  const p = read(), [s] = p.screens; renameObject(s, 'HirePanel', 'FormPanel', p);
  assert.equal(s.objects[0].behaviours[0].screen, 'FormPanel');
  assert.match(eventsFor(p, s, s.objects[0], s.objects[0].behaviours[0]).text, /- Show FormPanel/);
  assert.ok(readEventText(TEXT.replace('OpensForm; screen: HirePanel', 'OpensForm; screen: OtherBox')).errors.length);
  const inside = TEXT.replace('width: 300; height: 200; popup: yes', 'width: 300; height: 100; popup: yes; in: HirePanel');
  assert.ok(lookOver(read(inside)).some((x) => /goes straight on the screen/.test(x.message)));
});

// A Text whose { } is worked out with no event.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { startWords } from '../src/core/computed.js';
import { lookOver } from '../src/core/look-over.js';
import { Runtime } from '../src/core/runtime.js';

const read = (body) => { const { project, errors } = readEventText(`# App Hire\n- variable count = 1\n- computed totalCost = sum(hires, "cost")\n- table hires: tool, cost (number)\n\n  | tool | cost |\n  |---|---|\n  | Saw | 24 |\n  | Drill | 60 |\n\n# Screen Home\n\n${body}`); assert.deepEqual(errors, []); return project; };
const run = (project) => { const rt = new Runtime(project, { hooks: {} }); rt.start(); rt.tick(); return { rt, text: (n) => rt.instancesOf(n)[0].props.text, click: (n) => { rt.click(rt.instancesOf(n)[0].id); rt.tick(); } }; };

test('it follows what it names, with no event', () => {
  const p = read('- TotalText: text "Total: {asMoney(totalCost)} for {count(hires)}"; x: 1; y: 1\n- MeText: text "Hi {NameInput.text}"; x: 1; y: 40\n- NameInput: text input; x: 1; y: 80\n- AddButton: button "Add"; x: 1; y: 130\n\n## AddButton clicked\n- Add row to hires: tool = "Saw", cost = 6\n');
  const a = run(p); assert.equal(a.text('TotalText'), 'Total: $84.00 for 2');
  a.click('AddButton'); assert.equal(a.text('TotalText'), 'Total: $90.00 for 3');
  a.rt.typeInto(a.rt.instancesOf('NameInput')[0].id, 'Mia'); a.rt.tick(); assert.equal(a.text('MeText'), 'Hi Mia');
  assert.deepEqual(a.rt.errors, []); assert.deepEqual(lookOver(p).filter((x) => /as it's written/.test(x.message)), []);
  assert.equal(startWords(p, p.screens[0].objects[0].instances[0].text), 'Total: $84.00 for 2', 'Design shows it too');
});

test('an event that sets the words is in charge of them, and words that aren’t a formula stay', () => {
  const p = read('- AText: text "{count}"; x: 1; y: 1\n- BText: text "Use {curly} brackets"; x: 1; y: 40\n- CText: text "Roll {random(1, 6)}"; x: 1; y: 80\n- GoButton: button "Go"; x: 1; y: 130\n- DButton: button "{count}"; x: 1; y: 190\n\n## GoButton clicked\n- AText.text = "Set"\n');
  const a = run(p); assert.deepEqual(['AText', 'BText', 'CText', 'DButton'].map(a.text), ['{count}', 'Use {curly} brackets', 'Roll {random(1, 6)}', '{count}']);
  a.click('GoButton'); assert.equal(a.text('AText'), 'Set');
  const said = lookOver(p).map((x) => x.message).filter((m) => /as it's written/.test(m)); assert.equal(said.length, 2); assert.match(said.join(), /Roll/); assert.match(said.join(), /only works in a Text, or inside Cards/);
});

test('it is worked out again on another screen, and when coming back', () => {
  const p = read('- AText: text "{count}"; x: 1; y: 1\n- GoButton: button "Go"; x: 1; y: 130\n\n## GoButton clicked\n- count = count + 1\n- Go to Next\n\n# Screen Next\n\n- AText: text "Now {count}"; x: 1; y: 1\n- BackButton: button "Back"; x: 1; y: 130\n\n## BackButton clicked\n- Go to Home\n');
  const a = run(p); assert.equal(a.text('AText'), '1'); a.click('GoButton'); assert.equal(a.text('AText'), 'Now 2'); a.click('BackButton'); assert.equal(a.text('AText'), '2');
});

test('item, row and index only mean something in a loop, so words with them stay as they’re written', () => {
  const words = ['P{index + 1}', '{row.tool}', '{item}', '{upper(row.tool)}', '{hires[index].tool}', '{ClickedIndex}', 'index of {count}'];
  const p = read(words.map((w, i) => `- T${i}Text: text "${w}"; x: 1; y: ${i * 40}`).join('\n') + '\n');
  const a = run(p); assert.deepEqual(words.map((_, i) => a.text(`T${i}Text`)), [...words.slice(0, -1), 'index of 1']);
  assert.deepEqual(a.rt.errors, []);
});

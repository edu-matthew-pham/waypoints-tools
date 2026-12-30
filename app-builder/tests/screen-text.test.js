// One screen as text (core/screen-text.js): read back as it was, changed, and what's meant to be changed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { checkProject } from '../src/core/project.js';
import { addsFor, keepBlanks, lineAs, newBox, picksFor, readScreenText, screenText, spots } from '../src/core/screen-text.js';
import { SAMPLES } from '../src/samples.js';
import { TEMPLATES, buildTemplate } from '../src/templates.js';

const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const HIRE = () => app('# App Hire\n- size: phone\n- table hires: tool, days (number), status\n\n# Screen Hire\n\n- ToolInput: text input; label: "Tool"; savesTo: "hires.tool"; x: 24; y: 24; width: 342; height: 66\n  - behaviour MustBeFilledIn\n- DaysInput: text input; label: "Days"; takes: "number"; savesTo: "hires.days"; x: 24; y: 104; width: 342; height: 66\n- SaveButton: button "Save; now"; x: 24; y: 184; width: 342; height: 46\n  - behaviour SavesForm; table: hires; then: new\n\n## SaveButton clicked\n- Toast "{ToolInput.text}"\n\n# Screen Other\n\n- B: button "Go"\n\n## B clicked\n- Go to Hire\n');
const change = (p, s, fn, opt) => { const r = readScreenText(p, s, fn(screenText(p, s, opt)), opt); assert.deepEqual(r.errors, []); r.apply(); return p; };
const at = (s, n) => s.objects.find((o) => o.name === n).instances[0];

test('every screen of every sample and template comes back exactly as it was, with sizes showing or not', () => {
  let count = 0;
  for (const raw of [...Object.values(SAMPLES).map((make) => make()), ...TEMPLATES.map((t) => buildTemplate(t.id))]) {
    const p = checkProject(structuredClone(raw)), before = JSON.stringify(p);
    for (const s of p.screens) for (const places of [false, true]) { const r = readScreenText(p, s, screenText(p, s, { places }), { places }); assert.deepEqual(r.errors, [], `${p.name}: ${s.name}`); r.apply(); count++; }
    assert.equal(JSON.stringify(p), before, p.name);
  }
  assert.ok(count > 40, String(count));
});

test('sizes are left out, and kept', () => {
  const p = HIRE(), [s] = p.screens, text = screenText(p, s);
  assert.doesNotMatch(text, /x:|width:/); assert.match(text, /button "Save; now"/); assert.match(screenText(p, s, { places: true }), /width: 342/);
  const id = at(s, 'DaysInput').id; change(p, s, (t) => t.replace('"Days"', '"How many days?"'));
  assert.equal(at(s, 'DaysInput').label, 'How many days?'); assert.equal(at(s, 'DaysInput').y, 104); assert.equal(at(s, 'DaysInput').id, id); assert.equal(s.events.length, 1);
  change(p, s, (t) => t.replace('; takes: "number"', '; takes: "long"')); assert.equal(at(s, 'DaysInput').h, 144, 'a long answer has room');
  change(p, s, (t) => t.replace(' label: "Tool";', '')); assert.equal(at(s, 'ToolInput').h, 42);
  change(p, s, (t) => t.replace('; takes: "long"', '; takes: "long"; x: 50')); assert.equal(at(s, 'DaysInput').x, 50);
});

test('a new line goes where it’s written, with room made; a name and a screen’s name follow in events', () => {
  const p = HIRE(), [s, other] = p.screens;
  change(p, s, (t) => t.replace('- SaveButton', '- PhoneInput: text input; label: "Phone"\n- SaveButton'));
  assert.deepEqual([at(s, 'PhoneInput').y, at(s, 'PhoneInput').w, at(s, 'SaveButton').y], [184, 342, 264]);
  assert.deepEqual(readScreenText(p, s, screenText(p, s).replace('"Phone"', '"Phone number"')).notes, []);
  change(p, s, (t) => t.replace('- ToolInput', '- WhatInput').replace('# Screen Hire', '# Screen New hire'));
  assert.equal(s.name, 'New hire'); assert.match(JSON.stringify(s.events), /WhatInput.text/); assert.equal(other.events[0].actions[0].screen, s.id);
  change(p, s, (t) => t.replace(/- PhoneInput.*\n/, '')); assert.equal(s.objects.length, 3);
});

test('nothing changes while something is wrong, and it says where', () => {
  const p = HIRE(), [s] = p.screens, before = JSON.stringify(p), text = screenText(p, s), wrong = (t) => { const r = readScreenText(p, s, t); assert.equal(r.apply, undefined); return r.errors[0]; };
  assert.deepEqual([wrong(text.replace('- DaysInput: text', '- DaysInput: tetx')).line], [5]); assert.match(wrong(text.replace('hires.days', 'hires.dyas')).message, /days/);
  assert.match(wrong(text + '## SaveButton clicked\n').message, /Events tab/); assert.match(wrong(text + 'hello\n').message, /starts with/); assert.match(wrong(text.replace('Screen Hire', 'Screen Other')).message, /already/); assert.match(wrong(text + '# Screen More\n').message, /one screen/);
  assert.equal(JSON.stringify(p), before);
  assert.ok(readScreenText(p, s, '```\n' + text + '```\n').apply, 'an answer from an AI chat, in its fence');
  assert.ok(readScreenText(p, s, text.replace('label: "Tool"', 'label: ""').replace('"hires.tool"', '""')).apply, 'still to fill in isn’t a mistake');
});

test('what people are meant to change, and what’s still needed', () => {
  const line = '- DaysInput: text input; label: "Da; ys"; takes: "number"; savesTo: ""; x: 24', found = spots(line);
  assert.deepEqual(found.map((s) => [s.key, line.slice(s.a, s.b), s.need]), [['kind', 'text input', false], ['label', '"Da; ys"', false], ['takes', '"number"', false], ['savesTo', '""', true]]);
  assert.deepEqual(spots('- B: button "Go"; colour: "#fff"').map((s) => s.key), ['words', 'colour']); assert.deepEqual(spots('# Screen Hire').map((s) => s.v), ['Hire']); assert.deepEqual(spots('  - behaviour ChecksForm'), []);
  assert.deepEqual(spots('- C: cards; shows: hires where row.a == "b; c"').map((s) => s.v), ['hires']);
  assert.deepEqual(spots('- P: dropdown; options: ""; shows: tools').map((s) => [s.key, s.need]), [['kind', false], ['shows', false]]);
  const list = lineAs(line, 'dropdown'); assert.equal(list, '- DaysInput: dropdown; label: "Da; ys"; savesTo: ""; x: 24; options: "Option 1, Option 2, Option 3"'); assert.equal(spots(list).at(-1).need, true);
  assert.equal(lineAs('- A: dropdown; options: "a, b"; label: "Q"', 'text input'), '- A: text input; label: "Q"');
});

test('choices for each part, and a column to add', () => {
  const p = HIRE(), [s] = p.screens;
  change(p, s, (t) => t.replace('- SaveButton', '- PhoneInput: text input; label: "Phone"; savesTo: ""\n- SaveButton'));
  const phone = s.objects.find((o) => o.name === 'PhoneInput'), picks = picksFor(p, s, phone, { key: 'savesTo', v: '' }).picks;
  assert.deepEqual(picks.map((x) => x.label), ['Add a phone column', 'hires.status', 'Don’t save it']); assert.deepEqual(picks[0].add, { table: 'hires', column: 'phone', type: 'text' });
  assert.equal(picksFor(p, s, phone, { key: 'takes', v: 'date' }).picks.find((x) => x.on).label, 'A date');
  assert.equal(newBox(p, s).line, '- Input1: text input; label: ""; savesTo: ""'); assert.equal(newBox(p, s).after, 'PhoneInput');
  assert.match(keepBlanks('- PhoneInput: text input; label: ""; savesTo: ""', screenText(p, s)), /- PhoneInput: text input; label: "Phone"; savesTo: ""\n/);
  assert.deepEqual(addsFor('- PhoneInput: text input; label: "Phone"', phone).map((x) => x.label), ['What people type', 'Saves to', 'Must be filled in']);
});

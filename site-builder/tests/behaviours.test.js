// Behaviours on a class (src/core/behaviours.js), starting with Only one open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addBehaviour, behaviourOn, changeClass, chooseAtStart, chosenAtStart, joinSet, leaveSet, membersOf, removeBehaviour } from '../src/core/behaviours.js';
import { addAt, newProject, packed, readProject } from '../src/core/tree.js';
import { copyPage } from '../src/core/pages.js';
import { siteFiles } from '../src/core/generate.js';
import { siteText } from '../src/core/site-text.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { decodeSite, encodeSite } from '../src/core/share-link.js';

const site = (n = 3) => { const project = newProject(), page = project.pages[0]; const asks = Array.from({ length: n }, (_, i) => { const d = addAt(page, 'details', null, i); d.props.label = `Question ${i + 1}`; return d; }); return { project, page, asks }; };
const tags = (project, at = 0) => siteFiles(project)[at].text.match(/<details[^>]*>/g);

test('one press gives every Show more on the page the class, and the same name in the HTML', () => {
  const { project, page, asks } = site();
  assert.deepEqual(tags(project), ['<details>', '<details>', '<details>']);
  addBehaviour(page, asks[1], 'onlyOneOpen');
  assert.deepEqual(page.behaviours, [{ id: 'onlyOneOpen', class: 'questions' }]);
  assert.deepEqual(tags(project), Array(3).fill('<details class="questions" name="questions">'));
  assert.doesNotMatch(siteFiles(project)[0].text, /<script/);
});

test('a class two Show mores already share is used, and nothing else gets it', () => {
  const { project, page, asks } = site();
  asks[0].props.classes = ['big', 'faq']; asks[2].props.classes = ['faq'];
  addBehaviour(page, asks[0], 'onlyOneOpen');
  assert.equal(page.behaviours[0].class, 'faq');
  assert.deepEqual(tags(project), ['<details class="big faq" name="faq">', '<details>', '<details class="faq" name="faq">']);
});

test('a second set gets a class of its own, and a part stays in one set', () => {
  const { page, asks } = site(4);
  const one = addBehaviour(page, asks[0], 'onlyOneOpen'); leaveSet(asks[2], one); leaveSet(asks[3], one);
  const two = addBehaviour(page, asks[2], 'onlyOneOpen');
  assert.equal(two.class, 'questions-2');
  assert.deepEqual([one, two].map((b) => membersOf(page, b).map((n) => n.props.label)), [['Question 1', 'Question 2'], ['Question 3', 'Question 4']]);
  joinSet(asks[0], two);
  assert.equal(behaviourOn(page, asks[0], 'onlyOneOpen').class, 'questions');
  assert.deepEqual(membersOf(page, two).length, 2);
});

test('only the first one set to start open does', () => {
  const { project, page, asks } = site();
  addBehaviour(page, asks[0], 'onlyOneOpen'); asks[1].props.open = asks[2].props.open = 'yes';
  assert.deepEqual(tags(project).map((t) => / open/.test(t)), [false, true, false]);
  removeBehaviour(page, page.behaviours[0]);
  assert.ok(!('behaviours' in page));
  assert.deepEqual(tags(project), ['<details class="questions">', '<details class="questions" open>', '<details class="questions" open>']);
});

test('the class can be changed, and a bad one is refused', () => {
  const { project, page, asks } = site(2), b = addBehaviour(page, asks[0], 'onlyOneOpen');
  assert.match(changeClass(page, b, 'two words'), /one class name/); assert.match(changeClass(page, b, ''), /one class name/);
  assert.equal(b.class, 'questions');
  assert.equal(changeClass(page, b, 'faq'), '');
  assert.deepEqual(tags(project), Array(2).fill('<details class="faq" name="faq">'));
});

test('it is kept when a site is saved, shared by link, or a page is copied, and junk is left out', async () => {
  const { project, page, asks } = site(2); addBehaviour(page, asks[0], 'onlyOneOpen');
  assert.deepEqual(siteFiles(readProject(packed(project))), siteFiles(project));
  assert.deepEqual(tags(await decodeSite(await encodeSite(project))), tags(project));
  const copy = copyPage(project, page.id);
  copy.behaviours[0].class = 'other'; assert.equal(page.behaviours[0].class, 'questions');
  const bad = packed(project); bad.pages[0].behaviours = [{ id: 'nope', class: 'a' }, { id: 'onlyOneOpen', class: 'a b' }, null, { id: 'onlyOneOpen', class: 'questions' }, { id: 'onlyOneOpen', class: 'questions' }];
  assert.deepEqual(readProject(bad).pages[0].behaviours, [{ id: 'onlyOneOpen', class: 'questions' }]);
});

const HEAD = '# Site Help\n# Page Home\n- title: Home\n', ask = (n, more = '') => `- Show more${more}: Question ${n}\n  @classes: questions\n  - Paragraph: Answer ${n}\n`;
test('as text it goes there and back, and reads the name on screen too', () => {
  for (const said of ['OnlyOneOpen', 'onlyoneopen', 'Only one open']) {
    const r = readSiteText(`${HEAD}- class questions: behaviour ${said}\n${ask(1)}${ask(2)}`);
    assert.deepEqual([r.errors, r.notes], [[], []]);
    const text = siteText(r.project);
    assert.match(text, /- title: Home\n- class questions: behaviour OnlyOneOpen\n- Show more/);
    assert.deepEqual(siteFiles(readSiteText(text, { base: r.project }).project), siteFiles(r.project));
  }
});

test('a mistake in the line says what to write', () => {
  const wrong = (line, asks = ask(1) + ask(2)) => readSiteText(HEAD + line + '\n' + asks).errors[0];
  assert.match(wrong('- class questions: behaviour OnlyOneOpn').message, /Did you mean OnlyOneOpen/);
  assert.match(wrong('- class questions: behaviour Draggable').message, /OnlyOneOpen, OneChosen/);
  assert.match(wrong('- class two words: behaviour OnlyOneOpen').message, /one class name/);
  assert.match(wrong('- class questions: behaviour OnlyOneOpen\n- class questions: behaviour OnlyOneOpen').message, /already has/);
  assert.match(readSiteText(HEAD + ask(1) + '- class questions: behaviour OnlyOneOpen').errors[0].message, /before its CSS and its parts/);
  assert.match(readSiteText('# Site Help\n- class questions: behaviour OnlyOneOpen\n# Page Home\n' + ask(1)).errors[0].message, /under # Page/);
});

test('a set of one, and two that start open, are pointed out', () => {
  const notes = (text) => readSiteText(HEAD + '- class questions: behaviour OnlyOneOpen\n' + text).notes.map((n) => n.message);
  assert.match(notes(ask(1))[0], /at least two Show more/);
  assert.match(notes(ask(1, ', open') + ask(2, ', open'))[0], /start open/);
});

// ---- One chosen, for Action buttons
const topics = () => { const project = newProject(), page = project.pages[0], box = addAt(page, 'container', null, 0);
  const buttons = ['All', 'Sport', 'Art'].map((text, i) => { const b = addAt(page, 'actionButton', box.id, i); b.props.text = text; return b; });
  const menu = addAt(page, 'actionButton', null, 1); menu.props.text = 'Show the menu'; return { project, page, buttons, menu }; };
const file = (project, name) => siteFiles(project).find((f) => f.name === name)?.text;

test('One chosen goes on the buttons beside the one picked, not every button on the page', () => {
  const { project, page, buttons, menu } = topics();
  assert.equal(file(project, 'js/one-chosen.js'), undefined);
  assert.equal(addBehaviour(page, buttons[1], 'oneChosen').class, 'choices');
  assert.deepEqual(membersOf(page, page.behaviours[0]), buttons);
  assert.equal(behaviourOn(page, menu, 'oneChosen'), null);
  assert.match(file(project, 'index.html'), /<script src="js\/one-chosen\.js" defer>/);
  assert.match(file(project, 'js/one-chosen.js'), /bindOneChosen\(document, \["choices"\]\);/);
  assert.match(file(project, 'css/style.css'), /button\.choices\.chosen \{/);
});

test('one button can start chosen, and taking the behaviour or the class off takes that off too', () => {
  const { page, buttons } = topics(), b = addBehaviour(page, buttons[0], 'oneChosen');
  chooseAtStart(page, b, buttons[0]); chooseAtStart(page, b, buttons[2]);
  assert.deepEqual(chosenAtStart(page, b), [buttons[2]]);
  leaveSet(buttons[2], b); assert.equal(buttons[2].props.classes, undefined);
  chooseAtStart(page, b, buttons[1]); removeBehaviour(page, b);
  assert.deepEqual(buttons[1].props.classes, ['choices']);
});

test('One chosen as text goes there and back, with its mistakes pointed out', () => {
  const text = (line, first = 'choices chosen', second = 'choices') => `# Site Clubs\n# Page Home\n- title: Home\n- class ${line}: behaviour OneChosen\n- Action button, id all-button: All\n  @classes: ${first}\n- Action button, id art-button: Art\n  @classes: ${second}\n`;
  const r = readSiteText(text('choices')); assert.deepEqual([r.errors, r.notes], [[], []]);
  assert.match(siteText(r.project), /- class choices: behaviour OneChosen\n/);
  assert.deepEqual(siteFiles(readProject(packed(r.project))), siteFiles(r.project));
  assert.match(readSiteText(text('choices', 'choices chosen', 'choices chosen')).notes[0].message, /Only one Action button in class choices can start chosen/);
  assert.match(readSiteText(text('chosen')).errors[0].message, /use another name for the set/);
  assert.match(changeClass(r.project.pages[0], r.project.pages[0].behaviours[0], 'chosen'), /use another name/);
});

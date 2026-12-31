import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import {
  canSaveComponent, componentClassName, componentCss, componentUsage,
  createComponent, deleteComponent, renameComponent,
} from '../src/core/components.js';
import { applyComponentLook, readComponentCssLook } from '../src/core/component-looks.js';
import { add, exampleProject, newProject, packed, readProject, uid } from '../src/core/tree.js';
import { cssInUse, linesToText, pageHtml, siteCss } from '../src/core/generate.js';

const validator = new HtmlValidate({ extends: ['html-validate:recommended'] });

test('componentClassName produces clean, safe, unique CSS class names', () => {
  assert.equal(componentClassName('Event card'), 'event-card');
  assert.equal(componentClassName('card'), 'my-card'); // reserved built-in class
  assert.equal(componentClassName('2nd Banner!'), 'my-2nd-banner');
  const existing = [{ id: 'c1', className: 'event-card' }];
  assert.equal(componentClassName('Event card', existing), 'event-card-2');
  assert.equal(componentClassName('Event card', existing, 'c1'), 'event-card');
});

test('saving a card as a component stamps independent HTML copies sharing one CSS class', async () => {
  const project = exampleProject();
  const page = project.pages[0];
  const cards = page.children.find((n) => n.type === 'cards');
  const firstCard = cards.children[0];
  assert.equal(canSaveComponent(firstCard), true);

  const comp = createComponent(project, firstCard, 'Event card', uid);
  assert.equal(comp.className, 'event-card');
  assert.equal(firstCard.props.component, comp.id);

  // Adding a second copy from the component copies the starter parts with new ids
  const copy = add(page, firstCard.id, comp.baseType, null, comp);
  assert.ok(copy);
  assert.notEqual(copy.id, firstCard.id);
  assert.equal(copy.props.component, comp.id);
  assert.equal(copy.children.length, firstCard.children.length);

  // Editing the copy's heading does not change the original
  copy.children.find((c) => c.type === 'heading').props.text = 'Second event';
  assert.notEqual(firstCard.children.find((c) => c.type === 'heading').props.text, 'Second event');

  // Default look writes no extra CSS rule yet
  assert.deepEqual(readComponentCssLook(comp, project.customCss), { surface: 'default', align: 'default', border: 'default' });
  assert.equal(project.customCss, undefined);

  // Changing the shared look writes one .event-card rule in Your CSS / style.css used by both copies
  project.customCss = applyComponentLook(project, comp, 'surface', 'tinted');
  project.customCss = applyComponentLook(project, comp, 'align', 'centred');
  assert.deepEqual(readComponentCssLook(comp, project.customCss), { surface: 'tinted', align: 'centred', border: 'default' });
  const css = linesToText(siteCss(project));
  assert.match(css, /\/\* My component: Event card \*\//);
  assert.match(css, /\.event-card \{[\s\S]*background: var\(--soft\);[\s\S]*text-align: center;/);

  // Generated HTML has the shared class and passes html-validate
  const html = linesToText(pageHtml(page, project).lines);
  assert.equal((html.match(/class="card event-card"/g) || []).length, 2);
  const report = await validator.validateString(html);
  assert.equal(report.valid, true, JSON.stringify(report.results));
});

test('typed pages using a saved component class get its CSS rule from Your CSS', () => {
  const project = exampleProject();
  const cards = project.pages[0].children.find((n) => n.type === 'cards');
  const comp = createComponent(project, cards.children[0], 'Notice box', uid);
  project.customCss = applyComponentLook(project, comp, 'surface', 'solid');
  delete cards.children[0].props.component; // only the typed page uses it

  project.pages.push({ id: uid(), name: 'Notes', file: 'notes.html', title: 'Notes', html: '<article class="card notice-box"><p>Hi</p></article>', children: [] });
  assert.match(linesToText(siteCss(project)), /\.notice-box \{[\s\S]*background: var\(--primary\);/);
});

test('readProject round-trips components, migrates v26 looks into Your CSS, and drops invalid entries', () => {
  const project = exampleProject();
  const hero = project.pages[0].children.find((n) => n.type === 'hero');
  hero.props.anchor = 'top';
  const comp = createComponent(project, hero, 'Dark banner', uid);
  // Template strips page-unique anchors so copies never duplicate ids
  assert.equal(comp.template.props.anchor, undefined);

  // Simulate a v26 saved file with comp.look set
  const saved = JSON.parse(JSON.stringify(packed(project)));
  saved.version = 26;
  saved.components[0].look = { surface: 'solid', align: 'default', border: 'yes' };
  // Inject a bogus component entry to verify sanitisation
  saved.components.push({ id: 'bad', name: 'Bad', className: 'BAD CLASS!', baseType: 'card', look: {}, template: { type: 'card' } });
  const loaded = readProject(saved);
  assert.equal(loaded.components.length, 1);
  assert.equal(loaded.components[0].className, 'dark-banner');
  assert.equal('look' in loaded.components[0], false);
  assert.deepEqual(readComponentCssLook(loaded.components[0], loaded.customCss), { surface: 'solid', align: 'default', border: 'yes' });
  assert.equal(loaded.pages[0].children.find((n) => n.type === 'hero').props.component, comp.id);
});

test('renameComponent and deleteComponent keep pages valid and detach copies', () => {
  const project = exampleProject();
  const page = project.pages[0];
  const cards = page.children.find((n) => n.type === 'cards');
  const comp = createComponent(project, cards.children[0], 'Club card', uid);
  add(page, cards.children[0].id, 'card', null, comp);
  assert.equal(componentUsage(project, comp.id).count, 2);

  renameComponent(project, comp.id, 'Featured card');
  assert.equal(comp.className, 'featured-card');

  deleteComponent(project, comp.id);
  assert.equal(project.components.length, 0);
  assert.equal(cards.children[0].props.component, undefined);
  assert.equal(cards.children[1].props.component, undefined);
  assert.equal(cards.children.length, 4); // copies kept as ordinary cards
});

test('projects without components omit components key when packed', () => {
  const project = newProject();
  assert.equal('components' in packed(project), false);
});

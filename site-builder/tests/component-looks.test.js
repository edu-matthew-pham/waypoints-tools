import test from 'node:test';
import assert from 'node:assert/strict';
import { VERSION, add, exampleProject, newProject, packed, readProject, uid } from '../src/core/tree.js';
import { COMPONENT_ALIGNS, COMPONENT_BORDERS, COMPONENT_SURFACES, COMPONENT_TYPES, componentCss, createComponent, deleteComponent, renameComponent } from '../src/core/components.js';
import { applyComponentLook, hasHandWrittenCss, readComponentCssLook } from '../src/core/component-looks.js';
import { linesToText, siteCss } from '../src/core/generate.js';

test('My components buttons read/write Your CSS, including Container padding and radius', () => {
  const project = newProject();
  const container = add(project.pages[0], null, 'container');
  const comp = createComponent(project, container, 'Info box', uid);

  project.customCss = applyComponentLook(project, comp, 'border', 'yes');
  assert.match(project.customCss, /\/\* My component: Info box \*\//);
  assert.match(project.customCss, /\.info-box \{[\s\S]*border: 1px solid var\(--line\);[\s\S]*padding: 1\.5rem;[\s\S]*border-radius: var\(--radius\);/);
  assert.equal(hasHandWrittenCss(project), false);

  // Turning border back to default removes the rule and its comment cleanly
  project.customCss = applyComponentLook(project, comp, 'border', 'default');
  assert.equal(project.customCss, '');
});

test('hand-edited component rules report Your own, keep custom lines, and survive component deletion', () => {
  const project = exampleProject();
  const card = project.pages[0].children.find((n) => n.type === 'cards').children[0];
  const comp = createComponent(project, card, 'Club card', uid);
  project.customCss = '/* My component: Club card */\n.club-card {\n  border: 3px solid teal; /* mine */\n  padding: 2rem;\n}\n';

  assert.equal(hasHandWrittenCss(project), true);
  assert.deepEqual(readComponentCssLook(comp, project.customCss), {
    surface: 'default',
    align: 'default',
    border: { own: '3px solid teal' },
  });

  // Pressing Border: Show replaces only the border line, keeping padding and other lines
  project.customCss = applyComponentLook(project, comp, 'border', 'yes');
  assert.match(project.customCss, /border: 1px solid var\(--line\);/);
  assert.match(project.customCss, /padding: 2rem;/);

  // Deleting a component with a hand-edited rule keeps the rule in Your CSS
  deleteComponent(project, comp.id);
  assert.match(project.customCss, /\.club-card \{/);
});

test('deleting a component with an untouched button rule removes its rule and comment', () => {
  const project = exampleProject();
  const card = project.pages[0].children.find((n) => n.type === 'cards').children[0];
  const comp = createComponent(project, card, 'Club card', uid);
  project.customCss = applyComponentLook(project, comp, 'surface', 'tinted');
  project.customCss = applyComponentLook(project, comp, 'align', 'centred');
  assert.match(project.customCss, /\.club-card img \{/);

  deleteComponent(project, comp.id);
  assert.equal(project.customCss, undefined);
});

test('broken CSS or duplicate component rules make the buttons wait (null)', () => {
  const project = exampleProject();
  const card = project.pages[0].children.find((n) => n.type === 'cards').children[0];
  const comp = createComponent(project, card, 'Club card', uid);
  assert.equal(readComponentCssLook(comp, '.club-card { color: red;'), null);
  assert.equal(readComponentCssLook(comp, '.club-card { color: red; }\n.club-card { color: blue; }'), null);
});

test('renaming a component keeps its class name once it has a look in Your CSS', () => {
  const project = exampleProject();
  const card = project.pages[0].children.find((n) => n.type === 'cards').children[0];
  const comp = createComponent(project, card, 'Club card', uid);
  project.customCss = applyComponentLook(project, comp, 'surface', 'tinted');
  renameComponent(project, comp.id, 'Featured card');
  assert.equal(comp.name, 'Featured card');
  assert.equal(comp.className, 'club-card');
});

test('v26 to current migration produces identical style.css across component types and looks', () => {
  for (const baseType of COMPONENT_TYPES) {
    for (const [surface] of COMPONENT_SURFACES) {
      for (const [align] of COMPONENT_ALIGNS) {
        for (const [border] of COMPONENT_BORDERS) {
          for (const existingCss of ['', 'h1 { color: purple; }']) {
            const p = newProject();
            const comp = { id: 'c1', name: 'Test comp', className: 'test-comp', baseType, look: { surface, align, border }, template: { type: baseType, props: {} } };
            const expectedCompCss = componentCss(comp);
            const saved = JSON.parse(JSON.stringify(packed(p)));
            saved.version = 26;
            saved.components = [comp];
            if (existingCss) saved.customCss = existingCss;

            const loaded = readProject(saved);
            assert.equal(loaded.version, VERSION);
            assert.equal('look' in loaded.components[0], false);
            assert.deepEqual(readComponentCssLook(loaded.components[0], loaded.customCss), { surface, align, border });

            // Compare style.css against what v26 would have produced (base + componentCss + existingCss)
            const base = linesToText(siteCss(newProject()));
            const parts = [expectedCompCss, existingCss].filter(Boolean).join('\n\n');
            const expectedFull = parts ? base + '\n' + parts + '\n' : base;
            assert.equal(linesToText(siteCss(loaded)), expectedFull, `${baseType} ${surface}/${align}/${border}`);
          }
        }
      }
    }
  }
});

test('unsafe rule in Your CSS leaves component looks working in Preview', () => {
  const project = exampleProject();
  const card = project.pages[0].children.find((n) => n.type === 'cards').children[0];
  const comp = createComponent(project, card, 'Club card', uid);
  project.customCss = applyComponentLook(project, comp, 'border', 'yes') + '\nh1 { background: url(https://example.test/x.png); }\n';

  const previewCss = linesToText(siteCss(project, { preview: true }));
  assert.match(previewCss, /\.club-card \{[\s\S]*border: 1px solid var\(--line\);/);
  assert.doesNotMatch(previewCss, /url\(/);
});

test('a duplicate managed declaration makes component buttons wait without changing CSS', () => {
  const project = newProject();
  const comp = { className: 'club-card', baseType: 'card' };
  project.customCss = '.club-card { border: 1px solid red; border: 2px solid blue; }\n';
  assert.equal(readComponentCssLook(comp, project.customCss), null);
  assert.equal(applyComponentLook(project, comp, 'border', 'yes'), project.customCss);
});

test('turning a button off leaves hand-edited declarations and their comments alone', () => {
  const project = newProject();
  const comp = { className: 'club-card', baseType: 'card' };
  project.customCss = '.club-card { border: 3px solid teal; /* my border */ padding: 2rem; }\n';
  assert.equal(applyComponentLook(project, comp, 'border', 'default'), project.customCss);
});

test('a v27 Plan it first site keeps its plan, looks and authored CSS when moving to v28', () => {
  const original = newProject();
  const saved = { ...packed(original), version: 27,
    plan: '# Plan\nA saved plan', customCss: '.club-card { padding: 2rem; }',
    components: [{ id: 'c1', name: 'Club card', className: 'club-card', baseType: 'card', look: { border: 'yes' }, template: { type: 'card', props: {}, children: [] } }]
  };
  const loaded = readProject(saved);
  assert.equal(loaded.version, VERSION);
  assert.equal(loaded.plan, saved.plan);
  assert.match(loaded.customCss, /border: 1px solid var\(--line\);/);
  assert.ok(loaded.customCss.endsWith(saved.customCss));
  assert.equal('look' in loaded.components[0], false);
  assert.deepEqual(packed(readProject(packed(loaded))), packed(loaded));
});

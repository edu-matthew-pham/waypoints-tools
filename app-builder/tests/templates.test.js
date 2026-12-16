// Unit and headless runtime tests for the tiered Templates library (src/templates.js)
// and Wave 1 enhancements (Model.classes / Model.probs, shapes-model.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEMPLATES, TEMPLATE_TIERS, buildTemplate, loadTemplate, templateById } from '../src/templates.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { validateSheet } from '../src/core/catalog.js';
import { checkProject } from '../src/core/project.js';
import { Runtime } from '../src/core/runtime.js';
import { validateHead, runHead } from '../src/core/pattern-model.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('every template builds, validates cleanly with 0 warnings, and round-trips through Event Text', () => {
  const tierIds = new Set(TEMPLATE_TIERS.map((t) => t.id));
  assert.ok(TEMPLATES.length >= 16);

  for (const tpl of TEMPLATES) {
    assert.ok(tierIds.has(tpl.tier), `${tpl.id} has valid tier ${tpl.tier}`);
    assert.ok(tpl.title && tpl.blurb, `${tpl.id} has title and blurb`);

    if (tpl.text) {
      const parsed = readEventText(tpl.text);
      assert.deepEqual(parsed.errors, [], `${tpl.id} Event Text errors`);
      assert.deepEqual(parsed.notes, [], `${tpl.id} Event Text notes`);
    }

    const p = checkProject(buildTemplate(tpl.id));
    for (const scr of p.screens) {
      assert.deepEqual(validateSheet(scr.events, 0, [], false, false), [], `${tpl.id} screen ${scr.name} warnings`);
    }
    if (p.allScreens?.events?.length) {
      assert.deepEqual(validateSheet(p.allScreens.events, 0, [], false, false), [], `${tpl.id} All screens warnings`);
    }
    for (const fn of p.functions || []) {
      assert.deepEqual(validateSheet(fn.events, 0, [], false, true), [], `${tpl.id} fn ${fn.name} warnings`);
    }

    // Round-trip every Event Text template back through eventText -> readEventText
    if (tpl.text) {
      const printed = eventText(p);
      const again = readEventText(printed);
      assert.deepEqual(again.errors, [], `${tpl.id} round-trip errors`);
    }
  }
});

test('templates/shapes-model.json passes Pattern Trainer validateHead and runHead returns classes/probs', () => {
  const head = JSON.parse(readFileSync(join(ROOT, 'templates/shapes-model.json'), 'utf8'));
  validateHead(head);
  assert.deepEqual(head.classes, ['Circle', 'Square', 'Triangle']);
  const dim = head.input.embedding.dim;
  const res = runHead(head, new Float32Array(dim).fill(0.1));
  assert.deepEqual(res.classes, ['Circle', 'Square', 'Triangle']);
  assert.equal(res.probs.length, 3);
  assert.ok(head.classes.includes(res.label));
  assert.equal(res.probs[head.classes.indexOf(res.label)], res.confidence);
});

test('loadTemplate attaches model when modelUrl is set, and falls back with a warning if fetch fails', async () => {
  const head = JSON.parse(readFileSync(join(ROOT, 'templates/shapes-model.json'), 'utf8'));
  const ok = await loadTemplate('ai-shapes', { fetchModel: async () => head });
  assert.equal(ok.warning, undefined);
  assert.deepEqual(ok.project.model.classes, ['Circle', 'Square', 'Triangle']);

  const offline = await loadTemplate('ai-shapes', { fetchModel: async () => { throw new Error('offline'); } });
  assert.ok(offline.project);
  assert.match(offline.warning, /offline/);
  assert.equal(templateById('missing'), null);
});

test('flashcards runtime: flip, score, miss, retry missed, restart', () => {
  const rt = new Runtime(buildTemplate('flashcards'));
  rt.start();
  const card = () => rt.instancesOf('CardText')[0].props.text;
  const stats = () => rt.instancesOf('StatsText')[0].props.text;
  assert.match(card(), /photosynthesis/);

  rt.click(rt.instancesOf('FlipBtn')[0].id);
  assert.match(card(), /Carbon dioxide/);

  rt.click(rt.instancesOf('GotItBtn')[0].id);
  assert.match(stats(), /Score: 1/);
  assert.match(card(), /largest planet/);

  rt.click(rt.instancesOf('MissedBtn')[0].id);
  assert.equal(rt.globals.get('Missed').length, 1);

  for (let i = 0; i < 6; i++) rt.click(rt.instancesOf('GotItBtn')[0].id);
  assert.equal(rt.globals.get('done'), 1);
  assert.equal(rt.instancesOf('RetryBtn')[0].props.visible, true);

  rt.click(rt.instancesOf('RetryBtn')[0].id);
  assert.match(card(), /largest planet/);
  assert.deepEqual(rt.errors, []);
});

test('budget runtime: totals, add expense, filter, and remove row', () => {
  const rt = new Runtime(buildTemplate('budget'));
  rt.start();
  assert.equal(rt.globals.get('Spent'), 49);
  assert.equal(rt.globals.get('CategoryTotals')[0].total, 9.5);

  rt.typeInto(rt.instancesOf('ItemInput')[0].id, 'Coffee');
  rt.typeInto(rt.instancesOf('AmtInput')[0].id, '4.5');
  rt.click(rt.instancesOf('AddBtn')[0].id);
  assert.equal(rt.globals.get('Spent'), 53.5);
  assert.equal(rt.globals.get('CategoryTotals')[0].total, 14);

  const view = rt.instancesOf('ExpensesView')[0];
  rt.userChange(rt.instancesOf('FilterPick')[0].id, 'Food');
  assert.equal(rt.viewItems(view).length, 2);

  rt.itemClick(view.id, 0);
  assert.equal(rt.globals.get('Expenses').length, 4);
  assert.deepEqual(rt.errors, []);
});

test('catalogue runtime: search filter, tab switch, and add recipe', () => {
  const rt = new Runtime(buildTemplate('catalogue'));
  rt.start();
  const grid = rt.instancesOf('Grid')[0];
  assert.equal(rt.viewItems(grid).length, 6);

  rt.typeInto(rt.instancesOf('SearchInput')[0].id, 'pasta');
  assert.equal(rt.viewItems(grid).length, 1);
  rt.typeInto(rt.instancesOf('SearchInput')[0].id, '');

  rt.itemClick(grid.id, 1);
  assert.equal(rt.instancesOf('DetailTitle')[0].props.text, 'Veggie Pita Wrap');

  rt.userChange(rt.instancesOf('NavTabs')[0].id, 'Add new');
  assert.equal(rt.instancesOf('NewTitle')[0].props.visible, true);
  assert.equal(rt.instancesOf('Grid')[0].props.visible, false);

  rt.typeInto(rt.instancesOf('NewTitle')[0].id, 'Fruit Salad');
  rt.typeInto(rt.instancesOf('NewTime')[0].id, '7');
  rt.typeInto(rt.instancesOf('NewSteps')[0].id, 'Chop and mix.');
  rt.click(rt.instancesOf('SaveRecipeBtn')[0].id);
  assert.equal(rt.globals.get('Recipes').length, 7);
  assert.equal(rt.instancesOf('Grid')[0].props.visible, true);
  assert.deepEqual(rt.errors, []);
});

test('field-guide runtime: gallery selection, tab switch, and save without camera/mic', () => {
  const rt = new Runtime(buildTemplate('field-guide'));
  rt.start();
  rt.itemClick(rt.instancesOf('FindCards')[0].id, 1);
  assert.match(rt.instancesOf('SelTitle')[0].props.text, /Evening stars/);

  rt.userChange(rt.instancesOf('ModeTabs')[0].id, 'New find');
  assert.equal(rt.instancesOf('FindName')[0].props.visible, true);
  rt.typeInto(rt.instancesOf('FindName')[0].id, 'Moss rock');
  rt.typeInto(rt.instancesOf('FindSpot')[0].id, 'Creek');
  rt.click(rt.instancesOf('SaveFindBtn')[0].id);
  assert.equal(rt.globals.get('Finds').length, 4);
  assert.equal(rt.instancesOf('FindCards')[0].props.visible, true);
  assert.deepEqual(rt.errors, []);
});

test('memory-match runtime: creates 16 tiles, matches pair, flips back mismatch on timer', () => {
  const rt = new Runtime(buildTemplate('memory-match'));
  rt.start();
  const tiles = rt.instancesOf('Tile');
  assert.equal(tiles.length, 16);

  const first = tiles[0];
  const match = tiles.find((t) => t !== first && t.vars.sym === first.vars.sym);
  const mismatch = tiles.find((t) => t !== first && t.vars.sym !== first.vars.sym);

  rt.click(first.id);
  rt.click(match.id);
  assert.equal(rt.globals.get('pairs'), 1);
  assert.equal(first.vars.state, 2);
  assert.equal(match.vars.state, 2);

  const other = tiles.find((t) => t.vars.state === 0 && t.vars.sym !== mismatch.vars.sym);
  rt.click(mismatch.id);
  rt.click(other.id);
  assert.equal(rt.globals.get('locked'), 1);
  assert.equal(mismatch.vars.state, 1);
  rt.advance(1000);
  assert.equal(rt.globals.get('locked'), 0);
  assert.equal(mismatch.vars.state, 0);
  assert.equal(other.vars.state, 0);
  assert.deepEqual(rt.errors, []);
});

test('word-guess runtime: creates 30 cells and scores a correct guess', () => {
  const rt = new Runtime(buildTemplate('word-guess'));
  rt.start();
  assert.equal(rt.instancesOf('Cell').length, 30);
  const secret = rt.globals.get('Secret');
  rt.typeInto(rt.instancesOf('GuessInput')[0].id, secret.toLowerCase());
  rt.click(rt.instancesOf('GuessBtn')[0].id);
  assert.equal(rt.globals.get('gameOver'), 1);
  assert.equal(rt.globals.get('wins'), 1);
  assert.equal(rt.instancesOf('Cell')[0].props.color, '#2fa36b');
  assert.deepEqual(rt.errors, []);
});

test('jam-pad runtime: builds 32 grid cells, toggles steps, plays notes and learns song', () => {
  const synthCalls = [];
  const rt = new Runtime(buildTemplate('jam-pad'), { hooks: { synth: (cmd, data) => synthCalls.push([cmd, data]) } });
  rt.start();
  assert.equal(rt.instancesOf('Cell').length, 32);
  const cell0 = rt.instancesOf('Cell')[0];
  const before = cell0.vars.on;
  rt.click(cell0.id);
  assert.notEqual(cell0.vars.on, before);

  rt.key('A', true);
  assert.ok(synthCalls.some(([c]) => c === 'playNote'));
  rt.userChange(rt.instancesOf('SongPick')[0].id, 'Twinkle Twinkle');
  assert.equal(rt.globals.get('learnMode'), 1);
  assert.deepEqual(rt.errors, []);
});

test('ai-shapes runtime: adapts ScoreRows dynamically to any Model.classes and Model.probs', () => {
  const rt = new Runtime(buildTemplate('ai-shapes'));
  rt.start();
  rt.modelResult({
    label: 'Cat',
    confidence: 88,
    scores: { Cat: 88, Dog: 9, Bird: 3 },
    classes: ['Cat', 'Dog', 'Bird'],
    probs: [88, 9, 3],
  });
  assert.match(rt.instancesOf('ResultText')[0].props.text, /Cat \(88%\)/);
  assert.deepEqual(rt.globals.get('ScoreRows'), [
    { label: 'Cat', score: 88 },
    { label: 'Dog', score: 9 },
    { label: 'Bird', score: 3 },
  ]);
  assert.equal(rt.globals.get('History').length, 1);

  rt.userChange(rt.instancesOf('ModeTabs')[0].id, 'Use your own model');
  assert.equal(rt.instancesOf('GuideTitle')[0].props.visible, true);
  assert.equal(rt.instancesOf('Pad')[0].props.visible, false);
  assert.deepEqual(rt.errors, []);
});

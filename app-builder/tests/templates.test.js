// Unit and headless runtime tests for the tiered Templates library (src/templates.js)
// and Wave 1 enhancements (Model.classes / Model.probs, shapes-model.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEMPLATES, TEMPLATE_TIERS, templatesIn, buildTemplate, loadTemplate, templateById } from '../src/templates.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { validateSheet } from '../src/core/catalog.js';
import { checkProject } from '../src/core/project.js';
import { shareOf, ownTables, signsIn, lockProblem, fieldsProblem } from '../src/core/supabase.js';
import { Runtime } from '../src/core/runtime.js';
import { noteFull, PIANO_LOW, PIANO_HIGH } from '../src/core/instruments.js';
import { validateHead, runHead } from '../src/core/pattern-model.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('every template builds, validates cleanly with 0 warnings, and round-trips through Event Text', () => {
  const tierIds = new Set(TEMPLATE_TIERS.map((t) => t.id));
  assert.ok(TEMPLATES.length >= 16);

  for (const tpl of TEMPLATES) {
    assert.ok(tierIds.has(tpl.tier), `${tpl.id} has valid tier ${tpl.tier}`);
    if (tpl.also) assert.ok(tierIds.has(tpl.also) && tpl.also !== tpl.tier, `${tpl.id} has a valid second group`);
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

  rt.click(rt.instancesOf('FlipButton')[0].id);
  assert.match(card(), /Carbon dioxide/);

  rt.click(rt.instancesOf('GotItButton')[0].id);
  assert.match(stats(), /Score: 1/);
  assert.match(card(), /largest planet/);

  rt.click(rt.instancesOf('MissedButton')[0].id);
  assert.equal(rt.globals.get('missed').length, 1);

  for (let i = 0; i < 10; i++) rt.click(rt.instancesOf('GotItButton')[0].id);
  assert.equal(rt.globals.get('done'), 1);
  assert.equal(rt.instancesOf('RetryButton')[0].props.visible, true);

  rt.click(rt.instancesOf('RetryButton')[0].id);
  assert.match(card(), /largest planet/);
  rt.click(rt.instancesOf('MissedButton')[0].id); assert.match(card(), /largest planet/, 'missed again, so it comes back');
  rt.click(rt.instancesOf('GotItButton')[0].id);
  assert.match(card(), /Every card mastered/, 'the round ends once every missed card is right');
  assert.equal(rt.instancesOf('RetryButton')[0].props.visible, false);
  rt.click(rt.instancesOf('RestartButton')[0].id); assert.match(card(), /photosynthesis/);
  assert.deepEqual(rt.errors, []);
});
test('flashcards in the Revision site: a page can choose the topic, and hears which one the card is from and when a topic is finished', () => {
  const sent = [], rt = new Runtime(buildTemplate('flashcards', { inSite: true }), { hooks: { sendToEmbed: (_, name, value) => sent.push([name, value]) } });
  const press = (name) => rt.click(rt.instancesOf(name)[0].id), text = (name) => rt.instancesOf(name)[0].props.text;
  rt.start(); rt.tick(); press('GotItButton');
  assert.deepEqual(sent.splice(0), [['topic', 'Living things'], ['topic', 'Space']]);
  rt.embedMessage('web-page', 'chooseTopic', 'Geography'); rt.tick();
  assert.match(text('TopicText'), /Geography .* Card 1 of 4/); assert.match(text('StatsText'), /Score: 0/);
  press('MissedButton'); for (let i = 0; i < 3; i++) press('GotItButton');
  assert.deepEqual(sent.splice(0), [['topic', 'Geography']], 'a missed card is still to do');
  press('RetryButton'); press('GotItButton');
  assert.deepEqual(sent.splice(0), [['geographyDone', 'yes']]);
  assert.deepEqual(rt.errors, []);
});

test('pretend users: each book has an owner, and only the chosen person can change theirs', () => {
  const disk = new Map(), store = { load: (k) => (disk.has(k) ? JSON.parse(disk.get(k)) : undefined), save: (k, v) => disk.set(k, JSON.stringify(v)) };
  const visit = () => { const rt = new Runtime(buildTemplate('pretend-users'), { store }); rt.start(); rt.tick(); return rt; };
  let rt = visit();
  const one = (name) => rt.instancesOf(name)[0], text = (name) => one(name).props.text, press = (name) => rt.click(one(name).id);
  const shown = () => rt.viewItems(one('LogTable')).map((r) => r.book), row = (book) => rt.globals.get('readingLog').find((r) => r.book === book);
  assert.match(text('PretendText'), /isn't a real sign-in/);
  assert.deepEqual(shown(), ['The Paper Lighthouse', 'Storm Over Gull Island']); assert.equal(text('HeadingText'), "Ana's books (2)");

  rt.userChange(one('PersonPicker').id, 'Ben');
  assert.deepEqual(shown(), ['Robots at Breakfast', 'The Last Map']);
  rt.itemClick(one('LogTable').id, 1); assert.equal(row('The Last Map').finished, 'yes');
  rt.itemClick(one('LogTable').id, 1); assert.equal(row('The Last Map').finished, 'no');
  press('AddButton'); assert.equal(rt.globals.get('readingLog').length, 5, 'a book needs a name');
  rt.typeInto(one('BookInput').id, 'Moon Garden'); press('AddButton');
  assert.deepEqual({ ...row('Moon Garden') }, { owner: 'Ben', book: 'Moon Garden', finished: 'no' }); assert.equal(text('HeadingText'), "Ben's books (3)");

  press('EveryoneButton'); assert.equal(shown().length, 6);
  rt.itemClick(one('LogTable').id, 2); assert.equal(row('Storm Over Gull Island').finished, 'no', "Ben can't change Ana's"); assert.match(text('MessageText'), /That's Ana's book/);
  rt.userChange(one('PersonPicker').id, 'Ana'); assert.equal(shown().length, 2, 'choosing a person goes back to their own books');
  rt.itemClick(one('LogTable').id, 1); assert.equal(row('Storm Over Gull Island').finished, 'yes');
  press('EveryoneButton'); press('MineButton'); assert.equal(shown().length, 2); assert.deepEqual(rt.errors, []);

  rt = visit(); assert.equal(row('Moon Garden').owner, 'Ben'); assert.equal(row('Storm Over Gull Island').finished, 'yes');
  assert.deepEqual(rt.errors, []);
});

test('budget runtime: totals, add expense, filter, and remove row', () => {
  const rt = new Runtime(buildTemplate('budget'));
  rt.start();
  assert.equal(rt.globals.get('spent'), 49);
  assert.equal(rt.globals.get('categoryTotals')[0].total, 9.5);

  rt.typeInto(rt.instancesOf('ItemInput')[0].id, 'Coffee');
  rt.typeInto(rt.instancesOf('AmountInput')[0].id, '4.5');
  rt.click(rt.instancesOf('AddButton')[0].id);
  assert.equal(rt.globals.get('spent'), 53.5);
  assert.equal(rt.globals.get('categoryTotals')[0].total, 14);

  const view = rt.instancesOf('ExpensesView')[0];
  rt.userChange(rt.instancesOf('FilterPicker')[0].id, 'Food');
  assert.equal(rt.viewItems(view).length, 2);

  rt.itemClick(view.id, 0);
  assert.equal(rt.globals.get('expenses').length, 4);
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
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('NewTitleInput')[0]), true);
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('Grid')[0]), false);

  rt.typeInto(rt.instancesOf('NewTitleInput')[0].id, 'Fruit Salad');
  // Switch away and back — tab panel keeps typed input state
  rt.userChange(rt.instancesOf('NavTabs')[0].id, 'Browse');
  rt.userChange(rt.instancesOf('NavTabs')[0].id, 'Add new');
  assert.equal(rt.instancesOf('NewTitleInput')[0].props.text, 'Fruit Salad');
  rt.typeInto(rt.instancesOf('NewTimeInput')[0].id, '7');
  rt.typeInto(rt.instancesOf('NewStepsInput')[0].id, 'Chop and mix.');
  rt.click(rt.instancesOf('SaveRecipeButton')[0].id);
  assert.equal(rt.globals.get('recipes').length, 7);
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('Grid')[0]), true);
  assert.deepEqual(rt.errors, []);
});

test('field-guide runtime: gallery selection, tab switch, and save without camera/mic', () => {
  const rt = new Runtime(buildTemplate('field-guide'));
  rt.start();
  rt.itemClick(rt.instancesOf('FindCards')[0].id, 1);
  assert.match(rt.instancesOf('SelectedTitle')[0].props.text, /Dragonfly/);

  rt.userChange(rt.instancesOf('ModeTabs')[0].id, 'New find');
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('FindNameInput')[0]), true);
  rt.typeInto(rt.instancesOf('FindNameInput')[0].id, 'Moss rock');
  rt.typeInto(rt.instancesOf('FindSpotInput')[0].id, 'Creek');
  rt.click(rt.instancesOf('SaveFindButton')[0].id);
  assert.equal(rt.globals.get('finds').length, 7);
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('FindCards')[0]), true);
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
  const secret = rt.globals.get('secret');
  rt.typeInto(rt.instancesOf('GuessInput')[0].id, secret.toLowerCase());
  rt.click(rt.instancesOf('GuessButton')[0].id);
  assert.equal(rt.globals.get('gameOver'), 1);
  assert.equal(rt.globals.get('wins'), 1);
  assert.equal(rt.instancesOf('Cell')[0].props.color, '#1f7a4d');
  assert.deepEqual(rt.errors, []);
});

test('flashcards: the template has no messages, so a deck can have any topics', () => {
  const project = buildTemplate('flashcards'), sent = [];
  assert.doesNotMatch(templateById('flashcards').text, /WebPage|the page/);
  project.variables.find((v) => v.name === 'deck').value.forEach((r) => { r.topic = 'French'; });
  const rt = new Runtime(project, { hooks: { sendToEmbed: (...a) => sent.push(a) } }); rt.start(); rt.tick();
  assert.equal(rt.instancesOf('TopicText')[0].props.text, 'French  ·  Card 1 of 12');
  assert.deepEqual([sent, rt.errors], [[], []]);
});

test('budget: a category renamed in its table is renamed in both dropdowns, and its bar still adds up', () => {
  const project = buildTemplate('budget'), table = (name) => project.variables.find((v) => v.name === name).value;
  table('categoryTotals')[0].category = 'Groceries'; table('expenses')[0].category = 'Groceries';
  const rt = new Runtime(project); rt.start(); rt.tick();
  assert.deepEqual(rt.globals.get('categoryTotals').map((r) => r.total), [9.5, 15, 18, 6.5, 0]);
  assert.deepEqual(rt.globals.get('filterChoices'), ['All', 'Groceries', 'Transport', 'Fun', 'Study', 'Other']);
  rt.userChange(rt.instancesOf('CategoryPicker')[0].id, 'Groceries');
  rt.typeInto(rt.instancesOf('ItemInput')[0].id, 'Rice'); rt.typeInto(rt.instancesOf('AmountInput')[0].id, '3'); rt.click(rt.instancesOf('AddButton')[0].id);
  assert.equal(rt.globals.get('categoryTotals')[0].total, 12.5);
  rt.userChange(rt.instancesOf('FilterPicker')[0].id, 'Groceries'); assert.equal(rt.viewItems(rt.instancesOf('ExpensesView')[0]).length, 2);
  rt.userChange(rt.instancesOf('FilterPicker')[0].id, 'All'); assert.equal(rt.viewItems(rt.instancesOf('ExpensesView')[0]).length, 5);
  assert.deepEqual(rt.errors, []);
});

test('word-guess: a wrong guess shows its letters, and colours each square by itself', () => {
  const GREEN = '#1f7a4d', ORANGE = '#b45309', GREY = '#475569', project = buildTemplate('word-guess');
  project.variables.find((v) => v.name === 'words').value = ['PLANT'];
  const rt = new Runtime(project); rt.start();
  const row = (word, n) => {
    rt.typeInto(rt.instancesOf('GuessInput')[0].id, word); rt.click(rt.instancesOf('GuessButton')[0].id);
    const at = (name) => rt.instancesOf(name).slice(n * 5, n * 5 + 5).map((i) => i.props);
    assert.equal(at('Letter').map((p) => p.text).join(''), word.toUpperCase());
    return at('Cell').map((p) => p.color);
  };
  assert.deepEqual(row('plumb', 0), [GREEN, GREEN, GREY, GREY, GREY]);
  assert.deepEqual(row('NOTES', 1), [ORANGE, GREY, ORANGE, GREY, GREY]);
  assert.deepEqual(row('LLAMA', 2), [GREY, GREEN, GREEN, GREY, GREY], 'a double letter counts once');
  assert.deepEqual(row('ALLOY', 3), [ORANGE, GREEN, GREY, GREY, GREY]);
  assert.equal(rt.instancesOf('Letter')[20].props.text, '', 'the next row is still empty');
  rt.click(rt.instancesOf('NewButton')[0].id);
  assert.deepEqual([rt.instancesOf('Cell').length, rt.instancesOf('Letter').length], [30, 30]);
  assert.ok(rt.instancesOf('Letter').every((i) => i.props.text === ''));
  assert.deepEqual(rt.errors, []);
});

const jamPad = () => {
  const out = [], rt = new Runtime(buildTemplate('jam-pad'), { hooks: { synth: (cmd, data) => out.push([cmd, data]) } }); rt.start();
  const the = (name) => rt.instancesOf(name)[0];
  return { rt, the, text: (name) => the(name).props.text, pick: (name, value) => rt.userChange(the(name).id, value), marked: () => the('Piano').props.marked, notes: () => out.splice(0).filter(([c]) => c === 'playInstrument').map(([, d]) => d) };
};

test('make-a-tune: plays its tune once, a beat at a time, on the instrument chosen, and can be undone or started again', () => {
  const played = [], rt = new Runtime(buildTemplate('make-a-tune'), { hooks: { synth: (cmd, data) => played.push([cmd, data]) } }); rt.start();
  const one = (name) => rt.instancesOf(name)[0], press = (name) => { rt.click(one(name).id); rt.tick(); }, shown = () => one('TuneText').props.text;
  const key = (note) => { rt.userChange(one('Piano').id, { down: note }); rt.userChange(one('Piano').id, { up: note }); };
  assert.equal(shown(), 'E  D  C  D  E  E  E');
  press('UndoButton'); assert.equal(shown(), 'E  D  C  D  E  E');
  press('ClearButton'); assert.match(shown(), /No notes yet/); press('UndoButton');
  key(60); key(66); assert.deepEqual([shown(), rt.globals.get('tune')], ['C  F#', [60, 66]]);
  rt.userChange(one('SoundPicker').id, 'Violin'); played.length = 0; press('PlayButton');
  for (let i = 0; i < 30; i++) rt.advance(100);
  assert.deepEqual(played.filter(([, d]) => d?.dur > 0).map(([, d]) => d.note), [60, 66]);
  assert.deepEqual([rt.globals.get('playing'), one('Piano').props.marked], [0, []]);
  press('PlayButton'); press('ClearButton'); assert.equal(rt.globals.get('playing'), 0);
  assert.deepEqual(rt.errors, []);
});

test('the Templates window: each group has something in it, and every embed is with the embeds', () => {
  for (const t of TEMPLATE_TIERS) assert.ok(templatesIn(t.id).length, t.id);
  assert.deepEqual(TEMPLATES.filter((t) => t.also).map((t) => [t.id, t.tier, t.also]), [['kanban', 'data', 'work'], ['fieldwork-log', 'data', 'science'], ['cool-room', 'work', 'science']]);
  const embeds = TEMPLATES.filter((t) => !['lessons'].includes(t.tier) && buildTemplate(t.id).pages?.length).map((t) => t.id);
  assert.deepEqual(TEMPLATES.filter((t) => t.tier === 'embeds').map((t) => t.id), embeds);
});

test('jam-pad: the piano marks the notes of the scale chosen, and A to K play them', () => {
  const { rt, text, pick, marked, notes } = jamPad();
  assert.deepEqual(marked(), [60, 62, 64, 65, 67, 69, 71, 72]);
  pick('ScalePicker', 'A Minor'); assert.deepEqual(marked(), [69, 71, 72, 74, 76, 77, 79, 81]); assert.equal(text('RowLabel0'), 'Lead E5');
  rt.key('a', true); rt.key('a', false); assert.equal(notes()[0].note, 69); assert.equal(text('Status'), 'Played A4 (MIDI 69)');
  // each scale's names match its notes, and the piano has a key for each
  for (const s of rt.globals.get('scales')) { assert.deepEqual(s.names, s.notes.map(noteFull)); assert.ok(s.notes.every((n) => n >= PIANO_LOW && n <= PIANO_HIGH)); }
  assert.deepEqual(rt.errors, []);
});

test('jam-pad: learns a song from the piano, a music keyboard or A to K', () => {
  const { rt, the, text, pick, marked } = jamPad();
  pick('SongPicker', 'Mary Had a Little Lamb'); assert.deepEqual(marked(), [64]); assert.match(text('GuideMessage'), /E4 .*Streak: 0/);
  rt.userChange(the('Piano').id, 64); assert.deepEqual(marked(), [62]); assert.equal(text('Judge'), '★ Nice!');
  rt.midiEvent({ kind: 'noteOn', note: 62, velocity: 90 }); assert.deepEqual(marked(), [60]); assert.match(text('GuideMessage'), /Streak: 2/);
  rt.key('A', true); assert.deepEqual(marked(), [62]);
  rt.userChange(the('Piano').id, 71); assert.deepEqual(marked(), [62], 'a wrong note stays on the same key'); assert.match(text('GuideMessage'), /Streak: 0/);
  pick('SongPicker', 'Off'); assert.equal(marked().length, 8); assert.equal(text('Judge'), '');
  assert.deepEqual(rt.errors, []);
});

test('jam-pad: the grid, its beat and the piano use the sound chosen', () => {
  const { rt, the, pick, notes } = jamPad();
  const before = rt.globals.get('grid')[0][0];
  rt.gridClick(the('SequencerGrid').id, 0, 0); assert.notEqual(rt.globals.get('grid')[0][0], before);
  rt.gridClick(the('SequencerGrid').id, 0, 0);
  for (const name of the('SoundPicker').props.options.split(',').map((o) => o.trim())) { pick('SoundPicker', name); assert.equal(the('Piano').props.instrument, name); }
  pick('SoundPicker', 'Organ'); rt.click(the('PlayButton').id); rt.advance(220); rt.tick();
  rt.userChange(the('Piano').id, 61);
  assert.deepEqual(notes().map((d) => [d.preset, d.note]), [['Organ', 67], ['Organ', 61]]);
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
  assert.deepEqual(rt.globals.get('scoreRows'), [
    { label: 'Cat', score: 88 },
    { label: 'Dog', score: 9 },
    { label: 'Bird', score: 3 },
  ]);
  assert.equal(rt.globals.get('history').length, 1);

  rt.userChange(rt.instancesOf('ModeTabs')[0].id, 'Use your own model');
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('GuideTitle')[0]), true);
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('Pad')[0]), false);
  assert.deepEqual(rt.errors, []);
});

test('checklist runtime: tick with today() stamp, add item, reset day, remove last', () => {
  const fixed = new Date(2026, 11, 16, 10, 0, 0);
  const rt = new Runtime(buildTemplate('checklist'), { clock: () => fixed });
  rt.start();
  assert.equal(rt.globals.get('doneCount'), 0);
  rt.itemClick(rt.instancesOf('HabitTable')[0].id, 0);
  assert.equal(rt.globals.get('doneCount'), 1);
  assert.equal(rt.globals.get('habits')[0].lastDone, '2026-12-16');

  rt.typeInto(rt.instancesOf('NewInput')[0].id, 'Practise piano');
  rt.click(rt.instancesOf('AddButton')[0].id);
  assert.equal(rt.globals.get('habits').length, 5);

  rt.click(rt.instancesOf('ResetButton')[0].id);
  assert.equal(rt.globals.get('doneCount'), 0);
  rt.click(rt.instancesOf('RemoveLastButton')[0].id);
  assert.equal(rt.globals.get('habits').length, 4);
  assert.deepEqual(rt.errors, []);
});

test('timer-scoreboard runtime: preset, countdown to 0, and team scoring', () => {
  const rt = new Runtime(buildTemplate('timer-scoreboard'));
  rt.start();
  rt.click(rt.instancesOf('Preset')[0].id); // 30 sec copy
  assert.equal(rt.globals.get('secs'), 30);
  rt.click(rt.instancesOf('StartButton')[0].id);
  for (let i = 0; i < 30; i++) rt.advance(1000);
  assert.equal(rt.globals.get('secs'), 0);
  assert.equal(rt.globals.get('running'), 0);
  assert.match(rt.instancesOf('StatusText')[0].props.text, /Time's up/);

  rt.click(rt.instancesOf('APlus5Button')[0].id);
  rt.click(rt.instancesOf('BPlus1Button')[0].id);
  assert.equal(rt.globals.get('scoreA'), 5);
  assert.equal(rt.globals.get('scoreB'), 1);
  assert.match(rt.instancesOf('LeadText')[0].props.text, /Team A leads/);
  assert.deepEqual(rt.errors, []);
});

test('toolkit runtime: Bill split, Units, and Grade Return functions', () => {
  const rt = new Runtime(buildTemplate('toolkit'));
  rt.start();
  assert.match(rt.instancesOf('BillResult')[0].props.text, /17\.6/);

  rt.userChange(rt.instancesOf('ToolTabs')[0].id, 'Units');
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('UnitInput')[0]), true);
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('BillInput')[0]), false);
  rt.userChange(rt.instancesOf('ModePicker')[0].id, 'C to F');
  rt.typeInto(rt.instancesOf('UnitInput')[0].id, '100');
  assert.match(rt.instancesOf('UnitResult')[0].props.text, /= 212/);

  rt.userChange(rt.instancesOf('ToolTabs')[0].id, 'Grade');
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('ScoreInput')[0]), true);
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('UnitInput')[0]), false);
  rt.typeInto(rt.instancesOf('ScoreInput')[0].id, '45');
  rt.typeInto(rt.instancesOf('OutOfInput')[0].id, '50');
  assert.match(rt.instancesOf('GradeResult')[0].props.text, /90%.*Grade A/);

  // Switching back to Units preserves typed input
  rt.userChange(rt.instancesOf('ToolTabs')[0].id, 'Units');
  assert.equal(rt.instancesOf('UnitInput')[0].props.text, '100');
  assert.deepEqual(rt.errors, []);
});

test('logbook runtime: auto-stamps today() and time(), filters, and deletes selected', () => {
  const fixed = new Date(2026, 11, 16, 14, 22, 0);
  const rt = new Runtime(buildTemplate('logbook'), { clock: () => fixed });
  rt.start();
  rt.typeInto(rt.instancesOf('NoteInput')[0].id, 'Built Wave 2 templates');
  rt.click(rt.instancesOf('SaveButton')[0].id);
  const entries = rt.globals.get('entries');
  assert.equal(entries.length, 4);
  assert.equal(entries[3].date, '2026-12-16');
  assert.equal(entries[3].time, '14:22');

  const view = rt.instancesOf('LogView')[0];
  rt.typeInto(rt.instancesOf('SearchInput')[0].id, 'Wave 2');
  assert.equal(rt.viewItems(view).length, 1);
  rt.itemClick(view.id, 0);
  rt.click(rt.instancesOf('DeleteButton')[0].id);
  assert.equal(rt.globals.get('entries').length, 3);
  assert.deepEqual(rt.errors, []);
});

test('kanban runtime: moves tasks across filtered Cards columns and updates counts', () => {
  const fixed = new Date(2026, 11, 16, 15, 0, 0);
  const rt = new Runtime(buildTemplate('kanban'), { clock: () => fixed });
  rt.start();
  const todo = rt.instancesOf('TodoCards')[0];
  const doing = rt.instancesOf('DoingCards')[0];
  assert.equal(rt.viewItems(todo).length, 3);
  assert.equal(rt.viewItems(doing).length, 1);

  rt.itemClick(todo.id, 0);
  assert.equal(rt.viewItems(todo).length, 2);
  assert.equal(rt.viewItems(doing).length, 2);

  rt.typeInto(rt.instancesOf('TaskInput')[0].id, 'Publish release');
  rt.click(rt.instancesOf('AddButton')[0].id);
  assert.equal(rt.viewItems(todo).length, 3);
  assert.deepEqual(rt.errors, []);
});

test('data-logger runtime: CalcAvg Return function, add trial, sort, and remove', () => {
  const rt = new Runtime(buildTemplate('data-logger'));
  rt.start();
  rt.typeInto(rt.instancesOf('LabelInput')[0].id, '50 cm');
  rt.typeInto(rt.instancesOf('T1Input')[0].id, '0.80');
  rt.typeInto(rt.instancesOf('T2Input')[0].id, '0.83');
  rt.typeInto(rt.instancesOf('T3Input')[0].id, '0.86');
  rt.click(rt.instancesOf('AddButton')[0].id);
  const rows = rt.globals.get('trials');
  assert.equal(rows.length, 5);
  assert.equal(rows[4].avg, 0.83);

  rt.click(rt.instancesOf('SortAverageButton')[0].id);
  assert.equal(rt.globals.get('trials')[0].label, '50 cm');
  assert.deepEqual(rt.errors, []);
});

test('linked-tables runtime: filters Tracks by clicked Playlist and adds linked rows', () => {
  const rt = new Runtime(buildTemplate('linked-tables'));
  rt.start();
  const tr = rt.instancesOf('TrackTable')[0];
  assert.equal(rt.viewItems(tr).length, 6);
  rt.itemClick(rt.instancesOf('PlaylistTable')[0].id, 0); // Focus
  assert.equal(rt.viewItems(tr).length, 2);
  rt.itemClick(tr.id, 0);
  assert.match(rt.instancesOf('NowPlaying')[0].props.text, /Soft Horizon/);

  rt.click(rt.instancesOf('ShowAllButton')[0].id);
  assert.equal(rt.viewItems(tr).length, 6);
  rt.typeInto(rt.instancesOf('NewPlaylistInput')[0].id, 'Jazz');
  rt.click(rt.instancesOf('AddPlaylistButton')[0].id);
  assert.equal(rt.globals.get('playlists').length, 4);
  assert.deepEqual(rt.errors, []);
});

test('sketchbook runtime: Grid colour palette, pen slider, and loading saved card background', () => {
  const rt = new Runtime(buildTemplate('sketchbook'));
  rt.start();
  rt.gridClick(rt.instancesOf('PaletteGrid')[0].id, 0, 1); // #e5484d
  assert.equal(rt.instancesOf('Pad')[0].props.color, '#e5484d');
  rt.userChange(rt.instancesOf('SizeSlider')[0].id, 14);
  assert.equal(rt.instancesOf('Pad')[0].props.pen, 14);
  rt.itemClick(rt.instancesOf('Gallery')[0].id, 0);
  assert.equal(rt.instancesOf('Pad')[0].props.background, 'star');
  assert.deepEqual(rt.errors, []);
});

test('story-guide runtime: branches across screens with Inventory and All screens RestartButton', () => {
  const rt = new Runtime(buildTemplate('story-guide'));
  rt.start();
  rt.click(rt.instancesOf('TakeLanternButton')[0].id);
  assert.deepEqual(rt.globals.get('inventory'), ['Lantern']);
  rt.click(rt.instancesOf('RidgeButton')[0].id);
  assert.equal(rt.screen.name, 'Ridge');
  rt.click(rt.instancesOf('ShortcutButton')[0].id);
  assert.equal(rt.screen.name, 'Ending');
  assert.match(rt.instancesOf('Outcome')[0].props.text, /lantern lighting every step/);

  rt.click(rt.instancesOf('RestartButton')[0].id);
  assert.equal(rt.screen.name, 'Start');
  assert.deepEqual(rt.globals.get('inventory'), []);
  assert.deepEqual(rt.errors, []);
});

test('grid-studio runtime: paints cells with Grid palette, toggles eraser, and loads presets', () => {
  const rt = new Runtime(buildTemplate('grid-studio'));
  rt.start();
  const pal = rt.instancesOf('PaletteGrid')[0];
  const grid = rt.instancesOf('CanvasGrid')[0];
  rt.gridClick(pal.id, 0, 2); // #22c55e
  assert.equal(rt.globals.get('brush'), '#22c55e');
  rt.gridClick(grid.id, 0, 0);
  assert.equal(rt.globals.get('pixels')[0][0], '#22c55e');
  rt.click(rt.instancesOf('ClearButton')[0].id);
  assert.equal(rt.globals.get('pixels')[0][0], 0);
  assert.deepEqual(rt.errors, []);
});

test('reflex-arcade runtime: starts round, scores hits, speeds up, and records high score', () => {
  const rt = new Runtime(buildTemplate('reflex-arcade'), { random: () => 0.5 });
  rt.start();
  rt.click(rt.instancesOf('StartButton')[0].id);
  assert.equal(rt.instancesOf('Target')[0].props.visible, true);
  rt.click(rt.instancesOf('Target')[0].id);
  rt.click(rt.instancesOf('Target')[0].id);
  assert.equal(rt.globals.get('score'), 2);
  for (let i = 0; i < 20; i++) rt.advance(1000);
  assert.equal(rt.globals.get('playing'), 0);
  assert.equal(rt.globals.get('highScore'), 2);
  assert.deepEqual(rt.errors, []);
});

test('soundboard runtime: triggers pads by Grid click, keyboard, and MIDI', () => {
  const rt = new Runtime(buildTemplate('soundboard'));
  rt.start();
  rt.gridClick(rt.instancesOf('PadGrid')[0].id, 0, 1);
  assert.match(rt.instancesOf('StatusText')[0].props.text, /Pop/);
  rt.key('5', true);
  assert.match(rt.instancesOf('StatusText')[0].props.text, /Beat/);
  rt.midiEvent({ kind: 'noteOn', note: 60, velocity: 100, channel: 1 });
  assert.match(rt.instancesOf('StatusText')[0].props.text, /pad 5/);
  assert.deepEqual(rt.errors, []);
});

test('custom-embed runtime: sends Slider value to Gauge and receives headless MathHelper replies', () => {
  const sent = [];
  const rt = new Runtime(buildTemplate('custom-embed'), { hooks: { sendToEmbed: (id, name, val) => sent.push([name, val]) } });
  rt.start();
  rt.click(rt.instancesOf('HighButton')[0].id);
  assert.ok(sent.some(([n, v]) => n === 'value' && v === 95));

  rt.click(rt.instancesOf('FactorButton')[0].id);
  assert.ok(sent.some(([n, v]) => n === 'number' && v === 360));
  const helper = rt.instancesOf('MathHelper')[0];
  rt.embedMessage(helper.id, 'factors', '2 × 2 × 2 × 3 × 3 × 5');
  rt.embedMessage(helper.id, 'isPrime', 'no');
  assert.match(rt.instancesOf('FactorsText')[0].props.text, /360 = 2 × 2 × 2 × 3 × 3 × 5/);
  assert.equal(rt.instancesOf('PrimeText')[0].props.text, 'Composite number');
  assert.deepEqual(rt.errors, []);
});

test('loan-tracker runtime: check out gear, overdue amber/red tint, return click, Prompt Other, fault log, Excel export, confirm clear', () => {
  let minute = 0;
  const clock = () => new Date(2026, 11, 16, 9, minute, 0);
  const rt = new Runtime(buildTemplate('loan-tracker'), { clock });
  rt.start();

  // Check out Micro:bit for "b4" at 09:00
  rt.userChange(rt.instancesOf('BorrowerInput')[0].id, 'b4');
  rt.click(rt.instancesOf('BoardButton')[0].id);
  assert.equal(rt.getVar('outCount'), 1);
  assert.equal(rt.tableOf('loans')[0].borrower, 'B4');
  assert.equal(rt.tableOf('loans')[0].colour, '#e5f0ff');

  // Advance clock to 09:16 -> amber (#fff4df) on timer refresh
  minute = 16;
  rt.advance(30000);
  assert.equal(rt.tableOf('loans')[0].mins, 16);
  assert.equal(rt.tableOf('loans')[0].colour, '#fff4df');

  // Advance clock to 09:31 -> red (#fde8e8)
  minute = 31;
  rt.advance(30000);
  assert.equal(rt.tableOf('loans')[0].colour, '#fde8e8');

  // Tap OutCards[0] to mark B4 returned
  rt.itemClick(rt.instancesOf('OutCards')[0].id, 0);
  assert.equal(rt.getVar('outCount'), 0);
  assert.equal(rt.getVar('returnedToday'), 1);
  assert.equal(rt.tableOf('loans')[0].status, 'Returned');

  // Check out Other via Prompt dialog
  rt.userChange(rt.instancesOf('BorrowerInput')[0].id, 'b7');
  rt.click(rt.instancesOf('OtherButton')[0].id);
  assert.equal(rt.pendingDialog?.tag, 'other');
  rt.confirmDialog('other', 'USB-C cable');
  assert.equal(rt.tableOf('loans')[1].item, 'Other: USB-C cable');

  // Log fault + export Excel
  rt.userChange(rt.instancesOf('FaultInput')[0].id, 'Low solder wire');
  rt.click(rt.instancesOf('FaultButton')[0].id);
  assert.equal(rt.getVar('faultsToday'), 1);
  rt.click(rt.instancesOf('ExcelButton')[0].id);
  assert.equal(rt.lastExport.kind, 'xlsx');

  // Switch tabs via ViewTabs panel (no manual Show/Hide)
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('OutCards')[0]), true);
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('HistoryTable')[0]), false);
  rt.userChange(rt.instancesOf('ViewTabs')[0].id, 'History');
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('HistoryTable')[0]), true);
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('OutCards')[0]), false);
  rt.userChange(rt.instancesOf('ViewTabs')[0].id, 'Faults & Export');
  assert.equal(rt.isEffectivelyVisible(rt.instancesOf('ExcelButton')[0]), true);

  // Confirm Clear all
  rt.click(rt.instancesOf('ClearButton')[0].id);
  assert.equal(rt.pendingDialog?.tag, 'clearAll');
  rt.confirmDialog('clearAll');
  assert.equal(rt.tableOf('loans').length, 0);
  assert.equal(rt.tableOf('faults').length, 0);
  assert.deepEqual(rt.errors, []);
});

test('linear explorer: tells its page which way the line goes, once each time that changes, and gets a slope from it', () => {
  const sent = [], rt = new Runtime(buildTemplate('linear-explorer'), { hooks: { sendToEmbed: (_, name, value) => sent.push([name, value]) } });
  const graph = () => rt.instancesOf('Graph')[0].props.value;
  const page = (value) => { rt.embedMessage('web-page', 'slope', value); rt.tick(); };
  rt.start(); rt.tick(); rt.tick();
  assert.deepEqual(sent, [['direction', 'up']]);
  page(3); assert.equal(graph(), 3); assert.equal(rt.instancesOf('Result')[0].props.text, 'Slope: 3');
  page(0); page(-2); page(-9);
  assert.equal(graph(), -5, 'kept to what the graph can show');
  assert.deepEqual(sent.map(([, v]) => v), ['up', 'flat', 'down']);
});
test('field guide: a page can show one place or all of them, and hears which place the find it shows lives at', () => {
  const sent = [], rt = new Runtime(buildTemplate('field-guide'), { hooks: { sendToEmbed: (_, name, value) => sent.push([name, value]) } });
  const page = (value) => { rt.embedMessage('web-page', 'place', value); rt.tick(); };
  const cards = () => rt.instancesOf('FindCards')[0], shown = () => rt.viewItems(cards()).map((r) => r.name), title = () => rt.instancesOf('SelectedTitle')[0].props.text;
  rt.start(); rt.tick();
  page('Fern gully'); assert.deepEqual(shown(), ['Tree fern', 'Orange fungi']); assert.equal(title(), 'Tree fern, Fern gully');
  rt.itemClick(cards().id, 1); page('Fern gully'); assert.equal(title(), 'Orange fungi, Fern gully', 'the same place keeps the find you picked');
  page('all'); assert.equal(shown().length, 6); assert.equal(title(), 'Orange fungi, Fern gully');
  rt.itemClick(cards().id, 0); assert.equal(title(), 'Banjo frog, Creek');
  assert.deepEqual(sent, [['spot', 'Fern gully'], ['spot', 'Fern gully'], ['spot', 'Creek']]);
  assert.deepEqual(rt.errors, []);
});
test('case-timeline and changes-log: an entry goes in date order, and the log adds up what was agreed', () => {
  for (const [id, form, what] of [['case-timeline', 'Entry', 'whatHappened'], ['changes-log', 'Change', 'whatChanged']]) {
    const rt = new Runtime(buildTemplate(id)); rt.start(); rt.tick();
    const one = (n) => rt.instancesOf(n)[0], text = (n) => one(n).props.text, rows = () => rt.globals.get('entries'), before = rows().length;
    const press = (n) => { rt.click(one(n).id); rt.tick(); };
    press('AddButton'); assert.equal(rt.screen.name, form);
    press('SaveButton'); assert.equal(rows().length, before, 'a blank form isn’t saved');
    rt.typeInto(one('DateInput').id, '2026-01-02'); rt.typeInto(one('WhatInput').id, 'First of all');
    if (id === 'changes-log') { rt.typeInto(one('CostInput').id, '100'); rt.typeInto(one('AgreedInput').id, 'Dana'); }
    press('SaveButton');
    assert.deepEqual([rows().length, rows()[0][what]], [before + 1, 'First of all']);
    if (id === 'changes-log') assert.match(text('CountText'), /^Agreed \$1,900\.00\. Not agreed yet \$950\.00\./);
    assert.deepEqual(rt.errors, []);
  }
});
test('request-and-decide: sent, sent back with a reason, changed, accepted, and only what each person can do shows', () => {
  const run = (organiser, rows) => { const rt = new Runtime(buildTemplate('request-and-decide')); if (rows) rt.project.variables.find((v) => v.name === 'requests').value = rows; rt.user.organiser = organiser; rt.start(); rt.tick(); return rt; };
  const tools = (rt) => { const one = (n) => rt.instancesOf(n)[0]; return { one, rows: () => rt.globals.get('requests'), press: (n) => { rt.click(one(n).id); rt.tick(); }, seen: (n) => rt.isEffectivelyVisible(one(n)), text: (n) => one(n).props.text, type: (n, w) => rt.typeInto(one(n).id, w),
    open: (what) => { const c = one('RequestCards'), at = rt.viewItems(c).findIndex((r) => r.what === what); assert.ok(at >= 0, what); rt.itemClick(c.id, at); rt.tick(); assert.equal(rt.screen.name, 'Request'); } }; };
  const stored = (rows) => rows.map(({ progress, isWaiting, isAnswered, isBack, ...r }) => r);

  // someone asks
  let rt = run(false), t = tools(rt), before = t.rows().length;
  assert.equal(t.text('CountText'), '2 waiting for an answer. 1 sent back to you.');
  assert.deepEqual([t.seen('AddButton'), t.seen('PrintButton')], [true, false]);
  t.press('AddButton');
  t.press('SendButton'); assert.equal(t.rows().length, before, 'it needs a title and a name');
  t.type('WhatInput', 'New drill'); t.type('NameInput', 'Ben'); t.type('CostInput', '120'); t.press('KeepButton');
  assert.deepEqual([rt.screen.name, t.rows().at(-1).progress, t.rows().at(-1).sentOn], ['Requests', 'Draft', '']);
  t.open('New drill'); assert.deepEqual(['SenderPart', 'SentPart', 'DecidePart', 'ReopenButton'].map(t.seen), [true, false, false, false]);
  t.press('ChangeButton'); assert.deepEqual([rt.screen.name, t.text('WhatInput')], ['Ask', 'New drill']);
  t.type('DetailInput', 'The old one smokes.'); t.press('SendButton');
  assert.deepEqual([t.rows().length, t.rows().at(-1).progress, t.rows().at(-1).details], [before + 1, 'Waiting', 'The old one smokes.']); assert.ok(t.rows().at(-1).sentOn);
  t.open('New drill'); assert.deepEqual(['SenderPart', 'SentPart', 'DecidePart', 'ReopenButton'].map(t.seen), [false, true, false, false]);
  t.press('TakeBackButton'); assert.equal(t.rows().at(-1).progress, 'Draft'); assert.ok(t.seen('SenderPart')); t.press('SendNowButton'); assert.equal(t.rows().at(-1).progress, 'Waiting');
  t.open('Paint for the open day'); assert.deepEqual(['SenderPart', 'SentPart', 'DecidePart', 'ReopenButton'].map(t.seen), [false, false, false, false], 'an answered one is only to read');
  assert.equal(t.text('AnswerText'), '21 February 2027, Lee (example): Accepted.\n\n20 February 2027, Lee (example): Sent back. Please add the receipt, then send it again.'); assert.deepEqual(rt.errors, []);

  // an organiser answers
  rt = run(true, stored(t.rows())); t = tools(rt); const drill = () => t.rows().find((r) => r.what === 'New drill');
  assert.deepEqual([t.seen('AddButton'), t.seen('PrintButton')], [false, true]);
  assert.ok(rt.viewItems(t.one('RequestCards')).every((r) => r.progress === 'Waiting'), 'the ones to answer come first');
  t.open('New drill'); assert.deepEqual(['SenderPart', 'SentPart', 'DecidePart', 'ReopenButton'].map(t.seen), [false, false, true, false]);
  t.press('AcceptButton'); assert.equal(drill().progress, 'Waiting', 'it needs a name');
  t.type('DeciderInput', 'Lee'); for (const b of ['SendBackButton', 'NoButton']) { t.press(b); assert.equal(drill().progress, 'Waiting', b + ' needs a reason'); }
  rt.userChange(t.one('ReplyPicker').id, 'Change the cost'); rt.tick(); assert.match(t.text('ReasonInput'), /\$\[amount\]/);
  t.press('SendBackButton'); assert.equal(drill().progress, 'Waiting', 'a blank is left');
  t.type('ReasonInput', 'Please bring the cost down to $90.'); t.press('SendBackButton');
  assert.deepEqual([rt.screen.name, drill().status, drill().progress, drill().reason, drill().answeredBy], ['Requests', 'Draft', 'Sent back', 'Please bring the cost down to $90.', 'Lee']); assert.ok(drill().answeredOn);
  t.open('Tap in the workroom drips'); assert.equal(t.text('DeciderInput'), 'Lee', 'the name is remembered'); t.type('ReasonInput', 'Not this time.'); t.press('NoButton');
  assert.equal(t.rows().find((r) => /^Tap/.test(r.what)).progress, 'Not accepted'); assert.deepEqual(rt.errors, []);

  // sent again, then accepted with nothing to add, and the answer changed
  rt = run(false, stored(t.rows())); t = tools(rt); t.open('New drill'); assert.match(t.text('AnswerText'), /cost down to \$90/); t.press('SendNowButton');
  rt = run(true, stored(t.rows())); t = tools(rt); t.open('New drill'); t.type('DeciderInput', 'Lee'); assert.equal(t.text('ReasonInput'), '', 'the last answer isn’t sent twice'); t.press('AcceptButton');
  assert.deepEqual([drill().progress, drill().reason], ['Accepted', '']); rt.userChange(t.one('RequestCards').id, { clearFilters: true });
  t.open('New drill'); t.press('ReopenButton'); assert.equal(drill().progress, 'Accepted', 'the answer stands until there’s a new one'); assert.deepEqual(['DecidePart', 'ReopenButton'].map(t.seen), [true, false]); assert.match(t.text('AnswerHelp'), /^Say why/);
  t.press('AcceptButton'); assert.equal(rt.screen.name, 'Request', 'changing an answer needs a reason, even for a yes'); t.type('ReasonInput', 'The budget was cut.'); t.press('NoButton');
  const day = rt.evalExpr('asDate(today())', { picked: new Map(), loop: [] }); assert.deepEqual([drill().progress, drill().answers], ['Not accepted', `${day}, Lee: Not accepted. The budget was cut.\n\n${day}, Lee: Accepted.\n\n${day}, Lee: Sent back. Please bring the cost down to $90.`]);
  rt.userChange(t.one('RequestCards').id, { clearFilters: true }); t.open('New drill'); assert.equal(t.text('AnswerText'), drill().answers); t.press('ReopenButton'); t.type('ReasonInput', 'There’s money after all.'); t.press('AcceptButton'); assert.equal(drill().answers.split('\n\n').length, 4); assert.match(drill().answers, /^[^\n]*Accepted\. There’s money after all\.\n/);
  t.open('Bus for the museum visit'); assert.ok(t.seen('DecidePart')); assert.match(t.text('AnswerHelp'), /^A yes/); t.press('AcceptButton'); assert.equal(rt.screen.name, 'Requests', 'a first yes still doesn’t need one'); assert.deepEqual(rt.errors, []);
});
test('request-and-decide starts Supabase’s setup with an organiser and a lock, and never as connected', () => {
  const p = checkProject(buildTemplate('request-and-decide')), v = p.variables.find((x) => x.name === 'requests');
  assert.equal(shareOf(v), 'organiser'); assert.equal(v.source.table, undefined); assert.deepEqual(ownTables(p), []); assert.equal(signsIn(p), null);
  const names = v.table.fields.filter((f) => !f.computed).map((f) => f.name); assert.equal(lockProblem(v.source.lock), ''); for (const c of [v.source.lock.column, ...v.source.lock.only]) assert.ok(names.includes(c), c);
  assert.equal(fieldsProblem(v), '');
});
test('document-checklist: asked for, arrived, sent back, checked by a named person, and only links are kept', () => {
  const rt = new Runtime(buildTemplate('document-checklist')); rt.start(); rt.tick(); rt.tick();
  const one = (n) => rt.instancesOf(n)[0], rows = () => rt.globals.get('documents'), press = (n) => { rt.click(one(n).id); rt.tick(); }, seen = (n) => rt.isEffectivelyVisible(one(n)), text = (n) => one(n).props.text, type = (n, w) => { rt.typeInto(one(n).id, w); rt.tick(); };
  const open = (who, what) => { const c = one('DocumentCards'), at = rt.viewItems(c).findIndex((r) => r.who === who && r.what === what); assert.ok(at >= 0, what); rt.itemClick(c.id, at); rt.tick(); assert.equal(rt.screen.name, 'Document'); };
  const row = (who, what) => rows().find((r) => r.who === who && r.what === what), PARTS = ['LinkInput', 'OpenButton', 'ComingPart', 'CheckPart', 'EditPart', 'AgainButton'], shown = () => PARTS.filter(seen);
  assert.deepEqual(rows().map((r) => r.progress), ['Late', 'Still to come', 'To check', 'Still to come', 'Checked']);
  assert.equal(text('CountText'), '3 still to come, 1 of them late. 1 to check.');

  // a usual list goes in once for each person, and another person gets their own
  const add = (who) => { press('AddUsualButton'); type('WhoForInput', who); rt.userChange(one('JobTicks').id, { option: 'Home loan', on: true }); rt.tick(); assert.deepEqual(rt.viewItems(one('ListCards')).map((r) => r.job), ['Home loan', 'Home loan', 'Home loan']); press('AddAllButton'); assert.equal(rt.screen.name, 'Documents'); };
  press('AddUsualButton'); press('AddAllButton'); type('WhoForInput', 'Cy'); press('AddAllButton'); assert.equal(rows().length, 5, 'it needs a name, and a list');
  rt.userChange(one('MainMenu').id, 'Documents'); rt.tick();
  add('Cy'); assert.equal(rows().length, 8); add('Cy'); assert.equal(rows().length, 8, 'not twice'); add('Dee'); assert.equal(rows().length, 11);

  // arrived: a link has to be one that opens anywhere, and it still isn't checked
  open('Cy', 'Photo ID'); assert.deepEqual(shown(), ['LinkInput', 'ComingPart', 'EditPart']);
  for (const wrong of ['C:\\Scans\\id.pdf', 'here: https://example.com/id']) { type('LinkInput', wrong); press('ArrivedButton'); assert.equal(row('Cy', 'Photo ID').arrivedOn, '', wrong); }
  type('LinkInput', 'https://example.com/id'); press('ArrivedButton');
  assert.equal(row('Cy', 'Photo ID').progress, 'To check'); assert.deepEqual(shown(), ['LinkInput', 'OpenButton', 'CheckPart', 'EditPart']);
  press('CheckedButton'); assert.equal(row('Cy', 'Photo ID').progress, 'To check', 'it needs the name of who checked');

  // something's wrong with it: the reason goes in the message, with everything else still to come from them and nobody else
  press('AnotherButton'); assert.equal(row('Cy', 'Photo ID').progress, 'To check', 'it needs a reason');
  type('ProblemInput', 'It’s too dark.'); press('AnotherButton'); assert.equal(rt.screen.name, 'Message');
  assert.deepEqual([row('Cy', 'Photo ID').progress, row('Cy', 'Photo ID').link], ['Still to come', '']);
  assert.equal(text('AskInput'), 'Hi Cy,\n\nCould you please send these?\n\n- Last three payslips\n- Bank statements, last three months\n- Photo ID. We need another one: It’s too dark.\n\nPlease put them in the folder we share, not in an email.\n\nThank you');
  press('EmailButton'); assert.equal(row('Cy', 'Photo ID').askedOn, '', 'opening an email isn’t sending it');
  press('SentButton'); assert.ok(rows().filter((r) => r.who === 'Cy').every((r) => r.askedOn)); assert.ok(rows().filter((r) => r.who === 'Dee').every((r) => !r.askedOn));
  // who to ask: Cy was just asked, Ben was asked 4 days ago, and Ana and Dee are due. Each person's own folder is kept, and goes only in their message
  const people = () => Object.fromEntries(rt.globals.get('people').map((r) => [r.who, r.state]));
  assert.deepEqual(people(), { 'Ana (example)': 'Ask now', 'Ben (example)': 'Asked lately', Cy: 'Asked lately', Dee: 'Ask now' }); assert.equal(rt.screen.name, 'Ask');
  assert.deepEqual(rt.viewItems(one('PersonCards')).map((r) => r.who), ['Ana (example)', 'Dee']); assert.equal(text('ChaseText'), '2 to ask today. Tap one to write to them.');
  rt.itemClick(one('PersonCards').id, 0); rt.tick(); assert.match(text('AskInput'), /Hi Ana[^]*- Income statement, by [^]*https:\/\/example\.com\/ana-uploads\n\nThank you/); assert.doesNotMatch(text('AskInput'), /Bank interest/, 'not what’s arrived'); press('LaterButton');
  rt.itemClick(one('PersonCards').id, 1); rt.tick(); assert.equal(text('FolderInput'), ''); assert.doesNotMatch(text('AskInput'), /https:/); type('FolderInput', 'https://example.com/dee'); assert.match(text('AskInput'), /\nhttps:\/\/example\.com\/dee\n/); press('SentButton');
  assert.equal(people().Dee, 'Asked lately'); assert.equal(rt.globals.get('people').find((r) => r.who === 'Dee').folder, 'https://example.com/dee');
  rt.userChange(one('MainMenu').id, 'Set up'); rt.tick(); type('NudgeInput', '3'); assert.equal(people()['Ben (example)'], 'Ask now'); type('NudgeInput', '7'); rt.userChange(one('MainMenu').id, 'Documents'); rt.tick();

  // paper has no link, and a person checks it
  open('Cy', 'Photo ID'); press('ArrivedButton'); assert.ok(!seen('OpenButton')); assert.ok(!seen('ProblemText')); type('NameInput', 'Lee'); press('CheckedButton');
  assert.deepEqual([rt.screen.name, row('Cy', 'Photo ID').progress, row('Cy', 'Photo ID').checkedBy], ['Documents', 'Checked', 'Lee']);
  open('Cy', 'Photo ID'); assert.deepEqual(shown(), ['AgainButton'], 'a checked one can’t have its link or details changed'); press('AgainButton'); assert.equal(row('Cy', 'Photo ID').progress, 'To check'); assert.equal(text('NameInput'), 'Lee', 'the last name used here is offered');
  press('NotHereButton'); assert.equal(row('Cy', 'Photo ID').progress, 'Still to come');
  press('ChangeButton'); assert.deepEqual([rt.screen.name, text('WhatInput')], ['Details', 'Photo ID']); type('DetailInput', 'Both sides'); press('SaveButton'); assert.equal(row('Cy', 'Photo ID').details, 'Both sides');
  open('Cy', 'Photo ID'); press('RemoveButton'); assert.equal(rows().length, 10);

  // asking without anything wrong, and their own usual lists
  open('Dee', 'Photo ID'); press('AskButton'); assert.equal(rt.screen.name, 'Message'); assert.match(text('AskInput'), /^Hi Dee,/); press('LaterButton');
  rt.userChange(one('MainMenu').id, 'Set up'); rt.tick(); press('ListsButton'); press('NewUsualButton'); type('UsualJob', 'Home loan'); type('UsualWhat', 'Rates notice'); press('KeepButton'); assert.equal(rt.globals.get('usual').at(-1).what, 'Rates notice');
  rt.itemClick(one('UsualTable').id, 8); rt.tick(); assert.equal(text('UsualWhat'), 'Rates notice'); press('DropButton'); assert.equal(rt.globals.get('usual').length, 8);

  // starting their own list empties it, and the example doesn't come back
  rt.userChange(one('MainMenu').id, 'Set up'); rt.tick(); press('ClearButton'); rt.confirmDialog('clear'); rt.tick(); rt.tick();
  assert.deepEqual([rt.screen.name, rows().length, rt.globals.get('people').length, rt.globals.get('usual').length], ['Documents', 0, 0, 8]);
  assert.deepEqual(rt.errors, []);
});
test('rental-condition: rooms start with the usual things, move-in stays as it was at move-out, and more photos than one all land', () => {
  const rt = new Runtime(buildTemplate('rental-condition')); rt.start(); rt.tick(); rt.tick();
  const one = (n) => rt.instancesOf(n)[0], rows = (t) => rt.globals.get(t), press = (n) => { rt.click(one(n).id); rt.tick(); }, seen = (n) => rt.isEffectivelyVisible(one(n)), type = (n, w) => { rt.typeInto(one(n).id, w); rt.tick(); }, pick = (n, w) => { rt.userChange(one(n).id, w); rt.tick(); };
  const tap = (n, test) => { const c = one(n), at = rt.viewItems(c).findIndex(test); assert.ok(at >= 0, n); rt.itemClick(c.id, at); rt.tick(); }, menu = (n) => pick('MainMenu', n), add = (...srcs) => { rt.addPictures(srcs); rt.tick(); };
  const room = (kind, name) => { menu('Rooms'); press('AddRoomButton'); pick('KindPicker', kind); if (name) type('RoomInput', name); press('MakeRoomButton'); };
  // the example is left alone by a second room of the same name
  room('Kitchen'); assert.equal(rt.screen.name, 'NewRoom'); assert.equal(rows('rooms').length, 2);
  room('Outside', 'Garden'); assert.deepEqual(rows('things').filter((r) => r.room === 'Garden').map((r) => r.thing), ['Garden and lawn', 'Fences and gates', 'Paths, balcony or garage']); // not its walls and ceiling
  room('Bathroom', 'Ensuite'); assert.equal(rt.screen.name, 'Room'); assert.equal(rows('things').filter((r) => r.room === 'Ensuite').length, 7);

  // move-out: move-in notes are read, not changed, and its photos can't go
  tap('ThingCards', (r) => r.thing === 'Toilet'); assert.deepEqual(['InPicker', 'InInput', 'OutPicker', 'OutInput', 'WasText'].filter(seen), ['OutPicker', 'OutInput', 'WasText']);
  menu('Rooms'); tap('RoomCards', (r) => r.room === 'Bedroom'); tap('PhotoCards', (r) => r.about === 'Stain near the window'); assert.deepEqual(['MatchButton', 'OffButton', 'DropButton'].filter(seen), ['OffButton']);
  press('OffButton'); assert.equal(rows('photos')[0].outPhoto, ''); assert.deepEqual(['MatchButton', 'OffButton', 'DropButton'].filter(seen), ['MatchButton']);
  press('MatchButton'); add('data:image/png;base64,AA==', 'data:image/png;base64,AAA='); assert.equal(rows('photos').length, 3); assert.equal(rows('photos')[0].outPhoto, 'data:image/png;base64,AA=='); assert.deepEqual([rows('photos')[2].about, rows('photos')[2].inPhoto], ['Stain near the window', '']);

  // move-in: something extra, and the quick answer
  menu('Rooms'); pick('StagePicker', 'Move-in'); tap('RoomCards', (r) => r.room === 'Ensuite'); press('AddThingButton'); type('ThingInput', 'Towel rail'); pick('InPicker', 'Doesn’t work'); type('InInput', 'Loose on the left.'); press('SaveButton');
  const rail = rows('things').at(-1); assert.deepEqual([rail.room, rail.spot, rail.atIn, rail.atOut], ['Ensuite', 'Ensuite: Towel rail', 'Doesn’t work. Loose on the left.', 'Not recorded']);
  const left = () => rows('things').filter((r) => r.room === 'Ensuite' && r.inBlank).length; assert.equal(left(), 7); rt.click(rt.instancesOf('GoodButton').find((i) => rt.isEffectivelyVisible(i)).id); rt.tick(); assert.equal(left(), 6);

  // a room's name takes its notes and photos with it, and so does removing it
  menu('Rooms'); tap('RoomCards', (r) => r.room === 'Bedroom'); press('ChangeRoomButton'); type('NameInput', 'Kitchen'); press('RenameButton'); assert.equal(rt.screen.name, 'ChangeRoom', 'taken');
  type('NameInput', 'Front bedroom'); press('RenameButton'); assert.equal(rows('photos').filter((r) => r.room === 'Front bedroom').length, 3); assert.equal(rows('things').filter((r) => r.room === 'Bedroom').length, 0);
  press('ChangeRoomButton'); press('DropRoomButton'); rt.confirmDialog('room'); rt.tick(); assert.deepEqual([rows('photos').length, rows('rooms').length, rt.screen.name], [0, 3, 'Rooms']);
  menu('Report'); press('ClearButton'); rt.confirmDialog('clear'); rt.tick(); assert.deepEqual([rows('rooms').length, rows('things').length, rt.globals.get('stage'), rows('usual').length], [0, 0, 'Move-in', 14]);
  assert.deepEqual(rt.errors, []);
});
test('development-record: hours count by date, kinds and standards keep up, and what was learned is asked for later', () => {
  const rt = new Runtime(buildTemplate('development-record')); rt.start(); rt.tick(); rt.tick();
  const one = (n) => rt.instancesOf(n)[0], rows = (t) => rt.globals.get(t), press = (n) => { rt.click(one(n).id); rt.tick(); }, seen = (n) => rt.isEffectivelyVisible(one(n)), type = (n, w) => { rt.typeInto(one(n).id, w); rt.tick(); }, pick = (n, w) => { rt.userChange(one(n).id, w); rt.tick(); };
  const tap = (n, test) => { const c = one(n), at = rt.viewItems(c).findIndex(test); assert.ok(at >= 0, n); rt.itemClick(c.id, at); rt.tick(); }, menu = (n) => pick('MainMenu', n), open = (title) => { menu('Record'); tap('ActivityCards', (r) => r.title === title); };
  const activity = (title) => rows('activities').find((r) => r.title === title), day = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA'), done = (k) => rows('kinds').find((r) => r.kind === k).doneWords, times = (s) => rows('standards').find((r) => r.standard === s).times;
  assert.deepEqual(rows('activities').map((r) => r.progress), ['Coming up', 'To write up', 'How did it go?', 'Written up']); assert.equal(rt.globals.get('total'), 6.5, 'what’s still to come isn’t counted');
  assert.equal(done('Course or workshop'), '1.5 of 5'); menu('Report'); assert.equal(times('Work with other people'), 2);

  // a new one starts at today, and needs a name and its hours
  menu('Record'); press('AddButton'); assert.equal(one('DateInput').props.text, day(0)); assert.ok(!seen('OpenButton')); press('SaveButton'); assert.equal(rt.screen.name, 'Activity');
  type('TitleInput', 'Lab safety'); type('HoursInput', '2.25'); pick('KindPicker', 'Course or workshop'); rt.userChange(one('StandardTicks').id, { option: 'Know your field', on: true }); rt.userChange(one('StandardTicks').id, { option: 'Work with other people', on: true }); rt.tick();
  for (const wrong of ['C:\\certificate.pdf', 'certificate.pdf', 'javascript:alert(1)', 'http://example.com']) { type('LinkInput', wrong); press('SaveButton'); assert.equal(rt.screen.name, 'Activity', wrong); }
  type('LinkInput', 'https://example.com/certificate'); press('SaveButton'); assert.equal(rt.screen.name, 'Record');
  assert.deepEqual([activity('Lab safety').hours, activity('Lab safety').standards, activity('Lab safety').progress, rt.globals.get('total')], [2.25, 'Know your field, Work with other people', 'To write up', 8.75]); assert.equal(one('HoursBar').props.value, 43.75);

  // written up in two goes, with what was ticked and typed still there
  open('Lab safety'); assert.ok(seen('OpenButton')); assert.deepEqual(one('StandardTicks').props.chosen, ['Know your field', 'Work with other people']); assert.equal(one('DateInput').props.text, day(0)); type('LearnedInput', 'Check the tap first.'); press('SaveButton'); assert.equal(activity('Lab safety').progress, 'Written up', 'nothing to try');
  open('Lab safety'); type('NextInput', 'A sign by the tap.'); press('SaveButton'); assert.equal(activity('Lab safety').progress, 'How did it go?'); open('Lab safety'); type('ResultInput', 'It worked.'); press('SaveButton'); assert.equal(activity('Lab safety').progress, 'Written up');

  // only what's in the dates counts, and the rest stays
  menu('Report'); type('FromInput', day(-10)); assert.equal(rt.globals.get('total'), 3.75); assert.equal(times('Check it and improve it'), 0); assert.equal(rows('activities').length, 5); assert.deepEqual(rt.viewItems(one('LogPage')).map((r) => r.title).sort(), ['Lab safety', 'Talk on giving clear feedback (example)']);
  type('ToInput', day(-1)); assert.equal(rt.globals.get('total'), 1.5); type('FromInput', ''); type('ToInput', ''); assert.equal(rt.globals.get('total'), 8.75, 'no dates is everything so far');
  press('PrintLogButton'); assert.ok(!one('LearnedPage').props.visible); press('PrintAllButton'); assert.ok(one('LearnedPage').props.visible); assert.deepEqual(rt.viewItems(one('LearnedPage')).map((r) => r.title), ['Book on checklists (example)', 'Watched a colleague run a meeting (example)', 'Lab safety']);

  // a kind's new name goes with what's logged, and one in use can't be removed
  const setUp = (button) => { menu('Set up'); press(button); };
  setUp('KindsButton'); tap('KindTable', (r) => r.kind === 'Course or workshop'); type('KindInput', 'Reading or watching'); press('KeepKindButton'); assert.equal(rt.screen.name, 'Kind', 'taken'); type('KindInput', 'Accredited course'); type('LeastInput', '10'); press('KeepKindButton');
  assert.equal(rt.screen.name, 'Kinds'); assert.equal(activity('Lab safety').kind, 'Accredited course'); assert.equal(done('Accredited course'), '3.75 of 10');
  tap('KindTable', (r) => r.kind === 'Accredited course'); press('DropKindButton'); assert.equal(rows('kinds').length, 4); menu('Set up'); press('KindsButton'); tap('KindTable', (r) => r.kind === 'Trying something at work'); press('DropKindButton'); assert.equal(rows('kinds').length, 3);
  press('NewKindButton'); assert.ok(!seen('DropKindButton')); type('KindInput', 'Mentoring'); press('KeepKindButton'); assert.equal(done('Mentoring'), '0'); assert.ok(rows('activities').every((r) => r.kind !== 'Mentoring'));

  // standards: pasted in, without doubles, and a comma can't split one in two
  setUp('StandardsButton'); type('PasteInput', 'Know your field\nAssess, give feedback and report\n\nAssess, give feedback and report'); press('AddStandardsButton'); assert.deepEqual(rows('standards').map((r) => r.standard).slice(4), ['Assess / give feedback and report']);
  tap('StandardTable', (r) => r.standard === 'Know your field'); press('DropStandardButton'); assert.equal(rows('standards').length, 5, 'in use'); type('StandardInput', 'Work with other people'); press('KeepStandardButton'); assert.equal(rt.screen.name, 'Standard', 'taken'); type('StandardInput', 'Know the content, and how to teach it'); press('KeepStandardButton');
  assert.equal(activity('Lab safety').standards, 'Know the content / and how to teach it, Work with other people'); assert.equal(activity('Talk on giving clear feedback (example)').standards, 'Work with other people');
  open('Lab safety'); assert.deepEqual(one('StandardTicks').props.chosen, ['Know the content / and how to teach it', 'Work with other people']);
  setUp('StandardsButton'); tap('StandardTable', (r) => r.standard === 'Assess / give feedback and report'); press('DropStandardButton'); assert.equal(rows('standards').length, 4);

  open('Book on checklists (example)'); press('RemoveButton'); assert.deepEqual([rt.screen.name, rows('activities').length], ['Record', 4]);

  // the date of a copy, and starting their own
  menu('Set up'); press('BackupButton'); assert.equal(rt.globals.get('lastCopy'), day(0)); assert.match(JSON.stringify(rt.lastExport), new RegExp(`lastCopy[^}]*${day(0)}`)); type('GoalInput', '0'); menu('Record'); assert.equal(one('HoursBar').props.value, 0);
  menu('Set up'); press('ClearButton'); rt.confirmDialog('clear'); rt.tick(); rt.tick(); assert.deepEqual([rt.screen.name, rows('activities').length, rows('kinds').length, rows('standards').length], ['Record', 0, 4, 4]);
  assert.deepEqual(rt.errors, []);
});
test('a template’s pictures are all there, and each is one its text names', () => {
  for (const t of TEMPLATES.filter((x) => x.pictures)) {
    assert.deepEqual([...t.text.matchAll(/^- uploaded picture (\S+)$/gm)].map((m) => m[1]), Object.keys(t.pictures), t.id);
    for (const a of buildTemplate(t.id).assets) assert.match(a.data, /^data:image\/(svg\+xml,|webp;base64,)/, a.name);
  }
});
test('the apps inside Site Builder’s templates are these ones: if this fails, run npm run build in site-builder', async () => {
  const { starterApps } = await import('../../site-builder/tools/starter-apps.mjs');
  assert.equal(readFileSync(join(ROOT, '../site-builder/src/core/starter-apps.js'), 'utf8'), starterApps());
});

test('what each template keeps between visits: comes back after a reload, and everything else starts again', () => {
  const kept = Object.fromEntries(TEMPLATES.map((t) => [t.id, buildTemplate(t.id).variables.filter((v) => v.remember).map((v) => v.name)]).filter(([, names]) => names.length));
  assert.deepEqual(kept, {
    'request-and-decide': ['myName'], 'document-checklist': ['started', 'myName', 'howToSend', 'nudgeDays', 'usual', 'documents', 'people'], 'rental-condition': ['stage', 'address', 'renter', 'owner', 'movedIn', 'movedOut', 'usual', 'rooms', 'things', 'photos'], 'development-record': ['started', 'myName', 'myNumber', 'goal', 'unit', 'periodStart', 'periodEnd', 'lastCopy', 'activities', 'kinds', 'standards'], 'site-plan': ['jobs'], 'write-a-reply': ['replies', 'sent'], 'write-feedback': ['comments', 'feedback'],
    'case-timeline': ['personName', 'caseName', 'reference', 'entries'], 'changes-log': ['personName', 'caseName', 'reference', 'entries'],
    'timer-scoreboard': ['scoreA', 'scoreB', 'nameA', 'nameB'], flashcards: ['bestStreak'], budget: ['budget', 'expenses'], logbook: ['entries'], checklist: ['habits'],
    catalogue: ['recipes'], kanban: ['tasks'], 'data-logger': ['trials'], 'pretend-users': ['readingLog'], sketchbook: ['sketches'], 'field-guide': ['finds'], 'memory-match': ['bestMoves'], 'word-guess': ['wins'],
    'grid-studio': ['pixels'], 'reflex-arcade': ['highScore'], 'jam-pad': ['grid'], 'loan-tracker': ['sessionLabel', 'amberMins', 'redMins', 'loans', 'faults'], 'fieldwork-log': ['finds'], 'hire-desk': ['started', 'bookings'], 'website-messages': ['messages'], 'cool-room': ['limit', 'gap', 'adjust', 'readings'], 'cafe-stocktake': ['stock'], receipts: ['place', 'categories', 'receipts', 'readings', 'expenses'],
  });
  const disk = new Map(), store = { load: (k) => (disk.has(k) ? JSON.parse(disk.get(k)) : undefined), save: (k, v) => disk.set(k, JSON.stringify(v)) };
  const visit = (id) => { const rt = new Runtime(buildTemplate(id), { store }); rt.start(); rt.tick(); return rt; }, one = (rt, name) => rt.instancesOf(name)[0];
  let rt = visit('grid-studio'); rt.gridClick(one(rt, 'CanvasGrid').id, 7, 7); rt.gridClick(one(rt, 'CanvasGrid').id, 1, 1);
  rt = visit('grid-studio'); assert.deepEqual([rt.globals.get('pixels')[7][7], rt.globals.get('pixels')[1][1]], ['#f43f5e', 0]);
  rt = visit('jam-pad'); rt.gridClick(one(rt, 'SequencerGrid').id, 3, 0);
  rt = visit('jam-pad'); assert.equal(rt.globals.get('grid')[3][0], '#ff9f43'); assert.equal(rt.globals.get('playing'), 0, 'it doesn’t start playing by itself');
  rt = visit('timer-scoreboard'); rt.click(one(rt, 'BPlus5Button').id); rt.typeInto(one(rt, 'TeamBName').id, 'Blue'); rt.tick();
  rt = visit('timer-scoreboard'); assert.equal(one(rt, 'ScoreBText').props.text, '5'); assert.equal(one(rt, 'TeamBName').props.text, 'Blue'); assert.equal(one(rt, 'LeadText').props.text, 'Blue leads!');
  rt.click(one(rt, 'ResetScoreButton').id); rt = visit('timer-scoreboard'); assert.equal(one(rt, 'ScoreBText').props.text, '0');
  assert.deepEqual(rt.errors, []);
});

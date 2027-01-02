// The behaviours that are shortcuts for events (core/behaviours.js): Counts down, One chosen, Flips, Moves with keys and Stays
// inside, while an app runs and as text, and Show the events (core/behaviour-events.js), which opens each one up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BEHAVIOURS, BEHAVIOUR_LIST } from '../src/core/behaviours.js';
import { eventsFor } from '../src/core/behaviour-events.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText, readSheetEventText } from '../src/core/event-text-read.js';
import { newFunction } from '../src/core/functions.js';
import { renameGroup, renameObject } from '../src/core/rename.js';
import { Runtime } from '../src/core/runtime.js';
import { checkProject } from '../src/core/project.js';
import { tryApp } from '../src/core/try-app.js';
import { usesKeys, objectsUseKeys } from '../src/core/catalog.js';
import { parseTests, runTest } from '../src/edu/behaviour-tests.js';
import { footOf } from '../../shared/app-size.js';

const read = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); assert.deepEqual(r.notes, []); return r.project; };
const run = (p) => { const rt = new Runtime(p); rt.start(); rt.tick(); return rt; };
const app = (objects, events = '', top = '') => read(`# App A\n- size: phone\n- variable log = ""\n${top}\n# Screen Home\n${objects}\n\n${events}\n`);
const at = (i) => [i.props.x, i.props.y];
const errorsIn = (objects, top = '') => readEventText(`# App A\n${top}\n# Screen Home\n${objects}\n`).errors.map((e) => e.message);
// a second of frames, as the player runs them
const frames = (rt, ms) => { for (let n = Math.round(ms / 20); n > 0; n--) { rt.advance(20); if (rt.needsTick) rt.tick(); } };

// ---------- Counts down ----------
const TIMER = '- Timer: text "x"\n  - behaviour CountsDown; from: 3';
const left = (rt, n = 0) => rt.behaviourValue(rt.instancesOf('Timer')[n], 'countsDown', 'secondsRemaining');

test('Counts down: shows the number, a second at a time, and finishes once', () => {
  const rt = run(app(TIMER, '## Timer.CountsDown finished\n- log = "{log}done at {Timer.CountsDown.secondsRemaining} "'));
  const text = () => rt.instancesOf('Timer')[0].props.text;
  assert.deepEqual([text(), left(rt)], ['3', 3]);
  rt.advance(999); assert.equal(text(), '3');
  rt.advance(1); assert.equal(text(), '2');
  rt.advance(5000);
  assert.deepEqual([text(), rt.globals.get('log'), rt.hasTimers], ['0', 'done at 0 ', false]);
  assert.deepEqual(rt.errors, []);
});

test('Counts down: it can wait to be started, stop, go on, and start again', () => {
  const rt = run(app(`${TIMER}; autoStart: no; show: no`, '## Timer clicked\n- Timer.CountsDown.enabled = true\n\n## Timer.CountsDown finished\n- log = "{log}."'));
  const timer = rt.instancesOf('Timer')[0];
  rt.advance(9000); assert.deepEqual([left(rt), timer.props.text], [3, 'x']);
  rt.click(timer.id); rt.advance(1500); assert.equal(left(rt), 2);
  rt.switchBehaviour(timer, 'countsDown', false); rt.advance(9000); assert.equal(left(rt), 2);
  rt.switchBehaviour(timer, 'countsDown', true); rt.advance(500); assert.equal(left(rt), 1); // it had half a second to go
  rt.advance(1000); assert.deepEqual([left(rt), rt.globals.get('log')], [0, '.']);
  rt.setSecondsRemaining(timer, 2); rt.advance(1000); assert.equal(left(rt), 1);
  rt.setSecondsRemaining(timer, left(rt) - 10); // a penalty that takes the last of it
  assert.deepEqual([left(rt), rt.globals.get('log')], [0, '..']);
  rt.setSecondsRemaining(timer, 0); assert.equal(rt.globals.get('log'), '..');
});

test('Counts down: each copy has its own time, a new copy starts from the top, and 60 frames are a second', () => {
  const rt = run(app(`${TIMER}\n  - copy`, '## Timer clicked\n- Timer.CountsDown.secondsRemaining = Timer.CountsDown.secondsRemaining + 5\n\n## Timer.CountsDown finished\n- Destroy Timer\n- Create Timer at 5, 5'));
  rt.click(rt.instancesOf('Timer')[1].id);
  assert.deepEqual([left(rt), left(rt, 1)], [3, 8]);
  for (let n = 0; n < 60; n++) rt.advance(1000 / 60);
  assert.equal(left(rt), 2);
  rt.advance(2000);
  assert.deepEqual(rt.instancesOf('Timer').map((i) => i.props.text), ['5', '3']);
  assert.deepEqual(rt.errors, []);
});

test('Counts down: time’s up can change screen, and a wait it starts counts from then', () => {
  const p = read(`# App A\n# Screen One\n${TIMER}\n\n## Timer.CountsDown finished\n- Go to Two\n\n# Screen Two\n- Timer: text\n  - behaviour CountsDown; from: 2\n- T: text "no"\n\n## Timer.CountsDown finished\n### After 1 seconds\n- T.text = "yes"\n`);
  const rt = run(p);
  rt.advance(60000); assert.equal(rt.screen.name, 'Two'); assert.equal(left(rt), 2);
  rt.advance(2500); assert.equal(rt.instancesOf('T')[0].props.text, 'no');
  rt.advance(500); assert.equal(rt.instancesOf('T')[0].props.text, 'yes');
});

// ---------- One chosen ----------
const ANSWERS = '- Answer: button "Paris"\n  - behaviour OneChosen\n  - copy "Rome"\n  - copy "Lima"';
const chosen = (rt, name) => rt.instancesOf(name).map((i) => rt.behaviourValue(i, 'oneChosen', 'chosen'));

test('One chosen: the last one clicked, already chosen when its event runs, and events can check, clear and lock it', () => {
  const rt = run(app(`${ANSWERS}\n- Check: button "Check"\n- Next: button "Next"`, '## Answer clicked\n- log = "{log}{Answer.OneChosen.chosen} "\n\n## Check clicked\n### Answer.OneChosen.chosen == true\n- log = "{log}{Answer.text} "\n- Answer.OneChosen.enabled = false\n### Else\n- log = "{log}none "\n\n## Next clicked\n- Answer.OneChosen.chosen = false'));
  const [paris, rome] = rt.instancesOf('Answer'), press = (n) => rt.click(rt.instancesOf(n)[0].id);
  press('Check'); rt.click(paris.id); rt.click(rome.id);
  assert.deepEqual(chosen(rt, 'Answer'), [false, true, false]);
  press('Check');
  assert.equal(rt.globals.get('log'), 'none true true Rome ');
  rt.click(rome.id); assert.deepEqual(chosen(rt, 'Answer'), [false, true, false]);
  press('Next'); assert.deepEqual(chosen(rt, 'Answer'), [false, false, false]);
  rt.choose(paris, true); assert.deepEqual(chosen(rt, 'Answer'), [true, false, false]);
  assert.deepEqual(rt.errors, []);
});

test('One chosen: picks the ones that aren’t, starts with the first, and ignores a button that’s off', () => {
  const rt = run(app(ANSWERS.replace('OneChosen', 'OneChosen; firstChosen: yes'), '## Screen starts\n### Answer.OneChosen.chosen == false\n- Answer.enabled = false'));
  assert.deepEqual(chosen(rt, 'Answer'), [true, false, false]);
  rt.click(rt.instancesOf('Answer')[1].id);
  assert.deepEqual(chosen(rt, 'Answer'), [true, false, false]);
});

test('One chosen: separate objects choose from one group', () => {
  const set = '\n  - behaviour OneChosen; among: Pets; firstChosen: yes';
  const rt = run(app(`- Cat: image${set}\n- Dog: image${set}\n- Hat: image\n  - behaviour OneChosen`, '## Pets clicked\n### Pets.OneChosen.chosen == true\n- log = "{log}{Pets.x} "', '- group Pets = [Cat, Dog]'));
  assert.deepEqual([...chosen(rt, 'Cat'), ...chosen(rt, 'Dog')], [true, false]);
  rt.click(rt.instancesOf('Hat')[0].id); rt.click(rt.instancesOf('Dog')[0].id);
  assert.deepEqual([...chosen(rt, 'Cat'), ...chosen(rt, 'Dog'), ...chosen(rt, 'Hat')], [false, true, true]);
  assert.deepEqual(rt.errors, []);
});

// ---------- Moves with keys ----------
const mover = (set = '', more = '') => run(app(`- Man: box; x: 100; y: 100; width: 20; height: 20\n  - behaviour MovesWithKeys${set}${more}`));

test('Moves with keys: its speed, whatever the frames, and the same on a diagonal', () => {
  const rt = mover(), [man] = rt.instancesOf('Man');
  rt.key('ArrowRight', true); frames(rt, 500); rt.key('ArrowRight', false); frames(rt, 500);
  assert.deepEqual(at(man), [200, 100]);
  rt.key('a', true); rt.key('ArrowDown', true); for (let n = 0; n < 60; n++) rt.advance(1000 / 60);
  assert.deepEqual(at(man), [59, 241]); // 141 each way, 200 along the slope
  rt.releaseKeys(); rt.key('ArrowLeft', true); rt.key('ArrowRight', true); frames(rt, 200);
  assert.deepEqual(at(man), [59, 241]);
});

test('Moves with keys: which keys, which ways, off and on, and hidden', () => {
  const press = (rt, key) => { rt.key(key, true); frames(rt, 100); rt.key(key, false); return at(rt.instancesOf('Man')[0]); };
  assert.deepEqual(press(mover('; keys: "arrows"'), 'd'), [100, 100]);
  assert.deepEqual(press(mover('; keys: "wasd"'), 'ArrowRight'), [100, 100]);
  assert.deepEqual(press(mover('; keys: "wasd"; speed: 100'), 'd'), [110, 100]);
  assert.deepEqual(press(mover('; directions: "across"'), 'ArrowUp'), [100, 100]);
  assert.deepEqual(press(mover('; directions: "upDown"'), 'ArrowUp'), [100, 80]);
  const rt = mover(), [man] = rt.instancesOf('Man');
  assert.deepEqual(rt.screenArrows(), { across: true, upDown: true, keys: 'both' });
  rt.switchBehaviour(man, 'movesWithKeys', false);
  assert.deepEqual([press(rt, 'ArrowUp'), rt.screenArrows()], [[100, 100], null]);
  rt.switchBehaviour(man, 'movesWithKeys', true); rt.setProp(man, 'visible', false);
  assert.deepEqual([press(rt, 'ArrowUp'), rt.screenArrows()], [[100, 100], null]);
  assert.equal(mover('; showArrows: no').screenArrows(), null);
});

test('Moves with keys: the app says it uses the keyboard, and a fitted app leaves the line room', () => {
  const p = app('- Man: box\n  - behaviour MovesWithKeys'), plain = app('- Man: box');
  assert.deepEqual([usesKeys(p.screens[0].events), objectsUseKeys(p.screens[0].objects), objectsUseKeys(plain.screens[0].objects)], [false, true, false]);
  assert.deepEqual([footOf(p) - footOf(plain)], [26]);
});

// ---------- Stays inside ----------
test('Stays inside: the screen’s edges, for keys, events, dragging and a new copy', () => {
  const rt = run(app('- Man: box; x: 100; y: 100; width: 20; height: 20\n  - behaviour MovesWithKeys\n  - behaviour StaysInside\n  - behaviour Draggable', '## Man clicked\n- Man.x = -50\n- Man.height = 80\n\n## Key N pressed\n- Create Man at 900, 900'));
  const [man] = rt.instancesOf('Man');
  rt.key('ArrowRight', true); rt.key('ArrowDown', true); frames(rt, 9000); rt.releaseKeys();
  assert.deepEqual(at(man), [370, 680]);
  rt.click(man.id); assert.deepEqual(at(man), [0, 620]); // taller, so further up
  rt.pickUp(man.id, { x: 0, y: 0 }); rt.dragTo(man.id, { x: -40, y: 5000 }); rt.letGo(man.id, {});
  assert.deepEqual(at(man), [0, 620]);
  rt.key('n', true); assert.deepEqual(at(rt.instancesOf('Man')[1]), [370, 680]);
  rt.switchBehaviour(man, 'staysInside', false); rt.setProp(man, 'x', -30); assert.equal(man.props.x, -30);
  rt.switchBehaviour(man, 'staysInside', true); assert.equal(man.props.x, 0);
  assert.deepEqual(rt.errors, []);
});

test('Stays inside: a box, one it sits in, one that moves, and one that’s too small', () => {
  const box = '; x: 50; y: 60; width: 100; height: 100', man = (more) => `- Man: box; x: 70; y: 70; width: 20; height: 20${more}\n  - behaviour StaysInside; within: Pen`;
  const push = (rt, x, y) => { const [m] = rt.instancesOf('Man'); rt.setProp(m, 'x', x); rt.setProp(m, 'y', y); return at(m); };
  const rt = run(app(`- Pen: box${box}\n${man('')}`)), [pen] = rt.instancesOf('Pen');
  assert.deepEqual([push(rt, 0, 0), push(rt, 999, 999)], [[50, 60], [130, 140]]);
  rt.setProp(pen, 'x', 0); assert.deepEqual(at(rt.instancesOf('Man')[0]), [80, 140]);
  rt.setProp(pen, 'w', 5); assert.deepEqual(at(rt.instancesOf('Man')[0]), [0, 140]);
  const inside = run(app(`- Pen: container${box}; layout: "free"\n${man('; in: Pen')}`));
  assert.deepEqual([push(inside, -9, -9), push(inside, 999, 999)], [[0, 0], [80, 80]]);
  const row = run(app(`- Pen: container${box}\n${man('; in: Pen')}`)); // its column places it
  assert.deepEqual(push(row, -9, -9), [-9, -9]);
});

// ---------- as text ----------
test('text: every setting is written, reads back the same, and slips say what to write', () => {
  const objects = '- Timer: text "x"\n  - behaviour countsdown\n- Cat: image\n  - behaviour OneChosen; among: Pets\n- Pen: container\n- Man: box\n  - behaviour MovesWithKeys\n  - behaviour StaysInside; within: Pen\n- Dog: box\n  - behaviour StaysInside';
  const p = app(objects, '', '- group Pets = [Cat]'), text = eventText(p);
  for (const line of ['CountsDown; from: 30; autoStart: yes; show: yes', 'OneChosen; among: Pets; firstChosen: no', 'MovesWithKeys; keys: "both"; directions: "all"; speed: 200; showArrows: yes', 'StaysInside; within: Pen', 'StaysInside; within: screen']) assert.ok(text.includes(`  - behaviour ${line}\n`), line);
  assert.equal(eventText(read(text)), text);
  const one = (kind, line) => errorsIn(`- Pen: box\n- A: ${kind}\n  - behaviour ${line}`, '- group G = [A]')[0];
  assert.match(one('text', 'CountsDown; from: 0'), /from is a whole number from 1 to 3600/);
  assert.match(one('text', 'CountsDown; from: 2.5'), /whole number/);
  assert.match(one('image', 'CountsDown'), /can't have CountsDown/);
  assert.match(one('image', 'OneChosen; among: Pen'), /There's no group called "Pen" to choose from/);
  assert.match(one('box', 'StaysInside; within: G'), /There's no object called "G" on this screen to stay inside/);
  assert.match(one('box', 'MovesWithKeys; directions: "sideways"'), /directions is "all", "across" or "upDown"/);
  assert.match(errorsIn('- T: text\n\n## T.CountsDown finished\n- T.text = "x"')[0], /T doesn't have the behaviour CountsDown/);
  const values = readEventText('# App A\n# Screen Home\n- T: text\n  - behaviour CountsDown\n\n## T clicked\n- T.text = T.CountsDown.left\n').errors[0].message;
  assert.match(values, /T\.CountsDown has no "left"\. It has: enabled, secondsRemaining/);
});

test('renaming a group or a box keeps the behaviour pointing at it', () => {
  const p = app('- Cat: image\n  - behaviour OneChosen; among: Pets\n- Pen: box\n- Man: box\n  - behaviour StaysInside; within: Pen', '## Cat.OneChosen.chosen == true\n- log = "{Cat.OneChosen.chosen}"', '- group Pets = [Cat]');
  renameGroup(p, 'Pets', 'Animals'); renameObject(p.screens[0], 'Pen', 'Yard', p); renameObject(p.screens[0], 'Cat', 'Lion', p);
  const text = eventText(p);
  for (const words of ['among: Animals', 'within: Yard', '## Lion.OneChosen.chosen == true', '{Lion.OneChosen.chosen}']) assert.ok(text.includes(words), words);
});

test('checking an app, and an app’s own tests, work with them', () => {
  const p = app(`${ANSWERS}\n- Check: button "Check"\n- Says: text ""\n${TIMER}`, '## Check clicked\n### Answer.OneChosen.chosen == true\n- Says.text = "You chose {Answer.text}"\n\n## Timer.CountsDown finished\n- Says.text = "Too late"');
  assert.deepEqual(tryApp(p).problems, []);
  for (const [steps, says] of [['- Click Answer copy 1\n- Click Check', 'You chose Rome'], ['- Wait 3 seconds', 'Too late']]) {
    const { tests, errors } = parseTests(`Test: T\n${steps}\nExpect:\n- The screen shows "${says}"\n`);
    assert.deepEqual(errors, []);
    const r = runTest(p, tests[0]); assert.equal(r.pass, true, JSON.stringify(r));
  }
});

// ---------- Snaps to grid ----------
const CARD = (more = '', card = 'x: 300; y: 300') => app(`- Week: box; x: 50; y: 60; width: 310; height: 200\n- Card: box; ${card}; width: 80; height: 40\n  - behaviour SnapsToGrid; within: Week; width: 100; height: 50${more}`);
const square = (rt, i) => ['column', 'row'].map((v) => rt.behaviourValue(i, 'snapsToGrid', v));
const dropAt = (rt, i, x, y) => { rt.pickUp(i.id, at(i)); rt.dragTo(i.id, { x, y }); rt.letGo(i.id, {}); return at(i); };

test('Snaps to grid: a drop lands in the middle of the nearest whole square, and off the grid it stays put', () => {
  const rt = run(CARD('\n  - behaviour Draggable')), [card] = rt.instancesOf('Card');
  assert.deepEqual(square(rt, card), [-1, -1]);
  assert.deepEqual([dropAt(rt, card, 140, 100), square(rt, card)], [[160, 115], [1, 1]]);
  assert.deepEqual([dropAt(rt, card, 319, 235), square(rt, card)], [[260, 215], [2, 3]]); // the 10 left over isn't a square
  assert.deepEqual([dropAt(rt, card, 5, 400), square(rt, card)], [[5, 400], [-1, -1]]);
  rt.switchBehaviour(card, 'snapsToGrid', false);
  assert.deepEqual(dropAt(rt, card, 141, 101), [141, 101]);
  rt.switchBehaviour(card, 'snapsToGrid', true); assert.deepEqual(at(card), [160, 115]);
});

test('Snaps to grid: a press of a key is one square, holding it goes on, and it stays on the squares at the edge', () => {
  const rt = run(CARD('\n  - behaviour MovesWithKeys; speed: 400\n  - behaviour StaysInside; within: Week', 'x: 60; y: 65')), [card] = rt.instancesOf('Card');
  rt.key('d', true); assert.deepEqual(at(card), [160, 65]); // straight away
  frames(rt, 200); assert.deepEqual(at(card), [160, 65]);
  frames(rt, 200); assert.deepEqual(at(card), [260, 65]);
  frames(rt, 2000); assert.deepEqual(at(card), [260, 65]); rt.key('d', false);
  for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft']) { rt.key(k, true); rt.key(k, false); }
  assert.deepEqual([at(card), square(rt, card)], [[160, 115], [1, 1]]);
  assert.deepEqual(rt.errors, []);
});

test('Snaps to grid: keys take it on and off the grid, and it works inside a container and from the screen’s corner', () => {
  const rt = run(CARD('\n  - behaviour MovesWithKeys', 'x: 60; y: 270')), [card] = rt.instancesOf('Card'), tap = (k) => { rt.key(k, true); rt.key(k, false); return at(card); };
  assert.deepEqual([tap('ArrowUp'), tap('ArrowDown')], [[60, 215], [60, 265]]);
  const into = run(app('- Bin: container; x: 100; y: 100; width: 200; height: 200; layout: free\n- Card: box; x: 0; y: 0; width: 40; height: 40\n  - behaviour Draggable; dropOn: Bin\n  - behaviour SnapsToGrid; within: Bin; width: 50; height: 50')), [c] = into.instancesOf('Card'), [bin] = into.instancesOf('Bin');
  into.pickUp(c.id, { x: 0, y: 0 }); into.dragTo(c.id, { x: 158, y: 210 }); into.letGo(c.id, { onto: bin.id });
  assert.deepEqual([c.props.parent, at(c), square(into, c)], [bin.id, [55, 105], [1, 2]]);
  const free = run(app('- Card: box; x: 0; y: 0; width: 40; height: 40\n  - behaviour Draggable\n  - behaviour SnapsToGrid')), [f] = free.instancesOf('Card');
  assert.deepEqual([dropAt(free, f, 95, 130), square(free, f)], [[80, 120], [2, 3]]);
});

test('Snaps to grid: events read the square, and the planner names it', () => {
  const p = read(readFileSync(new URL('fixtures/behaviours-planner.md', import.meta.url), 'utf8')), rt = run(p), says = () => { rt.tick(); return rt.instancesOf('Says')[0].props.text; };
  assert.equal(says(), 'Maths isn’t planned yet.');
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowRight']) { rt.key(k, true); rt.key(k, false); }
  assert.equal(says(), 'Maths: Thursday at lunch');
  dropAt(rt, rt.instancesOf('Task')[2], 80, 90);
  assert.equal(says(), 'Science: Monday before school');
  assert.deepEqual(rt.errors, []);
});

// ---------- Flips ----------
const CARDS = '- Card: button "Cat"; Flips.back: "Chat"\n  - behaviour Flips\n  - copy "Dog"; Flips.back: "Chien"\n  - copy "Owl"\n- Go: button "Go"';
const sides = (rt) => rt.instancesOf('Card').map((i) => rt.sideShown(i));

test('Flips: a tap turns one card over before its clicked event, and its text stays the front', () => {
  const rt = run(app(CARDS, '## Card clicked\n- log = "{log}{Card.text}={Card.Flips.back} {Card.Flips.flipped}, "')), [cat, dog, owl] = rt.instancesOf('Card');
  assert.deepEqual(sides(rt), ['Cat', 'Dog', 'Owl']);
  rt.click(dog.id); assert.deepEqual(sides(rt), ['Cat', 'Chien', 'Owl']);
  rt.click(owl.id); assert.deepEqual(sides(rt), ['Cat', 'Chien', '']);
  rt.click(dog.id); assert.deepEqual([sides(rt), cat.props.text, dog.props.text], [['Cat', 'Dog', ''], 'Cat', 'Dog']);
  assert.equal(rt.globals.get('log'), 'Dog=Chien true, Owl= true, Dog=Chien false, ');
  assert.deepEqual(rt.errors, []);
});

test('Flips: events read it, set it and switch it off, and a copy an event makes has its own back', () => {
  const press = (events) => { const rt = run(app(CARDS, `## Go clicked\n${events}`)), cards = rt.instancesOf('Card'); rt.click(cards[0].id); rt.click(rt.instancesOf('Go')[0].id); return { rt, cards, seen: sides(rt) }; };
  assert.deepEqual(press('- Card.Flips.flipped = true').seen, ['Chat', 'Chien', '']);
  assert.deepEqual(press('- Card.Flips.flipped = false').seen, ['Cat', 'Dog', 'Owl']);
  assert.deepEqual(press('### Card.Flips.flipped == true\n- Card.Flips.back = "un {Card.Flips.back}"').rt.instancesOf('Card').map((i) => i.props['Flips.back'] ?? ''), ['un Chat', 'Chien', '']);
  assert.deepEqual(press('### Card.Flips.flipped == false\n- Card.text = "?"').seen, ['Chat', '?', '?']);
  const off = press('- Card.Flips.enabled = false'); off.rt.click(off.cards[0].id); off.rt.click(off.cards[1].id); assert.deepEqual(sides(off.rt), ['Chat', 'Dog', 'Owl']);
  const more = press('- Create Card at 10, 10\n- Card.text = "Cow"\n- Card.Flips.back = "Vache"'), cow = more.rt.instancesOf('Card')[3];
  assert.equal(more.rt.sideShown(cow), 'Cow'); more.rt.click(cow.id); assert.equal(more.rt.sideShown(cow), 'Vache');
  assert.deepEqual([off, more].flatMap((x) => x.rt.errors), []);
});

test('Flips: each back is on its copy’s line, and only where the behaviour is', () => {
  const p = app(CARDS); assert.match(eventText(p), /- copy "Dog"; Flips\.back: "Chien"; x:/);
  assert.equal(eventText(read(eventText(p))), eventText(p));
  assert.match(errorsIn('- Card: button "Cat"; Flips.back: "Chat"')[0], /^Card needs the Flips behaviour before it can have Flips\.back\. Write "- behaviour Flips" under it\./);
  assert.match(errorsIn('- Card: button "Cat"; Flips.front: "Chat"\n  - behaviour Flips')[0], /has no property called "Flips\.front"/);
  assert.match(errorsIn('- Card: slider\n  - behaviour Flips')[0], /can’t have Flips|can't have Flips/);
  const q = structuredClone(p), [o] = q.screens[0].objects;
  delete o.behaviours; assert.ok(!('Flips.back' in checkProject(q).screens[0].objects[0].instances[0])); // from a file: no behaviour, no back
});

test('Flips: works with One chosen on the same object, and the flashcards app runs', () => {
  const both = run(app(CARDS.replace('- behaviour Flips', '- behaviour Flips\n  - behaviour OneChosen'))), [cat, dog] = both.instancesOf('Card');
  both.click(cat.id); both.click(dog.id);
  assert.deepEqual([sides(both), both.behaviourValue(cat, 'oneChosen', 'chosen'), both.behaviourValue(dog, 'oneChosen', 'chosen')], [['Chat', 'Chien', 'Owl'], false, true]);
  const rt = run(read(readFileSync(new URL('fixtures/behaviours-flashcards.md', import.meta.url), 'utf8'))), says = () => rt.instancesOf('Says')[0].props.text;
  rt.click(rt.instancesOf('Card')[1].id); assert.equal(says(), 'le chien means the dog.');
  rt.click(rt.instancesOf('Card')[1].id); assert.equal(says(), 'What does le chien mean?');
  assert.deepEqual([...both.errors, ...rt.errors], []);
});

const BOX = '- Box: container; x: 20; y: 20; width: 200; height: 160\n  - behaviour Flips\n- Q: text "Ask"; in: Box\n- Go: button "Go"; in: Box\n- A: text "Answer"; in: Box; side: back\n- T: text "Title"; in: Box; side: both';
const seenOn = (rt) => ['Q', 'Go', 'A', 'T'].filter((n) => rt.isEffectivelyVisible(rt.instancesOf(n)[0])).join(' ');

test('Flips on a container: things show on the front, the back or both, and a control inside doesn’t turn it', () => {
  const rt = run(app(BOX, '## Box clicked\n- log = "{log}{Box.Flips.flipped} "')), id = (n) => rt.instancesOf(n)[0].id;
  assert.equal(seenOn(rt), 'Q Go T');
  rt.click(id('Go')); assert.equal(seenOn(rt), 'Q Go T');
  rt.click(id('Q')); assert.equal(seenOn(rt), 'A T');
  rt.click(id('A')); rt.click(id('Box')); assert.equal(seenOn(rt), 'A T');
  assert.equal(rt.globals.get('log'), 'true false true ');
  const own = run(app(BOX, '## Q clicked\n- log = "mine"')); own.click(own.instancesOf('Q')[0].id); assert.deepEqual([seenOn(own), own.globals.get('log')], ['Q Go T', 'mine']);
  assert.deepEqual([...rt.errors, ...own.errors], []);
});

test('Flips: onTap no leaves it to events', () => {
  for (const [objects, name] of [[BOX, 'Box'], ['- Card: button "Cat"; Flips.back: "Chat"\n  - behaviour Flips\n- Go: button "Go"', 'Card']]) {
    const rt = run(app(objects.replace('behaviour Flips', 'behaviour Flips; onTap: no'), `## Go clicked\n- ${name}.Flips.flipped = true`)), [card] = rt.instancesOf(name), up = () => rt.behaviourValue(card, 'flips', 'flipped');
    rt.click(card.id); assert.equal(up(), false);
    rt.click(rt.instancesOf('Go')[0].id); assert.equal(up(), true);
    assert.deepEqual(rt.errors, []);
  }
});

test('Flips on a container: sides as text and from a file, how big it has to be, and dropping something on the back', () => {
  const p = app(BOX); assert.match(eventText(p), /- A: text "Answer";.* in: Box; side: back/); assert.equal(eventText(read(eventText(p))), eventText(p));
  assert.match(errorsIn('- Box: container\n- A: text "x"; in: Box; side: back')[0], /^side is for something in a container that has the Flips behaviour\. Write "- behaviour Flips" under Box\./);
  assert.match(errorsIn('- A: text "x"; side: back')[0], /^side is for something in a container/);
  assert.match(errorsIn(BOX.replace('side: back', 'side: top'))[0], /^side is front, back or both/);
  const q = structuredClone(p); delete q.screens[0].objects[0].behaviours; assert.ok(checkProject(q).screens[0].objects.every((o) => !('side' in o.instances[0])));
  const tall = (sides) => app(`- Box: container; width: 200\n  - behaviour Flips\n- A: text; height: 100; width: 90; in: Box\n- B: text; height: 80; width: 90; in: Box${sides}`).screens[0].objects[0].instances[0].h;
  assert.equal(tall('') - tall('; side: back'), 90); // the taller side, not the two together
  const rt = run(app(`${BOX}\n- Tile: box; x: 300; y: 20; width: 40; height: 40\n  - behaviour Draggable; dropOn: Box`)), [tile] = rt.instancesOf('Tile'), [box] = rt.instancesOf('Box');
  rt.click(box.id); rt.dropOnto(tile.id, box.id); assert.deepEqual([tile.props.side, rt.isEffectivelyVisible(tile)], ['back', true]);
  rt.click(box.id); assert.equal(rt.isEffectivelyVisible(tile), false);
  assert.deepEqual(rt.errors, []);
});

test('the pairs app: two that match stay, two that don’t turn back, and a third waits', () => {
  const rt = run(read(readFileSync(new URL('fixtures/behaviours-pairs.md', import.meta.url), 'utf8'))), cards = rt.instancesOf('Card'), back = (i) => i.props['Flips.back'];
  const up = () => cards.filter((i) => rt.behaviourValue(i, 'flips', 'flipped')).length, mate = { 'le chien': 'the dog', 'la maison': 'the house', 'le livre': 'the book' };
  const fr = cards.filter((i) => mate[back(i)]), en = (i) => cards.find((x) => back(x) === mate[back(i)]);
  assert.equal(new Set(cards.map(back)).size, 6);
  rt.click(fr[0].id); rt.click(fr[1].id); rt.click(fr[2].id); rt.tick(); assert.equal(up(), 2);
  rt.advance(2000); rt.tick(); assert.equal(up(), 0);
  for (const i of fr) { rt.click(i.id); rt.click(i.id); rt.click(en(i).id); rt.tick(); }
  assert.deepEqual([up(), rt.instancesOf('Says')[0].props.text], [6, 'You found all the pairs!']);
  assert.deepEqual(rt.errors, []);
});

// ---------- Show the events ----------
// the app with a behaviour taken off and its events put in, to compare them
const swapped = (p, id) => {
  const s = p.screens[0], all = s.objects.filter((o) => o.behaviours?.some((b) => b.id === id)), rule = all[0].behaviours.find((b) => b.id === id);
  const made = eventsFor(p, s, all[0], rule), events = (target, text) => { const r = readSheetEventText(p, target, text); assert.deepEqual([r.errors, r.notes], [[], []]); return r.events; };
  all.forEach((o, n) => {
    o.behaviours = o.behaviours.filter((b) => b.id !== id);
    for (const [name, value] of made.vars) { o.instanceVars.push({ name, value }); o.instances.forEach((c, i) => { (c.vars ||= {})[name] = made.first === name && !n && !i ? true : value; }); }
  });
  if (made.fn) { const fn = newFunction(p, made.fn.name); fn.events = events({ fn }, made.fn.text); }
  s.events.push(...events({ screen: s }, made.text));
  return read(eventText(p)); // it reads back, as text
};

test('every shortcut opens up, and the ones that are more than their events don’t', () => {
  for (const b of BEHAVIOUR_LIST.filter((x) => x.needs !== 'tables')) { // a form's are in form-row.test.js
    const p = app(`- A: ${{ text: 'text', shape: 'box', input: 'text input', button: 'button', list: 'list', container: 'container' }[['text', 'shape', 'input', 'button', 'list', 'container'].find((k) => b.suits.includes(k))]}\n  - behaviour ${b.name}`), s = p.screens[0];
    assert.equal(!!eventsFor(p, s, s.objects[0], s.objects[0].behaviours[0]), !['draggable', 'reorders', 'mustBeFilledIn', 'hasBlanks', 'checksForm', 'printedPage'].includes(b.id), b.id);
  }
});

test('the events do the same job: Counts down', () => {
  for (const auto of ['yes', 'no']) {
    const rt = run(swapped(app(`${TIMER}; autoStart: ${auto}`), 'countsDown')), [timer] = rt.instancesOf('Timer'), seen = [];
    if (auto === 'no') { rt.advance(5000); timer.vars.counting = true; }
    for (let n = 0; n < 5; n++) { seen.push(timer.props.text); rt.advance(1000); }
    assert.deepEqual(seen, ['3', '2', '1', 'Time’s up!', 'Time’s up!'], auto);
    assert.deepEqual(rt.errors, []);
  }
});

test('the events do the same job: One chosen, for copies and for a group', () => {
  const p = swapped(app(ANSWERS.replace('OneChosen', 'OneChosen; firstChosen: yes')), 'oneChosen'), rt = run(p), all = rt.instancesOf('Answer');
  assert.deepEqual(all.map((i) => i.props.color), ['gold', 'lightgrey', 'lightgrey']);
  rt.click(all[2].id); rt.tick();
  assert.deepEqual(all.map((i) => i.props.color), ['lightgrey', 'lightgrey', 'gold']);
  const set = '\n  - behaviour OneChosen; among: Pets';
  const pets = run(swapped(app(`- Cat: image; width: 100${set}\n- Dog: image; width: 100${set}`, '', '- group Pets = [Cat, Dog]'), 'oneChosen'));
  pets.click(pets.instancesOf('Dog')[0].id); pets.tick();
  assert.deepEqual([pets.instancesOf('Cat')[0].props.w, pets.instancesOf('Dog')[0].props.w], [100, 115]);
  assert.deepEqual([...rt.errors, ...pets.errors], []);
});

test('the events do the same job: Moves with keys and Stays inside', () => {
  for (const copies of ['', '\n  - copy; x: 200; y: 200']) {
    let p = app(`- Pen: box; x: 50; y: 60; width: 200; height: 200\n- Man: box; x: 100; y: 100; width: 20; height: 20\n  - behaviour MovesWithKeys\n  - behaviour StaysInside; within: Pen${copies}`);
    p = swapped(p, 'movesWithKeys'); p = swapped(p, 'staysInside');
    const rt = run(p), [man] = rt.instancesOf('Man');
    rt.key('d', true); rt.tick(); assert.deepEqual(at(man), [103, 100]);
    rt.key('ArrowDown', true); for (let n = 0; n < 200; n++) rt.tick();
    for (const i of rt.instancesOf('Man')) assert.deepEqual(at(i), [230, 240]);
    assert.deepEqual(rt.errors, []);
  }
});

test('the events do the same job: Snaps to grid', () => {
  const rt = run(swapped(CARD('\n  - behaviour Draggable'), 'snapsToGrid')), [card] = rt.instancesOf('Card');
  assert.deepEqual([dropAt(rt, card, 140, 100), dropAt(rt, card, 200, 170)], [[160, 115], [160, 165]]);
  const keys = run(swapped(CARD('', 'x: 60; y: 65'), 'snapsToGrid')), [k] = keys.instancesOf('Card');
  for (const key of ['ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowUp']) { keys.key(key, true); keys.tick(); keys.key(key, false); }
  assert.deepEqual(at(k), [160, 115]);
  assert.deepEqual([...rt.errors, ...keys.errors], []);
});

test('the events do the same job: Flips', () => {
  const p = swapped(app(CARDS), 'flips');
  p.screens[0].objects[0].instances.forEach((i, n) => { i.vars.back = ['Chat', 'Chien', ''][n]; });
  const rt = run(p), cards = rt.instancesOf('Card'), seen = () => cards.map((i) => i.props.text);
  rt.click(cards[1].id); assert.deepEqual(seen(), ['Cat', 'Chien', 'Owl']);
  rt.click(cards[0].id); rt.click(cards[1].id); assert.deepEqual(seen(), ['Chat', 'Dog', 'Owl']);
  assert.deepEqual(rt.errors, []);
});

test('the events do the same job: Flips on a container', () => {
  const p = app(BOX.replace('- T: text "Title"; in: Box; side: both', '- T: text "Title"; in: Box')), rt = run(swapped(p, 'flips')), [box] = rt.instancesOf('Box'), shown = () => ['Q', 'A', 'T'].filter((n) => rt.instancesOf(n)[0].props.visible).join(' ');
  assert.equal(shown(), 'Q T'); rt.click(box.id); assert.equal(shown(), 'A'); rt.click(box.id); assert.equal(shown(), 'Q T');
  assert.deepEqual(rt.errors, []);
});

test('the events never take a name that’s in use', () => {
  const p = app(`${TIMER}\n  - variable secondsRemaining = 9`), s = p.screens[0], [o] = s.objects;
  assert.deepEqual(eventsFor(p, s, o, o.behaviours[0]).vars, [['secondsRemaining2', 3]]);
});

test('every behaviour’s help is in ordinary words', () => {
  for (const b of Object.values(BEHAVIOURS)) assert.ok(!/[a-z][A-Z]/.test([b.title, b.hint, b.help].join(' ')), b.id);
});

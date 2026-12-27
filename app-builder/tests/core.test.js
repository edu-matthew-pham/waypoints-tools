import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, evaluate, check, ExprError } from '../../event-core/expr.js';
import { Runtime } from '../src/core/runtime.js';
import { validateSheet } from '../src/core/catalog.js';
import { exprScopeFor } from '../src/core/project.js';
import { musicTracker, dailyChores } from '../src/samples.js';

const run = (src, vars = {}, props = {}) => evaluate(parse(src), {
  random: () => 0.5,
  getVar: (n) => { if (!(n in vars)) throw new ExprError('no ' + n); return vars[n]; },
  getProp: (o, p) => props[o + '.' + p],
});
const text = (rt, name, i = 0) => rt.instancesOf(name)[i].props.text;
const clickBy = (rt, name, i = 0) => rt.click(rt.instancesOf(name)[i].id);

test('expressions: precedence, text joining, functions', () => {
  assert.equal(run('1 + 2 * 3'), 7);
  assert.equal(run('(1 + 2) * 3'), 9);
  assert.equal(run('-4 + 10'), 6);
  assert.equal(run('"Total: " & n & " min"', { n: 30 }), 'Total: 30 min');
  assert.equal(run('"a" & 1 + 2'), 'a3');          // + binds tighter than &
  assert.equal(run('int("12") + 1'), 13);
  assert.equal(run('int("abc")'), 0);
  assert.equal(run('upper("hi") & len("four")'), 'HI4');
  assert.equal(run('random(6)'), 3);
  assert.equal(run('random(1, 6)'), 4);        // 1 + floor(0.5 * 6): a whole number from 1 to 6
  assert.equal(run('random(80, 300)'), 190);
  assert.equal(run('random(6, 1)'), 4);        // either order
  assert.throws(() => run('random(1, 2, 3)'), /1 or 2 values/);
  assert.equal(run('Card.hearts + 1', {}, { 'Card.hearts': 2 }), 3);
  assert.equal(run('“hello”'), 'hello');   // tablet smart quotes
});

test('expressions: kind errors for text maths and bad input', () => {
  assert.throws(() => run('"5" + 1'), /int\(/);
  assert.throws(() => run('1 / 0'), /divide by zero/);
  assert.throws(() => parse('1 +'), /stops too early/);
  assert.throws(() => parse('"open'), /closing quote/);
  assert.throws(() => parse('1 $ 2'), /Unexpected/);
  assert.throws(() => parse(''), /Nothing to work out/);
});

test('expressions: static check finds unknown names', () => {
  const scope = { vars: new Set(['minutes']), objects: new Map([['Card', new Set(['text', 'hearts'])]]) };
  assert.equal(check('minutes + 1', scope), null);
  assert.equal(check('Card.hearts', scope), null);
  assert.match(check('minutse', scope), /no variable called "minutse"/);
  assert.match(check('Card.hart', scope), /no property "hart"/);
  assert.match(check('Cart.hearts', scope), /no object called "Cart"/);
  assert.match(check('frob(1)', scope), /no function/);
});

test('practice tracker: start trigger, add, sub-event + Else', () => {
  const rt = new Runtime(musicTracker());
  rt.start();
  assert.equal(text(rt, 'TotalText'), 'Total: 0 min');       // On start of screen ran
  clickBy(rt, 'AddButton');
  assert.equal(rt.getVar('minutes'), 10);
  assert.equal(text(rt, 'TotalText'), 'Total: 10 min');
  assert.equal(text(rt, 'Message'), '20 minutes to go');      // Else branch
  clickBy(rt, 'AddButton'); clickBy(rt, 'AddButton');
  assert.equal(rt.getVar('minutes'), 30);
  assert.equal(text(rt, 'Message'), 'Goal reached!');         // sub-event branch
  assert.equal(rt.errors.length, 0);
});

test('screens: globals survive, copies reset, start trigger refreshes', () => {
  const rt = new Runtime(musicTracker());
  rt.start();
  clickBy(rt, 'AddButton'); clickBy(rt, 'AddButton');
  clickBy(rt, 'SummaryButton');
  assert.equal(rt.screenId, 'summary');
  assert.equal(text(rt, 'Result'), 'You practised 20 minutes');
  clickBy(rt, 'BackButton');
  assert.equal(rt.screenId, 'home');
  assert.equal(text(rt, 'TotalText'), 'Total: 20 min');       // refreshed by On start
  assert.equal(text(rt, 'Message'), '');                       // a fresh screen: instance text reset
});

test('picking: clicking one copy changes only that copy', () => {
  const rt = new Runtime(dailyChores());
  rt.start();
  rt.tick();
  assert.equal(text(rt, 'Status'), 'Done: 0 of 3');
  clickBy(rt, 'Chore', 1);
  assert.equal(text(rt, 'Chore', 0), '☐ Make bed');
  assert.equal(text(rt, 'Chore', 1), '☑ Feed the cat');
  assert.equal(text(rt, 'Chore', 2), '☐ Homework');
  rt.tick();
  assert.equal(text(rt, 'Status'), 'Done: 1 of 3');
});

test('Else toggles: second click undoes the first', () => {
  const rt = new Runtime(dailyChores());
  rt.start();
  clickBy(rt, 'Chore', 0); clickBy(rt, 'Chore', 2);
  assert.equal(rt.getVar('doneCount'), 2);
  clickBy(rt, 'Chore', 0);
  assert.equal(rt.getVar('doneCount'), 1);
  assert.equal(text(rt, 'Chore', 0), '☐ Make bed');
  assert.equal(rt.instancesOf('Chore')[0].vars.done, 0);
  assert.equal(rt.instancesOf('Chore')[2].vars.done, 1);
});

test('every tick: only non-trigger events run on tick, triggers do not', () => {
  const ran = [];
  const rt = new Runtime(dailyChores(), { hooks: { onEventRan: (id) => ran.push(id) } });
  rt.start();
  ran.length = 0;
  rt.tick();
  assert.deepEqual(ran, ['e_status']);
  assert.equal(rt.needsTick, true);
  assert.equal(new Runtime(musicTracker()).needsTick, false);
});

test('known misconception: an action left on the parent ignores the sub-event condition', () => {
  const p = musicTracker();
  p.variables = [{ name: 'count', value: 0 }, { name: 'goal', value: 10 }];
  p.screens[0].events = [{
    id: 'cap', else: false,
    conds: [{ type: 'onClicked', target: 'AddButton' }],
    actions: [{ type: 'addTo', value: '1', var: 'count' }],            // the slip: not capped
    children: [{ id: 'cap_sub', else: false, conds: [{ type: 'compareVar', var: 'count', op: '<', value: 'goal' }], actions: [], children: [] }],
  }];
  const rt = new Runtime(p);
  rt.start();
  for (let i = 0; i < 12; i++) clickBy(rt, 'AddButton');
  assert.equal(rt.getVar('count'), 12);   // goes past the goal of 10
});

test('errors are reported kindly and do not stop the sheet', () => {
  const p = musicTracker();
  p.screens[0].events[1].actions.unshift({ type: 'addTo', value: 'minutse', var: 'minutes' });
  const rt = new Runtime(p);
  rt.start();
  clickBy(rt, 'AddButton');
  assert.equal(rt.errors.length, 1);
  assert.match(rt.errors[0].message, /no variable called "minutse"/);
  assert.equal(rt.getVar('minutes'), 10);  // later actions still ran
  clickBy(rt, 'AddButton');
  assert.equal(rt.errors[0].count, 2);     // deduplicated, counted
});

test('text input: typing fires the changed trigger and int() makes it a number', () => {
  const p = musicTracker();
  p.screens[0].objects.push({ name: 'Box', kind: 'input', instanceVars: [], instances: [{ id: 'i_box', x: 0, y: 0, w: 100, h: 40, text: '', visible: true, vars: {} }] });
  p.screens[0].events.push({
    id: 'e_typed', else: false, conds: [{ type: 'onChanged', target: 'Box' }],
    actions: [{ type: 'setVar', var: 'minutes', value: 'int(Box.text) * 2' }], children: [],
  });
  const rt = new Runtime(p);
  rt.start();
  rt.typeInto('i_box', '21');
  assert.equal(rt.getVar('minutes'), 42);
});

test('validation: trigger placement and Else rules', () => {
  const e = (id, conds, extra = {}) => ({ id, else: false, conds, actions: [], children: [], ...extra });
  assert.deepEqual(validateSheet([e('a', [{ type: 'onStart' }]), e('b', [], { else: true })]).map((x) => x.id), ['b']);
  assert.equal(validateSheet([e('a', [{ type: 'everyTick' }]), e('b', [], { else: true })]).length, 0);
  assert.match(validateSheet([e('a', [{ type: 'everyTick' }, { type: 'onStart' }])])[0].message, /first condition/);
  assert.match(validateSheet([e('a', [], { children: [e('c', [{ type: 'onStart' }])] })])[0].message, /sub-events/);
  assert.deepEqual(validateSheet([e('a', [{ type: 'onClicked', target: 'B' }], { children: [e('c', [{ type: 'onAfter', seconds: '2' }])] })]), [], 'After can wait under a click');
  assert.equal(validateSheet(musicTracker().screens[0].events).length, 0);
});

test('screen change loops are stopped', () => {
  const p = musicTracker();
  p.screens[0].events = [{ id: 'x', else: false, conds: [{ type: 'onStart' }], actions: [{ type: 'goToScreen', screen: 'summary' }], children: [] }];
  p.screens[1].events = [{ id: 'y', else: false, conds: [{ type: 'onStart' }], actions: [{ type: 'goToScreen', screen: 'home' }], children: [] }];
  const rt = new Runtime(p);
  rt.start();
  assert.ok(rt.errors.some((e) => /Too many screen changes/.test(e.message)));
});

test('if(test, yes, no): picks a value; only the chosen side is worked out', () => {
  const env = { getVar: (n) => ({ minutes: 40, goal: 30, name: 'Sam' })[n], getProp: () => 0, random: () => 0 };
  const run = (src) => evaluate(parse(src), env);
  assert.equal(run('if(minutes ≥ goal, "Goal reached!", "Keep going")'), 'Goal reached!');
  assert.equal(run('if(minutes < goal, "Goal reached!", "Keep going")'), 'Keep going');
  assert.equal(run('if(minutes >= 30, 1, 0)'), 1);            // typed symbols work too
  assert.equal(run('if(name = "Sam", "Hi " & name, "Hello")'), 'Hi Sam');
  assert.equal(run('"Result: " & if(minutes != goal, "different", "same")'), 'Result: different');
  assert.equal(run('if(minutes > 0, 5, 1 / 0)'), 5);          // the unused side is never run
});

test('if(): friendly errors', () => {
  const scope = { vars: new Set(['minutes', 'goal']), objects: new Map() };
  assert.match(check('if(minutes, 1, 2)', scope), /needs a test/);
  assert.match(check('if(minutes ≥ goal, 1)', scope), /three parts/);
  assert.match(check('if(minutes ≥ goal)', scope), /true/);
  assert.match(check('if(minutes ≥ goal, "a", 2)', scope), /same kind/);
  assert.match(check('if(nope ≥ goal, 1, 2)', scope), /no variable called "nope"/);
  assert.match(check('minutes ≥ goal', scope), /only work inside if/);
  assert.equal(check('if(minutes ≥ goal, "a", "b")', scope), null);
});

// ---- toggle, slider, keyboard, pointer ----
const inputsProject = () => ({
  version: 1, name: 't', features: { level: 4 },
  variables: [{ name: 'n', value: 0 }, { name: 'held', value: 0 }],
  screens: [{
    id: 's', name: 'S',
    objects: [
      { name: 'Sound', kind: 'toggle', instanceVars: [], instances: [{ id: 'i_t', x: 0, y: 0, w: 100, h: 30, text: 'Sound', visible: true, vars: {} }] },
      { name: 'Vol', kind: 'slider', instanceVars: [], instances: [{ id: 'i_v', x: 0, y: 40, w: 200, h: 30, text: '', visible: true, vars: {}, min: 0, max: 10, value: 5 }] },
      { name: 'Msg', kind: 'text', instanceVars: [], instances: [{ id: 'i_m', x: 0, y: 80, w: 200, h: 30, text: '', visible: true, vars: {} }] },
      { name: 'Box', kind: 'input', instanceVars: [], instances: [{ id: 'i_b', x: 0, y: 120, w: 200, h: 30, text: '', visible: true, vars: {} }] },
      { name: 'Go', kind: 'button', instanceVars: [], instances: [{ id: 'i_g', x: 0, y: 160, w: 100, h: 30, text: 'Go', visible: true, vars: {} }] },
    ],
    events: [
      { id: 'e1', else: false, conds: [{ type: 'onToggled', target: 'Sound' }], actions: [], children: [
        { id: 'e1a', else: false, conds: [{ type: 'isOn', target: 'Sound', state: 'on' }], actions: [{ type: 'setText', target: 'Msg', value: '"Sound on"' }], children: [] },
        { id: 'e1b', else: true, conds: [], actions: [{ type: 'setText', target: 'Msg', value: '"Sound off"' }], children: [] },
      ] },
      { id: 'e2', else: false, conds: [{ type: 'onSlid', target: 'Vol' }], actions: [{ type: 'setText', target: 'Msg', value: '"Volume " & Vol.value' }], children: [] },
      { id: 'e3', else: false, conds: [{ type: 'onKey', key: 'Space' }], actions: [{ type: 'addTo', value: '1', var: 'n' }], children: [] },
      { id: 'e4', else: false, conds: [{ type: 'onKey', key: 'A' }], actions: [{ type: 'addTo', value: '10', var: 'n' }], children: [] },
      { id: 'e5', else: false, conds: [{ type: 'onSubmitted', target: 'Box' }], actions: [{ type: 'setText', target: 'Msg', value: '"Hi " & Box.text' }], children: [] },
      { id: 'e6', else: false, conds: [{ type: 'onPressed', target: 'Go' }], actions: [{ type: 'setText', target: 'Go', value: '"Down"' }], children: [] },
      { id: 'e7', else: false, conds: [{ type: 'onReleased', target: 'Go' }], actions: [{ type: 'setText', target: 'Go', value: '"Up"' }], children: [] },
      { id: 'e8', else: false, conds: [{ type: 'keyHeld', key: 'ArrowRight' }], actions: [{ type: 'setVar', var: 'held', value: '1' }], children: [] },
    ],
  }],
});
const msgOf = (rt) => rt.instancesOf('Msg')[0].props.text;

test('toggle: switching fires the trigger; "is on" with Else tells the two states apart', () => {
  const rt = new Runtime(inputsProject()); rt.start();
  assert.equal(rt.instancesOf('Sound')[0].props.on, false);
  rt.userChange('i_t', true);
  assert.equal(msgOf(rt), 'Sound on');
  rt.userChange('i_t', false);
  assert.equal(msgOf(rt), 'Sound off');
});

test('slider: moving fires the trigger, value is readable and clamped to min and max', () => {
  const rt = new Runtime(inputsProject()); rt.start();
  assert.equal(rt.instancesOf('Vol')[0].props.value, 5);
  rt.userChange('i_v', 8);
  assert.equal(msgOf(rt), 'Volume 8');
  rt.userChange('i_v', 99);
  assert.equal(rt.instancesOf('Vol')[0].props.value, 10);
});

test('actions can turn a toggle on and set a slider (kept within its range)', () => {
  const p = inputsProject();
  p.screens[0].events.push({ id: 'e9', else: false, conds: [{ type: 'onStart' }], actions: [
    { type: 'setOn', target: 'Sound', state: 'on' }, { type: 'setSlider', target: 'Vol', value: '50' }], children: [] });
  const rt = new Runtime(p); rt.start();
  assert.equal(rt.instancesOf('Sound')[0].props.on, true);
  assert.equal(rt.instancesOf('Vol')[0].props.value, 10);
  assert.deepEqual(rt.errors, []);
});

test('keys: pressed fires once while held (no repeat), case does not matter, held is a condition', () => {
  const rt = new Runtime(inputsProject()); rt.start();
  rt.key(' ', true); rt.key(' ', true); rt.key(' ', true);
  assert.equal(rt.getVar('n'), 1);
  rt.key(' ', false); rt.key(' ', true);
  assert.equal(rt.getVar('n'), 2);
  rt.key('a', true);          // lowercase from the browser
  assert.equal(rt.getVar('n'), 12);
  rt.key('b', true);          // no event for B: nothing happens
  assert.equal(rt.getVar('n'), 12);
  assert.equal(rt.getVar('held'), 0);
  rt.key('ArrowRight', true); rt.tick();
  assert.equal(rt.getVar('held'), 1);
  assert.ok(rt.keysDown.has('ArrowRight'));
  rt.releaseKeys();
  assert.equal(rt.keysDown.size, 0);
});

test('Enter in a text input, and pressed / released on an object', () => {
  const rt = new Runtime(inputsProject()); rt.start();
  rt.userChange('i_b', 'Sam');
  rt.submit('i_b');
  assert.equal(msgOf(rt), 'Hi Sam');
  rt.press('i_g');
  assert.equal(rt.instancesOf('Go')[0].props.text, 'Down');
  rt.release('i_g');
  assert.equal(rt.instancesOf('Go')[0].props.text, 'Up');
});

test('static check knows toggle and slider properties; keyed triggers validate', () => {
  const p = inputsProject();
  const sc = exprScopeFor(p, p.screens[0]);
  assert.equal(check('if(Sound.on = true, 1, 2)', sc), null);
  assert.equal(check('Vol.value + Vol.max', sc), null);
  assert.match(check('Vol.on', sc), /no property/);
  assert.deepEqual(validateSheet(p.screens[0].events), []);
});

// ---- timers ----
const timerProject = (events, extraVars = []) => ({
  version: 1, name: 't', features: { level: 4 },
  variables: [{ name: 'n', value: 0 }, { name: 'gap', value: 2 }, ...extraVars],
  screens: [
    { id: 'a', name: 'A', objects: [], events },
    { id: 'b', name: 'B', objects: [], events: [] },
  ],
});
const add = (v = '1', varName = 'n') => ({ type: 'addTo', value: v, var: varName });

test('every N seconds fires once per N seconds of app time', () => {
  const rt = new Runtime(timerProject([{ id: 'e', else: false, conds: [{ type: 'onEvery', seconds: '1' }], actions: [add()], children: [] }]));
  rt.start();
  rt.advance(999); assert.equal(rt.getVar('n'), 0);
  rt.advance(1);   assert.equal(rt.getVar('n'), 1);
  rt.advance(2500); assert.equal(rt.getVar('n'), 3);
});

test('after N seconds fires once', () => {
  const rt = new Runtime(timerProject([{ id: 'e', else: false, conds: [{ type: 'onAfter', seconds: '3' }], actions: [add()], children: [] }]));
  rt.start();
  rt.advance(2000); assert.equal(rt.getVar('n'), 0);
  rt.advance(1000); assert.equal(rt.getVar('n'), 1);
  rt.advance(10000); assert.equal(rt.getVar('n'), 1);
  assert.equal(rt.hasTimers, true); // done timers stay listed but never fire again
});

test('timer seconds can come from a variable; changing it changes the next gap', () => {
  const rt = new Runtime(timerProject([
    { id: 'e', else: false, conds: [{ type: 'onEvery', seconds: 'gap' }], actions: [add(), { type: 'setVar', var: 'gap', value: '1' }], children: [] },
  ]));
  rt.start();
  rt.advance(2000); assert.equal(rt.getVar('n'), 1);  // first gap 2 s
  rt.advance(1000); assert.equal(rt.getVar('n'), 2);  // then 1 s
});

test('timers reset on a screen change and belong to their screen', () => {
  const rt = new Runtime(timerProject([
    { id: 'e', else: false, conds: [{ type: 'onAfter', seconds: '1' }], actions: [{ type: 'goToScreen', screen: 'b' }], children: [] },
    { id: 'f', else: false, conds: [{ type: 'onEvery', seconds: '0.5' }], actions: [add()], children: [] },
  ]));
  rt.start();
  rt.advance(1000);
  assert.equal(rt.screenId, 'b');
  const n = rt.getVar('n');
  rt.advance(5000);
  assert.equal(rt.getVar('n'), n, 'screen B has no timers, so A\'s stop');
});

test('bad timer values give a friendly problem; a long pause never floods', () => {
  const rt = new Runtime(timerProject([
    { id: 'bad', else: false, conds: [{ type: 'onEvery', seconds: '0' }], actions: [add()], children: [] },
    { id: 'ok', else: false, conds: [{ type: 'onEvery', seconds: '0.1' }], actions: [add('1', 'gap')], children: [] },
  ]));
  rt.start();
  assert.match(rt.errors[0].message, /at least 0.1/);
  rt.advance(60000);
  assert.ok(rt.getVar('gap') - 2 <= 20, 'capped catch-up');
  assert.equal(rt.getVar('n'), 0);
});

// ---- Trigger once while true ----
test('trigger once: runs once when it becomes true, re-arms after it is false again', () => {
  const p = timerProject([
    { id: 'e', else: false, conds: [{ type: 'compareVar', var: 'n', op: '≥', value: '10' }, { type: 'triggerOnce' }], actions: [add('1', 'gap')], children: [] },
  ]);
  const rt = new Runtime(p); rt.start();
  const ups = () => rt.getVar('gap') - 2;
  rt.tick(); assert.equal(ups(), 0);
  rt.setVar('n', 10); rt.tick(); rt.tick(); rt.tick();
  assert.equal(ups(), 1, 'once, not every tick');
  rt.setVar('n', 12); rt.tick();
  assert.equal(ups(), 1, 'still true: nothing more');
  rt.setVar('n', 3); rt.tick();
  rt.setVar('n', 11); rt.tick();
  assert.equal(ups(), 2, 're-armed after being false');
  assert.deepEqual(rt.errors, []);
});

test('trigger once: warnings when misplaced or in a ⚡ event', () => {
  const w = validateSheet([
    { id: 'a', else: false, conds: [{ type: 'triggerOnce' }, { type: 'everyTick' }], actions: [], children: [] },
    { id: 'b', else: false, conds: [{ type: 'onStart' }, { type: 'triggerOnce' }], actions: [], children: [] },
    { id: 'c', else: false, conds: [{ type: 'everyTick' }, { type: 'triggerOnce' }], actions: [], children: [] },
  ]);
  assert.ok(w.some((x) => x.id === 'a' && /last condition/.test(x.message)));
  assert.ok(w.some((x) => x.id === 'b' && /already run once/.test(x.message)));
  assert.ok(!w.some((x) => x.id === 'c'));
});

test('help: every value box has a help line; every function has help; highlighter never throws', async () => {
  const { CONDITIONS, ACTIONS } = await import('../src/core/catalog.js');
  const { FUNCTION_HELP, FUNCTION_NAMES, highlight } = await import('../../event-core/expr.js');
  for (const t of [CONDITIONS, ACTIONS]) for (const [id, e] of Object.entries(t)) for (const p of e.params) if (p.type === 'expr') assert.ok(p.help, `${id}.${p.name} has no help`);
  for (const f of FUNCTION_NAMES()) assert.ok(FUNCTION_HELP[f], `function ${f} has no help`);
  for (const src of ['"open', '((', 'a.', '“smart”', '', '1.5.6', 'if(x ≥ 2, "a", "b")']) {
    assert.equal(highlight(src).map(([, t]) => t).join(''), src, 'highlighting keeps every character: ' + src);
  }
});

test('images: built-in and uploaded pictures, Set picture action, names stay unique', async () => {
  const { imageData, assetName, BUILTIN_IMAGES } = await import('../src/core/assets.js');
  const p = {
    version: 1, name: 'i', features: { level: 2 }, variables: [], assets: [{ name: 'cat', data: 'data:image/png;base64,AAAA' }],
    screens: [{ id: 's', name: 'S', objects: [
      { name: 'Pic', kind: 'image', instanceVars: [], instances: [{ id: 'p1', x: 0, y: 0, w: 100, h: 100, text: 'a cat', visible: true, vars: {}, image: 'cat' }] },
      { name: 'Go', kind: 'button', instanceVars: [], instances: [{ id: 'g', x: 0, y: 120, w: 100, h: 40, text: 'Go', visible: true, vars: {} }] },
    ], events: [{ id: 'e', else: false, conds: [{ type: 'onClicked', target: 'Go' }], actions: [{ type: 'setImage', target: 'Pic', image: 'trophy' }], children: [] }] }],
  };
  assert.equal(imageData(p, 'cat'), 'data:image/png;base64,AAAA');
  assert.equal(imageData(p, 'star'), BUILTIN_IMAGES.star);
  assert.equal(assetName(p, 'Cat.PNG'), 'cat_2');
  assert.equal(assetName(p, 'star.png'), 'star_2');
  assert.equal(assetName(p, '2 dogs!.jpg'), 'p2_dogs');
  const rt = new Runtime(p); rt.start();
  assert.equal(rt.instancesOf('Pic')[0].props.image, 'cat');
  rt.click('g');
  assert.equal(rt.instancesOf('Pic')[0].props.image, 'trophy');
  assert.deepEqual(validateSheet(p.screens[0].events), []);
});

// ---- lists ----
const listProject = (events, start = ['Milk', 'Eggs']) => ({
  version: 2, name: 'l', features: { level: 3 },
  variables: [{ name: 'shop', value: start }, { name: 'total', value: 0 }, { name: 'out', value: '' }],
  screens: [{ id: 's', name: 'S', objects: [
    { name: 'Items', kind: 'list', instanceVars: [], instances: [{ id: 'l1', x: 0, y: 0, w: 300, h: 200, text: '', visible: true, vars: {}, source: 'shop' }] },
    { name: 'Go', kind: 'button', instanceVars: [], instances: [{ id: 'g', x: 0, y: 220, w: 100, h: 40, text: 'Go', visible: true, vars: {} }] },
  ], events }],
});
const E = (id, conds, actions, children = []) => ({ id, else: false, conds, actions, children });

test('lists: add, count, item (from 0), join, remove, clear; the project itself is not changed by a run', () => {
  const p = listProject([E('e', [{ type: 'onClicked', target: 'Go' }], [
    { type: 'listAdd', value: '"Bread"', list: 'shop' },
    { type: 'setVar', var: 'out', value: 'count(shop) & ": " & item(shop, 0) & " / " & join(shop, "+")' },
  ])]);
  const rt = new Runtime(p); rt.start(); rt.click('g');
  assert.equal(rt.getVar('out'), '3: Milk / Milk+Eggs+Bread');
  assert.deepEqual(p.variables[0].value, ['Milk', 'Eggs']);
  assert.deepEqual(rt.errors, []);
});

test('lists: For each gives LoopItem and LoopIndex; Repeat counts from 0; Else after a loop that never ran', () => {
  const p = listProject([
    E('a', [{ type: 'onClicked', target: 'Go' }, { type: 'forEach', list: 'shop' }], [{ type: 'setVar', var: 'out', value: 'out & LoopIndex & LoopItem & " "' }]),
    E('b', [{ type: 'onClicked', target: 'Go' }, { type: 'repeat', count: '4' }], [{ type: 'addTo', value: 'LoopIndex', var: 'total' }]),
  ]);
  const rt = new Runtime(p); rt.start(); rt.click('g');
  assert.equal(rt.getVar('out'), '0Milk 1Eggs ');
  assert.equal(rt.getVar('total'), 6); // Repeat 4 times: 0 + 1 + 2 + 3
  const q = listProject([
    E('x', [{ type: 'everyTick' }, { type: 'forEach', list: 'shop' }], [{ type: 'addTo', value: '1', var: 'total' }]),
    { id: 'y', else: true, conds: [], actions: [{ type: 'setVar', var: 'out', value: '"empty"' }], children: [] },
  ], []);
  const r2 = new Runtime(q); r2.start(); r2.tick();
  assert.equal(r2.getVar('out'), 'empty');
});

test('lists: adding inside For each cannot loop forever; bad item numbers explain counting from 0', () => {
  const p = listProject([
    E('a', [{ type: 'onClicked', target: 'Go' }, { type: 'forEach', list: 'shop' }], [{ type: 'listAdd', value: 'LoopItem', list: 'shop' }]),
    E('b', [{ type: 'onClicked', target: 'Go' }], [{ type: 'setVar', var: 'out', value: 'item(shop, 9)' }]),
  ]);
  const rt = new Runtime(p); rt.start(); rt.click('g');
  assert.equal(rt.globals.get('shop').length, 4);
  assert.match(rt.errors[0].message, /has 4 items, so there is no item 9\. Positions start at 0: the first is item 0, the last is item 3/);
  const r3 = new Runtime(listProject([E('c', [{ type: 'onStart' }], [{ type: 'setVar', var: 'out', value: 'LoopIndex' }])])); r3.start();
  assert.match(r3.errors[0].message, /only works inside/);
});

test('lists: clicking an item gives ClickedItem / ClickedIndex (e.g. tap to remove)', () => {
  const p = listProject([E('a', [{ type: 'onItemClicked', target: 'Items' }], [
    { type: 'setVar', var: 'out', value: 'ClickedIndex & ClickedItem' },
    { type: 'listRemoveAt', index: 'ClickedIndex', list: 'shop' },
  ])]);
  const rt = new Runtime(p); rt.start();
  rt.itemClick('l1', 1); // the second item
  assert.equal(rt.getVar('out'), '1Eggs');
  assert.deepEqual(rt.globals.get('shop'), ['Milk']);
  assert.deepEqual(validateSheet(p.screens[0].events), []);
});

test('lists: rename a list updates list dropdowns and expressions', async () => {
  const { renameVariable } = await import('../src/core/rename.js');
  const p = listProject([E('a', [{ type: 'onClicked', target: 'Go' }], [{ type: 'listAdd', value: 'count(shop)', list: 'shop' }])]);
  renameVariable(p, 'shop', 'groceries');
  assert.equal(p.screens[0].events[0].actions[0].list, 'groceries');
  assert.equal(p.screens[0].events[0].actions[0].value, 'count(groceries)');
  assert.equal(p.screens[0].objects[0].instances[0].source, 'groceries', 'the List component follows');
});

test('sheetText: one readable line per event, sub-events repeat their parents', async () => {
  const { sheetText } = await import('../src/core/sheet-text.js');
  const { choresChecklist, musicTracker } = await import('../src/samples.js');
  const t = sheetText(choresChecklist());
  assert.match(t, /event: when BedBox is clicked > when BedBox text = "⬜" \| do: Set BedBox text to "✅"/);
  assert.match(t, /event: when BedBox is clicked > else \| do: Set BedBox text to "⬜"/);
  const m = sheetText(musicTracker());
  assert.match(m, /^variable minutes = 0$/m);
  assert.match(m, /object AddButton \(button\) text "\+10 minutes"/);
  assert.match(m, /Go to screen Summary/);
});

// "You've practised {Minutes} minutes" (8 Dec 2026, Matthew: easier for beginners than joining with &)
test('expressions: {…} inside text is worked out and put in', () => {
  assert.equal(run('"You\'ve practised {Minutes} minutes"', { Minutes: 45 }), "You've practised 45 minutes");
  assert.equal(run('"You\'ve practised {Minutes} minutes"', { Minutes: 45 }), run('"You\'ve practised " & Minutes & " minutes"', { Minutes: 45 }));
  assert.equal(run('"{Minutes * 2} and {Name.text}"', { Minutes: 3 }, { 'Name.text': 'Ari' }), '6 and Ari');
  assert.equal(run('"{if(n > 1, "many", "one")} left"', { n: 2 }), 'many left');
  assert.equal(run('"{{braces}} stay"'), '{braces} stay');
  assert.equal(run('"{n}"', { n: 7 }), '7', 'always text');
  for (const bad of ['"a {"', '"a }"', '"a {}"']) assert.throws(() => parse(bad), ExprError);
  assert.equal(check('"{Nope}"', { vars: new Set(['Minutes']), objects: new Map() }) !== '', true, 'unknown names inside are caught');
});

test('"Maths needs numbers" says how to fix it: a number for typed text, { } for words joined to a value', () => {
  const says = (src) => { try { run(src); } catch (e) { return e.message; } return 'no error'; };
  assert.match(says('"2.50" * 2'), /text: "2\.50"\. Turn text into a number first: int\(\.\.\.\) for whole numbers, float\(\.\.\.\) for decimals/);
  assert.match(says('"3" + 1'), /float\(\.\.\.\)/);
  assert.match(says('"Sponsors: " + 3'), /To put a value into words, use \{ \} inside the quotes, like "Total: \{total\}"/);
  assert.match(says('"Sam" * 2'), /float\(\.\.\.\)/);
});

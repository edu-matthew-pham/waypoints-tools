import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { addObject, checkProject, newProject, newScreen, scopeFor } from '../src/core/project.js';
import { renameScreen } from '../src/core/rename.js';
import { lookOver } from '../src/core/look-over.js';
import { tryApp } from '../src/core/try-app.js';
import { screenItems } from '../src/ui/screen-items.js';

const APP = `# App Club

- event text: 3
- size: phone
- variable taps = 0

# All screens

## Back clicked
- Go back

## Help clicked
- taps += 1

# Screen Home

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; every screen: yes; not on: "Welcome"
- Head: container; x: 0; y: 50; width: 390; height: 60; every screen: yes
- Help: button "Help"; in: Head
- Back: button "Back"; x: 20; y: 640; every screen: yes

# Screen Songs

- List1: text "Songs"
- Head: text "My own header"

# Screen Welcome

- Hi: text "Hi"
`;
const read = (t) => { const r = readEventText(t); assert.deepEqual(r.errors, []); return r.project; };
const run = (p) => { const rt = new Runtime(p, {}); rt.start(); return rt; };
const names = (rt) => rt.allInstances.map((i) => i.object).join(' ');
const press = (rt, name) => rt.click(rt.instancesOf(name)[0].id);

test('something on every screen goes along, with what is inside it, unless a screen is left out or has its own', () => {
  const p = read(APP), rt = run(p);
  assert.equal(names(rt), 'MainMenu Head Help Back');
  rt.userChange(rt.instancesOf('MainMenu')[0].id, 'Songs');
  assert.equal(rt.screen.name, 'Songs');
  assert.equal(names(rt), 'MainMenu Back List1 Head'); // its own Head, so not the other's or what was in it
  rt.start(p.screens[2].id);
  assert.equal(names(rt), 'Head Help Back Hi');
  press(rt, 'Help');
  assert.equal(rt.globals.get('taps'), 1);
  assert.deepEqual(rt.errors, []);
  assert.equal(p.screens[1].objects.length, 2, 'the app itself is unchanged');
});
test('Go back goes the way people came, and stops at the first screen', () => {
  const rt = run(read(APP)), menu = (to) => rt.userChange(rt.instancesOf('MainMenu')[0].id, to), at = () => rt.screen.name;
  press(rt, 'Back'); assert.equal(at(), 'Home');
  menu('Songs'); menu('Home'); menu('Home'); menu('Songs');
  press(rt, 'Back'); assert.equal(at(), 'Home');
  press(rt, 'Back'); assert.equal(at(), 'Songs');
  press(rt, 'Back'); assert.equal(at(), 'Home');
  press(rt, 'Back'); assert.equal(at(), 'Home');
  menu('Songs'); rt.start(); press(rt, 'Back'); assert.equal(at(), 'Home');
  assert.deepEqual(rt.errors, []);
});
test('the text comes back the same, and slips are pointed out', () => {
  const p = read(APP), text = eventText(p);
  assert.match(text, /MainMenu: menu; .*every screen: yes; not on: "Welcome"/);
  assert.equal(eventText(read(text)), text);
  const said = (from, to) => readEventText(APP.replace(from, to)).errors.map((e) => e.message).join('\n');
  assert.match(said('"Welcome"', '"Welcom"'), /no screen called "Welcom".*Did you mean Welcome/);
  assert.match(said('height: 48;', 'height: 48; screens: "Home, Sings";'), /no screen called "Sings"/);
  assert.match(said('"Welcome"', '"Home"'), /made on Home/);
  assert.match(said('in: Head', 'in: Head; every screen: yes'), /inside something/);
  assert.match(said('x: 20; y: 640; every screen: yes', 'not on: "Home"'), /something with every screen/);
});
test('events on any screen can name it, and one on the wrong sheet is pointed out', () => {
  const p = read(APP);
  assert.ok(scopeFor(p, p.screens[1]).objects.some((o) => o.name === 'Back'));
  assert.deepEqual(lookOver(p), []);
  const q = read(APP.replace('- Back: button "Back"; x: 20; y: 640; every screen: yes', '- Back: button "Back"; x: 20; y: 640; every screen: yes\n\n## Help clicked\n- taps += 2'));
  assert.match(lookOver(q)[0].message, /Help is on every screen, but this event only runs on Home/);
  assert.deepEqual(tryApp(p).errors ?? [], []);
});
test('a Menu names its screens, follows a rename, and marks where you are', () => {
  const p = newProject('A'); p.screens.push(newScreen('Songs'), newScreen('About'));
  const { obj, inst } = addObject(p.screens[0], 'menu');
  assert.equal(obj.everyScreen, true); assert.deepEqual([inst.x, inst.y], [0, 0]);
  inst.screens = 'Songs, Home';
  renameScreen(p, p.screens[1], 'Tunes');
  assert.equal(inst.screens, 'Tunes, Home');
  const it = screenItems(p, p.screens[1]).find((x) => x.name === 'Menu1');
  assert.equal(it.home, p.screens[0].id);
  assert.deepEqual(it.props.links, [{ name: 'Tunes', here: true }, { name: 'Home', here: false }]);
});
test('a saved app is tidied: only a top object can be on every screen, and only real screens left out', () => {
  const p = newProject('A'); p.screens.push(newScreen('B'));
  const { obj } = addObject(p.screens[0], 'menu');
  obj.notOn = ['gone', p.screens[1].id];
  const box = addObject(p.screens[0], 'container'), b = addObject(p.screens[0], 'button');
  b.inst.parent = box.inst.id; b.obj.everyScreen = true;
  checkProject(p);
  assert.deepEqual(obj.notOn, [p.screens[1].id]); assert.equal(b.obj.everyScreen, undefined);
});

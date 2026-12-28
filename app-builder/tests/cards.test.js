import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { tryApp } from '../src/core/try-app.js';
import { lookOver } from '../src/core/look-over.js';
import { cardWidth, saysRow } from '../src/core/cards.js';
import { renameField, renameVariable, renameObject } from '../src/core/rename.js';
import { canReparent, checkProject, findInstance, reparentInstance } from '../src/core/project.js';

const APP = `# App Songs

- event text: 3
- size: phone
- variable chosen = ""
- variable big = 9
- table songs: title, likes (number), cover (picture), done

  | title | likes | cover | done |
  |---|---|---|---|
  | Blue | 2 | star | yes |
  | Red | 12 | heart |  |
  | Bluebell | 5 | star |  |

# Screen Home

- Find: text input; x: 24; y: 16; width: 340; height: 44
- SongCards: cards; x: 24; y: 80; width: 340; height: 420; shows: songs; layout: stack
- Cover: image; width: 60; height: 60; picture: row.cover; in: SongCards
- Name: text "{row.title}, {row.likes} likes"; in: SongCards
- Likes: button "Like {row.title}"; colour: if(row.likes > big, "red", "grey"); in: SongCards
- Done: toggle "Heard it"; on: row.done; in: SongCards
- Bin: button "Remove"; hidden: row.likes > 10; in: SongCards

## Find.text changed
- Filter SongCards by "title" contains Find.text

## Likes clicked
- songs[Likes.index].likes += 1

## Done switched
- songs[Done.index].done = Done.on

## Bin clicked
- Remove songs[Bin.index]

## SongCards.item clicked
- chosen = SongCards.clickedItem.title
`;
const read = (text = APP) => { const r = readEventText(text); assert.deepEqual([r.errors, r.notes], [[], []]); return r.project; };
const run = (p = read()) => { const rt = new Runtime(p, {}); rt.start(); return rt; };
const says = (rt, name, prop = 'text') => rt.instancesOf(name).map((i) => i.props[prop]);

test('every row has its own copies, worked out from the row', () => {
  const rt = run();
  assert.deepEqual(says(rt, 'Name'), ['Blue, 2 likes', 'Red, 12 likes', 'Bluebell, 5 likes']);
  assert.deepEqual(says(rt, 'Cover', 'image'), ['star', 'heart', 'star']);
  assert.deepEqual(says(rt, 'Likes', 'color'), ['grey', 'red', 'grey']);
  assert.deepEqual(says(rt, 'Done', 'on'), [true, false, false]);
  assert.deepEqual(says(rt, 'Bin', 'visible'), [true, false, true]);
  assert.equal(rt.cardsShown(rt.instancesOf('SongCards')[0]).keys.length, 3);
  assert.deepEqual(rt.errors, []);
});
test('a button on a card changes its own row, filtered or not, and the card follows', () => {
  const rt = run();
  rt.typeInto(rt.instancesOf('Find')[0].id, 'blue');
  assert.deepEqual(says(rt, 'Name'), ['Blue, 2 likes', 'Bluebell, 5 likes']);
  const second = rt.instancesOf('Likes')[1];
  rt.click(second.id);
  assert.deepEqual(rt.globals.get('songs').map((s) => s.likes), [2, 12, 6]);
  assert.deepEqual(says(rt, 'Name'), ['Blue, 2 likes', 'Bluebell, 6 likes']);
  assert.equal(rt.instancesOf('Likes')[1], second); // the same copy, so it keeps the keyboard
  assert.deepEqual(rt.errors, []);
});
test('a formula on a card follows the app’s variables too', () => {
  const rt = run();
  rt.setVar('big', 1);
  assert.deepEqual(says(rt, 'Likes', 'color'), ['red', 'red', 'red']);
});
test('taking a row away takes its card, and the others keep theirs', () => {
  const rt = run(), kept = rt.instancesOf('Done')[2], gone = rt.instancesOf('Bin')[0];
  rt.click(gone.id);
  assert.deepEqual(says(rt, 'Name'), ['Red, 12 likes', 'Bluebell, 5 likes']);
  assert.equal(rt.byId.has(gone.id), false);
  assert.equal(rt.instancesOf('Done')[1], kept);
  assert.equal(kept.card.index, 1);
  assert.deepEqual(rt.errors, []);
});
test('what someone did on a card stays, until its own answer from the row is new', () => {
  const p = read(); p.screens[0].events = [];
  const rt = run(p), done = rt.instancesOf('Done')[1];
  rt.setProp(done, 'on', true); rt.setVar('big', 3);
  assert.equal(rt.instancesOf('Done')[1].props.on, true);
  rt.tableChange('songs', (t) => { t[1].done = 'yes'; }); rt.instancesOf('Done');
  rt.tableChange('songs', (t) => { t[1].done = ''; });
  assert.equal(rt.instancesOf('Done')[1].props.on, false);
});
test('a list gives item, things in a container on a card work, and an empty table has no cards', () => {
  const rt = run(read(`# App Names

- event text: 3
- list names = ["Ada", "Bo", "Ada"]

# Screen Home

- People: cards; x: 24; y: 24; width: 400; height: 300; shows: names
- Box: container; width: 150; height: 90; in: People
- Hello: text "{index + 1}. {item}"; width: 100; height: 30; in: Box
- Off: button "Off"; width: 100; height: 40; in: Box

## Off clicked
- Remove names[Off.index]
`));
  assert.deepEqual(says(rt, 'Hello'), ['1. Ada', '2. Bo', '3. Ada']);
  rt.click(rt.instancesOf('Off')[1].id);
  assert.deepEqual(says(rt, 'Hello'), ['1. Ada', '2. Ada']);
  rt.listChange('names', (l) => { l.length = 0; });
  assert.deepEqual(says(rt, 'Hello'), []);
  assert.deepEqual(rt.errors, []);
});
test('the text comes back the same, a saved app keeps it, and trying the app finds nothing wrong', () => {
  const p = read(), text = eventText(p);
  assert.match(text, /picture: row\.cover/); assert.match(text, /hidden: row\.likes > 10/);
  assert.equal(eventText(read(text)), text);
  assert.equal(eventText(checkProject(JSON.parse(JSON.stringify(p)))), text);
  assert.deepEqual(lookOver(p), []);
  assert.deepEqual(tryApp(p).problems, []);
});
test('with no place given they go under each other and fit the card', () => {
  const s = read().screens[0], at = (n) => s.objects.find((o) => o.name === n).instances[0], room = cardWidth(at('SongCards'));
  const ys = ['Cover', 'Name', 'Likes', 'Done', 'Bin'].map(at);
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i].y >= ys[i - 1].y + ys[i - 1].h);
  assert.ok(ys.every((i) => i.x + i.w <= room));
});
test('mistakes on a card are said when the text is read', () => {
  const wrong = (from, to) => readEventText(APP.replace(from, to)).errors.map((e) => e.message).join(' ');
  assert.match(wrong('{row.title}, {row.likes}', '{row.titel}, {row.likes}'), /no column called "titel"|no field|field called "titel"/i);
  assert.match(wrong('picture: row.cover; in: SongCards', 'picture: row.cover'), /isn't in Cards/);
  assert.match(wrong('{row.title}, {row.likes} likes', '{item}'), /is a table: use row/);
  assert.match(wrong('- Cover: image;', '- Inner: cards; shows: songs; in: SongCards\n- Cover: image;'), /can't go inside Cards/);
});
test('renaming a column, a table or an object keeps the card right', () => {
  const p = read();
  renameField(p, 'songs', 'likes', 'hearts'); renameVariable(p, 'big', 'lots'); renameVariable(p, 'songs', 'tracks'); renameObject(p.screens[0], 'Likes', 'Heart', p);
  const rt = run(p);
  assert.deepEqual(says(rt, 'Name'), ['Blue, 2 likes', 'Red, 12 likes', 'Bluebell, 5 likes']);
  assert.deepEqual(says(rt, 'Heart', 'color'), ['grey', 'red', 'grey']);
  rt.click(rt.instancesOf('Heart')[0].id);
  assert.equal(rt.globals.get('tracks')[0].hearts, 3);
  assert.deepEqual(rt.errors, []);
});
test('Cards can’t go inside Cards, and what comes off a card says it has no row', () => {
  const p = read(), s = p.screens[0], id = (n) => s.objects.find((o) => o.name === n).instances[0].id;
  s.objects.push({ name: 'More', kind: 'repeater', instanceVars: [], instances: [{ id: 'more', x: 0, y: 0, w: 100, h: 100, source: 'songs' }] });
  assert.equal(canReparent(s, 'more', id('SongCards')), false);
  reparentInstance(s, id('Cover'), null);
  assert.equal(findInstance(s, id('Cover')).inst.parent, undefined);
  assert.match(lookOver(p).map((x) => x.message).join(' '), /Cover isn't in Cards/);
});
test('a copy of the Cards has cards of its own, and ordinary Cards are as they were', () => {
  const rt = run();
  rt.createCopy({ picked: new Map() }, 'SongCards', 0, 0, true);
  assert.equal(rt.instancesOf('SongCards').length, 2);
  assert.equal(rt.instancesOf('Name').length, 6);
  const plain = run(read(APP.replace(/- (Cover|Name|Likes|Done|Bin): .*\n/g, '').replace(/## (Likes|Done|Bin)[^#]*/g, '')));
  assert.equal(plain.cardsShown(plain.instancesOf('SongCards')[0]), null);
});
test('what counts as a formula with the row', () => {
  for (const yes of ['row.a', 'if(row.a > 1, "x", "y")', 'item', 'index * 2']) assert.ok(saysRow(yes), yes);
  for (const no of ['"row"', 'Pictures.item', '#fff', 'yes', '3', '"item one"']) assert.ok(!saysRow(no), no);
});

test('a function on a card can use a variable of its own, however many cards there are', () => {
  const rows = [1, 2, 3, 4, 5, 6].map((n) => `  | ${n} | 6 |`).join('\n');
  const rt = run(read(`# App Classes

- event text: 3
- table classes: id (number), places (number)

  | id | places |
  |---|---|
${rows}

- table bookings: classId (number), people (number)

  | classId | people |
  |---|---|
  | 1 | 2 |
  | 4 | 1 |
  | 4 | 3 |

- variable booked = 0

# Screen Home

- ClassCards: cards; x: 0; y: 0; width: 300; height: 500; shows: classes; layout: "stack"
- LeftText: text "{PlacesLeft(row.id)} left"; in: ClassCards
- BookButton: button "Book"; in: ClassCards

## BookButton clicked
- Add row to bookings: classId = classes[BookButton.index].id, people = 1

# Function PlacesLeft(id)

- booked = 0
## For each row in bookings where row.classId == id
- booked += row.people
## Always
- Return 6 - booked
`));
  assert.deepEqual(says(rt, 'LeftText'), ['4 left', '6 left', '6 left', '2 left', '6 left', '6 left']);
  const at = rt.version; says(rt, 'LeftText'); assert.equal(rt.version, at, 'looking at the cards again changes nothing');
  rt.click(rt.instancesOf('BookButton')[1].id); rt.tick();
  assert.deepEqual(says(rt, 'LeftText'), ['4 left', '5 left', '6 left', '2 left', '6 left', '6 left']);
  assert.deepEqual(rt.errors, []);
});

// node --test progress/tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../record.js';
import * as L from '../link.js';

const unit = { key: 'unit:tutorials/code/apps/screens', title: 'Screens and buttons' };
const ctx = { from: { name: 'Waypoints tutorials', url: 'https://tutorials.learningwaypoints.com/code/apps/first/' },
  lesson: { key: 'lesson:tutorials/code/apps/first', title: 'Your first app | part 1', url: 'https://tutorials.learningwaypoints.com/code/apps/first/' },
  aims: [{ key: 'lesson:tutorials/code/apps/first#1', text: 'Make a button change a label', ican: ['I can add a button', 'I can write a when-clicked event'], check: 'https://example.org/check' }] };

test('round trip: text in, same text out', () => {
  const b1 = R.block(unit, 'tutorials › Your first app', [...R.contextFields(ctx), R.field.text('where', 'Button works\nLabel does not'), R.field.text('next', 'Fix the label | then colours')], new Date(2026, 11, 21, 10, 42, 5));
  const text = R.serialize([b1]);
  assert.match(text, /^My progress/);
  assert.match(text, /\n  Label does not\n/);
  const back = R.parse(text);
  assert.equal(R.serialize(back), text);
  const [u] = R.state(back);
  assert.equal(u.title, 'Screens and buttons');
  assert.equal(u.lessons[0].title, 'Your first app | part 1');
  assert.equal(u.checkins[0].where, 'Button works\nLabel does not');
  assert.equal(u.lastNext.next, 'Fix the label | then colours');
  const a = [...u.aims.values()][0];
  assert.deepEqual(a.ican, ['I can add a button', 'I can write a when-clicked event']);
  assert.equal(a.check, 'https://example.org/check');
});

test('lights, items and statuses: latest wins, nothing edited in place', () => {
  const k = 'lesson:tutorials/code/apps/first#1';
  const blocks = [
    R.block(unit, 'me', R.contextFields(ctx), new Date(2026, 11, 21, 10, 0, 0)),
    R.block(unit, 'me', [R.field.light(k, 'stuck', 'I can write a when-clicked event'), R.field.item('h1', 'help', 'Label will not change')], new Date(2026, 11, 21, 10, 1, 0)),
    R.block(unit, 'me', [R.field.item('n1', 'next', 'Add a second screen'), R.field.status('n1', 'doing')], new Date(2026, 11, 21, 10, 2, 0)),
    R.block(unit, 'me', [R.field.light(k, 'ready'), R.field.status('h1', 'sorted')], new Date(2026, 11, 21, 10, 3, 0)),
  ];
  const [u] = R.state(R.parse(R.serialize(blocks)));
  assert.equal(u.lights.get(k).state, 'ready');
  assert.equal(u.items.get('h1').status, 'sorted');
  assert.equal(u.items.get('n1').status, 'doing');
  assert.equal(u.openHelp, 0); assert.equal(u.openNext, 1);
  assert.equal(R.openLine(u), '1 open item');
  assert.equal(u.checkins.length, 0, 'blocks without text are not check-ins');
});

test('own goals sit beside aims, marked mine', () => {
  const [u] = R.state([R.block(unit, 'me', [R.field.goal('my:g1', 'Make my own app with two screens')])]);
  const g = u.aims.get('my:g1');
  assert.equal(g.mine, true); assert.equal(g.text, 'Make my own app with two screens');
});

test('remove hides a check-in; merge skips blocks it already has', () => {
  const a = R.block(unit, 'me', [R.field.text('where', 'first')], new Date(2026, 11, 20, 9, 0, 0));
  const b = R.block(unit, 'me', [R.field.text('where', 'second'), R.field.text('next', 'n2')], new Date(2026, 11, 21, 9, 0, 0));
  const rm = R.block(unit, 'me', [R.field.remove(b.id)], new Date(2026, 11, 21, 9, 5, 0));
  const once = R.merge([a], [b, rm]);
  const twice = R.merge(once, R.parse(R.serialize([a, b, rm])));
  assert.equal(twice.length, 3);
  const [u] = R.state(twice);
  assert.deepEqual(u.checkins.map((c) => c.where), ['first']);
  assert.equal(u.lastNext, null);
});

test('merge orders by date, so another device fits in', () => {
  const a = R.block(unit, 'laptop', [R.field.text('where', 'a')], new Date(2026, 11, 20, 9, 0, 0));
  const c = R.block(unit, 'laptop', [R.field.text('where', 'c')], new Date(2026, 11, 22, 9, 0, 0));
  const b = R.block(unit, 'home', [R.field.text('where', 'b')], new Date(2026, 11, 21, 9, 0, 0));
  assert.deepEqual(R.state(R.merge([a, c], [b]))[0].checkins.map((x) => x.where), ['a', 'b', 'c']);
});

test('unsafe links in a record are ignored', () => {
  const bad = { ...ctx, from: { name: 'x', url: 'javascript:alert(1)' }, aims: [{ key: 'k', text: 't', check: 'javascript:alert(1)' }] };
  const [u] = R.state([R.block(unit, 'me', R.contextFields(bad))]);
  assert.equal(u.from, null); assert.equal(u.aims.get('k').check, undefined);
});

test('copy as text', () => {
  const k = 'lesson:tutorials/code/apps/first#1';
  const [u] = R.state([R.block(unit, 'me', [...R.contextFields(ctx), R.field.light(k, 'stuck', 'events'), R.field.item('h1', 'help', 'Label will not change'), R.field.text('where', 'Button works'), R.field.text('stuck', 'Label'), R.field.text('notes', 'private-ish')])]);
  const t = R.unitAsText(u, { stuckOnly: true });
  assert.match(t, /Stuck, need help \(events\)/); assert.match(t, /Help needed:\n- Label will not change/);
  assert.doesNotMatch(t, /private-ish/, 'notes stay out of the stuck-only copy');
});

test('link: round trip, cleaning and size limits', async () => {
  const data = await L.encode({ a: 'ü ✓', n: [1, 2] });
  assert.deepEqual(await L.decode(data), { a: 'ü ✓', n: [1, 2] });
  const c = L.cleanContext({ unit: { key: 'u 1|x', title: 'T' }, aims: [{ key: 'a', text: '<b>hi</b>', check: 'javascript:x' }, { text: 'no key' }] });
  assert.equal(c.unit.key, 'u-1-x'); assert.equal(c.aims.length, 1); assert.equal(c.aims[0].check, ''); assert.equal(c.aims[0].text, '<b>hi</b>');
  const words = (n, seed) => Array.from({ length: n }, (_, i) => ((i * 7919 + seed * 104729) % 99991).toString(36)).join(' ');
  const big = { unit, lesson: ctx.lesson, finished: Array.from({ length: 12 }, (_, i) => `Step ${i} ` + words(18, i)),
    aims: Array.from({ length: 6 }, (_, i) => ({ key: `node:AC9TDI8P0${i}`, text: words(50, 100 + i), ican: Array.from({ length: 6 }, (_, j) => `I can ${words(25, i * 10 + j)}`) })) };
  const r = await L.fitContext(big);
  assert.ok(r.data.length <= L.SOFT_MAX || r.dropped.length === 5, `length ${r.data.length}`);
  assert.ok(r.dropped.length > 0);
  assert.equal(r.context.unit.key, unit.key, 'keys never dropped');
  const back = L.cleanContext(await L.decode(r.data));
  assert.equal(back.lesson.title, ctx.lesson.title);
});

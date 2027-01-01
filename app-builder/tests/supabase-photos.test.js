// Pictures in rows kept in Supabase (plans/photos-plan.md): the setup text and its check, and sending, showing and tidying the
// files while an app runs. The storage here is a small stand-in. tests/supabase-rules.test.js tries the rules in a real
// Postgres, and tests/browser/supabase-photos.test.mjs the whole thing with Supabase's own software.
import test from 'node:test';
import assert from 'node:assert/strict';
import { photoPath, photosProblem, setupText, changeText, useSupabase, fieldsProblem, missingFields, soundTable } from '../src/core/supabase.js';
import { mediaUrl, hasMediaUrl, isRef } from '../src/core/media.js';
import { Account } from '../src/supabase-client.js';
import { OnlineData } from '../src/online-loader.js';
import { Runtime } from '../src/core/runtime.js';
import { ACTIONS } from '../src/core/catalog.js';

const R = (n) => `00000000-0000-4000-8000-00000000000${n}`, FILE = (r, n = 1) => `${R(r)}/00000000-0000-4000-8000-0000000000f${n}.png`;
const PNG = 'data:image/png;base64,iVBORw0KGgo=', JPG = 'data:image/jpeg;base64,/9j/4AAQ';
const table = (...fields) => ({ name: 'Jobs', value: [], table: { fields: [['title', 'text'], ['photo', 'picture'], ...fields].map(([name, type]) => ({ name, type })) } });
const count = (text, re) => (text.match(re) || []).length;

test('a table with pictures: its setup text, and what a later change writes', () => {
  assert.equal(fieldsProblem(table()), ''); assert.match(fieldsProblem(table(['noise', 'sound'])), /Sounds can’t be kept/);
  const text = setupText(table(), 'jobs'); assert.match(text, /'jobs_photos', 'jobs_photos', false, 5000000/); assert.equal(count(text, /create policy "jobs photos/g), 3);
  assert.ok(!/storage/i.test(setupText({ ...table(), table: { fields: [{ name: 'title', type: 'text' }] } }, 'jobs'))); // the others are as they were
  const v = table(); useSupabase(v, { name: 'jobs', share: 'own' }); assert.deepEqual(v.source.photos, ['photo']); assert.ok(soundTable(v.source)); assert.equal(changeText(v), '');
  for (const bad of [[], 'photo', ['a b'], [1]]) assert.ok(!soundTable({ ...v.source, photos: bad }));
  // another picture field, one that used to be text, and who can edit
  v.table.fields.push({ name: 'after', type: 'picture' }); assert.match(changeText(v), /in \(r\."photo", r\."after"\)/);
  const old = table(); old.table.fields[1].type = 'text'; useSupabase(old, { name: 'jobs' }); assert.equal(old.source.photos, undefined); old.table.fields[1].type = 'picture'; assert.deepEqual(missingFields(old), ['photo']); assert.match(changeText(old), /jobs_photos/);
  v.table.fields.pop(); assert.match(changeText(v, 'all'), /create policy "jobs photos: read"/); assert.match(changeText(v, 'own', null, false, { photos: true }), /jobs_photos/);
});
test('only this row’s own files count as its pictures', () => {
  assert.equal(photoPath('photo:' + FILE(1), R(1)), FILE(1));
  for (const x of ['star', '', null, 'photo:' + FILE(2), `photo:${R(1)}/../x.png`, `photo:${R(1)}/x.svg`, 'photo:' + FILE(1) + '?a']) assert.equal(photoPath(x, R(1)), '');
});
test('the check notices what would let people see pictures', () => {
  assert.match(photosProblem(null, 'jobs', '', ['photo']), /isn’t set up for pictures/);
  assert.match(photosProblem({ rules: [], bucket: { open: true } }, 'jobs', '', ['photo']), /Anyone on the internet/);
  assert.match(photosProblem({ rules: [], bucket: { open: false }, others: ['all in'] }, 'jobs', '', ['photo']), /all in/);
  assert.match(photosProblem({ rules: [], bucket: { open: false }, others: [] }, 'jobs', '', ['photo']), /aren’t the ones/);
});

// ---------- an app running ----------
const wait = async (n = 60) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)); };
async function running(rows = [], { undo = false, refuse = () => 0 } = {}) {
  const box = () => { const m = new Map(); return { get: (k) => m.get(k) ?? null, set: (k, v) => { if (v) m.set(k, v); else m.delete(k); return true; } }; };
  const p = { rows, files: new Map(), log: [], down: false }, reply = (status, data) => ({ ok: status < 300, status, text: async () => (data === undefined ? '' : JSON.stringify(data)), blob: async () => data });
  const no = (statusCode, message) => reply(400, { statusCode: String(statusCode), error: 'x', message });
  const fetch = async (url, { method, body }) => {
    const u = new URL(url), path = u.pathname.split('/object/')[1]?.replace(/^authenticated\//, '').replace(/^jobs_photos\/?/, '');
    if (p.down) throw new TypeError('offline');
    if (u.pathname.endsWith('/token')) return reply(200, { access_token: 'x', refresh_token: 'x', expires_in: 3600, user: { id: 'ana', email: 'ana@example.com' } });
    if (u.pathname.startsWith('/storage/')) {
      p.log.push(`${method} file`);
      const bad = refuse(method, path); if (bad) return no(bad, bad === 404 ? 'Bucket not found' : 'new row violates row-level security policy');
      if (method === 'POST') { assert.ok(body instanceof Blob); p.files.set(path, body); return reply(200, {}); }
      if (method === 'GET') return p.files.has(path) ? reply(200, p.files.get(path)) : no(404, 'Object not found');
      for (const f of JSON.parse(body).prefixes) if (!p.rows.some((r) => r.photo === 'photo:' + f)) p.files.delete(f);
      return reply(200, []);
    }
    const b = body && JSON.parse(body), id = u.searchParams.get('_row_id'); p.log.push(`${method} row`);
    if (method === 'GET') return reply(200, [...p.rows].reverse());
    if (method === 'POST') { p.rows.push(...b); return reply(201); }
    const hit = p.rows.filter((r) => id.includes(r._row_id));
    if (method === 'PATCH') { hit.forEach((r) => Object.assign(r, b)); return reply(200, hit); }
    p.rows = p.rows.filter((r) => !hit.includes(r)); return reply(204);
  };
  const v = table(); useSupabase(v, { name: 'jobs' });
  const app = { version: 2, name: 'Jobs', undo, extensions: ['supabase'], supabase: { address: 'https://abcdefghijklmnopqrst.supabase.co', key: 'sb_publishable_x' }, variables: [v], screens: [{ id: 's1', name: 'Home', objects: [], events: [] }] };
  const account = new Account(app.supabase, { fetch, tab: box(), kept: box() }); await account.signIn('ana@example.com', 'x');
  const online = new OnlineData({ signIn: true, account: () => account }), rt = new Runtime(online.prepare(app), { hooks: { canChange: (t) => online.canChange(t), tableChanged: (t) => online.changed(t) } });
  rt.start(); online.begin(rt, app); await wait();
  const jobs = () => rt.globals.get('Jobs');
  return { p, account, online, jobs, text: () => online.view('Jobs').text, save: async () => { online.save(); await wait(); }, log: () => p.log.splice(0),
    change: (fn) => rt.tableChange('Jobs', fn), drop: (i) => ACTIONS.tableRemove.run(rt, { picked: new Map(), loop: [] }, { type: 'tableRemove', table: 'Jobs', index: String(i) }) };
}
const seeded = (n = 1) => Array.from({ length: n }, (_, i) => ({ _row_id: R(i + 1), title: 'J' + (i + 1), photo: 'photo:' + FILE(i + 1) }));

test('a new picture is sent before its row, and its row says where it is', async () => {
  const t = await running(); t.log();
  t.change((rows) => rows.push({ title: 'Roof', photo: PNG }, { title: 'No picture', photo: '' }, { title: 'One of the app’s', photo: 'star' })); await t.save();
  assert.deepEqual(t.log(), ['POST file', 'POST row']); assert.match(t.text(), /^Saved/);
  const [roof, none, star] = t.p.rows, path = roof.photo.slice(6); assert.equal(photoPath(roof.photo, roof._row_id), path); assert.ok(t.p.files.has(path)); assert.equal(none.photo, ''); assert.equal(star.photo, 'star');
  // the same picture isn't sent twice, and the same row says the same thing after Refresh
  t.change((rows) => { rows[0] = Object.assign(Object.create(null), rows[0], { title: 'Roof 2' }); }); await t.save(); assert.deepEqual(t.log(), ['PATCH row']);
  await t.online.refresh('Jobs'); await wait(); assert.ok(isRef(t.jobs()[0].photo)); assert.ok(!t.online.unsaved);
});
test('a picture is fetched when something first shows it, and once', async () => {
  const t = await running(seeded(2)); t.p.files.set(FILE(1), new Blob(['a'], { type: 'image/png' }));
  assert.deepEqual(t.log(), ['GET row']); const [a, b] = t.jobs().map((r) => r.photo); assert.ok(isRef(a) && isRef(b) && a !== b);
  assert.match(mediaUrl(a), new RegExp(`Loading.*#${a}$`)); mediaUrl(a); await wait(); assert.match(mediaUrl(a), /^blob:/); assert.deepEqual(t.log(), ['GET file']);
  // one that isn't there says so, and Refresh tries it again
  mediaUrl(b); await wait(); assert.match(mediaUrl(b), new RegExp(`load.*#${b}$`)); t.log(); t.p.files.set(FILE(2), new Blob(['b'], { type: 'image/png' }));
  await t.online.refresh('Jobs'); await wait(); assert.ok(hasMediaUrl(b)); assert.equal(t.jobs()[0].photo, a); assert.deepEqual(t.log(), ['GET row', 'GET file']);
  // something that isn't a picture is never shown as one
  assert.equal(await t.account.photos.ensure([a, b]), 0);
  await t.account.signOut(); assert.equal(mediaUrl(a), ''); assert.equal(hasMediaUrl(b), false);
});
test('a picture that’s replaced, or whose row is removed, is tidied away', async () => {
  const t = await running(seeded(2)); for (const n of [1, 2]) t.p.files.set(FILE(n), new Blob(['a'], { type: 'image/png' })); t.log();
  t.change((rows) => { rows[0] = { ...rows[0], photo: JPG }; }); await t.save();
  assert.deepEqual(t.log(), ['POST file', 'PATCH row', 'DELETE file']); assert.ok(!t.p.files.has(FILE(1))); assert.match(t.p.rows[0].photo, /\.jpg$/);
  t.drop(1); await t.save(); assert.deepEqual([...t.p.files.keys()], [t.p.rows[0].photo.slice(6)]);
  // a copy of a row has a file of its own
  t.change((rows) => rows.push({ title: 'Copy', photo: rows[0].photo })); await t.save(); assert.equal(t.p.files.size, 2); assert.notEqual(t.p.rows[0].photo, t.p.rows[1].photo);
  t.drop(0); await t.save(); assert.equal(t.p.files.size, 1); assert.ok(t.p.files.has(t.p.rows[0].photo.slice(6)));
});
test('with Undo after removing, the picture waits for the offer to end', async () => {
  const t = await running(seeded(), { undo: true }); t.p.files.set(FILE(1), new Blob(['a'], { type: 'image/png' }));
  const was = [...t.jobs()]; t.drop(0); await t.save(); assert.equal(t.p.rows.length, 0); assert.equal(t.p.files.size, 1);
  t.change((rows) => rows.push(...was)); await t.save(); assert.equal(t.p.rows[0].photo, 'photo:' + FILE(1)); assert.equal(t.p.files.size, 1);
  t.drop(0); await t.save(); await t.online.stop(); assert.equal(t.p.files.size, 0); // and doesn't outlast the app
});
test('a picture Supabase won’t take undoes only that change, and offline it waits', async () => {
  let bad = 403; const t = await running(seeded(), { refuse: (method) => (method === 'POST' ? bad : 0) });
  t.change((rows) => { rows[0] = { ...rows[0], photo: PNG }; rows.push({ title: 'Fine', photo: '' }); }); await t.save();
  assert.match(t.text(), /couldn’t keep that picture/); assert.deepEqual(t.p.rows.map((r) => [r.title, r.photo]), [['J1', 'photo:' + FILE(1)], ['Fine', '']]); assert.ok(isRef(t.jobs()[0].photo));
  bad = 404; t.change((rows) => { rows[0] = { ...rows[0], photo: PNG }; }); await t.save(); assert.match(t.text(), /isn’t set up to keep pictures/);
  bad = 0; t.p.down = true; t.change((rows) => rows.push({ title: 'Later', photo: PNG })); await t.save(); assert.match(t.text(), /Not saved yet/); assert.ok(t.online.unsaved);
  t.p.down = false; await t.online.refresh('Jobs'); await wait(); assert.equal(t.p.rows.length, 3); assert.ok(t.p.files.has(t.p.rows[2].photo.slice(6)));
});
